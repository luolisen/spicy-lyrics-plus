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
  <p><a href="#安裝">安裝</a> · <a href="docs/RELEASE.md#download">下載</a> · <a href="#歌詞體驗">歌詞體驗</a> · <a href="#日常操作">日常操作</a> · <a href="docs/INSTALL.zh-CN.md">使用文件（簡體中文）</a></p>
</div>

**Spicy Lyrics Plus 為 Spotify 桌面版提供更完整的歌詞體驗。** 開啟動態歌詞頁面、切換劇院或全螢幕模式，有逐字時間軸時就能跟著唱。Plus 增加歌詞來源，提供十種介面語言，並可手動修正缺少、配對錯誤或不同步的歌詞。

Plus 是獨立的非官方 Spicetify 擴充功能，與 [Spicy Lyrics](https://github.com/Spikerko/spicy-lyrics/tree/6.5.10) 搭配使用。Spicy Lyrics 負責歌詞呈現、背景與動畫。Plus 將補全結果送進同一個歌詞介面，保留既有視覺設定。

## 歌詞體驗

| 你可以做什麼 | 使用方式 |
| --- | --- |
| **跟著歌曲逐字唱** | 有逐字時間軸時，Spicy Lyrics 會按字詞或音節高亮。逐行歌詞隨播放推進，純文字歌詞則以靜態方式呈現。符合格式的 TTML 也可包含和聲、對唱與羅馬拼音。 |
| **依喜好布置歌詞頁** | 選擇一般歌詞頁面、劇院、全螢幕或緊湊模式。Spicy Lyrics 提供 Spring 和 Bloom 算繪器、動態背景，以及版面配置、字型和播放設定。[原版展示與指南](https://github.com/Spikerko/spicy-lyrics/tree/6.5.10) |
| **邊看歌詞邊控制播放** | Spicy Lyrics 提供播放控制、佇列與下一首預覽。啟用「分組檢視控制項」後，Plus 將封面愛心移到設定齒輪旁，並與 Spotify「已按讚歌曲」同步。 |
| **使用熟悉的介面語言** | Plus 可翻譯自己的控制介面，以及已涵蓋的 Spicy Lyrics 設定、按鈕提示與歌詞管理器。可使用英文或目前語言搜尋設定。預設跟隨 Spotify 語言，也可即時切換。歌詞、歌名和藝人保留來源文字。 |
| **使用自備歌詞** | 在原版「歌詞管理器」暫時匯入 TTML，或將檔案存入本機歌詞庫。手動匯入或指定的歌詞，優先於 Plus 自動配對。 |

介面支援英語、簡體中文、繁體中文、日語、韓語、俄語、西班牙語、德語、法語和巴西葡萄牙語。

## 如何選擇歌詞

Spicy Lyrics 可載入本機匯入、社群製作的 TTML 和原版支援的歌詞服務。Plus 按所選策略處理結果，搜尋替代歌詞時核對錄音版本、藝人與曲長，優先採用可靠的時間軸。信心較低的結果可在診斷中手動確認。

| 策略 | Plus 何時搜尋替代歌詞 |
| --- | --- |
| **品質優先**（預設） | 補全缺少的歌詞，也可把正確配對的純文字升級為逐行或逐字，或將逐行升級為逐字。 |
| **原版優先** | Spicy Lyrics 明確回報沒有歌詞時，才搜尋第三方來源。 |
| **第三方優先** | 按設定的來源順序挑選通過驗證的候選結果，並保護手動歌詞。 |

擴充功能會直接查詢 LRCLIB。選用的本機助手提供網易雲音樂、酷狗和 QQ 音樂。[歌詞來源支援與限制](docs/PROVIDERS.md)

## 安裝

1. 使用 **Spotify 桌面版**。依 [Spicetify 安裝指南](https://spicetify.app/docs/getting-started) 完成設定，然後到 Marketplace → Extensions 安裝 **Spicy Lyrics**。播放歌曲確認可以開啟原版歌詞頁面，並啟用 Spotify Developer Mode 以供原版歌詞重新整理使用。
2. 下載並解壓縮[預發行套件](docs/RELEASE.md#download)，在該目錄執行 `./manage.sh install`。選用的本機助手需要 Node.js 22 或更新版本。只使用 LRCLIB 時執行 `./manage.sh install --extension-only`。
3. 完全關閉並重新開啟 Spotify。開啟 Spicy Lyrics 後，可在 Spotify 頭像選單中找到 Plus 功能。要顯示 Dock 愛心，請在原版設定啟用「分組檢視控制項」。

若下載的是原始碼，先執行 `npm ci && npm test && npm run build`。[安裝與回復（簡體中文）](docs/INSTALL.zh-CN.md)涵蓋升級及 Windows、Linux 手動設定。[解除安裝說明（英文）](docs/UNINSTALL.md)

## 日常操作

| 入口 | 可以做什麼 |
| --- | --- |
| **Spicy Lyrics → 設定** | 調整算繪器、背景與播放選項，選擇介面語言，使用英文或目前語言搜尋設定。 |
| **Spotify 頭像 → 歌詞診斷** | 查看來源、同步類型、分數與拒絕原因。切換策略或來源順序、重新搜尋、新增歌名或藝人別名、選擇候選結果、清除此曲的補全快取，或以毫秒校準時間軸。 |
| **Spotify 頭像 → Plus 開關** | 分別開啟或關閉歌詞補全、Dock 收藏與原版介面翻譯。 |
| **Spicy Lyrics → 歌詞管理器** | 管理本機 TTML 匯入。單首歌不同步時可用 Plus 的單曲偏移，多首歌發生相同偏移時可調整原版播放偏移。 |

診斷面板會分別顯示找不到歌詞和網路錯誤。手動選擇 DJ、混音或變速版本時，請先確認候選結果對應目前錄音，再試聽並核對時間軸。

## 相容性、資料與回報

- 實機驗證基準為 **Plus 0.4.0、macOS ARM64、Spotify 1.3.9.2055、Spicetify 2.46.7、Spicy Lyrics 6.5.10**。**0.4.1-rc.1** 通過 30 項自動化測試，候選版安裝、長時間播放、Windows、Linux 和獨立歌詞彈出視窗尚待實機驗證。[相容性](docs/COMPATIBILITY.md) · [發行說明](docs/RELEASE.md)
- 搜尋會向選用的來源傳送曲目中繼資料。選用的本機助手只監聽 `127.0.0.1:17846`，Spotify 憑證留在用戶端，補全快取存於本機。[來源審查](docs/RELEASE-AUDIT.md) · [安全說明](SECURITY.md)
- Plus 問題請回報至 [GitHub Issues](https://github.com/luolisen/spicy-lyrics-plus/issues)。如需原版算繪、介面與 TTML 格式資訊，請參閱 [Spicy Lyrics 指南](https://guides.spicylyrics.org/s/guides)。[版本紀錄](CHANGELOG.md) · [AGPL-3.0-only](LICENSE-SCOPE.md) · [第三方署名](THIRD_PARTY_NOTICES.md)
