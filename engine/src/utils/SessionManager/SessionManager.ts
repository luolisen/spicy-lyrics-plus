import Platform from "../../components/Global/Platform.ts";
import { ServiceUnavailableError } from "../API/CircuitBreaker.ts";
import { fullJitter, jitter } from "../jitter.ts";
import Logger from "../Logger.ts";
import { basePingDelayMs, pingDelayMs, refreshDelayMs, sessionTuning } from "./config.ts";
import { opCreateSession, opPing, opRefreshSession } from "./operations.ts";
import { clearTk, getTk, markPing, setTk } from "./state.ts";
import { SessionStatus, type OpResult } from "./types.ts";

/**
 * The rule every retry path in this class follows: **a failure delay is never
 * shorter than the healthy interval.**
 *
 * Previously each one broke it — a failed refresh retried in 5s instead of 48
 * minutes, a failed ping kept its normal cadence, and a dead session was
 * recreated instantly — so a blocked client generated far more load than a
 * healthy one, at exactly the moment the server could least afford it.
 */
export class SessionManager {
  private readonly logger = new Logger("SessionManager");

  private pingTimer: ReturnType<typeof setTimeout> | null = null;
  private refreshTimer: ReturnType<typeof setTimeout> | null = null;
  private recoverTimer: ReturnType<typeof setTimeout> | null = null;

  private ensurePromise: Promise<void> | null = null;
  private lifecycle: AbortController | null = null;
  private recreateBackoffMs = 0;
  private createBackoffMs = sessionTuning().backoffBaseMs;
  private pingFailures = 0;
  private refreshFailures = 0;

  async ensureSession(): Promise<void> {
    if (this.ensurePromise) return this.ensurePromise;

    const lifecycle = this.lifecycle ??= new AbortController();
    const run = this.runEnsure(lifecycle.signal);
    this.ensurePromise = run.finally(() => {
      if (this.lifecycle === lifecycle) this.ensurePromise = null;
    });
    return this.ensurePromise;
  }

  stop(): void {
    this.lifecycle?.abort();
    this.lifecycle = null;
    this.ensurePromise = null;
    this.clearTimers();
    clearTk();
    this.resetCreateBackoff();
    this.resetRecreateBackoff();
    this.pingFailures = this.refreshFailures = 0;
  }

  private async runEnsure(signal: AbortSignal): Promise<void> {
    if (getTk()) {
      this.startTimers();
      return;
    }
    await this.createLoop(signal);
  }

  private async createLoop(signal: AbortSignal): Promise<void> {
    while (!signal.aborted && !getTk()) {
      const token = await this.getSpotifyToken();
      if (signal.aborted) return;
      if (!token) {
        await this.sleep(this.nextCreateDelay(), signal);
        continue;
      }

      let result: OpResult;
      try {
        result = await opCreateSession(token, signal);
      } catch (error) {
        if (signal.aborted) return;
        // While the breaker is open this throws without touching the network,
        // so waiting out its window is what stops the loop from becoming a
        // tight spin of fail-fast no-ops.
        if (error instanceof ServiceUnavailableError) {
          this.logger.info("createSession suppressed by breaker, waiting it out");
          await this.sleep(error.retryAfterMs, signal);
          continue;
        }
        this.logger.warn("createSession transport error", error);
        await this.sleep(this.nextCreateDelay(), signal);
        continue;
      }

      if (signal.aborted) return;
      const status = result.httpStatus;

      if (status === SessionStatus.OK && result.data?.tk) {
        setTk(result.data.tk);
        this.resetCreateBackoff();
        this.startTimers();
        return;
      }

      if (status === SessionStatus.UPSTREAM_ERROR) {
        this.logger.warn("createSession upstream unavailable, backing off");
        await this.sleep(this.nextCreateDelay(), signal);
        continue;
      }

      // The token was refused before its stated expiry; retire it so the next
      // attempt waits for a fresh one instead of resending it.
      if (status === SessionStatus.UNAUTHORIZED) Platform.InvalidateSpotifyAccessToken(token);

      this.logger.warn("createSession failed", status);
      await this.sleep(this.nextCreateDelay(), signal);
    }
  }

  private async refreshTick(): Promise<void> {
    const signal = this.lifecycle?.signal;
    const tk = getTk();
    if (!tk || !signal || signal.aborted) return;

    const token = await this.getSpotifyToken();
    if (signal.aborted) return;
    if (!token) {
      this.scheduleRefresh(this.nextRefreshFailureDelay());
      return;
    }

    let result: OpResult;
    try {
      result = await opRefreshSession(tk, token, signal);
    } catch (error) {
      if (signal.aborted) return;
      this.logger.warn("refresh transport error", error);
      this.scheduleRefresh(this.nextRefreshFailureDelay());
      return;
    }

    if (signal.aborted) return;
    const status = result.httpStatus;

    if (status === SessionStatus.OK && result.data?.tk) {
      setTk(result.data.tk);
      this.resetRecreateBackoff();
      this.refreshFailures = 0;
      this.scheduleRefresh();
      return;
    }

    if (status === SessionStatus.SESSION_DEAD) {
      this.logger.warn("refresh session dead, recreating");
      this.recover();
      return;
    }

    if (status === SessionStatus.UPSTREAM_ERROR) {
      this.logger.warn("refresh upstream unavailable, retrying with backoff");
      this.scheduleRefresh(this.nextRefreshFailureDelay());
      return;
    }

    if (status === SessionStatus.UNAUTHORIZED) Platform.InvalidateSpotifyAccessToken(token);

    this.logger.warn("refresh non-ok status", status);
    this.scheduleRefresh(this.nextRefreshFailureDelay());
  }

  private async pingTick(): Promise<void> {
    const signal = this.lifecycle?.signal;
    const tk = getTk();
    if (!tk || !signal || signal.aborted) return;

    let result: OpResult;
    try {
      result = await opPing(tk, signal);
    } catch (error) {
      if (signal.aborted) return;
      this.logger.warn("ping transport error", error);
      this.schedulePing(this.nextPingFailureDelay());
      return;
    }

    if (signal.aborted) return;
    const status = result.httpStatus;

    if (status === SessionStatus.OK) {
      markPing(Date.now());
      this.resetRecreateBackoff();
      this.pingFailures = 0;
      this.schedulePing();
      return;
    }

    if (status === SessionStatus.SESSION_DEAD) {
      this.logger.warn("ping session dead, recreating");
      this.recover();
      return;
    }

    this.logger.warn("ping non-ok status", status);
    this.schedulePing(this.nextPingFailureDelay());
  }

  private recover(): void {
    clearTk();
    this.clearTimers();
    const delay = this.nextRecreateDelay();
    this.logger.info(`Recreating session in ${Math.round(delay / 1000)}s`);
    this.recoverTimer = setTimeout(() => {
      void this.ensureSession();
    }, delay);
  }

  private async getSpotifyToken(): Promise<string | null> {
    try {
      const token = await Platform.GetSpotifyAccessToken();
      return token || null;
    } catch (error) {
      this.logger.warn("failed to get spotify token", error);
      return null;
    }
  }

  private startTimers(): void {
    this.schedulePing();
    this.scheduleRefresh();
  }

  private schedulePing(delay: number = pingDelayMs()): void {
    if (this.pingTimer) clearTimeout(this.pingTimer);
    this.pingTimer = setTimeout(() => {
      void this.pingTick();
    }, delay);
  }

  private scheduleRefresh(delay: number = refreshDelayMs()): void {
    if (this.refreshTimer) clearTimeout(this.refreshTimer);
    this.refreshTimer = setTimeout(() => {
      void this.refreshTick();
    }, delay);
  }

  private clearTimers(): void {
    if (this.pingTimer) {
      clearTimeout(this.pingTimer);
      this.pingTimer = null;
    }
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
    if (this.recoverTimer) {
      clearTimeout(this.recoverTimer);
      this.recoverTimer = null;
    }
  }

  /**
   * Sessions die in correlated waves — a server restart or a deploy kills every
   * one at once — so the first recovery is spread across a window rather than
   * fired immediately. Nothing outside this class reads the session token, so
   * the delay costs the user nothing.
   */
  private nextRecreateDelay(): number {
    const { backoffBaseMs, backoffMaxMs, recoverSpreadMs, recreateJitterRatio } = sessionTuning();
    if (this.recreateBackoffMs === 0) {
      this.recreateBackoffMs = backoffBaseMs;
      return fullJitter(recoverSpreadMs);
    }

    this.recreateBackoffMs = Math.min(this.recreateBackoffMs * 2, backoffMaxMs);
    return jitter(this.recreateBackoffMs, recreateJitterRatio);
  }

  private resetRecreateBackoff(): void {
    this.recreateBackoffMs = 0;
  }

  /** Doubles the healthy ping interval per failure: 5m, 10m, 20m, capped at 30m. */
  private nextPingFailureDelay(): number {
    const { pingFailureMaxMs, pingFailureJitterRatio } = sessionTuning();
    const base = basePingDelayMs() * Math.pow(2, this.pingFailures);
    this.pingFailures += 1;
    return jitter(Math.min(base, pingFailureMaxMs), pingFailureJitterRatio);
  }

  /** 1m, 2m, 4m, 8m, capped at 15m — bounded by the TTL slack, see config.ts. */
  private nextRefreshFailureDelay(): number {
    const { refreshFailureBaseMs, refreshFailureMaxMs, refreshFailureJitterRatio } = sessionTuning();
    const base = refreshFailureBaseMs * Math.pow(2, this.refreshFailures);
    this.refreshFailures += 1;
    return jitter(Math.min(base, refreshFailureMaxMs), refreshFailureJitterRatio);
  }

  private nextCreateDelay(): number {
    const { backoffMaxMs, createJitterRatio } = sessionTuning();
    const delay = this.createBackoffMs;
    this.createBackoffMs = Math.min(this.createBackoffMs * 2, backoffMaxMs);
    return jitter(delay, createJitterRatio);
  }

  private resetCreateBackoff(): void {
    this.createBackoffMs = sessionTuning().backoffBaseMs;
  }

  private sleep(ms: number, signal: AbortSignal): Promise<void> {
    if (signal.aborted) return Promise.resolve();
    return new Promise((resolve) => {
      const finish = () => {
        clearTimeout(timer);
        signal.removeEventListener("abort", finish);
        resolve();
      };
      const timer = setTimeout(finish, ms);
      signal.addEventListener("abort", finish, { once: true });
    });
  }
}
