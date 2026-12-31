# AIO Life 首页插画

移动端首页插画分为浅色 `v3` 和深色 `v4`，每套 192 张。双击 [index.html](index.html) 离线查看，可切换深色模式、修改日期、时段或昵称，点任意插画可看全天。下载时不含文字。移动端按北京时间自动选图，只加载当前一张。

## 内容

- 四季各 8 个时段，共 32 幅日常画面。春季 3–5 月，夏季 6–8 月，秋季 9–11 月，冬季 12 月至次年 2 月。
- 20 个节日主题各有 8 个光照和时段版本，共 160 幅。每个节日保留自己的标志性景物。
- 标准画面为 416 × 124。`svg/` 为矢量图，`png/` 和 `webp/` 均为 1664 × 496。各格式按同一主题和时段命名，如 `png/summer/evening.png` 是星河露营，`svg/spring-festival/evening.svg` 是春节晚景。
- `mobile/` 是 Java 服务使用的 1040 × 440 WebP。原画顶部多留 52 个逻辑像素的天空。首页将图片等比缩放到 296–416px 宽，贴底显示在固定 124px 高的卡片中。窄屏露出更多天空，宽屏向右延伸底色。
- 两套原画均无文字、遮罩。深色版分别绘制天空、地景和局部光源，保留烟花、窗灯、灯塔等细节，同一主题的文字区全天使用稳定的底色和字色。画廊可关闭文字检查原画。
- 日期在右上，距顶 14px。问候语在右下，距底 16px。两行右对齐，距右侧 5%，文字区宽 45%。卡片窄于 336px 时插画向左移 4%，文字区宽 49%，长昵称单行省略。
- 每次导出的 `manifest.json` 列出当前外观 `appearance`、素材路径、中文名、时段起点、加载失败时的底色 `background`、标题色 `ink`、日期色 `date` 和各年节日日期。每张 SVG 可独立作为图片使用，多个 SVG 同时内联时应隔离内部渐变与图形 ID。

## 自动切换

[calendar.js](calendar.js) 无第三方依赖。按北京时间调用 `HomeCalendar.now()`，或传入指定公历日期和北京时间整数小时，如 `HomeCalendar.resolve('2027-02-06', 20)`。返回值中的 `key` 为 `spring-festival/evening`，可拼成 `svg/spring-festival/evening.svg`。浏览器加载此脚本后可使用 `HomeCalendar`，Node 可通过 CommonJS 加载。

| 时段 | 北京时间，含起点不含终点 | 文件名 |
| --- | --- | --- |
| 凌晨 | 00:00–05:00 | midnight |
| 清晨 | 05:00–08:00 | dawn |
| 上午 | 08:00–11:00 | morning |
| 中午 | 11:00–14:00 | noon |
| 下午 | 14:00–17:00 | afternoon |
| 傍晚 | 17:00–19:00 | sunset |
| 晚上 | 19:00–22:00 | evening |
| 深夜 | 22:00–24:00 | night |

节日优先于四季。按[香港天文台公历与农历对照表](https://www.hko.gov.hk/sc/gts/time/conversion.htm)整理 2024–2040 年的农历节日和节气。除夕取春节前一天，元宵取正月十五。春节从初一展示至初七。日期重叠时按农历节日或节气、固定公历节日、春节延续日、日常季节的顺序取图。日期覆盖范围之外仍可识别固定公历节日和四季，返回 `calendarCovered: false`。节日安排仅用于展示主题。

## 维护与导出

[首页抬头对比](../home-headers.html)保留早期构图。共用图层见 `layers.js`，共用图元和浅色场景见 `art.js`，深色场景及配色见 `dark.js`。预览页由本目录静态文件直接加载，不依赖导出目录。在主仓库使用移动端 Playwright 和 `cwebp` 生成离线包。优先使用 Playwright 安装的 Chromium，未安装时使用本机 Chrome。

```bash
node docs/prototypes/home-scenes/export.cjs /path/to/new-output-folder dark
```

最后一个参数选择 `light`（默认）或 `dark`。每个包只生成所选外观的 192 组文件，内置画廊默认显示对应外观，可自由切换。导出时拒绝含遮罩的 SVG，检查图像尺寸、左侧景物细节和 PNG 重复。原画与压缩后的移动端图都检查日期区、问候区的对比度（至少 4.5:1）。检查通过后才生成同步清单。归档前还需实际查看插画及窄屏展示。在主仓执行[同步脚本](../../../scripts/sync-home-scenes.mjs)，例如首次生成深色版 v4 时执行以下命令。

```bash
node scripts/sync-home-scenes.mjs /path/to/new-output-folder v4
```

脚本向[后端图片目录](../../../aio-life-server/src/main/resources/home-scenes/)写入新版本，更新[移动端选图与配色数据](../../../aio-life-mobile/src/pages/home/services/home-scenes.generated.json)，保留另一套外观的版本和配色，拒绝覆盖已有版本。两套图共用季节、节日和时段标识。后续更新请使用未占用的版本号。部署顺序见[首页插画与 ESA 缓存](../../../README.md#首页插画与-esa-缓存)。

回退至 v2 时保留后端所有版本目录，恢复 v2 的移动端问候栏组件、首页布局和选图数据。v2 是左侧居中文字、右侧插画，画面按 400 × 104 等比显示，单独切换图片路径会让文字盖住插画。
