# 全空间性能对照

构建脚本先解开 `projects.lock` 中的原版，再运行 `apply.py`。每个替换点必须唯一，升级项目时若不匹配会中止构建。优化只影响本站产物，不会改动各项目原仓库。测试脚本和对照版本不进入站点。

## 做了什么

| 项目 | 处理 |
| --- | --- |
| 桃花源记 | C++ 编译为 WASM，按动画采样计算物体包围球，按视角裁剪。写实的自动档提高单眼分辨率，缓存天空、花型和叶片，按当前视线投影天空，合并花木和静态场景绘制，错开天空和倒影更新。水墨和听雨的流畅、自动和高清档在双眼间共用可见列表、天空、静态阴影和倒影，保留每眼的水面折射、墨线与雨丝。景深和轮廓采样从 12 次降至 6 次。最高档保留逐眼反射和完整滤镜。 |
| 键帽信使 | 共享方块网格，每个方块只上传两个角和颜色；保留无实例化扩展的原始路径。启用 90 Hz、`0.78` 帧缓冲缩放与 `0.65` 边缘降采样，悬浮键盘新增红色退出键（支持 1 秒注视进度条与点按退出）及手柄震动反馈。 |
| Sprite Stack Drive | 体素每个面只存四个角，用索引保持原来的三角形和朝向，连续绘制共用程序与属性状态。HUD 纹理改用线性过滤、圆角高亮按钮与 `1.0` 秒退出停留，`0.78` 默认缩放、`0.65` 边缘降采样与手柄震动反馈。 |
| 糖果拉力赛 | 记录每个近景和远景槽位的内容，只上传变化的连续范围。新增 90 Hz 请求、`hand-tracking` 可选降级以兼容纯手柄与 PICO 4/4 Ultra、空手/手柄互斥驾驶与触觉反馈，退出注视对齐至 `1.0` 秒。 |
| Open Shanshui | 山峰高度变化时才更新矩阵，复用远近排序数据，分数相同时遵循原始顺序。启用 `0.7` 边缘降采样、UI 贴图各向异性过滤、手柄指向射线与震动反馈、摇杆自由飞行及菜单快捷键。 |
| Mossmere | 全空间期间释放平面模式的抗锯齿和模糊缓冲，返回时按窗口大小重建。调整至 `0.70` 缩放与 `0.75` 边缘降采样，补齐手柄菜单开关与确认震动反馈。 |
| Stillwater Aquarium | 复用鱼尾水波计算的临时内存，减少水草采样重复计算。启用 `0.72` 边缘降采样、退出铭牌各向异性过滤、`1.0` 秒退出停留、悬停翠绿射线高亮与触水/退出震动反馈。 |
| Citadel Downhill、Hogwarts、Mossmere、Stillwater Aquarium | 对比局部位置、旋转、缩放和父节点，跳过没有变化的矩阵合成。城堡速降同步调整至 `0.76` 缩放、`0.72` 边缘降采样、面板各向异性过滤、`1.0` 秒退出停留、独立退出键配色与手柄震动反馈。过山车同步处理压缩包和独立引擎文件。 |

键帽信使与 Sprite Stack Drive 仅在运行时支持时提高固定边缘降采样，已设置更强的保持不变。这是固定中心，未访问眼动数据。

水墨和听雨在全空间的流畅、自动和高清档为左右眼分别保留水平 22%、垂直 16% 的额外视野。每次显示都按当前头部旋转重新投影。任一眼的四角超出覆盖范围、平移超过 12 毫米、切镜、跳段或切换画质时都重新绘制。自动档连续掉帧后会降低内部渲染尺寸，稳定后逐档恢复。精细档继续逐帧绘制。

`SWEEP=1` 使用不对称双眼投影，在桃林按 90 Hz 的模拟时间左右转头，检查两眼外侧边缘并记录 24 帧提交总量。软件渲染计时包括像素读回，无法测量头显合成器额外产生的黑边。

## 复现

使用 Python 3、Node.js 24。下列目录必须尚不存在，原版目录中嵌入优化版仅供本机测试。不能将该测试目录作为发布目录。

```bash
PICOPAKO_BASELINE=1 ./build-pages.sh "$PWD/site-preview"
./build-pages.sh "$PWD/site-preview/v1"
node performance/check.mjs site-preview site-preview/v1
node performance/peach.mjs site-preview site-preview/v1
node performance/serve.mjs site-preview
```

在另一个终端运行浏览器测试。测试依赖只装在临时目录。

```bash
deps=$(mktemp -d)
npm install --prefix "$deps" --no-audit --no-fund playwright@1.61.1 iwer@2.9.2
"$deps/node_modules/.bin/playwright" install chromium
export NODE_PATH="$deps/node_modules"
node performance/visual.mjs v1
node performance/immersive.mjs v1
node performance/playback.mjs v1
node performance/playback.mjs v1 high
node performance/scenery.mjs "$deps/scene" v1 auto 25 72 84 125 209 209,180 227 235
for style in ink rain; do
  STYLE=$style SWEEP=1 WIDTH=308 node performance/scenery.mjs "$deps/turn-$style" v1 auto
  STYLE=$style node performance/immersive.mjs v1 taohuayuan
  STYLE=$style STEREO=1 WIDTH=648 node performance/scenery.mjs "$deps/$style" v1 auto 20.5 72 84 125 209 227
done
BOAT=1 node performance/scenery.mjs "$deps/hull" v1 auto 20.5,0,-90 33,0,-90 50,0,-90
```

`visual.mjs` 对照方块前后像素，并在同一场景关闭、开启花木合批，对比全部像素和提交次数。这里双视口使用同一个固定投影，单独隔离批量绘制变量。`immersive.mjs` 检查各入口能否连续执行六次模拟 XR 回调，不衡量真机帧率。

`playback.mjs` 在模拟全空间里测试旁白请求只返回整份文件、跳段后音频归零、手动暂停后重入、手势误触、双手柄指向和扳机点击、片尾重播。

`scenery.mjs` 默认截取水墨版，设置 `STYLE=rain` 或 `STYLE=real` 可测试听雨或写实版。时间后可附加转头角度，例如 `209,180` 表示在第 209 秒回头看。用 `full` 替换 `auto` 可对比原有完整光照。设置 `BOAT=1` 将测试视角移到渔船上方，第三个数值为俯仰角，`-90` 表示垂直向下检查船板。设置 `STEREO=1` 用 64 毫米瞳距模拟双眼，预热一帧，检查左右眼输出后保存左眼截图。第四个参数可指定单个镜头的画质，例如 `20.5,45,0,high`。输出依次是镜头、引擎统计的三角形数、绘制提交次数和 WebGL 错误码。预热和缓存重建的开销不一定计入采样帧，不能用这些数字估算头显帧率。

`peach.mjs` 用真实场景比对绘制次序、矩阵与实例索引，另测禁用 WASM 后的 JS 路径。计时循环主动执行多次视图收集，实际快速模式会跨帧复用列表，不能把这个时间直接换算成帧率。重编译可运行 `CXX=clang++ performance/compile.sh`，需要支持 wasm32 的 LLVM 以及 wasm-ld。常规构建直接使用仓库内的 WASM。

## 真机

仅用已授权的测试头显。开启 PICO 浏览器的开发调试，确认只有一个本地测试标签。使用 ADB 为该头显反向映射 TCP 18641 至本机同端口，并将浏览器的开发调试套接字转发至本机 TCP 18642。打开 `http://127.0.0.1:18641/`，在头显确认进入全空间。脚本只选择该本地测试来源的页面。测试结束后用 `adb reverse --remove tcp:18641` 和 `adb forward --remove tcp:18642` 移除本次映射，多设备时需显式指定目标。

```bash
node performance/headset.mjs features
node performance/headset.mjs run keycap-courier-xr
OUT=$(mktemp -d) SHOTS=0,20.5,29,72,125 node performance/headset.mjs run taohuayuan
PAIR=v1, SAMPLE_MS=30000 node performance/headset.mjs run stillwater-aquarium
node performance/headset.mjs home
```

默认先测原版，后测优化版。可用 `PAIR=v1,` 反向复测。进入可见状态后预热约两秒，默认采样十秒。桃花源记从 17.5 秒开始播放，截图在计时前从左眼帧缓冲读取。其他项目默认测进入后的状态，不能代表全程。记录可见 XR 回调频率、帧间隔第 95 百分位、超过 50 毫秒的间隔数和回调执行时间。间隔超过 250 毫秒或切换可见状态时单独计入 skipped。回调耗时包含等待图形驱动的时间，不等于 GPU 时间。截图没有经过头显镜片，头部姿态可能略有差异。

## 发布与撤回

运行仓库根目录的 `./deploy-pages.sh` 从本机直传。若要临时恢复锁定的原版，运行 `PICOPAKO_BASELINE=1 ./deploy-pages.sh`。GitHub Actions 仅手动触发。构建后的静态资源无需额外的原生服务或 APK。
