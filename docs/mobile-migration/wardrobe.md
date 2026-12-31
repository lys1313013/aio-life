# 衣橱操作与移动端契约

## 衣物

[移动端衣橱](../../aio-life-mobile/src/pages/goods/wardrobe.uvue)与 [Web 衣橱](../../aio-life-front/apps/web-antd/src/views/wardrobe/index.vue)默认显示衣物。列表支持分类、季节、名称、颜色、品牌筛选和喜爱度、购入价排序。衣物入口保留照片预览、编辑和首页固定。单件衣物用 `fileId` 引用照片，备注字段为 `remark`，所有业务 ID 为字符串。

衣物接口见 [WardrobeController](../../aio-life-server/src/main/java/top/aiolife/wardrobe/api/WardrobeController.java)。衣物、分类与统计分别使用 `/wardrobe/items`、`/wardrobe/categories` 和 `/wardrobe/stats`。个人分类可挂在可用的一级分类下，`preset=true` 的公共预设在个人入口只读。

## 搭配（2026-12-23）

衣橱页切换到「搭配」，右下角新增进入 [编辑页](../../aio-life-mobile/src/pages/goods/wardrobe-outfit.uvue)。已有衣物的编辑页可用它搭配或按 `itemId` 查看相关搭配。两种模式、拖放、取景和场景规则见[衣橱需求](../衣橱需求方案.md)与[接口契约](../API参数规范.md#衣橱搭配)。首页和衣物分页仍只统计单件衣物。

衣物和搭配分别用顶部的排序按钮调整[个人列表顺序](../API参数规范.md#个人列表顺序)。拖动右侧手柄或点名称展开上下箭头，面板滚动到底自动续页。搭配不分固定组，至少有两套匹配时可调整。选择喜爱度排序后，在筛选中选「默认」再调整。

原图沿用衣物附件 `wardrobe_item_cover`。搭配编辑器只选衣橱中的衣物，保存失败保留草稿。触摸验证脚本见 [wardrobe-outfits.spec.js](../../aio-life-mobile/tests/e2e/wardrobe-outfits.spec.js)。

接口以 [WardrobeOutfitController](../../aio-life-server/src/main/java/top/aiolife/wardrobe/api/WardrobeOutfitController.java) 及生成契约为准。浏览器模拟数据测试、隔离库验证和原生真机验收分别记录。

## 早期衣物迁移验证（不含搭配）

`tests/wardrobe-contract.test.mjs` 3项通过：完整衣物字段、字符串长ID、非负购入价/季节校验、分类树/系统预设保护、复合筛选。Vue SFC parse/compileScript/compileTemplate 通过。

`tests/wardrobe-web.mjs` Chrome模拟API实际交互6/6通过：390/768/1440深浅主题，编辑失败保留输入并可重试、完整字段和季节数组/长categoryId提交、系统预设分类没有编辑入口、无横向溢出。截图 `aio-life-mobile/test-results/wardrobe/`。尚未模拟上传照片与真实删除/新增分类全流程，真实后端/微信/App仍待集成验收，不把上述源码和模拟证据称为全部平台闭环。

主审后补验：模拟 `/file/preview/999` 返回真实PNG，6组合均断言原生图片完成blob加载且naturalWidth>0，编辑提交保留fileId，失败可重试。鉴权下载仅在异步photo函数执行，模板绑定已完成下载的string缓存；onHide/token变化清缓存及表单并使旧回调失效；父分类排除所有后代，选择标签为完整父路径+[完整字符串ID]，避免同名映射。手机深色弹窗截图已人工查看，控件/错误/图片均可辨识。
