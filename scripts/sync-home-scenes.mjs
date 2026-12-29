// 仅在更换插画或历表时执行，日常构建不依赖主仓或 cwebp。
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const [, , source, version] = process.argv
if (!source || !/^v[1-9]\d*$/.test(version)) throw Error('用法：node scripts/sync-home-scenes.mjs <解压后的插画包目录> <新版本，如 v2>')
const pack = path.resolve(source)
const root = fileURLToPath(new URL('../', import.meta.url))
const catalog = JSON.parse(readFileSync(path.join(pack, 'manifest.json'), 'utf8'))
const { seasons, holidays, periods, images, calendar } = catalog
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
const folder = mkdtempSync(path.join(directory, '.building-'))
try {
  for (const theme of [...seasons, ...holidays]) {
    if (!/^[a-z-]+$/.test(theme.id)) throw Error('非法主题名')
    mkdirSync(path.join(folder, theme.id), { recursive: true })
    const colors = periods.map(period => {
      const key = theme.id + '/' + period.id
      const row = images.find(item => item.key === key)
      if (!row || !/^[a-z]+$/.test(period.id)) throw Error('缺少插画 ' + key)
      const svg = readFileSync(read(row.svg), 'utf8')
      const paper = svg.match(/<linearGradient id="wash"[^>]*>\s*<stop [^>]*stop-color="(#[0-9a-f]{6})"/i)?.[1]
      if (!paper) throw Error('缺少底色 ' + key)
      execFileSync('cwebp', ['-quiet', '-resize', '900', '234', '-q', '85', '-m', '5',
        read(row.png), '-o', path.join(folder, key + '.webp')])
      return [paper, row.ink, row.date]
    })
    const shared = Object.keys(palettes).find(id => JSON.stringify(palettes[id]) === JSON.stringify(colors))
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
  const result = {
    version, seasons: seasons.map(s => s.id),
    periods: periods.map(({ id, start, greeting }) => ({ id, start, greeting })),
    fixed, dates, greetings, slots, palettes,
  }
  renameSync(folder, destination)
  writeFileSync(config, JSON.stringify(result, null, 2) + '\n')
} finally {
  rmSync(folder, { recursive: true, force: true })
}
console.log('后端图片与移动端选图规则已同步到 ' + version)
