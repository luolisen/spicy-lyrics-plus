import { i18n } from "./plus/i18n.ts";
// CSS Imports
import "./css/tokens.css";
import "./css/primitives.css";
import "./css/default.css";
import "./css/default.scss";
import "./css/Simplebar.css";
import "./css/ContentBox.css";
import "./css/DynamicBG/spicy-dynamic-bg.css";
import "./css/Lyrics/main.css";
import "./css/Lyrics/Mixed.css";
import "./css/Lyrics/ScrollToActive.css";
import "./css/Lyrics/PinnedCredits.css";
import "./css/Loaders/LoaderContainer.css";
import "./css/Loaders/LyricsSkeleton.css";
import "./css/font-pack/font-pack.css";

import ApplyDynamicBackground, {
  getBackgroundStyle,
  KawarpMap,
  PAGE_BACKGROUND_KEY,
  PrefetchArtistImage,
} from "./components/DynamicBG/dynamicBackground.ts";
import { isExperimentEnabled } from "./utils/experiments.ts";
import "./components/DynamicBG/CanvasImmersive.ts";
import "./components/DynamicBG/AnimatedArtwork.ts";
import "./components/DynamicBG/NpvCanvasBackground.ts";
import {
  $currentLyricsData,
  $showNpvDynamicBg,
  $removeSpotifyLyricsButton,
  $popupLyricsAllowed,
  $spicyLyricsVersion,
} from "./utils/stores.ts";
import Global from "./components/Global/Global.ts";
import Platform from "./components/Global/Platform.ts";
import Session from "./components/Global/Session.ts";
import { SpotifyPlayer } from "./components/Global/SpotifyPlayer.ts";
import PageView, { GetPageRoot, PageContainer, SyncDockFavorite } from "./components/Pages/PageView.ts";
import { ApplyFontPixel } from "./components/Styling/Fonts.ts";
import { Icons } from "./components/Styling/Icons.ts";
import Fullscreen, { EnterSpicyLyricsFullscreen, ExitFullscreenElement } from "./components/Utils/Fullscreen.ts";
import "./components/Utils/NextUp.ts";
import { UpdateNowBar } from "./components/Utils/NowBar.ts";
import { IsPlaying } from "./utils/Addons.ts";
import { requestPositionSync } from "./utils/Gets/GetProgress.ts";
import { IntervalManager } from "./utils/IntervalManager.ts";
import fetchLyrics, { cancelLyricsFetch, HoldsTemporaryUpload } from "./utils/Lyrics/fetchLyrics.ts";
import ApplyLyrics from "./utils/Lyrics/Global/Applyer.ts";
import { ScrollingIntervalTime } from "./utils/Lyrics/lyrics.ts";
import { ScrollToActiveLine } from "./utils/Scrolling/ScrollToActiveLine.ts";
import { ScrollSimplebar } from "./utils/Scrolling/Simplebar/ScrollSimplebar.ts";
import { $fromVersion, $lastFetchedUri, $previousVersion } from "./utils/uiState.ts";
import "./css/settings-panel.css";
import "./components/ReactComponents/LyricsManager/styles.css";
import "./css/polyfills/generic-modal-polyfill.css";
import "./css/NoticeDialog.css";
import "./css/polyfills/sonner-polyfill.css";
import "./css/NPVLyrics.css";
import "./css/PopupDock.css";
import "./css/PortraitFullscreen.css";
import "./css/PlayerBelowCover.css";
import "./css/GroupedViewControls.css";
import { showUpdatedDialog } from "./components/ReactComponents/UpdateDialog.tsx";
import { IsPIP, OpenPopupLyrics, ClosePopupLyrics } from "./components/Utils/PopupLyrics.ts";
import { GetNPVCardElement, GetNPVElement, GetNPVObserverRoot, initNPVLyrics } from "./components/Utils/NPVLyrics.ts";
import ReactDOM from "react-dom/client";
import { runThemeMatcher } from "./utils/themeMatcher.ts";
import { guardSpicetifyScrollingFix } from "./utils/scrollFixGuard.ts";
import "./utils/settings.ts";
import SLToaster from "./components/ReactComponents/SLToaster.tsx";
import { registerSettingsMenu } from "./utils/settings.ts";
import Logger from "./utils/Logger.ts";
import Whentil from "./modules/Whentil.ts";
import { getRemoteConfig } from "./utils/remoteConfig.ts";
import { initSession, sessionManager } from "./utils/SessionManager/index.ts";
import { $nativeUpstreamConsent, nativeUpstreamEnabled } from "./plus/lyrics.mjs";
import { offerUpstreamConsent } from "./plus/UpstreamConsent.ts";

export default async function main() {
  const appLogger = new Logger("App");
  const dynamicBgLogger = new Logger("Dynamic Background");
  const playbackLogger = new Logger("Playback");

  await Platform.OnSpotifyReady;
  let upstreamAllowed = nativeUpstreamEnabled();
  if (upstreamAllowed) void initSession();
  Global.Event.listen("page:open", ({ cardMode }) => { if (!cardMode) offerUpstreamConsent(); });
  $nativeUpstreamConsent.listen((allowed) => {
    if (upstreamAllowed === allowed) return;
    upstreamAllowed = allowed === true;
    if (allowed) void initSession();
    else sessionManager.stop();
    const uri = SpotifyPlayer.GetUri();
    if (!uri || !PageView.IsOpened || HoldsTemporaryUpload(uri)) return;
    cancelLyricsFetch();
    if (!allowed) $currentLyricsData.set("");
    void fetchLyrics(uri, allowed === true).then(ApplyLyrics);
  });
  window.addEventListener("languagechange", i18n.refresh);
  i18n.subscribe(() => {
    if (PageView.IsOpened) PageView.AppendViewControls(true);
  });
  Spicetify.Player.origin?.getEvents?.()?.addListener?.("update", ({ data }) => {
    if (data?.item?.uri !== SpotifyPlayer.GetUri()) return;
    SyncDockFavorite(data.item.metadata?.["collection.in_collection"] === "true");
  });

  guardSpicetifyScrollingFix();

  Global.SetScope("fullscreen.open", false);

  Global.SetScope("fullscreen.onopen", (cb: any) => {
    const id = Global.Event.listen("fullscreen:open", () => {
      Global.SetScope("fullscreen.open", true);
      cb();
    });
    return () => Global.Event.unListen(id);
  });


  Global.SetScope("fullscreen.onclose", (cb: any) => {
    const id = Global.Event.listen("fullscreen:exit", () => {
      Global.SetScope("fullscreen.open", false);
      cb();
    });
    return () => Global.Event.unListen(id);
  });

  if ($previousVersion.get()) {
    $previousVersion.set("");
  }

  ApplyFontPixel();

  const skeletonStyle = document.createElement("style");
  skeletonStyle.innerHTML = `
        /* This style is here to prevent the @keyframes removal in the CSS. I still don't know why that's happening. */
        /* This is a part of Spicy Lyrics */
        @keyframes skeleton {
            to {
                background-position-x: 0;
            }
        }

        @keyframes SL_SkeletonSweep {
          from {
            transform: translateX(-100%);
          }
          to {
            transform: translateX(100%);
          }
        }

        @keyframes SL_SkeletonDot {
          0%,
          100% {
            opacity: 0.25;
            transform: translateY(0);
          }
          40% {
            opacity: 1;
            transform: translateY(-0.18em);
          }
        }

        @keyframes MB_anim_enter {
          0% {
            transform: translate(100%, 0);
          }
          100% {
            transform: translate(0, 0);
          }
        }
  `;

  skeletonStyle.id = "spicyLyrics-additionalStyling";
  document.head.appendChild(skeletonStyle);

  // Enter fullscreen once the route change has mounted the page. Bounded, and
  // re-checked on arrival: navigating away first must not leave it armed for
  // whenever the page next opens, and a second click must not open it twice.
  let pendingFullscreenOpen: ReturnType<typeof Whentil.When> | null = null;
  const openFullscreenOncePageMounts = (cinemaView: boolean) => {
    pendingFullscreenOpen?.Cancel();
    pendingFullscreenOpen = Whentil.When(
      () => document.querySelector<HTMLElement>(":is(.Root__main-view, :where(#main-view)) #SpicyLyricsPage"),
      () => {
        pendingFullscreenOpen = null;
        if (Spicetify.Platform.History.location?.pathname !== "/SpicyLyrics") return;
        if (Fullscreen.IsOpen) return;
        Fullscreen.Open(cinemaView);
      },
      1,
      5000
    );
  };

  let ButtonList: any;
  if (SpotifyPlayer.Playbar?.Button) {
    ButtonList = [
      {
        Registered: false,
        Button: new SpotifyPlayer.Playbar.Button(
          "Spicy Lyrics Plus",
          Icons.LyricsPage,
          (self) => {
            if (!self.active) {
              /* const isNewFullscreen = document.querySelector<HTMLElement>(".QdB2YtfEq0ks5O4QbtwX .WRGTOibB8qNEkgPNtMxq");
                if (isNewFullscreen) {
                  PageView.Open();
                  self.active = true;
                } else  */
              Session.Navigate({ pathname: "/SpicyLyrics" });
              if (Global.Saves.shift_key_pressed) {
                openFullscreenOncePageMounts(true);
              }
              //}
            } else {
              Session.GoBack();
              //}
            }
          },
          false,
          false
        ),
      },
      {
        Registered: false,
        Button: new SpotifyPlayer.Playbar.Button(
          "Enter Fullscreen",
          `<svg role="img" height="16" width="16" aria-hidden="true" viewBox="0 0 16 16" data-encore-id="icon" class="Svg-sc-ytk21e-0 Svg-img-16-icon"><path d="M6.064 10.229l-2.418 2.418L2 11v4h4l-1.647-1.646 2.418-2.418-.707-.707zM11 2l1.647 1.647-2.418 2.418.707.707 2.418-2.418L15 6V2h-4z"/></svg>`,
          async (self) => {
            if (!self.active) {
              Session.Navigate({ pathname: "/SpicyLyrics" });
              openFullscreenOncePageMounts(Global.Saves.shift_key_pressed ?? false);
            } else {
              Session.GoBack();
            }
          },
          false,
          false
        ),
      },
      {
        Registered: false,
        // Created whenever the browser supports it; whether it is shown follows
        // $popupLyricsAllowed (see syncPopupLyricsButton).
        Button: (
          ('documentPictureInPicture' in window)
            ? new SpotifyPlayer.Playbar.Button(
              "Spicy Popup Lyrics",
              Icons.PiPMode,
              () => {
                if (IsPIP) {
                  ClosePopupLyrics();
                } else {
                  OpenPopupLyrics();
                }
              },
              false,
              false,
              // Registering is left to syncPopupLyricsButton, which tracks it in
              // `Registered`; registering here showed it even with the setting off.
              false
            )
            : undefined
        )
      }
    ];
  }

  // Add shift key tracking
  Global.Saves.shift_key_pressed = false;

  window.addEventListener("keydown", (e) => {
    if (e.key === "Shift") {
      Global.Saves.shift_key_pressed = true;
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.key === "Shift") {
      Global.Saves.shift_key_pressed = false;
    }
  });

  window.addEventListener("blur", () => {
    Global.Saves.shift_key_pressed = false;
  });

  // Registers or removes the Popup Lyrics button to match the setting, so turning
  // it on or off applies right away instead of after a restart. The body class
  // hides Spotify's Miniplayer button while ours is in use (default.css).
  let pageContainerAvailable = false;
  const syncPopupLyricsButton = () => {
    const allowed = ('documentPictureInPicture' in window) && $popupLyricsAllowed.get();
    document.body.classList.toggle("SpicyLyrics_PopupLyricsEnabled", allowed);
    const popupLyricsEntry = ButtonList?.[2];
    if (!popupLyricsEntry?.Button || !pageContainerAvailable) return;
    if (allowed && !popupLyricsEntry.Registered) {
      popupLyricsEntry.Button.register();
      popupLyricsEntry.Registered = true;
    } else if (!allowed && popupLyricsEntry.Registered) {
      popupLyricsEntry.Button.deregister();
      popupLyricsEntry.Registered = false;
    }
  };

  Global.Event.listen("pagecontainer:available", () => {
    if (!ButtonList) return;
    pageContainerAvailable = true;
    for (const button of ButtonList) {
      if (button === ButtonList[2]) continue;
      if (!button.Registered) {
        if (button.Button) button.Button.register();
        button.Registered = true;
      }
    }
    syncPopupLyricsButton();
  });

  // Only the playbar buttons depend on Playbar.Button. A bare `return` here used
  // to abort the rest of main(): no routing, song-change handling or backgrounds.
  if (ButtonList) {
    const lyricsPageButton = ButtonList[0].Button;
    lyricsPageButton.element.id = "SpicyLyrics_PageButton";
    lyricsPageButton.element.style.setProperty("display", "inline-block", "important");

    const fullscreenButton = ButtonList[1].Button;
    fullscreenButton.element.style.order = "100001";
    fullscreenButton.element.id = "SpicyLyrics_FullscreenButton";
    fullscreenButton.element.style.setProperty("display", "inline-block", "important");

    const popupLyricsButton = ButtonList[2].Button;
    if (popupLyricsButton) {
      popupLyricsButton.element.style.order = "100000";
      popupLyricsButton.element.id = "SpicyLyrics_PopupLyricsButton";
      popupLyricsButton.element.style.setProperty("display", "inline-block", "important");
    }
    syncPopupLyricsButton();
    $popupLyricsAllowed.listen(syncPopupLyricsButton);

    // Spotify's Miniplayer button is hidden by a rule (see syncPopupLyricsButton),
    // not here: this only runs when our playbar observer fires, which missed some
    // of Spotify's re-renders and left both buttons showing.
    const hideUnwantedButtons = (container: Element) => {
      for (const element of container.children) {
        const testId = element.attributes.getNamedItem("data-testid")?.value;

        const isFullscreen = testId === "fullscreen-mode-button";
        const isGenericControl =
          testId !== "lyrics-button" &&
          element.classList.contains("control-button") &&
          !element.classList.contains("volume-bar__icon-button") &&
          !element.classList.contains("main-devicePicker-controlButton");

        if (
          (isFullscreen || isGenericControl) &&
          element.id !== "SpicyLyrics_PageButton" &&
          element.id !== "SpicyLyrics_FullscreenButton" &&
          element.id !== "SpicyLyrics_PopupLyricsButton"
        ) {
          (element as HTMLElement).style.display = "none";
        }
      }
    };

    Global.Event.listen("playbar:controls", hideUnwantedButtons);
    const controlsContainer = SpotifyPlayer.Playbar.GetControls();
    if (controlsContainer) hideUnwantedButtons(controlsContainer);
  }

  let button: any;
  if (ButtonList) {
    button = ButtonList[0];
  }

  // The page button is offered for tracks only. Applied on every song change,
  // not just at startup, so switching to an episode hides it again.
  const syncLyricsButtonRegistration = () => {
    if (!button) return;
    const isTrack = SpotifyPlayer.GetContentType() === "track";
    if (isTrack && !button.Registered) {
      button.Button.register();
      button.Registered = true;
    } else if (!isTrack && button.Registered) {
      button.Button.deregister();
      button.Registered = false;
    }
  };

  const Hometinue = async () => {
    Whentil.When(
      () => Spicetify.Platform.PlaybackAPI,
      () => {
        requestPositionSync();
      }
    );

    // A fresh install has no previous version, and there is nothing to announce.
    // Only a real step up is announced, and each version once: when two installs of
    // different versions take turns loading, the version flips on every launch, and
    // this used to greet the user with "Updated" each time. The announced version has
    // a key of its own because an older copy rewrites the whole UI-state blob from
    // the snapshot it loaded, which would drop it.
    const LAST_ANNOUNCED_KEY = "SLP:lastAnnouncedVersion";
    const fromVersion = $fromVersion.get();
    const toVersion = $spicyLyricsVersion.get();
    if (
      fromVersion &&
      toVersion &&
      toVersion !== Spicetify.LocalStorage.get(LAST_ANNOUNCED_KEY) &&
      Session.SpicyLyrics.IsBehind(
        Session.SpicyLyrics.ParseVersion(fromVersion),
        Session.SpicyLyrics.ParseVersion(toVersion)
      )
    ) {
      Spicetify.LocalStorage.set(LAST_ANNOUNCED_KEY, toVersion);
      showUpdatedDialog(fromVersion, toVersion);
    }

    $fromVersion.set($spicyLyricsVersion.get());

    {
      const div = document.createElement("div");
      div.classList.add("sltoaster");
      const reactRoot = ReactDOM.createRoot(div);

      reactRoot.render(
        <SLToaster />
      )

      document.body.appendChild(div);
    }

    // Lets set out Dynamic Background (spicy-dynamic-bg) to the now playing bar
    let lastImgUrl: string | null;
    let lastNowPlayingBarElement: HTMLElement | null = null;
    let nowPlayingBarObserver: MutationObserver | null = null;
    let nowPlayingBarObservedRoot: Element | null = null;
    let nowPlayingBarMutationTimeout: ReturnType<typeof setTimeout> | null = null;

    const getNowPlayingBarElement = GetNPVElement;

    const scheduleNowPlayingBarDynamicBackgroundApply = () => {
      if (nowPlayingBarMutationTimeout) {
        clearTimeout(nowPlayingBarMutationTimeout);
      }
      nowPlayingBarMutationTimeout = setTimeout(() => {
        nowPlayingBarMutationTimeout = null;
        startNowPlayingBarObserver();
        syncNPVFlags();
        void applyDynamicBackgroundToNowPlayingBar(SpotifyPlayer.GetCover("large"));
      }, 50);
    };

    // The refreshed NPV only exposes its scroll position to a scroll-driven
    // animation; default.css eases its header in over time instead, as the legacy
    // layout does, so it needs a scrolled flag, and a Canvas flag because the
    // legacy header differs without one. Attributes, not classes: the observer
    // below reapplies the background on class changes.
    const markNPVScrolled = (event: Event) => {
      const viewport = event.target;
      if (!(viewport instanceof HTMLElement) || !viewport.hasAttribute("data-overlayscrollbars-viewport")) return;
      // Only the panel's own scroller, not one nested inside it.
      const root = viewport.closest("[data-overlayscrollbars]")?.parentElement;
      if (root?.hasAttribute("data-npv-root")) root.toggleAttribute("data-sl-npv-scrolled", viewport.scrollTop > 0);
    };

    // On every observed panel change, so a Canvas that mounts late or goes with a
    // song change is picked up, as is a panel already scrolled when this loads.
    // It also marks the track's title row (title, artists and its buttons) and the
    // "Next in queue" block, which default.css lays out as the legacy layout does.
    // Neither has a stable hook of its own: the title row is the first block in the
    // info column holding both links, and the queue follows the sections list
    // after it (it's left out when the queue is empty).
    const syncNPVFlags = () => {
      const root = nowPlayingBarObservedRoot?.querySelector("[data-npv-root]");
      if (!root) return;
      const viewport = root.querySelector(":scope > [data-overlayscrollbars] [data-overlayscrollbars-viewport]");
      root.toggleAttribute("data-sl-npv-scrolled", (viewport?.scrollTop ?? 0) > 0);
      root.toggleAttribute("data-sl-npv-canvas", Boolean(root.querySelector("[data-canvas-surface]")));
      const trackInfo = viewport?.querySelector(
        ':scope > :first-child > :nth-child(2) > :has(a[href^="/album/"]):has(a[href^="/artist/"])'
      );
      // Without a native lyrics preview the lyrics card sits right under the title,
      // so it doesn't count as one of the blocks.
      const nextBlock = (block: Element | null | undefined) => {
        let next = block?.nextElementSibling;
        while (next?.id === "SpicyLyricsNPVCard") next = next.nextElementSibling;
        return next ?? null;
      };
      const queue = nextBlock(nextBlock(trackInfo));
      for (const [attribute, target] of [
        ["data-sl-npv-track-info", trackInfo],
        ["data-sl-npv-queue", queue],
      ] as const) {
        for (const marked of root.querySelectorAll(`[${attribute}]`)) {
          if (marked !== target) marked.removeAttribute(attribute);
        }
        target?.setAttribute(attribute, "");
      }
    };

    const startNowPlayingBarObserver = () => {
      const sidebar = GetNPVObserverRoot();
      if (!sidebar) return;
      if (nowPlayingBarObserver && sidebar === nowPlayingBarObservedRoot) return;
      nowPlayingBarObserver?.disconnect();
      nowPlayingBarObservedRoot?.removeEventListener("scroll", markNPVScrolled, true);
      nowPlayingBarObservedRoot = sidebar;
      // Scroll doesn't bubble; capturing on the sidebar survives Spotify swapping the panel.
      sidebar.addEventListener("scroll", markNPVScrolled, { capture: true, passive: true });

      nowPlayingBarObserver = new MutationObserver((mutations) => {
        // Resolved once per callback, not once per record.
        const card = GetNPVCardElement();
        const shouldReapply = mutations.some((mutation) => {
          // Cheap type/attribute test first — the ancestor walk below only runs
          // for records that would otherwise schedule a re-apply.
          if (mutation.type === "attributes") {
            const name = mutation.attributeName;
            if (name !== "src" && name !== "class" && name !== "inert" &&
              name !== "aria-hidden" && name !== "hidden" && name !== "aria-label") return false;
          } else if (mutation.type !== "childList") {
            return false;
          }
          // Ignore mutations inside the NPV lyrics card — the lyrics pipeline
          // mutates it constantly, which would reset the debounce below forever
          // and starve the npvbg apply. The card's own insertion/removal still
          // passes (that mutation targets the card's parent).
          const target = mutation.target;
          const targetElement =
            target instanceof Element ? target : target.parentElement;
          return !(card && targetElement && card.contains(targetElement));
        });

        if (!shouldReapply) return;
        // Before the debounce below: the flags move the layout, so they land before
        // the panel's change is painted rather than a frame or more after it.
        syncNPVFlags();
        scheduleNowPlayingBarDynamicBackgroundApply();
      });

      // `style` is deliberately absent from the filter: the lyrics animator
      // rewrites inline styles on every mounted word and letter each frame, and
      // the card lives inside this observed subtree. Including it made Blink
      // allocate a MutationRecord per write — hundreds per frame — that this
      // callback then had to walk and discard. Cover swaps already arrive via
      // the `playback:songchange` handler, and DOM-driven re-renders via
      // `childList` / `src` / `class`.
      nowPlayingBarObserver.observe(sidebar, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ["src", "class", "inert", "aria-hidden", "hidden", "aria-label"],
      });
    };

    // CSS gates on this body class rather than body:has(aside.spicy-dynamic-bg-in-this),
    // which made every DOM change a candidate for a full-document restyle.
    // Derived from the live aside so a React-swapped aside can't leave it stale.
    const syncNPVDynamicBackgroundClass = () => {
      document.body.classList.toggle(
        "SpicyLyrics_NPVDynamicBackground",
        Boolean(document.querySelector("aside.spicy-dynamic-bg-in-this"))
      );
    };

    const CleanupNowBarDynamicBgLets = () => {
      const nowPlayingBar = getNowPlayingBarElement() ?? lastNowPlayingBarElement;

      const kawarpInstance = KawarpMap.get("npvbg");
      if (kawarpInstance) {
        kawarpInstance.dispose();
        KawarpMap.delete("npvbg");
      }
      nowPlayingBar?.querySelector<HTMLElement>(".spicy-dynamic-bg")?.remove();
      // Guarded: even a no-op classList write queues a `class` record, which the
      // NPV observer turns into another apply — and another cleanup — every 50 ms.
      if (nowPlayingBar?.classList.contains("spicy-dynamic-bg-in-this")) {
        nowPlayingBar.classList.remove("spicy-dynamic-bg-in-this");
      }
      syncNPVDynamicBackgroundClass();
      lastNowPlayingBarElement = null;
      lastImgUrl = null;
    };

    // Some Spotify views (e.g. cinema) swap the right sidebar layout.
    // When that happens, NPV dynamic background needs to be cleaned up,
    // but page backgrounds (e.g. lpagebg) must remain intact.
    let cinemaViewObserver: MutationObserver | null = null;
    let cinemaViewActive = false;
    // Spotify 1.3.x ships the cinema root under a hash Spicetify doesn't map;
    // its unhashed .over-cinema-scroll child is present in both builds.
    const CINEMA_VIEW_SELECTOR = ".Root__cinema-view, .over-cinema-scroll";

    const getTopContainerElement = () => {
      const rightSidebar = document.querySelector<HTMLElement>(".Root__right-sidebar");
      // `.Root__top-container` is expected to be the parent of `.Root__right-sidebar`.
      const parent = rightSidebar?.parentElement;
      if (parent?.classList.contains("Root__top-container")) return parent;
      // 1.3.5 no longer maps it (.LiEjwLua6RNBCvlysAT2 there); it is #main-view's parent on every build.
      return document.querySelector<HTMLElement>(".Root__top-container, .LiEjwLua6RNBCvlysAT2") ??
        document.getElementById("main-view")?.parentElement ?? null;
    };

    const checkCinemaViewAndMaybeCleanup = (topContainer: HTMLElement) => {
      const cinemaViewExists = Boolean(topContainer.querySelector(CINEMA_VIEW_SELECTOR));

      if (cinemaViewExists && !cinemaViewActive) {
        cinemaViewActive = true;
        CleanupNowBarDynamicBgLets();
        return;
      }

      if (!cinemaViewExists && cinemaViewActive) {
        cinemaViewActive = false;
        // Restore NPV dynamic background after leaving cinema view.
        scheduleNowPlayingBarDynamicBackgroundApply();
      }
    };

    const startCinemaViewObserver = () => {
      if (cinemaViewObserver) return;

      const topContainer = getTopContainerElement();
      if (!topContainer) return;

      // Initial check (covers late observer start scenarios).
      checkCinemaViewAndMaybeCleanup(topContainer);

      cinemaViewObserver = new MutationObserver(() => {
        if (!topContainer.isConnected) {
          cinemaViewObserver?.disconnect();
          cinemaViewObserver = null;
          cinemaViewActive = false;
          return;
        }

        checkCinemaViewAndMaybeCleanup(topContainer);

        // On 1.3.x the NPV observer root is found through the panel, which
        // can mount after startup; pick it up here and apply once it exists.
        if (!nowPlayingBarObserver) {
          startNowPlayingBarObserver();
          if (nowPlayingBarObserver) scheduleNowPlayingBarDynamicBackgroundApply();
        }
      });

      cinemaViewObserver.observe(topContainer, {
        subtree: true,
        childList: true,
      });
    };

    Whentil.When(
      () => Boolean(getTopContainerElement()),
      () => {
        startCinemaViewObserver();
      }
    );

    async function applyDynamicBackgroundToNowPlayingBar(coverUrl: string | undefined) {
      // Up front so the early returns below can't leave it stale after an aside swap.
      syncNPVDynamicBackgroundClass();
      if (!$showNpvDynamicBg.get()) return;
      if (SpotifyPlayer.GetContentType() === "unknown" || SpotifyPlayer.IsDJ()) return;
      if (!coverUrl) return;
      const nowPlayingBar = getNowPlayingBarElement();
      const topContainer = getTopContainerElement();
      const cinemaViewExists = Boolean(topContainer?.querySelector(CINEMA_VIEW_SELECTOR));
      // Same rule as the NPV lyrics card: an inert ancestor chain
      // (.Root__right-sidebar <-> aside) means the NPV is not interactive,
      // so its dynamic background should be de-rendered too.
      const npvIsInert = Boolean(nowPlayingBar?.closest('[inert], [hidden], [aria-hidden="true"]'));

      try {
        if (!nowPlayingBar || cinemaViewExists || npvIsInert) {
          lastImgUrl = null;
          CleanupNowBarDynamicBgLets();
          return;
        }
        lastNowPlayingBarElement = nowPlayingBar;
        // Spotify re-renders the aside when the NPV layout changes, dropping the
        // class and the canvas; the cover is the same, but it needs painting again.
        if (
          coverUrl === lastImgUrl &&
          nowPlayingBar.classList.contains("spicy-dynamic-bg-in-this") &&
          nowPlayingBar.querySelector(":scope > .spicy-dynamic-bg")
        ) return;

        // Guarded for the same reason as in CleanupNowBarDynamicBgLets: when no layer
        // can be painted, an unconditional add would re-trigger this apply forever.
        if (!nowPlayingBar.classList.contains("spicy-dynamic-bg-in-this")) {
          nowPlayingBar.classList.add("spicy-dynamic-bg-in-this");
        }
        syncNPVDynamicBackgroundClass();

        await ApplyDynamicBackground(nowPlayingBar, "npvbg");

        lastImgUrl = coverUrl;
      } catch (error) {
        dynamicBgLogger.error("Failed applying dynamic background to now playing bar", error);
      }
    }

    $showNpvDynamicBg.listen((v) => {
      if (!v) {
        CleanupNowBarDynamicBgLets();
      } else {
        scheduleNowPlayingBarDynamicBackgroundApply();
      }
    });

    $removeSpotifyLyricsButton.subscribe((v) => {
      document.body.classList.toggle("SpicyLyrics_RemoveSpotifyLyricsButton", v);
    });

    startNowPlayingBarObserver();
    scheduleNowPlayingBarDynamicBackgroundApply();

    Global.Event.listen("fullscreen:open", () => {
      CleanupNowBarDynamicBgLets()
    });

    Global.Event.listen("fullscreen:exit", () => {
      scheduleNowPlayingBarDynamicBackgroundApply()
    });

    let songChangeSeen = false;
    // The cover the last background apply was asked for (see the cover poll below).
    let lastBackgroundCover = "";
    async function onSongChange(event: any) {
      songChangeSeen = true;
      lastBackgroundCover = SpotifyPlayer.GetCover("large") ?? "";
      playbackLogger.debug("Song change pipeline");
      const contentType = SpotifyPlayer.GetContentType();
      playbackLogger.debug("Detected content type", contentType);

      if (contentType === "episode") {
        PageContainer?.classList.add("episode-content-type");
      } else {
        PageContainer?.classList.remove("episode-content-type");
      }

      syncLyricsButtonRegistration();

      if (PageContainer?.querySelector(".ContentBox .NowBar")) {
        if (Fullscreen.IsOpen) {
          UpdateNowBar(true);
        } else {
          UpdateNowBar();
        }
      }

      const songUri = event?.data?.item?.uri;
      if (songUri) {
        fetchLyrics(songUri).then(ApplyLyrics);
      }

      void PrefetchArtistImage();

      try {
        void scheduleNowPlayingBarDynamicBackgroundApply();
      } catch (err) {
        dynamicBgLogger.error("Failed applying dynamic background to now playing bar", err);
      }

      const contentBox = PageContainer?.querySelector<HTMLElement>(".ContentBox");
      if (!contentBox) return;
      // The original Cover Colors look repaints a second after the change (dynamicBackground.ts).
      if (getBackgroundStyle() === "color" && !isExperimentEnabled("refinedBackground")) return;
      try {
        void ApplyDynamicBackground(contentBox, PAGE_BACKGROUND_KEY);
      } catch (err) {
        dynamicBgLogger.error("Failed applying dynamic background to page", err);
      }
    }
    Global.Event.listen("playback:songchange", onSongChange);

    // At a song change the player can still report a cover that isn't the new track's,
    // and nothing fires when the right one arrives, so the background stayed on the
    // wrong art. Repaint whenever the reported cover differs from the one last applied;
    // an apply for the cover already shown returns at once.
    {
      lastBackgroundCover = SpotifyPlayer.GetCover("large") ?? "";
      new IntervalManager(0.5, () => {
        const cover = SpotifyPlayer.GetCover("large") ?? "";
        if (cover === lastBackgroundCover) return;
        lastBackgroundCover = cover;
        void scheduleNowPlayingBarDynamicBackgroundApply();
        const contentBox = PageContainer?.querySelector<HTMLElement>(".ContentBox");
        if (!contentBox) return;
        if (getBackgroundStyle() === "color" && !isExperimentEnabled("refinedBackground")) return;
        void ApplyDynamicBackground(contentBox, PAGE_BACKGROUND_KEY);
      }).Start();
    }

    // Spotify can restore the track before the songchange relay is attached and never send one for
    // it, which leaves a page opened at boot on the placeholder cover with no lyrics.
    if (!Spicetify.Player.data?.item?.uri) {
      Whentil.When(
        () => songChangeSeen || Spicetify.Player.data?.item?.uri,
        () => {
          if (songChangeSeen) return;
          playbackLogger.debug("Song change pipeline (boot catch-up)");
          Global.Event.evoke("playback:songchange", { data: Spicetify.Player.data });
        },
        1,
        30_000
      );
    }

    await PrefetchArtistImage();

    window.addEventListener("online", () => {
      $lastFetchedUri.set(null);

      fetchLyrics(Spicetify.Player.data?.item?.uri).then(ApplyLyrics);
    });

    new IntervalManager(ScrollingIntervalTime, () => {
      if (ScrollSimplebar) {
        ScrollToActiveLine(ScrollSimplebar);
      }
    }).Start();

    interface Location {
      pathname: string;
      [key: string]: any;
    }

    let lastLocation: Location | null = null;

    async function loadPage(location: Location) {
      appLogger.debug("Handling route change", location.pathname);
      // Recorded before any await: a later navigation must see this one as its
      // previous location, not whatever was current when this call started.
      const previous = lastLocation;
      lastLocation = location;
      if (location.pathname === "/SpicyLyrics") {
        PageView.Open();
        if (button) button.Button.active = true;
      } else if (previous?.pathname === "/SpicyLyrics") {
        if (button) button.Button.active = false;
        await PageView.Destroy();
      }
    }

    Global.Event.listen("platform:history", loadPage);

    if (Spicetify.Platform.History.location.pathname === "/SpicyLyrics") {
      Global.Event.listen("pagecontainer:available", () => {
        loadPage(Spicetify.Platform.History.location);
        if (!button) return;
        button.Button.active = true;
      });
    }

    if (button) {
      button.Button.tippy.setContent("Spicy Lyrics Plus");
    }

    /*
    // This probably won't be added

    let wasPageViewTippyShown = false;
    button.Button.tippy.setProps({
      ...Spicetify.TippyProps,
      content: "Spicy Lyrics Plus",
      allowHTML: true,
      onShow(instance: any) {
        // Spotify's Code
        instance.popper.firstChild.classList.add("main-contextMenu-tippyEnter");
      },
      onMount(instance: any) {
          // Spotify's Code
          requestAnimationFrame(() => {
            instance.popper.firstChild.classList.remove("main-contextMenu-tippyEnter");
            instance.popper.firstChild.classList.add("main-contextMenu-tippyEnterActive");
          });

          const TippyElement = instance.popper;

          //TippyElement.style.removeProperty("pointer-events");

          const TippyElementContent = TippyElement.querySelector(".main-contextMenu-tippy");


          if (!PageView.IsTippyCapable) {
            TippyElementContent.style.width = "";
            TippyElementContent.style.height = "";
            TippyElementContent.style.maxWidth = "";
            TippyElementContent.style.maxHeight = "";

            TippyElement.style.setProperty("--section-border-radius", "");
            TippyElement.style.borderRadius = "";
            TippyElementContent.style.borderRadius = "";

            TippyElementContent.innerHTML = ""
            instance.setContent("Spicy Lyrics Plus");

            return;
          };

          TippyElementContent.innerHTML = "";
          TippyElementContent.style.width = "470px";
          TippyElementContent.style.height = "540px";
          TippyElementContent.style.maxWidth = "none";
          TippyElementContent.style.maxHeight = "none";

          TippyElement.style.setProperty("--section-border-radius", "8px");
          TippyElement.style.borderRadius = "var(--section-border-radius, 8px)";
          TippyElementContent.style.borderRadius = "var(--section-border-radius, 8px)";

          if (!wasPageViewTippyShown) {
            PageView.Destroy();
            instance.unmount();
            wasPageViewTippyShown = true;
            setTimeout(() => instance.show(), 75);
            return;
          }

          PageView.Open(TippyElementContent, true);
      },
      onHide(instance: any) {
          if (PageView.IsTippyCapable) {
            PageView.Destroy();
          };
          // Spotify's Code
          requestAnimationFrame(() => {
              instance.popper.firstChild.classList.remove("main-contextMenu-tippyEnterActive");
              instance.unmount();
          });
      },
    }); */

    {
      type LoopType = "context" | "track" | "none";
      let lastLoopType: LoopType | null = null;
      // These interval managers are intentionally not stored in variables that are used elsewhere
      // They are self-running background processes that continue to run throughout the app lifecycle
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      new IntervalManager(Infinity, () => {
        const LoopState = Spicetify.Player.getRepeat();
        const LoopType: LoopType = LoopState === 1 ? "context" : LoopState === 2 ? "track" : "none";
        SpotifyPlayer.LoopType = LoopType;
        if (lastLoopType !== LoopType) {
          Global.Event.evoke("playback:loop", LoopType);
        }
        lastLoopType = LoopType;
      }).Start();
    }

    {
      type ShuffleType = "smart" | "normal" | "none";
      let lastShuffleType: ShuffleType | null = null;
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      new IntervalManager(Infinity, () => {
        const ShuffleType: ShuffleType = (Spicetify.Player as any).origin._state.smartShuffle
          ? "smart"
          : (Spicetify.Player as any).origin._state.shuffle
            ? "normal"
            : "none";
        SpotifyPlayer.ShuffleType = ShuffleType;
        if (lastShuffleType !== ShuffleType) {
          Global.Event.evoke("playback:shuffle", ShuffleType);
        }
        lastShuffleType = ShuffleType;
      }).Start();
    }

    {
      // Volume changes from anywhere (Spotify's own slider, media keys, another
      // device, our own setVolume) arrive on this native emitter, so there's nothing
      // to poll. `_events` is an undocumented internal — if Spotify ever drops it the
      // guard degrades us to "the volume slider doesn't auto-update" rather than
      // throwing during startup.
      Whentil.When(
        () => Spicetify.Platform?.PlaybackAPI,
        () => {
          try {
            Spicetify.Platform.PlaybackAPI?._events?.addListener?.(
              "volume",
              (e: { data?: { volume?: number } }) => {
                const volume = e?.data?.volume;
                if (typeof volume !== "number") return;
                Global.Event.evoke("playback:volume", volume);
              }
            );
          } catch (err) {
            playbackLogger.error("Couldn't listen for volume changes", err);
          }
        }
      );
    }

    {
      let lastPosition = 0;
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      new IntervalManager(0.5, () => {
        const pos = SpotifyPlayer.GetPosition();
        if (pos !== lastPosition) {
          Global.Event.evoke("playback:position", pos);
        }
        lastPosition = pos;
      }).Start();
    }

    /* {
      let lastPosition = 0;
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      new IntervalManager(Infinity, () => {
        const pos = SpotifyPlayer.GetPosition();
        if (pos !== lastPosition) {
          Global.Event.evoke("playback:position_smooth", pos);
        }
        lastPosition = pos;
      }).Start();
    } */

    {
      let lastTimeout: any;
      Global.Event.listen("lyrics:apply", () => {
        if (lastTimeout !== undefined) {
          clearTimeout(lastTimeout);
          lastTimeout = undefined;
        }
        lastTimeout = setTimeout(() => {
          // Safety net: whatever is on screen belongs to `$currentLyricsData`.
          // If that payload (or "no lyrics" sentinel) is for a different track
          // than the one playing, the pipeline was raced — re-fetch so the
          // playing track gets its own lyrics instead of the previous track's.
          const currentSongLyrics = $currentLyricsData.get();
          const refetchUri = SpotifyPlayer.GetUri();
          if (!currentSongLyrics || !refetchUri) return;

          let appliedUri: string | null = null;
          if (currentSongLyrics.startsWith("NO_LYRICS:")) {
            appliedUri = currentSongLyrics.slice("NO_LYRICS:".length);
          } else {
            try {
              appliedUri = JSON.parse(currentSongLyrics)?.uri ?? null;
            } catch {
              appliedUri = null;
            }
          }

          if (appliedUri !== refetchUri) {
            fetchLyrics(refetchUri).then(ApplyLyrics);
          }
        }, getRemoteConfig().lyricsFetch.safetyNetRefetchDelayMs);
      });
    }

    SpotifyPlayer.IsPlaying = IsPlaying();

    // Events
    {
      Spicetify.Player.addEventListener("onplaypause", (e) => {
        SpotifyPlayer.IsPlaying = !e?.data?.isPaused;
        Global.Event.evoke("playback:playpause", e);
      });
      Spicetify.Player.addEventListener("onprogress", (e) =>
        Global.Event.evoke("playback:progress", e)
      );
      Spicetify.Player.addEventListener("songchange", (e) =>
        Global.Event.evoke("playback:songchange", e)
      );

      Whentil.When(GetPageRoot, () => {
        Global.Event.evoke("pagecontainer:available", GetPageRoot());
      });

      Spicetify.Platform.History.listen((e: Location) => {
        Global.Event.evoke("platform:history", e);
      });
      Spicetify.Platform.History.listen(Session.RecordNavigation);
      Session.RecordNavigation(Spicetify.Platform.History.location);

    }
  };

  Whentil.When(
    () => SpotifyPlayer.GetContentType(),
    () => syncLyricsButtonRegistration()
  );

  initNPVLyrics();

  Hometinue();

  runThemeMatcher();

  setTimeout(() => {
    Spicetify.Keyboard.registerImportantShortcut(Spicetify.Keyboard.KEYS.ESCAPE, async () => {
      if (IsPIP) return;
      if (Fullscreen.CinemaViewOpen && (await Fullscreen.Close())) {
        Session.GoBackFrom("/SpicyLyrics");
      }
    });

    Spicetify.Keyboard.registerImportantShortcut(Spicetify.Keyboard.KEYS.F11, async () => {
      if (IsPIP) return;
      if (Fullscreen.IsOpen) {
        if (!Fullscreen.CinemaViewOpen) {
          Fullscreen.CinemaViewOpen = true;
          await ExitFullscreenElement();
          PageView.AppendViewControls(true);
        } else {
          Fullscreen.CinemaViewOpen = false;
          await EnterSpicyLyricsFullscreen();
          PageView.AppendViewControls(true);
        }
      }
    });
  }, 3000);

  document.addEventListener("fullscreenchange", async () => {
    if (!document.fullscreenElement && Fullscreen.IsOpen && !Fullscreen.CinemaViewOpen) {
      Fullscreen.CinemaViewOpen = true;
      await ExitFullscreenElement();
      PageView.AppendViewControls(true);
    }
  });



  registerSettingsMenu(Icons.LyricsPage);
}
