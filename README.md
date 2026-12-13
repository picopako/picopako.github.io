# [PicoPako · 全空间游戏厅](https://picopako.github.io/)

[English](README.en.md)

在 PICO Space Pro 或电脑浏览器里打开主页，点击截图可以预览游戏，点击「开始游戏」进入对应项目。

主页默认跟随浏览器的语言偏好，支持简体中文、繁体中文、英语、法语、日语、德语、西班牙语和韩语。没有匹配的语言时显示英语。右上角的语言菜单可以保存偏好或恢复跟随系统。此设置仅影响主页。

| 游戏 | 试玩 | 源码与原作致谢 |
| --- | --- | --- |
| 霍格沃茨魔法过山车 | [坐上列车](https://picopako.github.io/hogwarts/) | [hogwarts](https://github.com/picopako/hogwarts#readme) |
| 糖果拉力赛 | [参加比赛](https://picopako.github.io/bonbon-rally/) | [bonbon-rally](https://github.com/picopako/bonbon-rally/tree/pico-fullspace#readme) |

下方新适配的预览来自真实桌面浏览器，不是头显截图。首页头显为 AI 生成的概念图，外观参考 [PICO Space Pro 产品页](https://www.picoxr.com/cn/products/pico-space-pro)。本项目由玩家维护。

页面不需要构建，在仓库目录运行 `python3 -m http.server` 即可预览。GitHub Pages 从 `main` 分支根目录发布。新增游戏时，在 `index.html` 添加游戏卡片和操作说明，将截图放入 `assets/`，并在 `i18n.js` 中补齐各语言的文案与截图说明。

## 已发布的新适配

以下是已核对 Pages 入口的新适配。预览为普通浏览器或模拟 WebXR 截图，PICO 真机未验收。

| 游戏 | 试玩地址 | 源码地址 | 致谢与原作 |
| --- | --- | --- | --- |
| 苔泽镇 · Mossmere | [Pages](https://picopako.github.io/mossmere/) | [GitHub](https://github.com/picopako/mossmere) | [Ethan Mollick](https://github.com/emollick/mossmere) |
| Open 山水 | [Pages](https://picopako.github.io/open-shanshui/) | [GitHub](https://github.com/picopako/open-shanshui) | [Flowith](https://github.com/flowith-ai/OpenShanshui) |
| 像素叠层驾驶 | [Pages](https://picopako.github.io/sprite-stack-drive/) | [GitHub](https://github.com/picopako/sprite-stack-drive) | [Daniel White](https://github.com/danielwh2/sprite-stacking) |
| 键帽信使 XR | [Pages](https://picopako.github.io/keycap-courier-xr/) | [GitHub](https://github.com/picopako/keycap-courier-xr) | [Kevin Ngo](https://github.com/kevintngo/keyboard-skies) |
| 静水鱼缸 | [Pages](https://picopako.github.io/stillwater-aquarium/) | [GitHub](https://github.com/picopako/stillwater-aquarium) | [Candela683](https://github.com/Candela683/stillwater-aquarium) |
| 城堡速降 · Bellows XR | [Pages](https://picopako.github.io/citadel-downhill/) | [GitHub](https://github.com/picopako/citadel-downhill) | [Dara Adedeji](https://github.com/SunkenInTime/citadel-downhill) |
| 桃花源记 · PICO 版 | [Pages](https://picopako.github.io/taohuayuan/) | [GitHub](https://github.com/picopako/taohuayuan/tree/pico-edition) | 陶渊明原文，李立宏朗读，[宝玉原作](https://github.com/JimLiu/taohuayuan) |

开发与真机测试：[PICO Space Pro 手势与注视输入验收](docs/pico-input.md)。
