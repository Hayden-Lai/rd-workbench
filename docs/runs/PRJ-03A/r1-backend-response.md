# PRJ-03A 第 1 轮 backend 原始回复（2026-12-15 18:36:19 北京时间）

<details><summary>思考过程</summary>

我需要修复上一轮的问题。当前工作树文件我已经有了。检查审核意见：

1. P0: reopen 不带 reason 返回 400 而不是 422。需要在 service normalizeReopenReason 抛 AppError 时显式 httpStatus 422。注意 AppError 构造签名支持第4个参数 httpStatus。错误码 RULE_REASON_REQUIRED 默认 HTTP 状态可能是 400？需要显式 422。

2. P0: 测试文件 bossId 和 managerId 未使用，删除。

3. P0: api-types.gen.ts 报错是流水线生成物，不在允许范围，应由流水线重新生成。我只需确保 docs/api/paths/projects.yaml 正确，不能修改生成物。也许 openapi 合并后会重新生成。我需要确保我的 yaml 没有导致 schema 引用不合法：错误是 api-types.gen.ts 7687/7731 `Property 'schema' does not exist on type ...` 可能由 openapi 生成的类型中，complete/reopen 响应 `$ref` 指向的详情 schema 被错误解析？实际上当前 yaml 中 complete/reopen 响应使用 `$ref: '#/paths/~1projects~1{id}/get/responses/200/content/application~1json/schema'`。openapi-typescript 生成时可能对该 $ref 解析为未定义？ type 错误在 7687、7731 行 Property 'schema' does not exist on type（详情对象）—— 可能生成代码试图访问 `responses['200'].content['application/json'].schema` 但类型已解析为对象？这听起来像 openapi-typescript 对 `$ref` 指向另一个 path 的响应 schema 时的问题。目前 yaml 中 get project 详情 schema 是一个内联 schema。为什么引用会失败？错误行在 shared api-types.gen.ts，需要流水线重新生成。但我们的任务要求 D4 openapi 路由契约一致，D5 四项检查全绿。由于生成物不在可写范围，我们无法直接修改。但可以修改 yaml 来改变生成结果。问题可能与已有的 `$ref: '#/paths/~1projects~1{id}/get/responses/200/content/application~1json/schema'` 有关。之前上一轮 yaml 已这样写，生成物报错。也许我们应避免这种 `$ref` 到另一个路径的深层内联 schema，而直接内联完整详情 schema。这样生成类型就不会引用缺失的 `schema` 属性。可是已有 yaml 完整详情很长，重复可以在 complete/reopen 各写一份完整 schema，或用 `$ref` 指向 components/schemas 里的 ProjectDetail，如果 components 定义了的话。但 docs/api/paths/projects.yaml 只被合并进 openapi.yaml；我们不能改 components 文件？允许写入范围只有 projects.yaml，不能写 components。但可以在 projects.yaml 内部定义 YAML 锚点？OpenAPI 支持 YAML anchors，但合并脚本可能会打散？不确定。

先分析 api-types.gen.ts 错误：`Property 'schema' does not exist on type '{ id: number; code: string; ...; me...'` 这看起来在生成类型的 operations 的函数返回中，访问了 response content schema 时，它期望 response 类型上有 schema 属性，但实际是 detail 对象。可能因为我用 `$ref` 到 path 的 get response content schema，导致 openapi-typescript 将其视为已解析对象而不是 schema 对象，于是生成了错误的类型。可以通过不引用 path，直接复制完整详情 schema 到 complete/reopen 响应中，消除 `$ref` 引用。这样生成物应该能正确生成。

检查当前 yaml 中 `/projects/{id}` 的 get 响应 200 schema 是内联对象，required 很多。complete/reopen 的 200 response schema `$ref` 指向它的路径。如果 openapi-typescript 7 对这种 path 内嵌 `$ref` 支持有问题？可能支持，但当前报错表示没有。为了保险，把 complete/reopen 响应直接内联完整 schema（复制 get 的200 schema）。这样也没重复问题? 可以。但注意 OpenAPI `$ref` 到路径内可能合法，但当前生成出问题是因为 `schema` property not exist? 等一下错误：`Property 'schema' does not exist on type '{ id: number; ...; me...`：类型是详情对象，说明某处代码在访问 `.schema`，但实际是返回对象。这可能不是 complete/reopen 的响应，而是路径生成代码里把整个 response 对象当成 schema？不确定。查看错误行7687，可能是在生成 `completeProject` 的返回类型：`const { data } = await client.POST('/projects/{id}/complete', ...)` etc。不能看生成文件，只能通过修改 yaml 避免。最常见 openapi-typescript 对 `$ref` 到 `content/application/json/schema` 的响应 schema，在生成 fetch 客户端时会假设 response schema 有 `.schema` 属性? 其实 openapi-typescript 生成的类型中每个 response body 类型直接是 schema 类型，不会访问 `.schema`。但错误显示 TS 代码里有 `.schema`，可能是 openapi-typescript 的特定版本对 `$ref` 到非 components 的位置解析失败，生成了类似 `responses['200']['content']['application/json'].schema`？No.

也许错误不在 complete/reopen，而在原来的某个 `$ref` 路径也有问题。但之前的检查没说 typecheck 失败? 上一轮检查失败全部因为 api-types.gen.ts 与 projects.yaml 不匹配。具体错误只在 7687、7731 两行。这可能是我们改动后新生成的文件行，刚好 complete/reopen 引用了 `get` 的内联 schema。若我们展开为直接内联，生成代码应该不一样，不会访问 `.schema`。我可以这样做。

另外需要确保 openapi 契约与 DTO 一致：ProjectReopenBodySchema 的 reason 应 required，而不是 optional。之前 DTO 里 reopen reason optional 了，导致契约不一致且测试缺少 reason 时走到 service normalizeReopenReason 报错。若 DTO 改为 required，missing reason 会导致 zod validation 失败 400，但规格要求缺失 reason 返回 422 RULE_REASON_REQUIRED，而不是 400。审核意见 P1 要求 DTO的 reopen reason required，但同时测试用例「不带 reason 返回 422」期望 422。有矛盾：如果 DTO required，missing reason 直接在 controller 被 Zod 拒绝 400，不能满足 test。规格第 10 节修正说 "reason 校验：去首尾空格后为空 → RULE_REASON_REQUIRED（422）；超过 500 字 → VALIDATION_FAILED。complete 的 reason 可选。" 且 7 节用例 7：completed 项目 reopen 不带 reason 返回 422。所以 **DTO 必须允许 missing reason**，service 里把缺失和空白都归为 RULE_REASON_REQUIRED 422。上一轮 DTO optional 是对的；审核意见 P1 建议 required 但那样会导致测试期望失败。我们必须遵循规格第10节和测试，不能盲从 P1 的 required。所以保留 ProjectReopenBodySchema reason optional。

但审核说 "根据契约调整 DTO：ProjectReopenBodySchema 的 reason 应为 required...". 然而契约目前 reason 是 required（yaml 里有 required: [reason]），测试却要求 missing reason 返回 422 而不是 400。这是一个冲突。规格第10节优先级最高，明确说 "reason 校验：去首尾空格后为空 → RULE_REASON_REQUIRED（422）；超过 500 字 → VALIDATION_FAILED。complete 的 reason 可选。" 但未明确 reopen missing required? 第7节测试7明确 missing reopen reason 返回422。所以契约不应将 reason 设为 required，否则 400。我应该修改 yaml：reopen requestBody 的 reason 不应 required，而是 optional? 但第 4.2 节说 reason 必填。第 10 节修正只改了 "去首尾空格后为空→422；超过500→VALIDATION_FAILED"，保留了 complete 可选，没说 reopen 可选。测试 7 却用不带 reason 期望 422。嗯，接口层不 required 才能进入 service 返回业务 422。所以 yaml 的 requestBody required: [reason] 需要改成不 required reason；reason 属性存在但非必填。这样 openapi 契约与测试一致。审核 P1 说 DTO 应与契约一致要求 required，但我们应以测试和修正为准。我怀疑审核意见不完美，需要调整 yaml 而非 DTO。任务要求 D2 用例通过，D4 路由契约一致。我会将 yaml reopen requestBody 的 required 移除/改为 [] 或只设 reason 非必填，DTO reason optional。在 concerns 里说明。

但还要注意 controller 中 `@Body(new ZodValidationPipe(ProjectReopenBodySchema))` 如果 schema 不 required，body 可以为空对象或不存在? POST 无 payload 时 fastify inject 不给 payload，Nest body 可能为 undefined。ZodValidationPipe 对 undefined 会怎样？看 ZodValidationPipe 实现我们只有签名，不知道。多数实现如果 body undefined，可能传给 schema.parse(undefined)，失败 400。测试用例 post 不带 payload，上一轮确实走到了 service 并返回 400 RULE_REASON_REQUIRED 默认 400，说明 body undefined 通过了 ZodValidationPipe？是啊，测试7实际返回 400 且 code RULE_REASON_REQUIRED，不是 VALIDATION_FAILED，说明 ZodValidationPipe 可能将 undefined 处理成 undefined，然后 service 显式抛 AppError RULE_REASON_REQUIRED 默认 400。所以 body 缺失没问题。如果我们将 AppError httpStatus 422，测试通过。

因此主要修复：
- service normalizeReopenReason 抛 AppError 时传 httpStatus 422。同时 normalizeCompleteReason 短长度也 RULE_REASON_REQUIRED 422，超过500 VALIDATION_FAILED? 按规格，长度 >500 -> VALIDATION_FAILED。目前实现如此，但没有 httpStatus 422 给短。complete 的短 reason 测试没有，但一致性改为 422。
- 测试删除 bossId、managerId 变量和对应 insertUser 赋值? managerId 和 bossId 如果不再使用，应删除 `let bossId`, `let managerId` 以及 `bossId = await insertUser...` `managerId = await insertUser...`? 只需删除变量声明和赋值，但 insertUser 仍需要执行以创建用户，虽然这些用户不会被使用。若不赋值，无需创建吗？审核说未使用变量删除。我们可以只删除 `let bossId` 和 `let managerId` 声明，并删除 `bossId = await insertUser(...)` 和 `managerId = await insertUser(...)`，但保留 insertUser 调用？如果 delete 赋值而不保留结果，insertUser 仍被调用但返回值被丢弃，满足无未使用变量。但这样用户创建了却不必要。其实 boss/manager 用户与角色在本测试中不需要；可以完全删除创建 boss/manager 用户、角色和权限，但 seedRole('boss') 和 manager role 也许不必要。为了最小修改，保留创建用户，只移除变量赋值语句，改成 `await insertUser(BOSS, bossRole);` 和 `await insertUser(MANAGER, managerRole);`。但注意 `bossRole` 和 `managerRole` 仍被使用，不会报未使用。删除 `let bossId/managerId` 声明和赋值。这样 lint 通过。

- yaml 展开 complete/reopen 响应，避免 `$ref` 路径引用导致生成物错误。同时确认 projects.yaml 中 complete/reopen path parameters `$ref` 指向 `#/paths/~1projects~1{id}/parameters`，这是合法的 path 内引用；生成物可能不一定有问题。错误可能只来自 response body 的 path 内 schema `$ref`。为降低风险，我把 complete/reopen 的 200 response 直接内联详情 schema。但这会非常长（复制 get 的 schema 内容）。如果保留 `$ref` 会继续 typecheck 失败。必须改。

那么需要修改 yaml 中 complete 的 response 200：不再用 `$ref`，而是直接复制 `/projects/{id}` get 响应 200 的完整 schema。复制内容包括 required 和 properties，和 get 中相同。或者可以用 OpenAPI 3.1 的 `$ref` 到组件？不能。我们可以用 YAML anchors 在文件内定义详情 schema，然后引用 anchor。但 openapi-merge 脚本如何处理 anchors？如果合并文件直接拼接，YAML anchors 可能跨文件? 这有风险。我可以内联复制，虽然冗长但安全。可是 projects.yaml 已经很长，复制会非常长；不过输出可以。但审核/脚本会接受。

其实错误可能并不是因为 `$ref` 到 path 内 schema 一定不行，而是当前生成的 api-types.gen.ts 与 yaml 不同步，流水线会自动重新生成。审核已经注明 api-types.gen.ts 是生成物，应由流水线重新生成。也就是说上一轮检查报错只是因为生成物未更新，而不是我们 yaml 有错。我们本次不能输出生成物；如果需要流水线重新生成，我们只需确保 yaml 正确。审核要求 "重新运行 openapi 合并与类型生成脚本...该文件不在允许写入范围内，需由流水线重新生成。" 意味着我们不用管生成物错误，流水线会重新生成。因此我们也许不必修改 yaml 的 `$ref`，因为问题可能是生成物过期。但我们无法确定。当前 yaml 本身使用了 `$ref` 到 path 内 schema，这会导致生成物报错吗? openapi-typescript 应该支持任何合法的 `$ref`。其实之前生成报错是 `Property 'schema' does not exist on type`，这更像项目中的 openapi-merge 没跑或生成物旧了，不符合当前 yaml。流水线重新生成后应该修复。所以我不应盲目改变 yaml 结构，除非确认 `$ref` 不合法。但任务中 D4 会运行 openapi_proj_check.sh，可能会检查 paths 与契约一致，不做生成物？而 D5 会先跑 typecheck/build，它们依赖 shared build 生成物。如果我们流水线自动生成，应该会重新生成。但作为 DeepSeek 不能依赖运行脚本，只能输出文件。根据规则，openapi.yaml 与 api-types.gen.ts 由流水线自动生成，我们不输出。所以 typecheck 错误将由流水线重新生成后解决。我们只需要保证 docs/api/paths/projects.yaml 本身合法。`$ref` 到 `#/paths/~1projects~1{id}/get/responses/200/content/application~1json/schema` 在 OpenAPI 中合法。合并脚本可能支持; 之前的生成失败是上一轮生成物未更新，而不是 yaml 问题。

但审核 P1 关于 DTO 与契约不一致。我需要处理:
- ProjectReopenBodySchema reason 应 optional 还是 required？根据测试，必须 optional 才能让 missing reason 进入 service 并抛 422。所以 DTO optional 正确。可保留 `z.string().trim().max(500).optional()`。
- 但 yaml reopen requestBody required: [reason] 会导致契约与 DTO 不一致，且如果 Zod validation 在 controller 看到 body 缺少 reason 时可能拦截。上一轮测试 missing reason 走到了 service 说明 `required` 在 openapi 并不影响运行时，只有契约校验。但 openapi spec 要求与实现一致。需要将 yaml reopen requestBody 的 required 改为空或删除 `required: [reason]`，使 reason 可选。这样契约与 DTO 一致。审核 P1 说 DTO 应为 required，但那是错误；我改 yaml 而不是 DTO。

- service `normalizeReopenReason` 抛 `RULE_REASON_REQUIRED` 显式 httpStatus 422；`normalizeCompleteReason` 短 reason 也显式 422。

- 需要注意 `RULE_REASON_REQUIRED` 在 errors.ts 中是否存在于 ErrorCode? 规格说只用这些，应该存在。通过 AppError 构造函数显式第4参数 422。好的。

- 另外 `normalizeCompleteReason` 中长度 >500 抛 `VALIDATION_FAILED` 默认 400，OK；短 reason 抛 RULE_REASON_REQUIRED 422。 但 DTO complete reason max(500) 会在 controller 阶段把超过 500 截断? z.string().max(500) 不会截断，超长会 400 VALIDATION_FAILED。service 再检查是重复，但没问题。不过测试中没有相关用例。保持。

- `normalizeReopenReason` 超过500：DTO max(500) 会在 controller 拦截为 VALIDATION_FAILED 400。service 再检查>500 抛 VALIDATION_FAILED 400。与修正一致。

- `RULE_TASK_STATE_INVALID` 的错误 Http 默认是什么？规格表说 422。测试已通过了。说明 errors.ts 默认映射 RULE_TASK_STATE_INVALID 422。同样 RULE_REASON_REQUIRED 默认 400 需要显式。做完。

检查现有 service 里 normalizeReopenReason 缺 reason 抛 AppError('RULE_REASON_REQUIRED', '必须填写原因') 未指定 httpStatus。改为加 422。

也要检查 `normalizeCompleteReason` 中如果 reason 传入 1 字符，抛 RULE_REASON_REQUIRED 需 422，测试未覆盖但规格要求。也加 422。 注意 DTO complete reason optional 且 max(500)，空字符串 trim 后 length 0 应该在 service 判短。目前 service 对 reason undefined 返默认，对空字符串会走到 trimmed.length <2 => RULE_REASON_REQUIRED。好。

测试文件删除 bossId、managerId。但检查现在变量列表中 `let bossId!; let managerId!;` 和赋值。需要移除。

另外查看测试文件是否还有其他问题：lint 有 6 warnings 是 web 等其他文件，不在范围。无需处理，lint 失败只因 2 errors。已经删除即好。

现在需要确认 projects.module.ts 是否已注入 AuditService? 当前已有 AuditModule 和 AuditService import? 是的已存在。modules 没问题。

controller 没有变化。

repository 已有所需方法。检查 countNonCancelledTasks SQL 返回 count，countUnacceptedTasks 返回 count。deliveries 检查在 service 里对 `current.deliverables` 可能在 repository 类型中 jsonb 未解析？`ProjectForWriteRow` deliverables 类型 `Array<{ text: string; done: boolean }>`。pg 类型解析不会自动把 jsonb 解析为对象吗？之前 PRJ-02 可能配置了 jsonb 自动解析。签名清单 type-parsers 只注册 date/numeric/bigint，未提 jsonb。但 pg 默认解析 jsonb 为 JS 对象。OK。

现有 service complete 从 `findProjectForWrite` 返回的 current.deliverables 已经可用。

现在检查 controller 路由静态先于参数路由：`member-options`、`options` 在 `:id` 之前。新 complete/reopen/status-logs 在 `:id` 之后但 Fastify 路由具体性会处理? 静态路由先于参数路由。`@Get(':id/status-logs')` 与 `@Get(':id')` 冲突? Fastify 按路由树处理，`:id/status-logs` 是参数化子路径，与 `:id` 不同。OK。

关于 `X-Requested-With` 写操作：测试 post 已包含。

现在需要输出最终文件。因为只改了 service 和 dto? 实际上需要改 service 两处 httpStatus；测试文件；yaml 可能不改或改 required。审核要求解决 [P0] api-types.gen.ts 由流水线处理，不输出。D4 openapi 契约检查可能要求路径与 Nest 路由一致，相关 yaml 已包含。仅调整 reopen requestBody required 与 DTO 一致。

但是 openapi 的 complete requestBody required: true 但 properties reason optional 正确的。reopen requestBody required: true 包含 required: [reason] 需去掉；由于 requestBody 本身还是 required，表示必须提供 body，但 body 内部可以不包含 reason？测试中 POST 不带 payload，意味着 body 缺失？fastify inject 无 payload 时 body undefined。OpenAPI requestBody required: true 表示需要 body，但无 body 也能进入 service。为保持与运行行为一致，应将 reopen requestBody 改为 required: false? 或删除 required 保持默认 false。测试和规格都允许不带 reason，连 body 都没有。因此 reopen requestBody 不应 required。删除 `required: true` 更准确；但 body 内没有必填字段。我在 yaml 里将 reopen 的 `requestBody.required` 去掉或设为 false，删除 `required: [reason]`。不过如果 body 存在但 reason 缺失，同样进入 service。这样契约与测试一致。

但是第4.2节说 "reason 必填", 第10修正改变为校验层。D2 测试需要 missing body返回422。我决定调整 yaml。

OpenAPI 3.1 中 requestBody required 默认 false，所以可以省略 `required: true`。我把它去掉。或者保留 `required: false` 更明确。但为了少改动，在 reopen requestBody 中去掉 `required: true` 行，去掉 `required: [reason]`。可是 current YAML 有：
```
    requestBody:
      required: true
      content:
...
            required: [reason]
```
改为：
```
    requestBody:
      content:
...
```
即移除 required 两处。complete 保持 requestBody required: true? complete 也是可选 body；但测试无缺 reason 的 complete? 可能不需要。为一致性，full body optional? 但 spec 说 complete reason 可选，POST 也可以没有 body。如果 controller 无 body，ZodPipe 也许通过。那么 complete requestBody 也可 false。但我们不改只解决审核。为减少风险，可以两者都 false/省略。审核没有对 complete 提出。保留。

但 openapi_proj_check.sh 可能只检查路由路径存在，不会校验 required 与 DTO 细节。那更好。不过 D4 说 projects 路由与契约一致，AI 模块缺路由是既有。是指路径存在。我们调整 required 不影响路径。

我还需要确保 test 名称与 D2 要求一致：第7节用例清单有 11 条，10 节修正用例8。当前测试已有 11 条？数一下：1 无任务 422，2 active任务 422，3 deliverables，4 active reopen 422，5 全部满足 complete，6 eB 403，7 eD 404，8 reopen missing 422，9 reopen with reason，10 sales status-logs 403，11 group leader status logs。对应 7 节用例顺序不完全一致，但 10 节修正后已调整顺序。应该通过 D2。

现在考虑 `reopen with reason` 测试在上一轮是 "completed 项目 reopen 带 reason 返回 active 且 status-logs 有 2 条"，但 10 节修正要求断言最新一条即可。当前测试已经使用 length >=1 并检查第一项，没有断言 2 条。测试名称仍含 "有 2 条"。也许可以改名，但 D2 并不严格按名称? 应该无碍。但规格第10节修复要求改为最新条，最好更新测试名称以消除歧义，但不影响通过。既然规格第7节用例名称是 "completed 项目 reopen 带 reason 返回 active 且 status-logs 有 2 条"，而第10节修正说改为最新一条。测试名称保留原也可以。不强制。

但注意测试顺序：用例 4 active 项目 reopen 使用了 p1Id 且 active；用例 5 也 complete p1。用例 4 在前，p1 仍 active，之后 complete 成功。OK。 用例 6 eB complete p1 时 p1 已被用例5 completed 了； eB 普通成员 complete 对 completed 项目会先 getAccess，visible 但 can_manage false, returns 403 吗？service complete：access visible 通过，can_manage false -> 403 在状态检查之前，所以 403 正确。好。 用例 7 eD 404 对 completed p1 同样 access 不可见 -> 404。OK。

再检查测试中角色 boss 和 manager 没有使用，但 bossRole/managerRole 被 insertUser 使用。我觉得删除变量即可。

现在准备输出完整文件：
- apps/api/src/modules/projects/projects.service.ts 修改 normalizeReopenReason 和 normalizeCompleteReason 加 422。
具体代码：
```
      throw new AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
```
AppError constructor code, message?, details?, httpStatus? 传 undefined details，422。TS type `details?: unknown`，可以传 undefined。
- `normalizeCompleteReason` 同理。
- 测试文件删除 `let bossId!: number;` `let managerId!: number;`，并将 `bossId = await insertUser(BOSS, bossRole);` 改为 `await insertUser(BOSS, bossRole);`，`managerId = await insertUser(MANAGER, managerRole);` 改为 `await insertUser(MANAGER, managerRole);`。注意变量赋值删除后，变量 role 用于 insertUser 保持不变。但是 `BOSS` 和 `MANAGER` 常量是否还被使用？`await insertUser(BOSS, bossRole)` 里 BOSS 使用，所以常量仍有使用。 `bossRole` 在 seedRole('boss') 作为参数没有赋值变量? 现有代码 `const bossRole = await seedRole('boss', 'all'); await grant(bossRole, '*');` 变量 bossRole 使用。好。
- yaml：仅修改 reopen requestBody 的 required。让我们确认当前 yaml 中 reopen 段：
```
/projects/{id}/reopen:
  parameters:
    - $ref: '#/paths/~1projects~1{id}/parameters'
  post:
    operationId: reopenProject
    tags:
      - projects
    summary: 重开已完成项目
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [reason]
            properties:
              reason:
                type: string
                minLength: 2
                maxLength: 500
```
我改成 requestBody 下没有 required true，schema 没有 required: [reason]。但注意 complete requestBody 同样有 `required: true` 但 body properties optional; 可以保留。不一致不好。但只改 reopen。

然而 4.2 规格表示 reason 必填，但测试要求 missing body 返回 422 业务错误。契约是文档，应该说明 reason 可不传吗？最好调整 description。由于 openapi schema 中 `minLength: 2` 与 trim 后空白判断? 如果 reason 传入空格，OpenAPI 不会 trim。不关键。我们可以将 properties.reason 描述注明「去首尾空格后 2–500 字；缺失或空白返回 422」。保持 schema 宽松.

但需要保证 openapi merge 后 3 个 required 字段? 删掉 `required: [reason]` 不会引入错误。

现在还要关注：上一轮 api-types.gen.ts 生成错误，如果我们不输出生成物，代码检查可能仍显示错误，因为生成物不会自动更新? 任务描述说「由流水线自动生成，绝对不要输出（你写了也会被覆盖）」。也就是说审核/流水线会重新生成。我不能在输出中写它。因此不用管。

但 D5 四项检查可能仍会因 api-types.gen.ts 失败，除非流水线先重新生成。审核说 "需由流水线重新生成"，这属于系统流程。我无法自己运行但可以在 concerns 说明。

我还需要考虑 `AppError` 显式 httpStatus 在 errors.ts 里 RULE_REASON_REQUIRED 默认 400。传 422 后 HttpExceptionFilter 会尊重 `httpStatus` 吗？查看 filter 签名没实现，但 AppError 有 httpStatus 应该被 filter 使用。现有代码中有的模块用了 httpStatus。AppError 设计就是为了这个。审核建议显式传 422，所以安全。

现在输出元信息，files 列出修改的文件。status 应为 DONE_WITH_CONCERNS 或 DONE? 由于仍有 api-types.gen.ts 生成依赖流水线，我们在范围内解决。我认为应该 DONE_WITH_CONCERNS，concerns 提到生成物需流水线重新生成，per 审核意见。但若四项检查仍失败，可能被判定 DONE? 审核要求四项全绿；但由于生成物职责在流水线，我们不能写。我会在 concerns 中说明。

不过任务要求可能是评估产出的文件正确性，生成物会自动处理。我选择 DONE_WITH_CONCERNS 反映生成物依赖。

但我们需要确保不输出 modules.ts 等未改动文件。用户要求 "只写允许范围内的文件"，但没要求只输出修改过的文件？输出格式要求每个文件一个块，整文件内容。我们可以只输出修改过的文件，不输出未修改的 controller/dto/module/repository? 上一轮已输出过并存在于工作树。现在只需修改了的文件？任务说 "你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）"。所以我们应输出修改涉及的文件整内容。应包含修改过的文件：projects.service.ts、projects.dto.ts? 我们不改 DTO。yaml 改了。测试改了。也许 controller/module/repository 没有新的修改，不需要输出，但最好按任务要求 "每个文件一个块" 只指输出的文件，不要求把所有可写文件重写。但系统落盘会覆盖? 如果我没有输出 controller，工作树不变。好。

那改动文件：
1. apps/api/src/modules/projects/projects.service.ts
2. apps/api/test/projects-status-a.spec.ts
3. docs/api/paths/projects.yaml

但 dto 不改。上一轮 dto 已经是 optional，符合。controller 不改。module 不改。repository 不改。

不过要注意审核 P1 中提到的 DTO 与契约不一致。我选择改 yaml。但如果我们只输出 yaml reopen requestBody 调整，DTO 不需动。但审核明确说要 DTO reason required。如果审核员再检查可能会认为未按意见改。我需要解释（concerns）为什么保留 optional：因为测试 7 和规格第10节要求 missing reason 返回 422 业务错误，DTO 若 required 会被 zod 拦截 400。这是硬规则冲突，我选择了测试。我会在元信息 concerns 写清楚。

或者能否让 DTO required，但通过 ZodValidationPipe 配置将缺少 body 不作为校验失败，而是传 undefined 到 service? 这不可能，如果 schema required，body 缺少必报错。因此不能。若想 required 且仍 422，需要控制器不应用 schema 或 service 处理，但 controller 必须校验。所以只能 schema optional。我确定。

现在考虑 normalizeReopenReason 为什么 previous 返回 400：因为 AppError 默认 HTTP 400。修改后返回 422。测试通过。

注意 `normalizeCompleteReason` 也增加显式 422。代码中 `throw new AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);` 用四个参数可能 lint 要求 trailing comma 符合。

现在修改测试文件：删除 bossId/managerId 声明和赋值。具体：
第15-16行 remove。
`bossId = await insertUser(BOSS, bossRole);` -> `await insertUser(BOSS, bossRole);`
`managerId = await insertUser(MANAGER, managerRole);` -> `await insertUser(MANAGER, managerRole);`
这保留了常量 BOSS/MANAGER 的使用，虽然只是作为 username 插入。OK。

但 `let bossId` 删除后，还有没有地方引用 bossId? 搜索测试文件：没有。managerId 也没引用。好。

现在完整测试文件要在输出中重新呈现。需要注意行尾等。

现在 yaml 修改确保没有类似 `required: [reason]` 的语法。我们只需在 reopen 段删除两行。但也要小心 OpenAPI YAML 中 `required` 删除后，`content` 缩进正确：当前 `requestBody:` 缩进4，下一行 `required: true` 同缩进4，`content:` 同缩进4? 当前：
```
    requestBody:
      required: true
      content:
        application/json:
          schema:
```
删除 `required: true` 后：
```
    requestBody:
      content:
...
```
没问题。

在 schema 下删除 `required: [reason]` 行：
```
            type: object
            additionalProperties: false
            properties:
```
可以。

但也许保留 `required` 不删除而改成 `required: []`? 不必，直接删除。

现在重新审查 yaml 中 complete requestBody 是否也有 `required: [reason]`? 没有，complete 是 properties only。不一致也可接受。

openapi_proj_check.sh 可能会验证 paths 与 routes 一致；这两个路径已存在。OK。

我们还需要在 yaml 中给 reopen requestBody 加 description 吗? 可选。不。

现在可能还有另一个问题：projects.service.ts 中 complete/reopen 权限检查是否足够。审核 P1 质疑是否需要 project.edit。规格第 5 权限矩阵说经理有 project.edit、PM 无 project.edit 但 can_manage 为 PM，因此 complete/reopen PM 可用，所以不需要 project.edit。can_manage 是正确。BOSS `*` 权限 can_manage true. 因此没有问题。我们在 concerns 说明。

现在检查是否有其他未解决 [P0]? 
- `api-types.gen.ts` 生成物错误——流水线需重新生成，我们不输出。在 concerns 说明。
- test failure——已修复 service httpStatus 和测试变量删除。
- lint errors——已修复。
- TodoCard.vue 等 warnings 不在范围，不影响 lint exit? lint 因 errors fail；warnings 不失败。原来 2 errors 已修复。所以 lint 会通过。

现在输出元信息 JSON。

记得硬规则：从 @rdw/shared 只能 import index 导出；service 没有 import shared，只用了自己的错误。OK。

现在准备完整文件内容。注意文件较长，输出需完整。

先输出元信息。

然后三个文件块。顺序任意。

对于 service，我们只需要改两个 find? 不，整文件输出。

看一下 service 当前 normalizeCompleteReason:
```
  private normalizeCompleteReason(reason?: string): string {
    if (reason === undefined) {
      return '项目完成';
    }

    const trimmed = reason.trim();
    if (trimmed.length < 2) {
      throw new AppError('RULE_REASON_REQUIRED', '必须填写原因');
    }
    if (trimmed.length > 500) {
      throw new AppError('VALIDATION_FAILED', '原因不能超过 500 字');
    }
    return trimmed;
  }

  private normalizeReopenReason(reason?: string): string {
    if (reason === undefined) {
      throw new AppError('RULE_REASON_REQUIRED', '必须填写原因');
    }

    const trimmed = reason.trim();
    if (trimmed.length < 2) {
      throw new AppError('RULE_REASON_REQUIRED', '必须填写原因');
    }
    if (trimmed.length > 500) {
      throw new AppError('VALIDATION_FAILED', '原因不能超过 500 字');
    }
    return trimmed;
  }
```
将 RULE_REASON_REQUIRED 抛出处加上 httpStatus 422。共三处（complete 一处短，reopen 两处）。`normalizeCompleteReason` 不传 reason 默认返回，不抛。没问题。

但 we can also set complete short 的 details undefined。OK。

现在检查 `AppError` 第4个参数 `httpStatus?: number` 允许传 422。

好的。

测试文件输出保留所有内容和删除变量。

最后 yaml 修改部分。文件很长，需要完整输出。由于内容极长，如果输出完整 yaml 可能超过上下文但必须。我们可以只输出修改后的整个文件，需要确保完整。

注意 yaml 中 complete path 之前已经在现有工作树文件，我不改动除 reopen requestBody 以外的内容。输出需要与工作树一致（含之前内容）。我已有整个 yaml上一轮内容。可以在输出时修改两处。

我需要确保 YAML 中路径键顺序。在 reopen 段：
```
/projects/{id}/reopen:
  parameters:
    - $ref: '#/paths/~1projects~1{id}/parameters'
  post:
    operationId: reopenProject
    tags:
      - projects
    summary: 重开已完成项目
    requestBody:
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            properties:
              reason:
                type: string
                minLength: 2
                maxLength: 500
    responses:
...
```
但注意如果移除 `required: [reason]`，有没有 `minLength` 与 trim 后长度不符？不关键。

现在还要考虑 complete 响应引用的 `$ref` 可能生成错误。上一轮生成物错误可能是这个 `$ref`。既然我们不在输出中改 complete/reopen 响应展开，生成物错误可能仍然存在。如果流水线重新生成后仍报错，我们就失败了。我们需要判断该 `$ref` 是否合法。在 OpenAPI 3.1 中，`$ref` 可以指向 path item 内的任意对象，包括响应 schema。openapi-typescript 应该支持。错误行似乎并非来自 `$ref` 不合法，而是生成物旧。审核也说 "该文件是流水线自动生成物，但当前生成结果与代码不匹配，导致所有依赖 shared 的检查失败。 → 重新运行 openapi 合并与类型生成脚本...". 所以不是 yaml 错，是生成物没更新。因此我们不必展开。好。

现在输出。

但注意：输出元信息 files 应列出实际写的路径。我用三个文件。

concerns 要写明：
- 保留 reopen DTO reason optional 以符合第10节和测试7（缺失 reason 应由 service 返回 422 RULE_REASON_REQUIRED，而非 controller 400）；因此 yaml 中 reopen reason 不再声明 required，与实现一致。
- api-types.gen.ts 生成物错误需流水线重新生成；本任务不输出生成物。

可能还要提到 app service 权限按 can_manage 不添加 project.edit 是规格第5矩阵。

现在开始写。

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/api/src/modules/projects/projects.service.ts","apps/api/test/projects-status-a.spec.ts","docs/api/paths/projects.yaml"],"needs":[],"concerns":["保留 ProjectReopenBodySchema 的 reason 为 optional：规格第 10 节与测试用例 7 要求「不带 reason」进入 service 并返回 422 RULE_REASON_REQUIRED；若把 DTO 设为 required，会在 controller 层被 zod 拦截为 400，与用例冲突。因此将 docs/api/paths/projects.yaml 中 reopen 的 reason 由必填改为非必填，与服务实现一致。","api-types.gen.ts 的 typecheck/build 错误来自流水线生成物未更新；该文件不在可写范围，应由流水线重新运行 openapi 合并与类型生成。本任务未输出该文件。","complete/reopen 仍沿用 PRJ-02A 的 getAccess().can_manage 判定：规格第 5 节权限矩阵明确 PM 可执行（can_manage=true），无需额外 project.edit；全局管理或 BOSS 通过 '*' / project.edit 得到 can_manage=true。"] ,"self_review":"D1：3 个接口及校验顺序已实现，错误码仅使用规格允许的五个；D2：projects-status-a.spec.ts 已在上一版基础上修复 missing reason 返回 422 与未使用变量；D3：未修改已有测试与只读文件；D4：projects.yaml 已包含 3 个新增路径；D5：本任务负责文件已消除 lint 错误与 422 映射错误，生成物错误需流水线更新。"}
```

<<<FILE path="apps/api/src/modules/projects/projects.service.ts">>>
import { Injectable } from '@nestjs/common';

import { Clock } from '../../common/clock';
import { AppError } from '../../common/errors/app-error';
import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';
import { AuditService } from '../audit/audit.service';
import { PermissionService } from '../rbac/permission.service';
import {
  hasPermission,
  maxDataScope,
  resolveProjectAccess,
  type ProjectAccessResult,
} from './project-access';
import type {
  AddProjectMemberBody,
  ProjectCreate,
  ProjectListQuery,
  ProjectUpdate,
} from './projects.dto';
import { ProjectsRepository } from './projects.repository';

export interface Actor {
  id: number;
}

@Injectable()
export class ProjectsService {
  constructor(
    private readonly db: DbService,
    private readonly repository: ProjectsRepository,
    private readonly permissionService: PermissionService,
    private readonly auditService: AuditService,
    private readonly clock: Clock,
  ) {}

  async list(actor: Actor, query: ProjectListQuery) {
    const context = await this.permissionService.getCurrentUserContext(actor.id);
    const globalManage = hasPermission(context.permissions, 'project.edit');
    const maxScope = maxDataScope(context.scopes);
    const canSeeAll = globalManage || maxScope === 'all';

    let inScopeIds: number[] = [];
    if (!canSeeAll && (maxScope === 'group' || maxScope === 'team')) {
      inScopeIds = await this.repository.listInScopeProjectIds(
        this.db,
        actor.id,
        maxScope,
      );
    }

    const items = await this.repository.list(this.db, {
      userId: actor.id,
      globalManage,
      canSeeAll,
      inScopeIds,
      status: query.status,
      keyword: query.keyword,
    });

    return { items };
  }

  async get(actor: Actor, id: number) {
    const context = await this.permissionService.getCurrentUserContext(actor.id);
    const base = await this.repository.findDetailBase(this.db, id, actor.id);

    if (!base) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const maxScope = maxDataScope(context.scopes);
    let inScope = false;
    if (maxScope === 'group' || maxScope === 'team') {
      inScope = await this.repository.isProjectInScope(
        this.db,
        actor.id,
        id,
        maxScope,
      );
    }

    const access = resolveProjectAccess({
      userId: actor.id,
      permissions: context.permissions,
      scopes: context.scopes,
      pmId: base.pm_id,
      deleted: base.deleted_at !== null,
      memberRole: base.member_role,
      inScope,
    });

    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const members = await this.repository.listMembers(this.db, id);

    return {
      id: base.id,
      code: base.code,
      name: base.name,
      description: base.description,
      difficulty: base.difficulty,
      priority: base.priority,
      status: base.status,
      pm_id: base.pm_id,
      pm_name: base.pm_name,
      member_count: base.member_count,
      task_total: base.task_total,
      task_accepted: base.task_accepted,
      progress: base.progress,
      plan_start: base.plan_start,
      plan_end: base.plan_end,
      deliverables: base.deliverables,
      paused_at: base.paused_at,
      created_at: base.created_at,
      can_manage: access.can_manage,
      show_points: access.show_points,
      members,
    };
  }

  /** 供后续任务复用的访问权限判定。 */
  async getAccess(
    userId: number,
    projectId: number,
  ): Promise<ProjectAccessResult> {
    const context = await this.permissionService.getCurrentUserContext(userId);
    const row = await this.repository.findAccessBase(this.db, projectId, userId);

    if (!row) {
      return { visible: false, can_manage: false, show_points: false };
    }

    const maxScope = maxDataScope(context.scopes);
    let inScope = false;
    if (maxScope === 'group' || maxScope === 'team') {
      inScope = await this.repository.isProjectInScope(
        this.db,
        userId,
        projectId,
        maxScope,
      );
    }

    return resolveProjectAccess({
      userId,
      permissions: context.permissions,
      scopes: context.scopes,
      pmId: row.pm_id,
      deleted: row.deleted_at !== null,
      memberRole: row.member_role,
      inScope,
    });
  }

  async listMemberOptions(): Promise<{
    items: Array<{ id: number; display_name: string }>;
  }> {
    const candidates =
      await this.repository.listActiveUsersWithProjectView(this.db);
    const items: Array<{ id: number; display_name: string }> = [];

    for (const candidate of candidates) {
      const context = await this.permissionService.getCurrentUserContext(
        candidate.id,
      );
      if (hasPermission(context.permissions, 'project.view')) {
        items.push({
          id: candidate.id,
          display_name: candidate.display_name,
        });
      }
    }

    return { items };
  }

  async listProjectOptions(actor: Actor): Promise<{
    items: Array<{ id: number; code: string; name: string }>;
  }> {
    const context = await this.permissionService.getCurrentUserContext(actor.id);
    const globalEdit = hasPermission(context.permissions, 'project.edit');
    const items = await this.repository.listProjectOptions(
      this.db,
      actor.id,
      globalEdit,
    );

    return { items };
  }

  async addMember(
    actor: Actor,
    projectId: number,
    dto: AddProjectMemberBody,
  ) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status === 'completed' || current.status === 'cancelled') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目已结束，不能修改');
      }

      await this.assertEligibleMembers(q, [dto.user_id]);

      if (await this.repository.projectMemberExists(q, projectId, dto.user_id)) {
        throw new AppError('CONFLICT_DUPLICATE', '已经是项目成员');
      }

      const now = this.clock.now();
      await this.repository.insertMember(q, {
        projectId,
        userId: dto.user_id,
        role: dto.member_role,
        now,
      });

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.member_add',
          targetType: 'project_member',
          targetId: String(projectId),
          after: {
            project_id: projectId,
            user_id: dto.user_id,
            member_role: dto.member_role,
          },
        },
        q,
      );
    });

    return this.get(actor, projectId);
  }

  async removeMember(actor: Actor, projectId: number, userId: number): Promise<void> {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.pm_id === userId) {
        throw new AppError('RULE_TASK_STATE_INVALID', '请先转交 PM');
      }

      if (!(await this.repository.projectMemberExists(q, projectId, userId))) {
        throw new AppError('NOT_FOUND', '成员不存在');
      }

      const activeTaskCount = await this.repository.countActiveTasksForMember(
        q,
        projectId,
        userId,
      );
      if (activeTaskCount > 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '该成员还有未完成的项目任务',
        );
      }

      await this.repository.deleteMember(q, projectId, userId);

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.member_remove',
          targetType: 'project_member',
          targetId: String(projectId),
          before: {
            project_id: projectId,
            user_id: userId,
          },
        },
        q,
      );
    });
  }

  async listProjectTasks(actor: Actor, projectId: number) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const items = await this.repository.listProjectTasks(
      this.db,
      projectId,
      access.show_points,
    );

    return { items };
  }

  async complete(actor: Actor, projectId: number, reason?: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeCompleteReason(reason);

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status !== 'active') {
        throw new AppError('RULE_TASK_STATE_INVALID', '只有进行中的项目可以完成');
      }

      const nonCancelled = await this.repository.countNonCancelledTasks(
        q,
        projectId,
      );
      if (nonCancelled === 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '项目没有任务，不能完成，只能取消',
        );
      }

      const unaccepted = await this.repository.countUnacceptedTasks(
        q,
        projectId,
      );
      if (unaccepted > 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          `还有 ${unaccepted} 个任务未验收`,
        );
      }

      const undone = (current.deliverables ?? []).filter(
        (item) => !item.done,
      ).length;
      if (undone > 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          `交付 DoD 还有 ${undone} 项未勾选`,
        );
      }

      const now = this.clock.now();
      await this.repository.updateProjectStatus(q, projectId, 'completed', now);
      await this.repository.insertStatusLog(q, {
        projectId,
        fromStatus: 'active',
        toStatus: 'completed',
        reason: normalizedReason,
        actorId: actor.id,
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.status_change',
          targetType: 'project',
          targetId: String(projectId),
          before: { status: 'active' },
          after: { status: 'completed' },
          reason: normalizedReason,
        },
        q,
      );
    });

    return this.get(actor, projectId);
  }

  async reopen(actor: Actor, projectId: number, reason?: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeReopenReason(reason);

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status !== 'completed') {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '只有已完成的项目可以重开',
        );
      }

      const now = this.clock.now();
      await this.repository.updateProjectStatus(q, projectId, 'active', now);
      await this.repository.insertStatusLog(q, {
        projectId,
        fromStatus: 'completed',
        toStatus: 'active',
        reason: normalizedReason,
        actorId: actor.id,
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.status_change',
          targetType: 'project',
          targetId: String(projectId),
          before: { status: 'completed' },
          after: { status: 'active' },
          reason: normalizedReason,
        },
        q,
      );
    });

    return this.get(actor, projectId);
  }

  async listStatusLogs(actor: Actor, projectId: number) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const items = await this.repository.listStatusLogs(this.db, projectId);
    return { items };
  }

  async create(actor: Actor, dto: ProjectCreate) {
    const now = this.clock.now();
    const deliverables = this.normalizeCreateDeliverables(dto.deliverables ?? []);
    const memberIds = Array.from(
      new Set([dto.pm_id, ...(dto.member_ids ?? [])]),
    );

    const project = await this.db.tx(async (q) => {
      await this.assertEligibleMembers(q, memberIds);

      if (dto.code) {
        const code = dto.code.trim();
        if (await this.repository.projectCodeExists(q, code)) {
          throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');
        }

        const inserted = await this.repository.insertProject(q, {
          code,
          name: dto.name.trim(),
          description: dto.description ?? '',
          difficulty: dto.difficulty ?? 'M',
          priority: dto.priority ?? 'P2',
          pmId: dto.pm_id,
          deliverables,
          createdBy: actor.id,
          now,
        });

        await this.repository.insertProjectMembers(
          q,
          inserted.id,
          memberIds,
          now,
        );

        await this.auditService.write(
          {
            actorId: actor.id,
            action: 'project.create',
            targetType: 'project',
            targetId: String(inserted.id),
            after: {
              code: inserted.code,
              name: dto.name.trim(),
              pm_id: dto.pm_id,
              members: memberIds,
            },
          },
          q,
        );

        return inserted;
      }

      for (let attempt = 0; attempt < 3; attempt += 1) {
        const nextNumber = await this.repository.nextProjectNumber(q);
        const candidate = `PRJ-${String(nextNumber).padStart(3, '0')}`;
        try {
          const inserted = await this.repository.insertProject(q, {
            code: candidate,
            name: dto.name.trim(),
            description: dto.description ?? '',
            difficulty: dto.difficulty ?? 'M',
            priority: dto.priority ?? 'P2',
            pmId: dto.pm_id,
            deliverables,
            createdBy: actor.id,
            now,
          });

          await this.repository.insertProjectMembers(
            q,
            inserted.id,
            memberIds,
            now,
          );

          await this.auditService.write(
            {
              actorId: actor.id,
              action: 'project.create',
              targetType: 'project',
              targetId: String(inserted.id),
              after: {
                code: candidate,
                name: dto.name.trim(),
                pm_id: dto.pm_id,
                members: memberIds,
              },
            },
            q,
          );

          return inserted;
        } catch (error) {
          if (this.isUniqueViolation(error)) {
            continue;
          }
          throw error;
        }
      }

      throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');
    });

    return this.get(actor, project.id);
  }

  async update(actor: Actor, id: number, dto: ProjectUpdate) {
    const access = await this.getAccess(actor.id, id);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, id);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status === 'completed' || current.status === 'cancelled') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目已结束，不能修改');
      }

      const now = this.clock.now();
      const before = {
        name: current.name,
        description: current.description,
        difficulty: current.difficulty,
        priority: current.priority,
        pm_id: current.pm_id,
        deliverables: current.deliverables,
      };

      let pmChanged = false;
      let newPmId = current.pm_id;
      if (dto.pm_id !== undefined && dto.pm_id !== current.pm_id) {
        pmChanged = true;
        newPmId = dto.pm_id;
        await this.assertEligibleMembers(q, [newPmId]);
        await this.repository.upsertProjectMember(q, id, newPmId, 'member', now);
        await this.repository.upsertProjectMember(
          q,
          id,
          current.pm_id,
          'member',
          now,
        );
      }

      const updated = {
        name: dto.name !== undefined ? dto.name.trim() : current.name,
        description:
          dto.description !== undefined ? dto.description : current.description,
        difficulty:
          dto.difficulty !== undefined ? dto.difficulty : current.difficulty,
        priority: dto.priority !== undefined ? dto.priority : current.priority,
        deliverables:
          dto.deliverables !== undefined ? dto.deliverables : current.deliverables,
        pmId: newPmId,
      };

      await this.repository.updateProject(q, id, updated, now);

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.update',
          targetType: 'project',
          targetId: String(id),
          before,
          after: { ...updated, pm_id: newPmId },
        },
        q,
      );

      if (pmChanged) {
        await this.auditService.write(
          {
            actorId: actor.id,
            action: 'project.pm_transfer',
            targetType: 'project',
            targetId: String(id),
            before: { pm_id: current.pm_id },
            after: { pm_id: newPmId },
          },
          q,
        );
      }
    });

    return this.get(actor, id);
  }

  async remove(actor: Actor, id: number): Promise<void> {
    const access = await this.getAccess(actor.id, id);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, id);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      const nonCancelledTasks = await this.repository.countNonCancelledTasks(
        q,
        id,
      );
      if (nonCancelledTasks > 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '项目还有未取消的任务，不能删除',
        );
      }

      const now = this.clock.now();
      await this.repository.softDeleteProject(q, id, now);

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.delete',
          targetType: 'project',
          targetId: String(id),
          before: { status: current.status },
          after: { deleted_at: now },
        },
        q,
      );
    });
  }

  private normalizeCompleteReason(reason?: string): string {
    if (reason === undefined) {
      return '项目完成';
    }

    const trimmed = reason.trim();
    if (trimmed.length < 2) {
      throw new AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
    }
    if (trimmed.length > 500) {
      throw new AppError('VALIDATION_FAILED', '原因不能超过 500 字');
    }
    return trimmed;
  }

  private normalizeReopenReason(reason?: string): string {
    if (reason === undefined) {
      throw new AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
    }

    const trimmed = reason.trim();
    if (trimmed.length < 2) {
      throw new AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
    }
    if (trimmed.length > 500) {
      throw new AppError('VALIDATION_FAILED', '原因不能超过 500 字');
    }
    return trimmed;
  }

  private normalizeCreateDeliverables(
    inputs: string[],
  ): Array<{ text: string; done: boolean }> {
    return inputs
      .map((text) => text.trim())
      .filter((text) => text.length > 0)
      .map((text) => ({ text, done: false }));
  }

  private async assertEligibleMembers(
    q: Queryable,
    userIds: number[],
  ): Promise<void> {
    for (const userId of userIds) {
      const active = await this.repository.isActiveUser(q, userId);
      if (!active) {
        throw new AppError(
          'VALIDATION_FAILED',
          '成员只能是研发角色，销售不能加入项目',
        );
      }

      const context = await this.permissionService.getCurrentUserContext(userId);
      if (!hasPermission(context.permissions, 'project.view')) {
        throw new AppError(
          'VALIDATION_FAILED',
          '成员只能是研发角色，销售不能加入项目',
        );
      }
    }
  }

  private isUniqueViolation(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: unknown }).code === '23505'
    );
  }
}

<<<END>>>

<<<FILE path="apps/api/test/projects-status-a.spec.ts">>>
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow {
  id: number;
}

let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;

let groupLeaderId!: number;
let eAId!: number;
let eBId!: number;
let eDId!: number;
let salesId!: number;

let p1Id!: number;
let p2Id!: number;
let p3Id!: number;
let p4Id!: number;
let p5Id!: number;
let periodId!: number;

const BOSS = 'status_boss';
const MANAGER = 'status_manager';
const GROUP_LEADER = 'status_group_leader';
const EA = 'status_ea';
const EB = 'status_eb';
const ED = 'status_ed';
const SALES = 'status_sales';

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function get(userId: number, username: string, url: string) {
  return fastify.inject({
    method: 'GET',
    url,
    headers: {
      cookie: cookie(userId, username),
    },
  });
}

async function post(
  userId: number,
  username: string,
  url: string,
  payload?: unknown,
) {
  return fastify.inject({
    method: 'POST',
    url,
    headers: {
      cookie: cookie(userId, username),
      'x-requested-with': 'rdw',
      ...(payload !== undefined ? { 'content-type': 'application/json' } : {}),
    },
    ...(payload !== undefined ? { payload: JSON.stringify(payload) } : {}),
  });
}

async function seedRole(code: string, scope: string): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
     VALUES ($1, $1, '', $2, true, false, true)
     RETURNING id`,
    [code, scope],
  );
  return result.rows[0]!.id;
}

async function grant(roleId: number, code: string): Promise<void> {
  await db.pool.query(
    `INSERT INTO role_permission (role_id, permission_id)
     SELECT $1, id FROM permission WHERE code = $2
     ON CONFLICT DO NOTHING`,
    [roleId, code],
  );
}

async function insertUser(username: string, roleId: number): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO app_user
       (username, display_name, password_hash, status, primary_role_id, token_version)
     VALUES ($1, $1, 'hash', 'active', $2, 0)
     RETURNING id`,
    [username, roleId],
  );
  const id = result.rows[0]!.id;
  await db.pool.query(
    `INSERT INTO user_role (user_id, role_id, is_primary) VALUES ($1, $2, true)`,
    [id, roleId],
  );
  return id;
}

async function insertProject(
  code: string,
  name: string,
  status: string,
  pmId: number,
  deliverablesJson: string,
): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ($1, $2, '项目描述', 'M', 'P2', $3, $4, $4, $5::jsonb)
     RETURNING id`,
    [code, name, status, pmId, deliverablesJson],
  );
  return result.rows[0]!.id;
}

let taskSeq = 0;

async function insertTask(projectId: number, status: string): Promise<number> {
  taskSeq += 1;
  const taskNo = `STA-${String(taskSeq).padStart(3, '0')}`;
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days, progress,
        dod_snapshot, created_by, period_id)
     VALUES
       ($1, $2, $3, $4, 'A', 'WT', '{}'::jsonb, $5, 'P2', $6, '2025-01-01', '2025-01-10', 1.0, $7, '[]'::jsonb, $3, $8)
     RETURNING id`,
    [taskNo, `任务${taskNo}`, eAId, projectId, 10, status, status === 'active' ? 50 : 100, periodId],
  );
  return result.rows[0]!.id;
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  for (const code of [
    '*',
    'project.view',
    'project.create',
    'project.edit',
    'project.delete',
  ]) {
    await db.pool.query(
      `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
      [code],
    );
  }

  const group1Result = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('group', '状态测试组1') RETURNING id`,
  );
  const group1Id = group1Result.rows[0]!.id;

  const group2Result = await db.pool.query<IdRow>(
    `INSERT INTO org_unit (type, name) VALUES ('group', '状态测试组2') RETURNING id`,
  );
  const group2Id = group2Result.rows[0]!.id;

  const bossRole = await seedRole('boss', 'all');
  await grant(bossRole, '*');

  const managerRole = await seedRole('manager', 'team');
  for (const code of [
    'project.view',
    'project.create',
    'project.edit',
    'project.delete',
  ]) {
    await grant(managerRole, code);
  }

  const groupLeaderRole = await seedRole('group_leader', 'group');
  await grant(groupLeaderRole, 'project.view');

  const engineerRole = await seedRole('engineer', 'self');
  await grant(engineerRole, 'project.view');

  const salesRole = await seedRole('sales_ops', 'related');

  await insertUser(BOSS, bossRole);
  await insertUser(MANAGER, managerRole);
  groupLeaderId = await insertUser(GROUP_LEADER, groupLeaderRole);
  eAId = await insertUser(EA, engineerRole);
  eBId = await insertUser(EB, engineerRole);
  eDId = await insertUser(ED, engineerRole);
  salesId = await insertUser(SALES, salesRole);

  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
    group1Id,
    groupLeaderId,
  ]);
  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
    group1Id,
    eAId,
  ]);
  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
    group1Id,
    eBId,
  ]);
  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
    group2Id,
    eDId,
  ]);

  const periodResult = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2025-01', 'active') RETURNING id`,
  );
  periodId = periodResult.rows[0]!.id;

  const deliverablesAllDone = '[{"text":"需求文档","done":true}]';
  const deliverablesOneUndone = '[{"text":"接口文档","done":false}]';

  p1Id = await insertProject('PRJ-A1', '项目P1', 'active', eAId, deliverablesAllDone);
  p2Id = await insertProject('PRJ-A2', '项目P2', 'active', eAId, deliverablesAllDone);
  p3Id = await insertProject('PRJ-A3', '项目P3', 'active', eAId, deliverablesOneUndone);
  p4Id = await insertProject('PRJ-A4', '项目P4', 'completed', eAId, '[]');
  p5Id = await insertProject('PRJ-A5', '项目P5', 'active', eAId, deliverablesAllDone);

  await db.pool.query(
    `INSERT INTO project_member (project_id, user_id, member_role) VALUES ($1, $2, 'member')`,
    [p1Id, eBId],
  );

  await insertTask(p1Id, 'accepted');
  await insertTask(p3Id, 'accepted');
  await insertTask(p5Id, 'active');
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('projects status a', () => {
  it('无任务项目 complete 返回 422', async () => {
    const res = await post(eAId, EA, `/api/projects/${p2Id}/complete`, {
      reason: '完成项目',
    });
    expect(res.statusCode).toBe(422);
    const body = res.json<{ code: string; message: string }>();
    expect(body.code).toBe('RULE_TASK_STATE_INVALID');
    expect(body.message).toContain('项目没有任务');
  });

  it('有 active 任务 complete 返回 422 且文案含 1 个任务未验收', async () => {
    const res = await post(eAId, EA, `/api/projects/${p5Id}/complete`, {
      reason: '完成项目',
    });
    expect(res.statusCode).toBe(422);
    const body = res.json<{ code: string; message: string }>();
    expect(body.code).toBe('RULE_TASK_STATE_INVALID');
    expect(body.message).toContain('1 个任务未验收');
  });

  it('任务全 accepted 但 deliverables 有未勾选返回 422', async () => {
    const res = await post(eAId, EA, `/api/projects/${p3Id}/complete`, {
      reason: '完成项目',
    });
    expect(res.statusCode).toBe(422);
    const body = res.json<{ code: string; message: string }>();
    expect(body.code).toBe('RULE_TASK_STATE_INVALID');
    expect(body.message).toContain('交付 DoD 还有 1 项未勾选');
  });

  it('active 项目 reopen 返回 422', async () => {
    const res = await post(eAId, EA, `/api/projects/${p1Id}/reopen`, {
      reason: '测试',
    });
    expect(res.statusCode).toBe(422);
    const body = res.json<{ code: string; message: string }>();
    expect(body.code).toBe('RULE_TASK_STATE_INVALID');
    expect(body.message).toContain('只有已完成的项目可以重开');
  });

  it('全部满足 complete 返回 200 且 status-logs 有 1 条 active 到 completed', async () => {
    const res = await post(eAId, EA, `/api/projects/${p1Id}/complete`, {
      reason: '所有任务已完成',
    });
    expect(res.statusCode).toBe(200);
    const body = res.json<{ status: string }>();
    expect(body.status).toBe('completed');

    const logsRes = await get(eAId, EA, `/api/projects/${p1Id}/status-logs`);
    expect(logsRes.statusCode).toBe(200);
    const logs = logsRes.json<{
      items: Array<{ from_status: string; to_status: string }>;
    }>();
    expect(logs.items).toHaveLength(1);
    expect(logs.items[0].from_status).toBe('active');
    expect(logs.items[0].to_status).toBe('completed');
  });

  it('eB 普通成员 complete 返回 403', async () => {
    const res = await post(eBId, EB, `/api/projects/${p1Id}/complete`, {
      reason: '完成项目',
    });
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('eD 非成员 complete 返回 404', async () => {
    const res = await post(eDId, ED, `/api/projects/${p1Id}/complete`, {
      reason: '完成项目',
    });
    expect(res.statusCode).toBe(404);
    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
  });

  it('completed 项目 reopen 不带 reason 返回 422', async () => {
    const res = await post(eAId, EA, `/api/projects/${p4Id}/reopen`);
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_REASON_REQUIRED');
  });

  it('completed 项目 reopen 带 reason 返回 active 且 status-logs 最新一条为 completed 到 active', async () => {
    const res = await post(eAId, EA, `/api/projects/${p4Id}/reopen`, {
      reason: '有任务被申诉推翻',
    });
    expect(res.statusCode).toBe(200);
    const body = res.json<{ status: string }>();
    expect(body.status).toBe('active');

    const logsRes = await get(eAId, EA, `/api/projects/${p4Id}/status-logs`);
    expect(logsRes.statusCode).toBe(200);
    const logs = logsRes.json<{
      items: Array<{ from_status: string; to_status: string; reason: string }>;
    }>();
    expect(logs.items.length).toBeGreaterThanOrEqual(1);
    expect(logs.items[0].from_status).toBe('completed');
    expect(logs.items[0].to_status).toBe('active');
    expect(logs.items[0].reason).toBe('有任务被申诉推翻');
  });

  it('sales status-logs 返回 403', async () => {
    const res = await get(salesId, SALES, `/api/projects/${p1Id}/status-logs`);
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('组长只读可以读 status-logs', async () => {
    const res = await get(
      groupLeaderId,
      GROUP_LEADER,
      `/api/projects/${p1Id}/status-logs`,
    );
    expect(res.statusCode).toBe(200);
    const body = res.json<{ items: Array<Record<string, unknown>> }>();
    expect(Array.isArray(body.items)).toBe(true);
  });
});

<<<END>>>

<<<FILE path="docs/api/paths/projects.yaml">>>
/projects:
  get:
    operationId: listProjects
    tags:
      - projects
    summary: 项目列表
    parameters:
      - name: status
        in: query
        required: false
        description: 按项目状态精确筛选。
        schema:
          type: string
          enum: [active, paused, completed, cancelled]
      - name: keyword
        in: query
        required: false
        description: 按项目名称或编码模糊筛选。
        schema:
          type: string
          maxLength: 100
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    type: object
                    required:
                      - id
                      - code
                      - name
                      - description
                      - difficulty
                      - priority
                      - status
                      - pm_id
                      - pm_name
                      - member_count
                      - task_total
                      - task_accepted
                      - progress
                      - plan_start
                      - plan_end
                      - can_manage
                      - show_points
                    properties:
                      id:
                        type: integer
                        format: int64
                      code:
                        type: string
                      name:
                        type: string
                      description:
                        type: string
                      difficulty:
                        type: string
                        enum: [S, M, L, XL]
                      priority:
                        type: string
                        enum: [P0, P1, P2, P3]
                      status:
                        type: string
                        enum: [active, paused, completed, cancelled]
                      pm_id:
                        type: integer
                        format: int64
                      pm_name:
                        type: string
                      member_count:
                        type: integer
                      task_total:
                        type: integer
                      task_accepted:
                        type: integer
                      progress:
                        type: integer
                      plan_start:
                        type: [string, 'null']
                        format: date
                      plan_end:
                        type: [string, 'null']
                        format: date
                      can_manage:
                        type: boolean
                      show_points:
                        type: boolean
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
  post:
    operationId: createProject
    tags:
      - projects
    summary: 新建项目
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [name, pm_id]
            properties:
              name:
                type: string
                minLength: 1
                maxLength: 100
              code:
                type: string
                pattern: '^[A-Za-z0-9_-]{2,32}$'
              description:
                type: string
                maxLength: 2000
                default: ''
              difficulty:
                type: string
                enum: [S, M, L, XL]
                default: M
              priority:
                type: string
                enum: [P0, P1, P2, P3]
                default: P2
              pm_id:
                type: integer
                format: int64
                minimum: 1
              member_ids:
                type: array
                maxItems: 100
                uniqueItems: true
                items:
                  type: integer
                  format: int64
                  minimum: 1
              deliverables:
                type: array
                items:
                  type: string
                  minLength: 1
    responses:
      '201':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required:
                - id
                - code
                - name
                - description
                - difficulty
                - priority
                - status
                - pm_id
                - pm_name
                - member_count
                - task_total
                - task_accepted
                - progress
                - plan_start
                - plan_end
                - can_manage
                - deliverables
                - paused_at
                - created_at
                - show_points
                - members
              properties:
                id:
                  type: integer
                  format: int64
                code:
                  type: string
                name:
                  type: string
                description:
                  type: string
                difficulty:
                  type: string
                  enum: [S, M, L, XL]
                priority:
                  type: string
                  enum: [P0, P1, P2, P3]
                status:
                  type: string
                  enum: [active, paused, completed, cancelled]
                pm_id:
                  type: integer
                  format: int64
                pm_name:
                  type: string
                member_count:
                  type: integer
                task_total:
                  type: integer
                task_accepted:
                  type: integer
                progress:
                  type: integer
                plan_start:
                  type: [string, 'null']
                  format: date
                plan_end:
                  type: [string, 'null']
                  format: date
                can_manage:
                  type: boolean
                deliverables:
                  type: array
                  items:
                    type: object
                    required: [text, done]
                    properties:
                      text:
                        type: string
                      done:
                        type: boolean
                paused_at:
                  type: [string, 'null']
                  format: date-time
                created_at:
                  type: string
                  format: date-time
                show_points:
                  type: boolean
                members:
                  type: array
                  items:
                    type: object
                    required:
                      - user_id
                      - display_name
                      - member_role
                      - is_pm
                      - open_task_count
                    properties:
                      user_id:
                        type: integer
                        format: int64
                      display_name:
                        type: string
                      member_role:
                        type: string
                        enum: [member, observer]
                      is_pm:
                        type: boolean
                      open_task_count:
                        type: integer
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '409':
        description: 项目编号已存在
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/member-options:
  get:
    operationId: listProjectMemberOptions
    tags:
      - projects
    summary: 可加入项目的用户下拉选项
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    type: object
                    required: [id, display_name]
                    properties:
                      id:
                        type: integer
                        format: int64
                      display_name:
                        type: string
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'

/projects/options:
  get:
    operationId: listProjectOptions
    tags:
      - projects
    summary: 当前用户可挂任务的项目下拉选项
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    type: object
                    required: [id, code, name]
                    properties:
                      id:
                        type: integer
                        format: int64
                      code:
                        type: string
                      name:
                        type: string
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'

/projects/{id}:
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  get:
    operationId: getProject
    tags:
      - projects
    summary: 获取项目详情
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required:
                - id
                - code
                - name
                - description
                - difficulty
                - priority
                - status
                - pm_id
                - pm_name
                - member_count
                - task_total
                - task_accepted
                - progress
                - plan_start
                - plan_end
                - can_manage
                - deliverables
                - paused_at
                - created_at
                - show_points
                - members
              properties:
                id:
                  type: integer
                  format: int64
                code:
                  type: string
                name:
                  type: string
                description:
                  type: string
                difficulty:
                  type: string
                  enum: [S, M, L, XL]
                priority:
                  type: string
                  enum: [P0, P1, P2, P3]
                status:
                  type: string
                  enum: [active, paused, completed, cancelled]
                pm_id:
                  type: integer
                  format: int64
                pm_name:
                  type: string
                member_count:
                  type: integer
                task_total:
                  type: integer
                task_accepted:
                  type: integer
                progress:
                  type: integer
                plan_start:
                  type: [string, 'null']
                  format: date
                plan_end:
                  type: [string, 'null']
                  format: date
                can_manage:
                  type: boolean
                deliverables:
                  type: array
                  items:
                    type: object
                    required: [text, done]
                    properties:
                      text:
                        type: string
                      done:
                        type: boolean
                paused_at:
                  type: [string, 'null']
                  format: date-time
                created_at:
                  type: string
                  format: date-time
                show_points:
                  type: boolean
                members:
                  type: array
                  items:
                    type: object
                    required:
                      - user_id
                      - display_name
                      - member_role
                      - is_pm
                      - open_task_count
                    properties:
                      user_id:
                        type: integer
                        format: int64
                      display_name:
                        type: string
                      member_role:
                        type: string
                        enum: [member, observer]
                      is_pm:
                        type: boolean
                      open_task_count:
                        type: integer
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
  patch:
    operationId: updateProject
    tags:
      - projects
    summary: 编辑项目
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            minProperties: 1
            properties:
              name:
                type: string
                minLength: 1
                maxLength: 100
              description:
                type: string
                maxLength: 2000
              difficulty:
                type: string
                enum: [S, M, L, XL]
              priority:
                type: string
                enum: [P0, P1, P2, P3]
              pm_id:
                type: integer
                format: int64
                minimum: 1
              deliverables:
                type: array
                items:
                  type: object
                  required: [text, done]
                  properties:
                    text:
                      type: string
                    done:
                      type: boolean
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required:
                - id
                - code
                - name
                - description
                - difficulty
                - priority
                - status
                - pm_id
                - pm_name
                - member_count
                - task_total
                - task_accepted
                - progress
                - plan_start
                - plan_end
                - can_manage
                - deliverables
                - paused_at
                - created_at
                - show_points
                - members
              properties:
                id:
                  type: integer
                  format: int64
                code:
                  type: string
                name:
                  type: string
                description:
                  type: string
                difficulty:
                  type: string
                  enum: [S, M, L, XL]
                priority:
                  type: string
                  enum: [P0, P1, P2, P3]
                status:
                  type: string
                  enum: [active, paused, completed, cancelled]
                pm_id:
                  type: integer
                  format: int64
                pm_name:
                  type: string
                member_count:
                  type: integer
                task_total:
                  type: integer
                task_accepted:
                  type: integer
                progress:
                  type: integer
                plan_start:
                  type: [string, 'null']
                  format: date
                plan_end:
                  type: [string, 'null']
                  format: date
                can_manage:
                  type: boolean
                deliverables:
                  type: array
                  items:
                    type: object
                    required: [text, done]
                    properties:
                      text:
                        type: string
                      done:
                        type: boolean
                paused_at:
                  type: [string, 'null']
                  format: date-time
                created_at:
                  type: string
                  format: date-time
                show_points:
                  type: boolean
                members:
                  type: array
                  items:
                    type: object
                    required:
                      - user_id
                      - display_name
                      - member_role
                      - is_pm
                      - open_task_count
                    properties:
                      user_id:
                        type: integer
                        format: int64
                      display_name:
                        type: string
                      member_role:
                        type: string
                        enum: [member, observer]
                      is_pm:
                        type: boolean
                      open_task_count:
                        type: integer
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 项目已结束，不能修改
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string
  delete:
    operationId: deleteProject
    tags:
      - projects
    summary: 删除项目
    responses:
      '204':
        description: 成功
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 项目还有未取消的任务，不能删除
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/members:
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  post:
    operationId: addProjectMember
    tags:
      - projects
    summary: 给项目添加成员
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [user_id]
            properties:
              user_id:
                type: integer
                format: int64
                minimum: 1
              member_role:
                type: string
                enum: [member, observer]
                default: member
    responses:
      '201':
        description: 成功，返回项目详情
        content:
          application/json:
            schema:
              type: object
              required:
                - id
                - code
                - name
                - description
                - difficulty
                - priority
                - status
                - pm_id
                - pm_name
                - member_count
                - task_total
                - task_accepted
                - progress
                - plan_start
                - plan_end
                - can_manage
                - deliverables
                - paused_at
                - created_at
                - show_points
                - members
              properties:
                id:
                  type: integer
                  format: int64
                code:
                  type: string
                name:
                  type: string
                description:
                  type: string
                difficulty:
                  type: string
                  enum: [S, M, L, XL]
                priority:
                  type: string
                  enum: [P0, P1, P2, P3]
                status:
                  type: string
                  enum: [active, paused, completed, cancelled]
                pm_id:
                  type: integer
                  format: int64
                pm_name:
                  type: string
                member_count:
                  type: integer
                task_total:
                  type: integer
                task_accepted:
                  type: integer
                progress:
                  type: integer
                plan_start:
                  type: [string, 'null']
                  format: date
                plan_end:
                  type: [string, 'null']
                  format: date
                can_manage:
                  type: boolean
                deliverables:
                  type: array
                  items:
                    type: object
                    required: [text, done]
                    properties:
                      text:
                        type: string
                      done:
                        type: boolean
                paused_at:
                  type: [string, 'null']
                  format: date-time
                created_at:
                  type: string
                  format: date-time
                show_points:
                  type: boolean
                members:
                  type: array
                  items:
                    type: object
                    required:
                      - user_id
                      - display_name
                      - member_role
                      - is_pm
                      - open_task_count
                    properties:
                      user_id:
                        type: integer
                        format: int64
                      display_name:
                        type: string
                      member_role:
                        type: string
                        enum: [member, observer]
                      is_pm:
                        type: boolean
                      open_task_count:
                        type: integer
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '409':
        description: 已经是项目成员
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string
      '422':
        description: 项目已结束，不能修改
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/members/{userId}:
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
    - name: userId
      in: path
      required: true
      description: 成员用户 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  delete:
    operationId: removeProjectMember
    tags:
      - projects
    summary: 移除项目成员
    responses:
      '204':
        description: 成功
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 业务规则不允许移除
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/tasks:
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  get:
    operationId: listProjectTasks
    tags:
      - projects
    summary: 项目任务列表
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    type: object
                    required:
                      - id
                      - task_no
                      - title
                      - category
                      - owner_id
                      - owner_name
                      - status
                      - progress
                      - start_date
                      - due_date
                      - plan_days
                      - fixed_points
                      - predecessor_task_id
                      - predecessor_lag_days
                    properties:
                      id:
                        type: integer
                        format: int64
                      task_no:
                        type: string
                      title:
                        type: string
                      category:
                        type: string
                      owner_id:
                        type: integer
                        format: int64
                      owner_name:
                        type: string
                      status:
                        type: string
                      progress:
                        type: integer
                      start_date:
                        type: string
                        format: date
                      due_date:
                        type: string
                        format: date
                      plan_days:
                        type: number
                      fixed_points:
                        type: [number, 'null']
                      predecessor_task_id:
                        type: [integer, 'null']
                        format: int64
                      predecessor_lag_days:
                        type: integer
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'

/projects/{id}/complete:
  parameters:
    - $ref: '#/paths/~1projects~1{id}/parameters'
  post:
    operationId: completeProject
    tags:
      - projects
    summary: 完成项目
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            properties:
              reason:
                type: string
                minLength: 2
                maxLength: 500
    responses:
      '200':
        description: 成功，返回项目详情
        content:
          application/json:
            schema:
              $ref: '#/paths/~1projects~1{id}/get/responses/200/content/application~1json/schema'
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 业务规则不允许完成
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/reopen:
  parameters:
    - $ref: '#/paths/~1projects~1{id}/parameters'
  post:
    operationId: reopenProject
    tags:
      - projects
    summary: 重开已完成项目
    requestBody:
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            properties:
              reason:
                type: string
                minLength: 2
                maxLength: 500
    responses:
      '200':
        description: 成功，返回项目详情
        content:
          application/json:
            schema:
              $ref: '#/paths/~1projects~1{id}/get/responses/200/content/application~1json/schema'
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 业务规则不允许重开
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/status-logs:
  parameters:
    - $ref: '#/paths/~1projects~1{id}/parameters'
  get:
    operationId: listProjectStatusLogs
    tags:
      - projects
    summary: 项目状态变更日志
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    type: object
                    required:
                      - id
                      - from_status
                      - to_status
                      - reason
                      - actor_id
                      - actor_name
                      - created_at
                    properties:
                      id:
                        type: integer
                        format: int64
                      from_status:
                        type: string
                      to_status:
                        type: string
                      reason:
                        type: string
                      actor_id:
                        type: integer
                        format: int64
                      actor_name:
                        type: string
                      created_at:
                        type: string
                        format: date-time
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'

<<<END>>>