# PicoPako · PICO Space Pro 输入验收 / Input acceptance

[English](#english)

## 手势优先

- **窗口模式**：菜单、暂停、重试和其他离散操作优先用可直接点击的原生控件。在 PICO OS 6 标准网页里，系统负责注视命中与高亮，捏合确认后页面才收到常规触摸 / 指针事件。只看不触发，不用鼠标悬停当作眼动。
- **全空间**：离散选择优先接收运行时的确认事件，用事件附带的射线定位目标；持续操作由手部关节驱动。只有运行时实际提供相关输入才启用。WebXR 的 `gaze` 不能证明有眼动数据，`transient-pointer` 也不能证明这一操作一定来自眼动。头部朝向只用于明确标注、可移开取消的退出兜底。
- **安全释放**：退出、暂停、遮挡、追踪丢失或输入源切换时取消持续输入；恢复后先松手再重新捏合。一次确认只触发一次。驾驶或跳跃不依靠一直盯着按钮；手柄仅在手势不适用时作为备用。默认不记录或上传眼动、手部坐标。
- **性能**：持续操作开启也按 90 帧/s（约 11.1 ms/帧）优化。桌面模拟不是头显性能或真眼动验收。

## 真机检查

1. 断开两个手柄。窗口模式下固定头、转动眼睛在两个相邻目标间选择，确认只有捏合才执行。全空间重复测试，另外确认头部瞄准与系统注视确认没有混标。
2. 用左手、右手分别完成开始、主要玩法、暂停与退出。需要连续动作的游戏补测松手、手出视野、遮挡以及恢复后仍保持捏合，不能突然重新加速或移动。
3. 快速扫过相邻目标、重复捏合、系统确认和关节识别同时启用，核对高亮、触发落点与执行次数。确认手柄备用路径不抢手势焦点。
4. 分开记录窗口 / 全空间、固件 / 浏览器版本和未开放的输入能力。固定路线测手势操作、最重场景和热机表现：报告平均帧率、P95 帧间隔及 ≥50 ms 次数；应用回调和合成器显示分开记录。

资料：[PICO 网页自然交互](https://developer.picoxr.com/document/web/interaction/) · [WebXR 输入源](https://www.w3.org/TR/webxr/#input) · [PICO 原生眼动](https://developer.picoxr.com/document/spatial-sdk/eye-tracking/)

## English

- **Window mode:** Use standard actionable DOM controls for menus, pause and retry. On PICO OS 6 the runtime handles gaze targeting and visual feedback; a confirmation pinch delivers ordinary pointer/touch events. Looking alone does not activate a control.
- **Full Space:** Use the runtime’s selection event and its target ray for discrete actions; use tracked hand joints for sustained controls. Enable only inputs actually exposed by the runtime. WebXR `gaze` is not proof of eye tracking and `transient-pointer` is not proof of an eye-originated action. Label head aim explicitly; a cancellable head-aim exit may be kept as a fallback.
- Cancel ongoing input on pause, loss of tracking or focus, input source switch and exit. Require release before rearming. A confirmation must execute once. Do not require players to keep looking at UI while driving or jumping. Controllers are a fallback where gestures are unsuitable. Do not log or upload eye or hand coordinates.
- **Headset check:** Disconnect both controllers. With your head still, look between adjacent controls; verify that only pinching activates. Repeat in Full Space and distinguish system targeting from head aim. Test both hands, pause, exit, loss/recovery and duplicate events. With gesture input active, target 90 fps (~11.1 ms/frame); separate app callback cadence from compositor display and do not substitute a desktop simulation.
