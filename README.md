# [PicoPako · 全空间游戏厅](https://picopako.github.io/)

在 PICO Space Pro 或电脑浏览器里打开主页，点击截图可以预览游戏，点击「开始游戏」进入对应项目。

主页默认跟随浏览器的语言偏好，支持简体中文、繁体中文、英语、法语、日语、德语、西班牙语和韩语。没有匹配的语言时显示英语。右上角的语言菜单可以保存偏好或恢复跟随系统。此设置仅影响主页。

| 游戏 | 试玩 | 源码与原作致谢 |
| --- | --- | --- |
| 霍格沃茨魔法过山车 | [坐上列车](https://picopako.github.io/hogwarts/) | [hogwarts](https://github.com/picopako/hogwarts#readme) |
| 糖果拉力赛 | [参加比赛](https://picopako.github.io/bonbon-rally/) | [bonbon-rally](https://github.com/picopako/bonbon-rally/tree/pico-fullspace#readme) |

游戏截图来自两个项目的实际运行画面，截取时隐藏了操作面板。首页头显为 AI 生成的概念图，外观参考 [PICO Space Pro 产品页](https://www.picoxr.com/cn/products/pico-space-pro)。本项目由玩家维护。

页面不需要构建，在仓库目录运行 `python3 -m http.server` 即可预览。GitHub Pages 从 `main` 分支根目录发布。新增游戏时，在 `index.html` 添加游戏卡片和操作说明，将截图放入 `assets/`，并在 `i18n.js` 中补齐各语言的文案与截图说明。
