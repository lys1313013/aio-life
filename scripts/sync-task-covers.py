"""同步任务封面。Web 保存原图，移动端使用分包内文件，两端运行时独立。"""

import argparse
from pathlib import Path
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / 'aio-life-front/apps/web-antd/src/views/task-center/todo'
MOBILE = ROOT / 'aio-life-mobile/src/pages/tasks'
REQ = ROOT / 'aio-life-server/src/main/java/top/aiolife/record/pojo/req'
# key 已持久化，不能随展示文案一起改名。
GROUPS = {
    '工作学习': {
        'office': '办公',
        'code': '编程',
        'reading': '阅读',
        'design': '设计',
    },
    '运动健康': {
        'cycling': '骑行',
        'running': '跑步',
        'fitness': '健身',
        'swimming': '游泳',
    },
    '旅行户外': {
        'camping': '露营',
        'summit': '雪山',
        'beach': '海滩',
        'forest': '森林',
    },
    '日常生活': {
        'coffee': '咖啡',
        'cuisine': '美食',
        'living': '居家',
        'shopping': '购物',
    },
    '兴趣爱好': {
        'photography': '摄影',
        'music': '音乐',
        'cinema': '电影',
        'painting': '绘画',
    },
    '个人成长': {
        'finance': '理财',
        'planning': '计划',
        'goal': '目标',
        'zen': '冥想',
    },
    '渐变': {
        'gradient-dawn': '晨曦',
        'gradient-lagoon': '浅湾',
        'gradient-iris': '鸢尾',
        'gradient-sunset': '晚霞',
        'gradient-mint': '薄荷',
        'gradient-dusk': '暮光',
        'gradient-honey': '蜜桃',
        'gradient-polar': '极光',
    },
    '纯色': {
        'solid-lilac': '藤紫',
        'solid-pine': '松石',
        'solid-amber': '杏橙',
        'solid-blue': '湖水',
        'solid-rose': '蔷薇',
        'solid-teal': '青瓷',
        'solid-ochre': '秋麦',
        'solid-slate': '岩灰',
    },
}


def catalog(directory):
    keys = [key for group in GROUPS.values() for key in group]
    imports = [f"import art{index:02} from '{directory}/{key}.svg';"
               for index, key in enumerate(sorted(keys))]
    images = {key: f'art{i:02}' for i, key in enumerate(sorted(keys))}
    rows = [f"  {{ key: '{key}', name: '{name}', group: '{group}', src: {images[key]} }},"
            for group, items in GROUPS.items() for key, name in items.items()]
    return '\n'.join(['// 由 scripts/sync-task-covers.py 生成。', *imports, '',
                      'export const covers = [', *rows, '];', '',
                      'export const coverGroups = [...new Set(covers.map((item) => item.group))];', ''])


def outputs():
    keys = set()
    for group in GROUPS.values():
        for key in group:
            if key in keys:
                raise ValueError(f'封面键重复 {key}')
            keys.add(key)
            svg = (WEB / 'covers' / f'{key}.svg').read_bytes()
            if ElementTree.fromstring(svg).get('viewBox') != '0 0 460 210':
                raise ValueError(f'封面尺寸不符 {key}')
            yield MOBILE / 'static' / f'{key}.svg', svg
    yield WEB / 'cover-catalog.ts', catalog('./covers').encode()
    yield MOBILE / 'services/cover-catalog.ts', catalog('../static').encode()
    patterns = ['|'.join(items) for items in GROUPS.values()]
    value = '"\n            + "|'.join(patterns)
    yield REQ / 'TaskCoverKeys.java', f'''package top.aiolife.record.pojo.req;

/** 由 scripts/sync-task-covers.py 生成。空值表示不使用封面。 */
final class TaskCoverKeys {{
    static final String PATTERN = "{value}";

    private TaskCoverKeys() {{}}
}}
'''.encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    changed = []
    for path, data in list(outputs()):
        if not path.exists() or path.read_bytes() != data:
            changed.append(path.relative_to(ROOT))
            if not args.check:
                path.write_bytes(data)
    if changed and args.check:
        raise SystemExit('任务封面未同步\n' + '\n'.join(map(str, changed)))
    print(f'{sum(map(len, GROUPS.values()))} 个封面，更新 {len(changed)} 个文件')
