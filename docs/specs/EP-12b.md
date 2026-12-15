# EP-12b 内容需求：状态大小写不一致导致英文状态和操作按钮缺失

## 背景（总管已核对）
EP-12 第 3 轮版本已提交为 WIP。四项检查全绿。审核员以「测试文件只读」为由打回，但本任务允许修改测试文件（只要求已有用例名不删），且没有删除已有用例名，属于审核员误判。
浏览器里内容需求列表仍有问题：状态列显示英文 EXECUTING、CLAIMED，并且这两行没有任何操作按钮。
原因：后端 GET /api/content 返回的 status 大小写不统一，实测为 rejected、EXECUTING、CLAIMED、pooled、submitted。前端 STATUS_META、statusMeta、statusDotClass 以及 ContentDemandActions.vue 里的状态比较都用小写键（executing、claimed），大写状态匹配不到，于是显示原始英文，操作按钮也不出现。

## 要做的修改
1. apps/web/src/views/ContentDemandView.vue：查状态标签和圆点颜色时，把状态值统一转成小写再查 STATUS_META（例如 status.toLowerCase()）。未知状态仍显示原值。
2. apps/web/src/components/content/ContentDemandActions.vue：所有按 demand.status 判断显示哪些操作的比较，都按小写比较（不要修改传入的数据对象本身，可用一个计算属性得到小写状态）。操作的显示规则、权限规则不变。
3. 其他 components/content/* 里如果也按 status 比较，同样按小写比较。
4. 测试 apps/web/src/components/content/content-demand.spec.ts：新增用例：status 为 EXECUTING、CLAIMED（大写）时，列表显示「执行中」「认领/已认领」（与 STATUS_META 中 executing、claimed 的中文一致），并且操作按钮与小写状态时一致。已有用例名不得删除。不要 stub Teleport。
5. 如果方便，把 asDemand(row: unknown) 里的直接断言改成类型收窄；不是必须。

## 不要做
不改后端、api 文件、路由、layout、store；不用 any/@ts-ignore。

## 验收
lint、typecheck、全量 test、build 通过；浏览器里内容需求列表所有状态显示中文，EXECUTING、CLAIMED 行按权限显示对应操作。
