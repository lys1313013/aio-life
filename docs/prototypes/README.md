# 页面参考与原型维护

当前正式界面不以独立运行的 UI 原型作为开发入口。开发先核对用户本次要求、[共同契约](../README.md)和各端运行页面及源码；不能根据历史候选稿恢复旧布局或增加尚未实现的业务字段。

## 当前实现入口

| 主题 | 规则与源码 |
| --- | --- |
| 首页 | [共同规则](../首页功能说明.md)、[Web](../../aio-life-front/apps/web-antd/src/views/dashboard/home/home-content.vue)、[Mobile](../../aio-life-mobile/src/pages/home/HomeTab.uvue) |
| 时迹 | [共同规则](../今日时迹卡片设计.md)、[Web 编辑器](../../aio-life-front/apps/web-antd/src/views/time/time-tracker/components/TimeSlotEditForm.vue)、[Mobile 编辑器](../../aio-life-mobile/src/components/TimeRecordEditor.uvue) |
| 任务管理 | [Web](../../aio-life-front/apps/web-antd/src/views/task-center/todo/index.vue)、[Mobile](../../aio-life-mobile/src/pages/tasks/todo.uvue)；采用[系统主题版](task-redesign/system.html)和[三表设计](task-redesign/design-review.md)，项目归属可空，三个固定阶段，步骤独立勾选 |
| 目标 | [周期与统计视图](../周期目标与统计视图.md)、[自定义查询](../目标自定义查询进度.md)、[Web](../../aio-life-front/apps/web-antd/src/views/task-center/goal/GoalEditor.vue)、[Mobile](../../aio-life-mobile/src/pages/tasks/goal-edit.uvue) |
| 微信读书 | [账号与同步](../../aio-life-server/docs/update/2026-09-11_weread.md)、[Web 看板](../../aio-life-front/apps/web-antd/src/views/my-hub/weread/dashboard.vue)、[书架](../../aio-life-front/apps/web-antd/src/views/my-hub/weread/shelf.vue)、[笔记](../../aio-life-front/apps/web-antd/src/views/my-hub/weread/notes.vue)、[Mobile](../../aio-life-mobile/src/pages/records/weread.uvue) |
| 每日状态 | [需求与验收示例](../需求/每日状态需求方案.md)、[Web](../../aio-life-front/apps/web-antd/src/views/my-hub/daily-status/index.vue)、[Mobile](../../aio-life-mobile/src/pages/daily-status/index.uvue) |
| 生活足迹 | [现行需求与契约](../需求/生活足迹需求方案.md)、[Web](../../aio-life-front/apps/web-antd/src/views/my-hub/life-footprints/index.vue)、[Mobile](../../aio-life-mobile/src/pages/life-footprints/index.uvue) |

移动端 H5 默认开发地址为 `http://127.0.0.1:5180/#/`，启动与端口以[Mobile README](../../aio-life-mobile/README.md)为准。该地址运行正式客户端源码，不是原型服务。

## 已采纳方案与评审资料

- [移动端首页插画 v3（2026-12-30）](home-scenes/index.html) 对应[首页问候栏](../../aio-life-mobile/src/pages/home/HomeSceneHeader.uvue)。卡片高 124px，日期在右上，问候语在右下。保留[初稿对比](home-headers.html)供回看 02、09 和后续插画构图。正式版按当前时间显示，预览页可手动切换。见[素材与日历规则](home-scenes/README.md)。
- [任务看板系统主题版（2026-12-19）](task-redesign/system.html)保留 Web 与移动端的布局、筛选和排期示例，便于设计对照。它只使用内存数据和少量示例封面。正式版的步骤、版本冲突、删除规则与封面目录见[设计与实现说明](task-redesign/design-review.md)。
- [目标第五版（2026-12-19）](goal-progress/v5.html)保留[原型边界和计算用例](../reviews/2026-12-19-goal-progress-v5/README.md)。可查看[坚持阅读](goal-progress/v5.html#reading)、[单次俯卧撑](goal-progress/v5.html#pushups)和[单月收入](goal-progress/v5.html#income)等用例。记录只保存在本机浏览器，未接入账号和正式数据源。开发使用上方正式契约。
- [移动端运动双行日历](../../aio-life-mobile/docs/exercise-calendar-two-rows.html)和[运动记录卡片的方案 E](../../aio-life-mobile/docs/exercise-records.html)保留 2026-12-25 的离线排版示例。实现见[月历](../../aio-life-mobile/src/pages/records/components/ExerciseCalendar.uvue)与[卡片](../../aio-life-mobile/src/pages/records/components/ExerciseRecordCard.uvue)，分类与计量以[当前业务规则](../需求/运动类型与时迹时长联动.md)为准。

## 待评审原型

- [每日状态 · 月历和统计（2026-12-26）](daily-status-concepts.html#clear-pair) 对应[需求草案](../需求/每日状态需求方案.md)。月历保留黑白底色，选中日只突出日期数字。点日期打开编辑弹窗，可复用历史文字，也可从日常、工作、出行、饮食、运动、休闲六组中选用 72 个扁平双色图标。贴纸可单独更换，统计按文字合并。统计交互待评审。可试用[手机月历](daily-status-concepts.html#clear-phone)、[月统计](daily-status-concepts.html#clear-phone-stats)、[年统计](daily-status-concepts.html#clear-phone-year)和 [Web 统计](daily-status-concepts.html#clear-web-stats)。关闭「示例」后，录入内容只保存在当前浏览器，尚未接入正式账号。
  - 其中 56 个图标改编自 Damir Tuarshe / 480 Design 的 [Solar Icon Set](https://github.com/480-Design/Solar-Icon-Set)，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用，调整了配色、透明度和个别图标的方向。另有 16 个自绘图标。
- [每日状态 · 早期三款对照](daily-status-concepts.html#compare) 保留原设计参考，使用同一份原型数据。
  - [清透月历](daily-status-concepts.html#clear-phone)参考[小排班](https://apps.apple.com/cn/app/小排班/id6762085836)的月历卡片和当日快捷区，把班次改为用户保存过的短文字。
  - [花朵手帐](daily-status-concepts.html#bloom-phone)参考 [Still · Kim Hansen](https://dribbble.com/shots/27994119-Still-A-Visual-Mood-Journal) 的图案月历。日期格用花形区分状态，点选后看原文。不采集心情或评分。
  - [简洁网格](daily-status-concepts.html#agenda-phone)参考 [Cadence · sleek.design](https://dribbble.com/shots/27655787-Cadence-Calendar-App-UI) 的月历与当天详情分区，用短文字取代日程圆点。

- [每日状态 · 早期弹窗稿](daily-status.html#both) 仅供对照。当前黑白版保留逐日标签并增加月统计和年统计。两版原型的数据相互独立。
- [手机端分类思维导图（2026-11-11）](life-mindmap/README.md)：按用户要求提供自由画布、分类树、逐层聚焦三个 HTML 候选，支持 Markdown 双向编辑；尚未采纳，未对接正式客户端和业务接口。

## 维护与追溯

原型标明状态、对应实现、差异与保留原因。未采用或已被替代的稿件随引用一起清理。早期[任务候选稿](https://github.com/lys1313013/aio-life/tree/04ec595c0b31a975c2d5199338ff2ca88f48c4f1/docs/prototypes/task-redesign)和[目标第一至四版](https://github.com/lys1313013/aio-life/tree/a4c8895deda34788c914319b2828c803705df724/docs/prototypes/goal-progress)可从 Git 历史追溯。

`artifacts/` 和 `test-results/` 的截图仅对应当时的版本、路由、设备尺寸、主题与测试数据。长期验收记录放在 `docs/reviews/` 并标明日期和范围。
