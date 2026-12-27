# 评审基线与工作区差异

[返回评审报告](README.md)

2026-12-26 14:44 起，六个仓库均在 main。下列完整 SHA 标识提交，未提交文件另列。表中 M 为已跟踪修改，? 为未跟踪。摘要取整理报告时的文件 SHA-256 前 16 位，用于识别后续变动，无法替代源文件。报告目录本身不计入。

主仓库未跟踪的插件压缩包仅登记存在，未解压评审。插件以独立仓库源码为准。评审期间移动端另外出现 HomeTab.uvue、native-desktop-widget.ts 和 desktop-widget.test.mjs 三处并行改动，补看差异并执行组件测试。其他人员的工作全部保留。

## aio-life

`befff0be4da0ebf5cbe7883abcb939c3cf2a806e`

| 状态 | 仓库相对路径 | 内容摘要 |
| --- | --- | --- |
| M | `docs/API参数规范.md` | f2af8c3ae804fee0 |
| M | `docs/README.md` | ec11b88b5b5432ec |
| M | `docs/周期目标与统计视图.md` | 084df6646b3995db |
| M | `docs/需求/时迹需求方案.md` | 0a6d95a607f523e2 |
| M | `docs/需求/运动类型与时迹时长联动.md` | 6d82b95daba24db2 |
| ? | `aio-life-chrome-plugin.zip` | 未检查 |

## aio-life-server

`9c3ec1d0c78e4e2f36dba2c4ca0b0beaa0d70041`

| 状态 | 仓库相对路径 | 内容摘要 |
| --- | --- | --- |
| M | `docs/数据库表结构.md` | a21e7bc6fb12b28a |
| M | `src/main/java/top/aiolife/record/api/ExerciseRecordController.java` | 2af2a72bd1bb9947 |
| M | `src/main/java/top/aiolife/record/enums/DictTypeEnum.java` | 6cff9bab9c0fdd4c |
| M | `src/main/java/top/aiolife/record/mapper/IExerciseRecordMapper.java` | 160103477474937a |
| M | `src/main/java/top/aiolife/record/mapper/UserDictDataMapper.java` | 4ad3b2b024643e34 |
| M | `src/main/java/top/aiolife/record/pojo/query/ExerciseRecordQuery.java` | 9ed2f3e541ed1424 |
| M | `src/main/java/top/aiolife/record/pojo/query/ExerciseStatisticsQuery.java` | 5676659413d18051 |
| M | `src/main/java/top/aiolife/record/pojo/req/ExerciseRecordCreateReq.java` | 1fb0226d7e36d77d |
| M | `src/main/java/top/aiolife/record/pojo/req/ExerciseRecordReq.java` | ed34ede9caacd996 |
| M | `src/main/java/top/aiolife/record/pojo/req/ExerciseRecordUpdateReq.java` | 0bfc2ec7c7726bee |
| M | `src/main/java/top/aiolife/record/pojo/req/TimeRecordExerciseReq.java` | 88c0b6a81357f977 |
| M | `src/main/java/top/aiolife/record/service/IExerciseRecordService.java` | 98d90c6445849122 |
| M | `src/main/java/top/aiolife/record/service/UserDictDataCache.java` | 01b6c991ee2e561a |
| M | `src/main/java/top/aiolife/record/service/UserDictDataService.java` | 6a34515215e077ba |
| M | `src/main/java/top/aiolife/record/service/WeeklyAnalysisJob.java` | df2d9c33b37d33ad |
| M | `src/main/java/top/aiolife/record/service/impl/ExerciseRecordServiceImpl.java` | a3ca6a23b8f1fe81 |
| M | `src/main/java/top/aiolife/record/service/impl/TimeRecordServiceImpl.java` | c2856b906740f24c |
| M | `src/main/java/top/aiolife/record/service/impl/UserDictDataServiceImpl.java` | b4c60dacc9c7480e |
| M | `src/main/java/top/aiolife/sso/service/SecondaryLockPolicy.java` | a566bc81993a7450 |
| M | `src/main/java/top/aiolife/statistics/mapper/StatisticCatalog.java` | a83164c40df2e733 |
| M | `src/main/java/top/aiolife/statistics/mapper/StatisticSql.java` | dbea4eb6283372f4 |
| M | `src/main/java/top/aiolife/statistics/pojo/vo/StatisticOptionVO.java` | b737954feb70e709 |
| M | `src/main/java/top/aiolife/statistics/service/StatisticQueryService.java` | 7fdb66edec5f48ca |
| M | `src/test/java/top/aiolife/record/api/StatisticGoalIntegrationTest.java` | 9d0ca1ed70d8165f |
| M | `src/test/java/top/aiolife/record/service/impl/UserDictDataCacheTest.java` | 6c96b7c64e4e270a |
| M | `src/test/java/top/aiolife/record/service/impl/UserDictDataOverrideLockTest.java` | 9d1eeae1f620d87f |
| ? | `sql/migrations/V20261226_01__exercise_types.sql` | e3ff90c5b2df1b49 |
| ? | `src/main/java/top/aiolife/record/pojo/dto/ExerciseTypeUsageDTO.java` | 4b248c4d194f59aa |
| ? | `src/main/java/top/aiolife/record/pojo/vo/ExerciseTypeVO.java` | 7a599cbda1aa0dfb |
| ? | `src/test/java/top/aiolife/record/api/ExerciseTypeIntegrationTest.java` | bb1fc8e1c2666a1b |
| ? | `tools/flyway/src/test/java/top/aiolife/migration/ExerciseTypeMigrationIT.java` | 0f0a3053b18473fc |

## aio-life-front

`7e9c009470aa002c27a161e9c153ba59df0354c2`

| 状态 | 仓库相对路径 | 内容摘要 |
| --- | --- | --- |
| M | `apps/web-antd/src/api/core/exerciseRecord.ts` | 64c55bc72e16ba6f |
| M | `apps/web-antd/src/api/core/statistics.ts` | 2884591e38be6145 |
| M | `apps/web-antd/src/api/payload.ts` | e389bc473cff5b9c |
| M | `apps/web-antd/src/utils/exercise-minutes.ts` | f7381d4d2ca84aba |
| M | `apps/web-antd/src/views/data-query/views/StatisticFilters.vue` | 67360c021e17e147 |
| M | `apps/web-antd/src/views/my-hub/exercise/category-config/CategoryList.vue` | a912f14a95d283ee |
| M | `apps/web-antd/src/views/my-hub/exercise/form-drawer.vue` | 1fade8bbf68d3f58 |
| M | `apps/web-antd/src/views/my-hub/exercise/index.test.ts` | 8b504f296dc104e3 |
| M | `apps/web-antd/src/views/my-hub/exercise/index.vue` | e3b40085cebf97e2 |
| M | `apps/web-antd/src/views/system/user-dict/index.vue` | 8277293d74a75104 |
| M | `apps/web-antd/src/views/time/time-tracker/components/TimeSlotEditForm.test.ts` | 5d25aaac0dfd66b0 |
| M | `apps/web-antd/src/views/time/time-tracker/components/TimeSlotEditForm.vue` | 41ba53807bbe7b22 |
| M | `scripts/e2e/category-management.mjs` | ab1ad7d1515c98f8 |
| M | `scripts/e2e/statistic-views.mjs` | 170f00dce6cc8fdc |
| M | `scripts/e2e/time-exercise-groups.mjs` | 460f97d73f1b7fbd |
| ? | `apps/web-antd/src/components/ExerciseTypeField.vue` | 78753d7534cc0955 |
| ? | `apps/web-antd/src/components/ExerciseTypePicker.vue` | 9a32b409579a7d9c |
| ? | `apps/web-antd/src/utils/exercise-types.ts` | 108b5975e2126625 |
| ? | `scripts/e2e/exercise-types.mjs` | 1e048d2cf432a19d |

## aio-life-mobile

`a83deeb655cd85393323af9081c8b6f35674724c`

| 状态 | 仓库相对路径 | 内容摘要 |
| --- | --- | --- |
| M | `docs/功能与接口.md` | 914c4b0d1df1c974 |
| M | `src/components/CategoryField.uvue` | d61bd5f994120b3d |
| M | `src/components/DictTypePicker.uvue` | 7f50c947bd232236 |
| M | `src/components/ExerciseRecordModal.uvue` | 77fb48f69d3bb593 |
| M | `src/components/TimeRecordEditor.uvue` | c96cbe8d7a4cf27f |
| M | `src/pages/admin/index.uvue` | 60f1339b60bc32c3 |
| M | `src/pages/admin/services/specs.ts` | 8266ec280ef835ef |
| M | `src/pages/home/HomeTab.uvue` | a73f40c77a25f407 |
| M | `src/pages/home/RecordCreateModal.uvue` | d5313a322c57e77d |
| M | `src/pages/records/categories.uvue` | 45e67f5712cc8b2c |
| M | `src/pages/records/components/ExerciseDayDetails.uvue` | b0bd7c9d1271c423 |
| M | `src/pages/records/exercise.uvue` | deb2b178382f68f2 |
| M | `src/pages/records/services/exercise-chart.ts` | 15c61d0e8f9ac841 |
| M | `src/pages/records/services/exercise.ts` | 9eee011e6e5bedea |
| M | `src/pages/tasks/GoalMeasure.uvue` | e4216d9bab8ddd9c |
| M | `src/pages/tasks/services/goal-cycle.ts` | 0da1a1a9c4d3885f |
| M | `src/services/api-payload.ts` | e389bc473cff5b9c |
| M | `src/services/exercise-minutes.ts` | 5fe6f393ed5a5e86 |
| M | `src/services/exercise-types.ts` | 9cf687740efa1b7a |
| M | `src/services/native-desktop-widget.ts` | cf4b9f74491940a3 |
| M | `tests/desktop-widget.test.mjs` | 4eede61ff822382c |
| M | `tests/e2e/business-icons.spec.js` | b7033c84f1a974ed |
| M | `tests/e2e/category-status.spec.js` | 496300a84d901295 |
| M | `tests/e2e/coding-polish.spec.js` | aa388c243da8b824 |
| M | `tests/e2e/exercise-calendar.spec.js` | 694ce3f51bf12c24 |
| M | `tests/e2e/exercise-chart.spec.js` | a0f29a805121ebb1 |
| M | `tests/e2e/exercise-entry.spec.js` | 2f3f467b499d98b4 |
| M | `tests/e2e/exercise-loading.spec.js` | 09bc761a28af2736 |
| M | `tests/e2e/goal-cycle.spec.js` | f42133697266c3cf |
| M | `tests/e2e/home-record-create.spec.js` | 48d3b2b08effeb1c |
| M | `tests/e2e/qa-records-fixtures.js` | 93113a08ca983458 |
| M | `tests/e2e/record-list-window.spec.js` | d3a7d9c01620e27d |
| M | `tests/e2e/records-more.spec.js` | 8ddf379c40a78de7 |
| M | `tests/e2e/time.spec.js` | 77d7150b4d0daad0 |
| M | `tests/e2e/user-dict.spec.js` | 112950efd7666597 |
| M | `tests/exercise-chart.test.mjs` | 1fec6634a09afcd4 |
| ? | `src/components/ExerciseTypeList.uvue` | ed8ecef1a059c384 |
| ? | `tests/e2e/support/exercise-types.js` | 5afda27745ac51e0 |

## aio-life-query

`d2a33f211393c4b3a6ea2e1d124d769ff1565faa`

工作区干净。

## aio-life-chrome-plugin

`295b8530cb2674bfc5c6ccf81579538eac9b40ed`

工作区干净。
