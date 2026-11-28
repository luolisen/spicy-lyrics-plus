import { tr } from "../../plus/i18n.ts";
import React from "react";
import { NoticeLink, showNotice } from "./NoticeDialog.tsx";

const DISCORD_URL = "https://discord.com/invite/uqgXU5wh8j";

export const releaseNotesUrl = (version: string) =>
  `https://github.com/luolisen/spicy-lyrics-plus/releases/tag/v${encodeURIComponent(version)}`;

export function showUpdatedDialog(fromVersion: string, toVersion: string) {
  showNotice({
    title: `Updated to ${toVersion}`,
    content: [
      <p className="sl-notice-text">
        {tr("You were on")} <span className="sl-notice-version">{fromVersion}</span>{tr(". The release notes list everything that changed.")}
      </p>,
      <p className="sl-notice-text sl-notice-text--quiet">
        {tr("Something broke after the update? Tell us on")} <NoticeLink href={DISCORD_URL}>Discord</NoticeLink>.
      </p>,
    ],
    primary: {
      label: "Read release notes",
      onClick: () => window.open(releaseNotesUrl(toVersion), "_blank"),
    },
    secondaryLabel: "Close",
  });
}
