# Known interface localization issues / 已知界面本地化问题

In Plus 0.5.0, the Settings search field still shows the English placeholder `Search settings` in Simplified Chinese and Traditional Chinese. The accessible label is localized as `搜索所有设置` and `搜尋所有設定`, respectively. `SearchBar` receives no placeholder from the settings panel and falls back to its English default. [Settings panel](../engine/src/components/ReactComponents/SettingsPanel/index.tsx#L305) · [Search field](../engine/src/components/ReactComponents/SettingsPanel/components.tsx#L745)

Plus 0.5.0 的设置搜索框在简体中文和繁体中文界面均显示英文占位提示 `Search settings`。辅助功能标签已本地化，分别为「搜索所有设置」和「搜尋所有設定」。本次仅记录该问题。
