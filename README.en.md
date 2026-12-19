# [PicoPako · VR Arcade](https://picopako.pages.dev/)

[简体中文](README.md)

Open PicoPako in the PICO Space Pro or a desktop web browser. Select a screenshot to preview a title, or Play now to open its project page. The hub supports Simplified Chinese, Traditional Chinese, English, French, Japanese, German, Spanish, and Korean.

| Published project | Play | Source and credits |
| --- | --- | --- |
| Hogwarts Roller Coaster | [Start the ride](https://picopako.pages.dev/hogwarts/) | [hogwarts](https://github.com/picopako/hogwarts#readme) |
| Bonbon Rally | [Start the race](https://picopako.pages.dev/bonbon-rally/) | [bonbon-rally](https://github.com/picopako/bonbon-rally/tree/pico-fullspace#readme) |

## Newly published adaptations

Pages entries below were verified. Previews are from a normal browser or simulated WebXR; no physical PICO headset validation.

| Project | Pages URL | Source repository | Original and credits |
| --- | --- | --- | --- |
| Mossmere | [Pages](https://picopako.pages.dev/mossmere/) | [GitHub](https://github.com/picopako/mossmere) | [Ethan Mollick](https://github.com/emollick/mossmere) |
| Open Shanshui | [Pages](https://picopako.pages.dev/open-shanshui/) | [GitHub](https://github.com/picopako/open-shanshui) | [Flowith](https://github.com/flowith-ai/OpenShanshui) |
| Sprite Stack Drive | [Pages](https://picopako.pages.dev/sprite-stack-drive/) | [GitHub](https://github.com/picopako/sprite-stack-drive) | [Daniel White](https://github.com/danielwh2/sprite-stacking) |
| Keycap Courier XR | [Pages](https://picopako.pages.dev/keycap-courier-xr/) | [GitHub](https://github.com/picopako/keycap-courier-xr) | [Kevin Ngo](https://github.com/kevintngo/keyboard-skies) |
| Stillwater Aquarium | [Pages](https://picopako.pages.dev/stillwater-aquarium/) | [GitHub](https://github.com/picopako/stillwater-aquarium) | [Candela683](https://github.com/Candela683/stillwater-aquarium) |
| Citadel Downhill · Bellows XR | [Pages](https://picopako.pages.dev/citadel-downhill/) | [GitHub](https://github.com/picopako/citadel-downhill) | [Dara Adedeji](https://github.com/SunkenInTime/citadel-downhill) |
| Peach Blossom Spring · PICO | [Pages](https://picopako.pages.dev/taohuayuan/) | [GitHub](https://github.com/picopako/taohuayuan/tree/pico-edition) | 陶淵明・桃花源記 (original text) |
| Starflight | [Pages](https://picopako.pages.dev/starflight/) | [GitHub](https://github.com/picopako/starflight) | [Imagery and software credits](https://github.com/picopako/starflight/blob/main/public/credits.txt) |
| The Hard Road to Shu | [Pages](https://picopako.pages.dev/shudaonan/) | [GitHub](https://github.com/picopako/shudaonan) | [Art, narration and music credits](https://github.com/picopako/shudaonan/blob/main/public/credits.txt) |

Cloudflare Pages hosts the hub and the pinned builds in `projects.lock`. The headset hero is AI-generated concept art inspired by the [PICO product page](https://www.picoxr.com/cn/products/pico-space-pro). This is an independent community project.

Development and headset testing: [PICO Space Pro gesture and gaze input acceptance](docs/pico-input.md#english).

## Local deployment

Use Node.js 24. Run `./build-pages.sh "$PWD/site-preview"` with a new output directory to preview the full site. Update the relevant commit in `projects.lock` for a new game release. Set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in your shell and run `./deploy-pages.sh` to upload directly from this computer. Keep credentials outside the repository.

The manual **Publish GitHub Pages backup** workflow on main publishes the [backup site](https://picopako.github.io/).
