# 页面参考与原型维护

当前正式界面不以独立运行的 UI 原型作为开发入口。开发先核对用户本次要求、[共同契约](../README.md)和各端运行页面及源码；不能根据历史候选稿恢复旧布局或增加尚未实现的业务字段。

## 当前实现入口

| 主题 | 规则与源码 |
| --- | --- |
| 首页 | [共同规则](../首页功能说明.md)、[Web](../../aio-life-front/apps/web-antd/src/views/dashboard/home/home-content.vue)、[Mobile](../../aio-life-mobile/src/pages/home/index.uvue) |
| 时迹 | [共同规则](../今日时迹卡片设计.md)、[Web 编辑器](../../aio-life-front/apps/web-antd/src/views/time/time-tracker/components/TimeSlotEditForm.vue)、[Mobile 编辑器](../../aio-life-mobile/src/components/TimeRecordEditor.uvue) |
| 任务管理 | [Web](../../aio-life-front/apps/web-antd/src/views/task-center/todo/index.vue)、[Mobile](../../aio-life-mobile/src/pages/tasks/todo.uvue)；采用[系统主题版](task-redesign/system.html)和[三表设计](task-redesign/design-review.md)，项目归属可空，三个固定阶段，步骤独立勾选 |
| 微信读书 | [当前入口说明](weread/开发需求.md) |
| 生活足迹 | [现行需求与契约](../需求/生活足迹需求方案.md)、[Web](../../aio-life-front/apps/web-antd/src/views/my-hub/life-footprints/index.vue)、[Mobile](../../aio-life-mobile/src/pages/life-footprints/index.uvue) |

移动端 H5 默认开发地址为 `http://127.0.0.1:5180/#/`，启动与端口以[Mobile README](../../aio-life-mobile/README.md)为准。该地址运行正式客户端源码，不是原型服务。

## 已清理的资料

2026-10-30 删除未采用或已被正式实现替代的任务候选 HTML 与预览、生活足迹静态示意图，以及微信读书的独立 HTML／Python 代理。保留的阅读说明已改为现行实现索引，不再维护独立代理、凭证或待确认的旧开发范围。旧稿仅可在 Git 历史中追溯。

`artifacts/`、`test-results/` 中的截图来自指定代码版本、测试数据、路由、尺寸和主题，属于本地验收产物。时迹新增与编辑、普通分类与运动分类、有无阅读／观影关联等场景使用同一编辑器，但可见字段不同。不能把测试场景差异误认为不同产品原型，也不能把历史测试结果视作当前验证。

后续原型只有在用户需要方案讨论时建立：注明状态、对应实现、差异和待确认项；差异很小且仍有讨论价值时同步修订，未采纳或被实现替代后删除，并更新引用。长期验收证据放入 `docs/reviews/`，保留日期与验证边界，不作为新的 UI 规范。

## 已采纳的任务方案

- [任务看板系统主题版（2026-12-19）](task-redesign/system.html) 沿用下方项目管理双端原型的布局，按 Web 和移动端默认主题分别呈现。补齐排期时刻，修正编辑保存和筛选行为。[设计与实现说明](task-redesign/design-review.md)记录三表设计和验证范围。仅使用内存示例数据，刷新还原。

## 其他候选稿与对照版本

- [项目管理双端原型（2026-12-19）](task-redesign/projects.html) 基于[独立任务与项目看板](task-redesign/tasks.html)补充新建、编辑、删除项目。用于确认 [Web](../../aio-life-front/apps/web-antd/src/views/task-center/todo/index.vue) 和 [Mobile](../../aio-life-mobile/src/pages/tasks/todo.uvue) 的管理入口与删除行为。候选方案删除项目后保留全部任务并清空项目归属，尚未采纳。仅使用内存示例数据，刷新还原。
- [独立任务与项目看板（2026-12-19）](task-redesign/tasks.html) 在[合并版](task-redesign/workspace.html)上补充可选的项目归属。首页新增默认不加入项目，项目内新增默认归入当前项目。可单独查看独立任务，也可加入、切换或移出项目。用于核对 [Web](../../aio-life-front/apps/web-antd/src/views/task-center/todo/index.vue) 和 [Mobile](../../aio-life-mobile/src/pages/tasks/todo.uvue) 两端的归属操作，尚未采纳。仅使用内存示例数据。
- [全部任务与项目详情（2026-12-19）](task-redesign/workspace.html) 将[插画卡片首页](task-redesign/boards.html#1-both)与[项目空间](task-redesign/boards.html#4-both)串联。用于确认 [Web](../../aio-life-front/apps/web-antd/src/views/task-center/todo/index.vue) 和 [Mobile](../../aio-life-mobile/src/pages/tasks/todo.uvue) 的项目入口、返回位置与进度口径。候选方案让任务独立完成，两页共用示例任务，刷新还原，尚未接入正式功能。
- [项目看板双端原型（2026-12-19）](task-redesign/boards.html) 沿用[上一轮项目看板](task-redesign/index.html#3-both)的插画风格，比较插画卡片、紧凑速记、项目泳道、项目空间与排期看板。相对现有 [Web](../../aio-life-front/apps/web-antd/src/views/task-center/todo/index.vue) 和 [Mobile](../../aio-life-mobile/src/pages/tasks/todo.uvue)，将项目、任务阶段和步骤分开。待确定分栏方式与封面归属，尚未采纳，仅使用内存示例数据。
- [任务重构双端原型（2026-12-19）](task-redesign/index.html) 提供今日清单、时间规划、项目看板、四象限和单项专注五套候选方案。点击右上角“表结构”查看各方案的建模取舍。用于比较[网页端](../../aio-life-front/apps/web-antd/src/views/task-center/todo/index.vue)与[移动端](../../aio-life-mobile/src/pages/tasks/todo.uvue)的操作流程，尚未采纳。现有实现按列和明细管理任务，候选方案允许直接完成任务。待确定默认视图、排期方式和步骤是否独立。原型仅使用内存示例数据，刷新即还原，未对接业务接口或数据库。
- [手机端分类思维导图（2026-11-11）](life-mindmap/README.md)：按用户要求提供自由画布、分类树、逐层聚焦三个 HTML 候选，支持 Markdown 双向编辑；尚未采纳，未对接正式客户端和业务接口。
