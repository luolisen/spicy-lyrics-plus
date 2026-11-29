<div align="center">
  <img src="assets/brand/plus-256.png" width="100" height="100" alt="Spicy Lyrics Plus 聲波圖示">
  <h1>Spicy Lyrics Plus</h1>
  <p><a href="README.md" hreflang="en" lang="en">English</a> · <a href="README.zh-CN.md" hreflang="zh-CN" lang="zh-CN">简体中文</a> · <strong lang="zh-TW">繁體中文</strong></p>
  <p>更多歌詞，更多語言，更沉浸的音樂體驗。</p>
  <p>
    <a href="CHANGELOG.md"><img alt="版本 0.5.1" src="https://img.shields.io/badge/Version-0.5.1-835bd4?style=flat-square&amp;labelColor=29233b"></a>
    <a href="docs/COMPATIBILITY.md"><img alt="算繪器基準 6.5.10" src="https://img.shields.io/badge/Spicy%20Lyrics-6.5.10-835bd4?style=flat-square&amp;labelColor=29233b"></a>
    <a href="LICENSE-SCOPE.md"><img alt="AGPL-3.0-only" src="https://img.shields.io/badge/License-AGPL--3.0--only-835bd4?style=flat-square&amp;labelColor=29233b"></a>
  </p>
  <p><a href="#安裝">安裝</a> · <a href="docs/RELEASE.md#download">下載</a> · <a href="#歌詞體驗">歌詞體驗</a> · <a href="#日常操作">日常操作</a> · <a href="docs/INSTALL.zh-TW.md">使用文件</a></p>
</div>

**Spicy Lyrics Plus 是 Spotify 桌面版的獨立歌詞擴充功能。** 逐字跟唱，以專輯封面產生動態背景，自動比對多來源歌詞，並可切換十種介面語言。

<p align="center"><img src="assets/media/party-monster-playback-zh-TW.webp" width="860" alt="繁體中文介面中 Party Monster 的 Bloom 全螢幕逐字歌詞"></p>
<p align="center"><a href="https://open.spotify.com/track/6g47PHDHAHicbjbBlPQSAJ">Party Monster — The Weeknd</a> · Apple Music 逐字歌詞</p>

<p align="center"><img src="assets/media/bi-shang-guan-playback-zh-TW.webp" width="860" alt="繁體中文介面中《壁上观 - DJ亚明版》的 Bloom 全螢幕逐字歌詞"></p>
<p align="center"><a href="https://open.spotify.com/track/6jVMjyKSofa7zZX9tmAvaW">壁上观 - DJ亚明版 — 邓寓君（等什么君）</a> · QQ 音樂逐字歌詞</p>

## 歌詞體驗

| 你可以做什麼 | 使用方式 |
| --- | --- |
| **跟著歌曲逐字唱** | 有逐字時間軸時，內建算繪器會按字詞或音節高亮。逐行歌詞隨播放推進，純文字歌詞則以靜態方式呈現。符合格式的 TTML 也可包含和聲、對唱與羅馬拼音。 |
| **依喜好布置歌詞頁** | 選擇一般歌詞頁面、劇院、全螢幕或緊湊模式。Plus 內建 Spring 和 Bloom 算繪器、動態背景，以及版面配置、字型和播放設定。[原版展示與指南](https://github.com/Spikerko/spicy-lyrics/tree/6.5.10) |
| **邊看歌詞邊控制播放** | 在歌詞介面播放、暫停、切歌或查看播放佇列。 |
| **使用熟悉的介面語言** | Plus 的設定、按鈕提示、歌詞管理器和診斷支援多種語言。可使用英文或目前語言搜尋設定。預設跟隨 Spotify 語言，也可即時切換。歌詞、歌名和藝人保留來源文字。 |
| **使用自備歌詞** | 在原版「歌詞管理器」暫時匯入 TTML，或將檔案存入本機歌詞庫。手動匯入或指定的歌詞，優先於 Plus 自動配對。 |

介面支援英語、簡體中文、繁體中文、日語、韓語、俄語、西班牙語、德語、法語和巴西葡萄牙語。

<p align="center"><img src="assets/media/settings-zh-TW.png" width="860" alt="Plus 繁體中文設定介面"></p>

## 如何選擇歌詞

Plus 預設使用品質優先策略，自動查詢所有可用來源。TTML 匯入和手動選擇優先。搜尋線上歌詞時核對錄音版本、藝人與曲長。

| 策略 | Plus 何時搜尋替代歌詞 |
| --- | --- |
| **品質優先**（預設） | 先顯示首個可靠結果，其他來源回應後再擇優。逐字優先於逐行和純文字，同等同步等級優先採用依 Spotify 曲目 ID 精確配對的結果。 |
| **上游優先** | 先查已啟用的 Spicy Lyrics 上游服務，再嘗試 LRCLIB 和已啟用的助手來源。 |
| **第三方優先** | 按設定的來源順序挑選通過驗證的候選結果，並保護手動歌詞。 |

擴充功能會直接查詢 LRCLIB，Spicy Lyrics 上游沿用[原版 6.5.10 查詞流程](docs/LYRICS-PIPELINE.md)。[本機助手](docs/HELPER.md)執行後會自動加入網易雲音樂、酷狗和 QQ 音樂。[歌詞來源支援與限制](docs/PROVIDERS.md)

## 安裝

為 Spotify 桌面版[安裝 Spicetify](https://spicetify.app/docs/getting-started)，接著擇一安裝方式。

- **Marketplace** — 開啟 Marketplace 的 **Extensions**，搜尋 **Spicy Lyrics Plus**，按下 **Install** 後選擇立即重新載入。
- **[Windows PowerShell](docs/INSTALL.zh-TW.md#windows-powershell)**
- **[macOS 終端機](docs/INSTALL.zh-TW.md#macos-terminal)**
- **[Linux 終端機](docs/INSTALL.zh-TW.md#linux-terminal)**
- **[手動安裝](docs/INSTALL.zh-TW.md#manual)**
- **[選用歌詞助手](docs/INSTALL.zh-TW.md#helper)**

從舊版移轉時，請先透過原安裝管道停用原版 Spicy Lyrics 和 0.4.x 伴生擴充功能。[移轉與還原](docs/MIGRATION-0.5.0.md) · [解除安裝](docs/UNINSTALL.md)

首次開啟 Plus 歌詞頁面時，請閱讀 Spicy Lyrics 上游服務的資料傳輸說明。選擇「同意並啟用」後，上游立即參與查詞。LRCLIB 隨時可用，Plus 會自動連線至執行中的歌詞助手。

## 日常操作

| 入口 | 可以做什麼 |
| --- | --- |
| **Spicy Lyrics Plus → 設定** | 調整算繪器、背景與播放選項，選擇介面語言，使用英文或目前語言搜尋設定。 |
| **Plus 設定 → 歌詞診斷與修正** | 查看來源、同步類型、分數與拒絕原因。切換策略或來源順序、重新搜尋、新增歌名或藝人別名、選擇候選結果、清除此曲的補全快取，或以毫秒校準時間軸。 |
| **Plus 設定 → 歌詞診斷與修正** | 分別開啟或關閉線上歌詞、上游服務與本機助手，即時生效。 |
| **Spicy Lyrics Plus → 歌詞管理器** | 管理本機 TTML 匯入。單首歌不同步時可用 Plus 的單曲偏移，多首歌發生相同偏移時可調整原版播放偏移。 |

診斷面板會分別顯示找不到歌詞和網路錯誤。手動選擇 DJ、混音或變速版本時，請先確認候選結果對應目前錄音，再試聽並核對時間軸。

## 相容性、資料與回報

本專案是基於 [Spicy Lyrics 6.5.10](https://github.com/Spikerko/spicy-lyrics/tree/6.5.10) 的非官方獨立衍生版本，內建 Spring 和 Bloom 算繪器。

- 已在 **macOS ARM64** 驗證 Spotify **1.3.9.2055** 和 Spicetify **2.46.7**。Windows、Linux 與 Intel macOS 提供安裝步驟，待桌面實測。請參閱[測試報告](docs/STANDALONE-TESTS.md)、[相容性](docs/COMPATIBILITY.md)與[移轉及回復](docs/MIGRATION-0.5.0.md)。
- 啟用上游後，Plus 會將目前的 Spotify 存取權杖與曲目 ID 傳送至 `https://api.spicylyrics.org/query`，執行原版查詢。LRCLIB 與選用的本機助手會收到曲目資料。歌詞快取與設定存放於本機。[來源審查](docs/RELEASE-AUDIT.md) · [安全說明](SECURITY.md)
- Plus 問題請回報至 [GitHub Issues](https://github.com/luolisen/spicy-lyrics-plus/issues)。如需原版算繪、介面與 TTML 格式資訊，請參閱 [Spicy Lyrics 指南](https://guides.spicylyrics.org/s/guides)。[版本紀錄](CHANGELOG.md) · [AGPL-3.0-only](LICENSE-SCOPE.md) · [第三方署名](THIRD_PARTY_NOTICES.md)
