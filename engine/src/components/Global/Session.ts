import { $spicyLyricsVersion } from "../../utils/stores.ts";
import Global from "./Global.ts";

interface Location {
  pathname: string;
  search?: string;
  hash?: string;
  state?: Record<string, any>;
}

type VersionParsedData =
  | {
      Text: string;
      Major: number;
      Minor: number;
      Patch: number;
    }
  | undefined;

let sessionHistory: Location[] = [];

const Session = {
  Navigate: (data: Location) => {
    Spicetify.Platform.History.push(data);
    //Session.PushToHistory(data);
  },
  GoBack: () => {
    if (sessionHistory.length > 1) {
      Spicetify.Platform.History.goBack();
    } else {
      Session.Navigate({ pathname: "/" });
    }
  },
  /**
   * GoBack, but only while still on `pathname`. For flows that await something
   * (an exit animation) before navigating: if the user already went elsewhere
   * in the meantime, going back would undo *their* navigation instead.
   */
  GoBackFrom: (pathname: string) => {
    if (Spicetify.Platform.History.location?.pathname !== pathname) return;
    Session.GoBack();
  },
  GetPreviousLocation: () => {
    if (sessionHistory.length > 1) {
      return sessionHistory[sessionHistory.length - 2];
    }
    return null;
  },
  RecordNavigation: (data: Location) => {
    Session.PushToHistory(data);
    Global.Event.evoke("session:navigation", data);
  },
  FilterOutTheSameLocation: (data: Location) => {
    const filtered = sessionHistory.filter(
      (location) =>
        location.pathname !== data.pathname &&
        location.search !== data?.search &&
        location.hash !== data?.hash
    );
    sessionHistory = filtered;
  },
  PushToHistory: (data: Location) => {
    sessionHistory.push(data);
  },
  SpicyLyrics: {
    ParseVersion: (version: string): VersionParsedData => {
      const versionMatches = version.match(/(\d+)\.(\d+)\.(\d+)/);

      if (versionMatches === null) {
        return undefined;
      }

      return {
        Text: versionMatches[0],

        Major: parseInt(versionMatches[1]),
        Minor: parseInt(versionMatches[2]),
        Patch: parseInt(versionMatches[3]),
      };
    },
    GetCurrentVersion: (): VersionParsedData => {
      return Session.SpicyLyrics.ParseVersion($spicyLyricsVersion.get());
    },
    GetLatestVersion: async (): Promise<VersionParsedData> => {
      try {
        const response = await fetch("https://api.github.com/repos/luolisen/spicy-lyrics-plus/releases/latest", {
          signal: AbortSignal.timeout(3000), credentials: "omit",
        });
        if (!response.ok) return undefined;
        const release = await response.json();
        return typeof release.tag_name === "string" ? Session.SpicyLyrics.ParseVersion(release.tag_name) : undefined;
      } catch {
        return undefined;
      }
    },
    IsOutdated: async (): Promise<boolean> => {
      const latestVersion = await Session.SpicyLyrics.GetLatestVersion();
      const currentVersion = Session.SpicyLyrics.GetCurrentVersion();
      return Session.SpicyLyrics.IsBehind(currentVersion, latestVersion);
    },
    /** Pure comparison, for callers that already hold both versions. */
    IsBehind: (currentVersion: VersionParsedData, latestVersion: VersionParsedData): boolean => {
      if (latestVersion === undefined || currentVersion === undefined) return false;

      // In order: Minor only decides once Major ties, and Patch once both do. Compared
      // one by one, 6.4.70 counted as behind 6.3.190.
      if (latestVersion.Major !== currentVersion.Major) return latestVersion.Major > currentVersion.Major;
      if (latestVersion.Minor !== currentVersion.Minor) return latestVersion.Minor > currentVersion.Minor;
      return latestVersion.Patch > currentVersion.Patch;
    },
  },
};

export default Session;
