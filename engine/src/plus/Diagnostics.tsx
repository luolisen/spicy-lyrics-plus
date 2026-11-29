import React, { useEffect, useState } from "react";
import { useStore } from "@nanostores/react";
import { i18n, languages, t, useLocale } from "./i18n.ts";
import { $lookup, $nativeUpstreamConsent, currentTrack, findLyrics, getOffset, helperEnabled, lookupEnabled,
  readPolicy, saveAliases, saveOffset, savePin, savePolicy, setHelperEnabled, setLookupEnabled,
  nativeUpstreamEnabled, setNativeUpstreamEnabled } from "./lyrics.mjs";
import { Row, Select, Toggle } from "../components/ReactComponents/SettingsPanel/components.tsx";
import PageView from "../components/Pages/PageView.ts";
import fetchLyrics, { cancelLyricsFetch, clearRecordingCaches, HoldsTemporaryUpload } from "../utils/Lyrics/fetchLyrics.ts";
import { getNativeUpstreamSearch } from "../utils/Lyrics/UpstreamLyrics.ts";
import ApplyLyrics from "../utils/Lyrics/Global/Applyer.ts";
import { $currentLyricsData } from "../utils/stores.ts";
import { MODES } from "../../../src/core.mjs";
import "./diagnostics.css";

function updateLyrics(uri: string, refreshVisible = false) {
  if (!PageView.IsOpened || Spicetify.Player.data?.item?.uri !== uri || HoldsTemporaryUpload(uri)) return;
  cancelLyricsFetch();
  if (!refreshVisible) $currentLyricsData.set("");
  void fetchLyrics(uri, refreshVisible).then(ApplyLyrics);
}

function useTrack() {
  const [track, setTrack] = useState(() => currentTrack(Spicetify.Player));
  useEffect(() => {
    const refresh = () => setTrack(currentTrack(Spicetify.Player));
    Spicetify.Player.addEventListener("songchange", refresh);
    return () => Spicetify.Player.removeEventListener("songchange", refresh);
  }, []);
  return track;
}

const stateLabel = (value: string) => t("state." + value);
const providerLabel = (id: string) => id === "ldb" ? "Local DB" : t("source." + id);

function TrackTools({ track, outcome }: { track: ReturnType<typeof currentTrack>; outcome: any }) {
  const [results, setResults] = useState(null);
  const [busy, setBusy] = useState(false);
  const [controller, setController] = useState<AbortController>();
  const [offset, setOffset] = useState(String(getOffset(track.uri)));
  const [title, setTitle] = useState(track.aliases.title);
  const [artists, setArtists] = useState(track.artists.map((_, index) => track.aliases.artists[index] ?? ""));
  useEffect(() => () => controller?.abort(), [controller]);

  function change(success: boolean, refreshVisible = false) {
    if (!success) {
      Spicetify.showNotification(t("storageError"), true);
      return;
    }
    updateLyrics(track.uri, refreshVisible);
  }

  async function review() {
    if (busy) return;
    const next = new AbortController();
    setController(next);
    setBusy(true);
    try {
      const recording = currentTrack(Spicetify.Player);
      if (recording?.uri !== track.uri) return;
      const found = await findLyrics(recording, next.signal, {
        manual: true, includeHelper: helperEnabled(), upstreamSearch: getNativeUpstreamSearch(),
      });
      if (!next.signal.aborted) setResults(found);
    } finally {
      if (!next.signal.aborted) setBusy(false);
    }
  }

  const formatDuration = (ms: number) => Number.isFinite(ms)
    ? new Intl.NumberFormat(i18n.locale(), { style: "unit", unit: "second" }).format(ms / 1000)
    : t("durationUnknown");
  const describeMatch = (match: any) => [match?.title, match?.artists?.join(", "), match?.version || t("originalVersion"),
    formatDuration(match?.durationMs)].filter(Boolean).join(" · ");
  const data = results ?? outcome;
  const current = outcome?.best;
  const protectedLyrics = outcome?.state === "manual-local" || HoldsTemporaryUpload(track.uri);
  return <div className="slp-tools">
    <p><strong>{track.title}</strong> · {track.artists.join(", ")}</p>
    {current ? <div>
      {current.provider === "spicy-upstream"
        ? <p>{t("current", { source: current.sourceLabel ?? t("source.unknown"), type: t("type." + current.timing) })}</p>
        : <><p>{t("currentWithScore", { source: providerLabel(current.provider), type: t("type." + current.timing), score: current.match?.score ?? 100 })}</p>
          <p>{describeMatch(current.match)}</p></>}
      {outcome.state !== "matched" && outcome.state !== "cached" && <p>{stateLabel(outcome.state)}</p>}
      {!!current.credits?.length && <details><summary>{t("credits")}</summary><p>{current.credits.join(" · ")}</p></details>}
    </div> : outcome && <p>{stateLabel(outcome.state)}</p>}
    <div className="slp-tools-actions">
      <button type="button" disabled={busy} onClick={() => void review()}>{busy ? stateLabel("searching") : t("search")}</button>
      <button type="button" onClick={() => void clearRecordingCaches(track.uri).then((saved) => change(saved, true))}>{t("clear")}</button>
      <button type="button" onClick={() => change(savePin(track, null))}>{t("unpin")}</button>
    </div>
    <form className="slp-tools-actions" onSubmit={(event) => {
      event.preventDefault();
      change(saveOffset(track.uri, Number(offset)), true);
    }}>
      <label>{t("offset")}<input type="number" min={-10000} max={10000} required value={offset} onChange={(event) => setOffset(event.currentTarget.value)} /></label>
      <button type="submit">{t("applyOffset")}</button>
    </form>
    <details>
      <summary>{t("aliases")}</summary>
      <form className="slp-tools-aliases" onSubmit={(event) => {
        event.preventDefault();
        change(saveAliases(track.uri, { title: title.trim(), artists: artists.map((name) => name.trim()) }), true);
      }}>
        <label>{t("aliasTitle")}<input maxLength={150} value={title} onChange={(event) => setTitle(event.currentTarget.value)} /></label>
        {track.artists.map((artist, index) => <label key={index}>
          {t("aliasArtist", { artist })}<input value={artists[index]} maxLength={150} onChange={(event) => {
            const value = event.currentTarget.value;
            setArtists((names) => names.map((name, position) => position === index ? value : name));
          }} />
        </label>)}
        <button type="submit">{t("aliasSave")}</button>
      </form>
    </details>
    {Object.entries(data?.reports ?? {}).map(([provider, report]: [string, any]) => <details key={provider}>
      <summary>{providerLabel(provider)} · {stateLabel(report.state)}</summary>
      <ul>{report.candidates?.slice(0, 8).map((item: any, index: number) => <li key={index}>
        {describeMatch(item)} · {item.score} / 100
        {!!item.reasons?.length && ` · ${item.reasons.map(stateLabel).join(", ")}`}
      </li>)}</ul>
    </details>)}
    {data?.choices?.map((result: any, index: number) => <div className="slp-tools-actions" key={index}>
      <span>{providerLabel(result.provider)} · {t("type." + result.timing)} · {describeMatch(result.match)}</span>
      <button type="button" disabled={protectedLyrics} onClick={() => {
        if (result.match?.auto || window.confirm(t("confirmPick"))) change(savePin(track, result));
      }}>{t("pick")}</button>
    </div>)}
  </div>;
}

export function LanguagePicker() {
  useLocale();
  const [preference, setPreference] = useState(i18n.preference);
  return <Select label={t("language")} value={preference} options={["follow", ...Object.keys(languages)]}
    labels={[t("follow"), ...Object.values(languages)]} onChange={(value) => {
      if (i18n.setPreference(value)) setPreference(value);
      else Spicetify.showNotification(t("storageError"), true);
    }} />;
}

export default function Diagnostics() {
  useLocale();
  const [policy, setPolicy] = useState(readPolicy);
  const [enabled, setEnabled] = useState(lookupEnabled);
  const [helper, setHelper] = useState(helperEnabled);
  useStore($nativeUpstreamConsent);
  const upstream = nativeUpstreamEnabled();
  const track = useTrack();
  const lookup = useStore($lookup);
  const reports = lookup?.uri === track?.uri ? lookup?.reports : undefined;
  const helperNote = !helper ? t("helperStatusDisabled")
    : reports?.cn ? stateLabel(reports.cn.state)
    : ["netease", "qqmusic", "kugou"].some((source) => reports?.[source])
      ? t("helperStatusReady") : t("helperStatusWaiting");
  const update = () => { if (track) updateLyrics(track.uri); };
  const setStrategy = (mode: string, priority = policy.priority) => {
    if (!savePolicy(mode, priority)) return Spicetify.showNotification(t("storageError"), true);
    setPolicy({ mode, priority });
    update();
  };
  return <div className="sl-sp-card">
    <Row label={t("menuLyrics")}>
      <Toggle checked={enabled} label={t("menuLyrics")} onChange={(value) => {
        if (!setLookupEnabled(value)) return Spicetify.showNotification(t("storageError"), true);
        setEnabled(value);
        update();
      }} />
    </Row>
    <Row label={t("localHelper")} description={t("localHelperAuto")} note={helperNote}>
      <Toggle checked={helper} label={t("localHelper")} onChange={(value) => {
        if (!setHelperEnabled(value)) return Spicetify.showNotification(t("storageError"), true);
        setHelper(value);
        update();
      }} />
    </Row>
    <p className="slp-tools">
      <a href="https://github.com/luolisen/spicy-lyrics-plus/blob/main/docs/HELPER.md" target="_blank" rel="noopener noreferrer">
        {t("helperGuide")}
      </a>
    </p>
    <Row label={t("source.spicy-upstream")} description={t("upstreamDisclosure")}>
      <Toggle checked={upstream} label={t("source.spicy-upstream")} onChange={(value) => {
        if (!setNativeUpstreamEnabled(value)) return Spicetify.showNotification(t("storageError"), true);
      }} />
    </Row>
    <Row label={t("strategy")}>
      <Select label={t("strategy")} value={policy.mode} options={MODES}
        labels={MODES.map((mode) => t("mode." + mode))} onChange={setStrategy} />
    </Row>
    {policy.mode === "third-party" && <ol className="slp-provider-order">
      {policy.priority.map((id, index) => <li key={id}>{providerLabel(id)} {index > 0 && <button type="button"
        onClick={() => {
          const order = [...policy.priority];
          [order[index - 1], order[index]] = [order[index], order[index - 1]];
          setStrategy(policy.mode, order);
        }}>{t("moveUp")}</button>}</li>)}
    </ol>}
    {track ? <TrackTools key={track.uri} track={track} outcome={lookup?.uri === track.uri ? lookup : null} />
      : <p className="slp-tools">{t("noTrack")}</p>}
  </div>;
}
