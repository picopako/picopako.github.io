# [PicoPako · 全空间游戏厅](https://picopako.pages.dev/)

[English](README.en.md)

在 PICO Space Pro 或电脑浏览器里打开主页，点击截图可以预览游戏，点击「开始游戏」进入对应项目。

主页默认跟随浏览器的语言偏好，支持简体中文、繁体中文、英语、法语、日语、德语、西班牙语和韩语。没有匹配的语言时显示英语。右上角的语言菜单可以保存偏好或恢复跟随系统。此设置仅影响主页。

| 游戏 | 试玩 | 源码与原作致谢 |
| --- | --- | --- |
| 霍格沃茨魔法过山车 | [坐上列车](https://picopako.pages.dev/hogwarts/) | [hogwarts](https://github.com/picopako/hogwarts#readme) |
| 糖果拉力赛 | [参加比赛](https://picopako.pages.dev/bonbon-rally/) | [bonbon-rally](https://github.com/picopako/bonbon-rally/tree/pico-fullspace#readme) |

下方新适配的预览来自真实桌面浏览器，不是头显截图。首页头显为 AI 生成的概念图，外观参考 [PICO Space Pro 产品页](https://www.picoxr.com/cn/products/pico-space-pro)。本项目由玩家维护。

完整站点的构建与发布方式见下文。新增游戏时，在 `index.html` 添加游戏卡片和操作说明，将截图放入 `assets/`，并在 `i18n.js` 中补齐各语言的文案与截图说明。

## 已发布的新适配

以下是已核对 Pages 入口的新适配。预览为普通浏览器或模拟 WebXR 截图，PICO 真机未验收。

| 游戏 | 试玩地址 | 源码地址 | 致谢与原作 |
| --- | --- | --- | --- |
| 苔泽镇 · Mossmere | [Pages](https://picopako.pages.dev/mossmere/) | [GitHub](https://github.com/picopako/mossmere) | [Ethan Mollick](https://github.com/emollick/mossmere) |
| Open 山水 | [Pages](https://picopako.pages.dev/open-shanshui/) | [GitHub](https://github.com/picopako/open-shanshui) | [Flowith](https://github.com/flowith-ai/OpenShanshui) |
| 像素叠层驾驶 | [Pages](https://picopako.pages.dev/sprite-stack-drive/) | [GitHub](https://github.com/picopako/sprite-stack-drive) | [Daniel White](https://github.com/danielwh2/sprite-stacking) |
| 键帽信使 XR | [Pages](https://picopako.pages.dev/keycap-courier-xr/) | [GitHub](https://github.com/picopako/keycap-courier-xr) | [Kevin Ngo](https://github.com/kevintngo/keyboard-skies) |
| 静水鱼缸 | [Pages](https://picopako.pages.dev/stillwater-aquarium/) | [GitHub](https://github.com/picopako/stillwater-aquarium) | [Candela683](https://github.com/Candela683/stillwater-aquarium) |
| 城堡速降 · Bellows XR | [Pages](https://picopako.pages.dev/citadel-downhill/) | [GitHub](https://github.com/picopako/citadel-downhill) | [Dara Adedeji](https://github.com/SunkenInTime/citadel-downhill) |
| 桃花源记 · PICO 版 | [Pages](https://picopako.pages.dev/taohuayuan/) | [GitHub](https://github.com/picopako/taohuayuan/tree/pico-edition) | 陶渊明原文，李立宏朗读，[宝玉原作](https://github.com/JimLiu/taohuayuan) |
| 星海漫游 | [Pages](https://picopako.pages.dev/starflight/) | [GitHub](https://github.com/picopako/starflight) | [天文影像与软件来源](https://github.com/picopako/starflight/blob/main/public/credits.txt) |
| 蜀道难 | [Pages](https://picopako.pages.dev/shudaonan/) | [GitHub](https://github.com/picopako/shudaonan) | [美术、朗诵与配乐来源](https://github.com/picopako/shudaonan/blob/main/public/credits.txt) |

开发与真机测试：[PICO Space Pro 手势与注视输入验收](docs/pico-input.md)。

## 本机发布

日常使用 Cloudflare Pages 直接上传。修改子项目后，将 `projects.lock` 对应行的版本更新为已发布分支的完整提交 SHA。第三列是该版本的静态目录。需要 Bash、curl、tar、Git 和 Node.js 24。

- 预览整站可运行 `./build-pages.sh "$PWD/site-preview"`，然后运行 `python3 -m http.server --directory site-preview`。输出目录必须是新目录。首次下载的项目按提交缓存在用户缓存目录中。
- 发布时运行 `./deploy-pages.sh`。脚本用当前工作区的首页及锁定的项目生成临时站点，通过 Wrangler 上传到 Cloudflare Pages 的 picopako 项目。请先确认本机修改可以公开。
- 凭据从环境变量 `CLOUDFLARE_ACCOUNT_ID` 和 `CLOUDFLARE_API_TOKEN` 获取。也可在本地设置 `git config --local picopako.cloudflareHost <SSH别名>` 和 `git config --local picopako.cloudflareProfile <配置名>`，通过 SSH 读取远端 `~/.config/cloudflare/<配置名>-account.txt` 与 `<配置名>.txt`。请勿提交凭据。
- GitHub Pages 是备用站。在 Actions 选择 **Publish GitHub Pages backup**，手动运行 main 分支即可发布到 [备用地址](https://picopako.github.io/)。推送代码不会触发该工作流。

全空间优化、原版对照和真机测试见[性能说明](performance/README.md)。
