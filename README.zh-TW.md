<div align="center">
  <img src="assets/brand/plus-256.png" width="100" height="100" alt="Spicy Lyrics Plus 聲波圖示">
  <h1>Spicy Lyrics Plus</h1>
  <p><a href="README.md" hreflang="en" lang="en">English</a> · <a href="README.zh-CN.md" hreflang="zh-CN" lang="zh-CN">简体中文</a> · <strong lang="zh-TW">繁體中文</strong></p>
  <p>更多歌詞，更多語言，延續原版體驗。</p>
  <p>
    <a href="CHANGELOG.md"><img alt="版本 0.4.1-rc.1" src="https://img.shields.io/badge/Version-0.4.1--rc.1-835bd4?style=flat-square&amp;labelColor=29233b"></a>
    <a href="docs/COMPATIBILITY.md"><img alt="已驗證 Spicy Lyrics 6.5.10" src="https://img.shields.io/badge/Spicy%20Lyrics-6.5.10-835bd4?style=flat-square&amp;labelColor=29233b"></a>
    <a href="docs/STABILITY.zh-CN.md"><img alt="預發行" src="https://img.shields.io/badge/Status-prerelease-835bd4?style=flat-square&amp;labelColor=29233b"></a>
  </p>
  <p><a href="#安裝">安裝</a> · <a href="docs/RELEASE.md#download">下載</a> · <a href="#功能">功能</a> · <a href="docs/INSTALL.zh-CN.md">使用文件（簡體中文）</a></p>
</div>

面向 Spotify 桌面用戶端的非官方伴生擴充功能，透過 Spicetify 與 Spicy Lyrics 一起安裝。本專案有獨立的版本與發行流程，歌詞呈現、視覺效果與原版設定仍由 Spicy Lyrics 負責。本專案獨立維護，與 Spicy Lyrics、Spicetify 和 Spotify 無隸屬關係。

## 功能

- **歌詞補全**會核對錄音版本、合作藝人與曲長。品質優先允許純文字升級為逐行或逐字，也能將逐行升級為逐字。另有原版優先與第三方來源排序。手動指定的結果一律優先。
- **歌詞診斷**顯示來源、同步類型、配對分數與拒絕原因。可重新搜尋、選取候選、校準單首歌曲的時間軸，以及清除自動快取。
- **介面多語化**涵蓋 Plus 和經驗證的 Spicy Lyrics 原版介面，共 10 種語言。兩個設定入口共用語言偏好，預設跟隨 Spotify。原版設定可用英文或目前語言搜尋。關閉「原版介面翻譯」即可恢復英文。歌詞、時間軸與音樂中繼資料保留來源內容。
- **Dock 收藏按鈕**將愛心移到設定齒輪旁，並與原生的「已按讚歌曲」同步。歌詞補全和 Dock 功能可以分別開關。

## 安裝

已實機驗證 **macOS ARM64、Spotify 1.3.9.2055、Spicetify 2.46.7、Spicy Lyrics 6.5.10**。Windows 與 Linux 有手動安裝說明，尚待實機驗證。更新上游版本前可參閱[相容性說明](docs/COMPATIBILITY.md)。

1. 確認 Spotify、Spicetify 與原版 Spicy Lyrics 正常運作。歌詞重新整理需要 Developer Mode。
2. 解壓縮[預發行套件](docs/RELEASE.md#download)，執行 `./manage.sh install`。選用的本機助手需要 Node.js 22 或更新版本。`./manage.sh install --extension-only` 僅使用 LRCLIB。
3. 完全關閉並重新開啟 Spotify。頭像選單提供診斷與各項獨立開關，原版 Spicy Lyrics 設定也可以切換語言。

從原始碼安裝時，先執行 `npm ci && npm test && npm run build`。更新、手動安裝、移除和還原請參閱[安裝指南（簡體中文）](docs/INSTALL.zh-CN.md)。有安裝程式保留的備份時，可以用 `./manage.sh restore-phase3` 還原至 0.3.0。

## 歌詞來源與本機資料

用戶端直接查詢 LRCLIB。選用的本機助手只監聽 `127.0.0.1:17846`，向網易雲音樂、酷狗和 QQ 音樂傳送查詞所需的曲目中繼資料。Spotify 帳號憑證留在用戶端，歌詞快取儲存在本機。[歌詞來源說明](docs/PROVIDERS.md) · [發行審閱](docs/RELEASE-AUDIT.md) · [安全說明](SECURITY.md)

## 發行狀態

首個公開預發行版本通過 30 項自動化測試。0.4.1-rc.1 的桌面安裝和長時間播放尚待實機驗證。請參閱[發行說明](docs/RELEASE.md)與[已驗證的 0.4.0 環境](docs/COMPATIBILITY.md)。[版本紀錄](CHANGELOG.md) · [軟體授權](LICENSE-SCOPE.md) · [第三方署名](THIRD_PARTY_NOTICES.md)
