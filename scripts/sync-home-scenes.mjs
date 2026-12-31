// 仅同步导出时已压缩、检查过的移动端文件，保证线上与验收用图逐字节一致。
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const [, , source, version] = process.argv
if (!source || !/^v[1-9]\d*$/.test(version)) throw Error('用法：node scripts/sync-home-scenes.mjs <解压后的插画包目录> <新版本，如 v3>')
const pack = path.resolve(source)
const root = fileURLToPath(new URL('../', import.meta.url))
const catalog = JSON.parse(readFileSync(path.join(pack, 'manifest.json'), 'utf8'))
const { appearance, seasons, holidays, periods, images, calendar } = catalog
const directory = path.join(root, 'aio-life-server/src/main/resources/home-scenes')
const destination = path.join(directory, version)
const config = path.join(root, 'aio-life-mobile/src/pages/home/services/home-scenes.generated.json')
const palettes = {}
const slots = {}
const read = file => {
  const absolute = path.resolve(pack, file)
  if (!absolute.startsWith(pack + path.sep)) throw Error('非法素材路径')
  return absolute
}

// 不覆盖已发布 URL。多种节日共用同一套时段配色，客户端只保留对应索引。
if (!existsSync(directory) || !existsSync(path.dirname(config))) throw Error('请先准备后端和移动端仓库')
if (existsSync(destination)) throw Error('该版本已存在，请使用新版本')
if (!['light', 'dark'].includes(appearance)) throw Error('清单缺少有效的外观类型')
const current = JSON.parse(readFileSync(config, 'utf8'))
if (seasons.length !== 4 || holidays.length !== 20 || periods.length !== 8 || images.length !== 192
  || new Set([...seasons, ...holidays].map(item => item.id)).size !== 24
  || new Set(periods.map(item => item.id)).size !== 8) throw Error('插画清单不完整')
const folder = mkdtempSync(path.join(directory, '.building-'))
try {
  for (const theme of [...seasons, ...holidays]) {
    if (!/^[a-z-]+$/.test(theme.id)) throw Error('非法主题名')
    mkdirSync(path.join(folder, theme.id), { recursive: true })
    const colors = periods.map(period => {
      const key = theme.id + '/' + period.id
      const row = images.find(item => item.key === key)
      if (!row || !/^[a-z]+$/.test(period.id)) throw Error('缺少插画 ' + key)
      if (![row.background, row.ink, row.date].every(c => /^#[0-9a-f]{6}$/i.test(c))) throw Error('缺少配色 ' + key)
      if (row.mobile !== 'mobile/' + key + '.webp') throw Error('移动端插画路径错误 ' + key)
      const image = readFileSync(read(row.mobile))
      // export.cjs 的 cwebp 固定输出无透明通道的有损 VP8 帧，含窄屏用的顶部天空。
      if (image.length < 30 || image.toString('ascii', 0, 4) !== 'RIFF' || image.readUInt32LE(4) + 8 !== image.length
        || image.toString('ascii', 8, 16) !== 'WEBPVP8 ' || image.readUInt16LE(26) !== 1040
        || image.readUInt16LE(28) !== 440) throw Error('移动端 WebP 格式或尺寸错误 ' + key)
      writeFileSync(path.join(folder, key + '.webp'), image, { flag: 'wx' })
      return [row.background, row.ink, row.date]
    })
    // 深色版同主题八个时段共用文字区配色，主包只需一份。
    if (appearance === 'dark') {
      if (!colors.every(row => isDeepStrictEqual(row, colors[0]))) throw Error('深色文字区配色不一致 ' + theme.id)
      palettes[theme.id] = colors[0]
      continue
    }
    const shared = Object.keys(palettes).find(id => isDeepStrictEqual(palettes[id], colors))
    if (shared) slots[theme.id] = shared
    else palettes[theme.id] = colors
  }
  const fixed = {}, greetings = {}, dates = {}
  for (const { id, fixed: day, greeting } of holidays) {
    if (day) fixed[day] = id
    greetings[id] = greeting
  }
  // 只存每年变化的日期。保留农历节日与固定节日同日的记录。
  for (const entries of Object.values(calendar)) {
    for (const [id, day] of Object.entries(entries)) {
      if (fixed[day.slice(5)] !== id) dates[day] = id
    }
  }
  const rules = {
    seasons: seasons.map(s => s.id),
    periods: periods.map(({ id, start, greeting }) => ({ id, start, greeting })),
    fixed, dates, greetings,
  }
  // 两套图片分别发布，共用同一份节日和时段规则。拒绝把不匹配的资源写入另一个版本。
  if (!isDeepStrictEqual(current.seasons, rules.seasons)
    || !isDeepStrictEqual(current.periods.map(p => p.id), periods.map(p => p.id))
    || !isDeepStrictEqual(Object.keys(current.greetings).sort(), Object.keys(greetings).sort()))
    throw Error('两套外观的主题或时段不一致')
  const result = appearance === 'dark'
    ? { ...current, ...rules, dark: { version, palettes } }
    : { version, ...rules, slots, palettes, dark: current.dark }
  renameSync(folder, destination)
  writeFileSync(config, JSON.stringify(result, null, 2) + '\n')
} finally {
  rmSync(folder, { recursive: true, force: true })
}
console.log('后端图片与移动端选图规则已同步到 ' + version)
