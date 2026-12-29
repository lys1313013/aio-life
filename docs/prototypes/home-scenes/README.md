# AIO Life 首页插画

2026-12-29 · 移动端首页插画。双击 [index.html](index.html) 离线查看，修改日期、时段或昵称，点任意插画可看全天。下载时不含文字。移动端按北京时间自动选图，加载 Java 服务提供的 900 × 234 WebP。

## 内容

- 四季各 8 个时段，共 32 幅日常画面。春季 3–5 月，夏季 6–8 月，秋季 9–11 月，冬季 12 月至次年 2 月。
- 20 个节日主题各有 8 个光照和时段版本，共 160 幅。每个节日保留自己的标志性景物。
- 素材包中 `svg/` 为矢量图，`png/` 为 1600 × 416 高清渲染图。`webp/` 为同尺寸压缩图。三种格式按同一主题和时段命名，如 `png/summer/evening.png` 是星河露营，`svg/spring-festival/evening.svg` 是春节晚景。
- `manifest.json` 列出素材路径、中文名、时段起点、建议标题色 `ink`、日期色 `date` 和各年节日日期。示意图比例为 400 × 104，文字建议左边距 4.6%，宽度上限 40%。应用侧单独叠加问候、日期和昵称，长昵称省略。每张 SVG 可独立作为图片使用，多个 SVG 同时内联时应隔离内部渐变与图形 ID。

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

[首页抬头对比](../home-headers.html)中的插画构图保存在 `layers.js`，其余图形与场景编排见 `art.js`。预览页由本目录静态文件直接加载，不依赖导出目录。可在主仓库使用已有的移动端 Playwright 和本机 Chrome 生成包含三种格式、独立预览、清单和日期规则的离线包。

```bash
node docs/prototypes/home-scenes/export.cjs /path/to/new-output-folder
```

导出时检查图像尺寸、右侧画面细节、PNG 重复、文字区采样对比度。归档前还需实际查看插画及窄屏展示。在主仓执行[同步脚本](../../../scripts/sync-home-scenes.mjs)时需要安装 `cwebp`。例如发布 v2 时执行以下命令。

```bash
node scripts/sync-home-scenes.mjs /path/to/new-output-folder v2
```

脚本向[后端图片目录](../../../aio-life-server/src/main/resources/home-scenes/)写入新版本，更新[移动端选图与配色数据](../../../aio-life-mobile/src/pages/home/services/home-scenes.generated.json)，拒绝覆盖已有版本。部署顺序见[首页插画与 ESA 缓存](../../../README.md#首页插画与-esa-缓存)。
