# Known interface localization issues / 已知界面本地化问题

In the released Plus 0.5.1 build, the Settings search field still shows the English placeholder `Search settings` in Simplified Chinese and Traditional Chinese. The accessible label is localized as `搜索所有设置` and `搜尋所有設定`, respectively. `SearchBar` receives no placeholder from the settings panel and falls back to its English default. [Settings panel](../engine/src/components/ReactComponents/SettingsPanel/index.tsx#L305) · [Search field](../engine/src/components/ReactComponents/SettingsPanel/components.tsx#L745)

在 Plus 0.5.1 中实机确认，设置搜索框在简体中文和繁体中文界面均显示英文占位提示 `Search settings`。辅助功能标签已本地化，分别为「搜索所有设置」和「搜尋所有設定」。简体中文的 Advanced 分类已显示为「高级」，繁体中文仍显示为「先進的」。

The **Advanced** tab displays 「高级」 in Simplified Chinese and 「先進的」 in Traditional Chinese in v0.5.1.
