# TPL-01 第 0 轮 frontend 原始回复（2026-12-15 18:36:06 北京时间）

<details><summary>思考过程</summary>

我们需要实现 TPL-01。注意任务非常详细。只允许写给定文件。我们需要查看现有代码签名清单和提供的现有文件。我们被要求“先输出元信息 JSON”，然后每个文件整文件内容。

需要实现：
- apps/web/src/router/modules/rdw.ts 新建：包含旧路由表全部页面，roles 与旧 permission 一致，菜单与旧 menu.ts 对应。需要导出什么？spec 说 rdw.ts 模块默认导出路由配置。模板 router/index.ts 使用 import.meta.glob 读取 modules/**/*.ts（除了 remaining.ts），取 default 推入 routes。所以 default 应该是一个路由配置对象或数组？参考 home.ts 格式：export default { path:"/", name:"Home", component: Layout, redirect:"/welcome", meta:{icon,title,rank}, children:[...] } satisfies RouteConfigsTable。但现有可能需要 RouteConfigsTable 类型？我们可写类型。因为 allowed 文件不包括类型文件，只能 local type。我们可以内联类型。

模板的路由 modules 被 flatten 后由 buildHierarchyTree/ascending 处理。所以 rdw.ts 应该默认导出一个路由对象（顶级 path "/"?）？但是 remaining.ts 定义了 /login 等。静态路由需要首页 path "/" 一个，children 放我们的页面。常规模板 home.ts 是 path "/" name "Home" component Layout。我们应该类似，创建 path "/" name "Home" component Layout, redirect:"/dashboard" 等。但已有 remaining 路由也可能包含 /login 和其他。router/index 中 routes 是从 modules 收集 default。如果 rdw.ts default 是一个对象 path "/" component Layout children 所有页面，那路由中唯一 "/" 就是它，和 template 的 home 类似。注意 remaining.ts 里的 /login 等也在 constantMenus concat(...remainingRouter)，但剩余路由不在 modules 里。所以 rdw 的 "/" 作为主 layout 路由没问题。

但是需要包含旧路由表全部页面，按分组。路径：模板路由中子路由 path 可以写绝对路径 "/dashboard" 或相对？参考 home.ts children path:"/welcome"。所以我们使用绝对路径 "/dashboard" 等。name 要与旧一致。component 动态导入。meta: { title, roles?, showLink? }。父 meta: icon 如 ri/dashboard-line，title "工作"，rank 1。注意模板侧栏渲染用 meta.icon、title、rank，以及 children。父 path 如 "/work" 或 "/"? 我们可设父 path "/" redirect "/dashboard"，children 是四个分组？不对：旧菜单分组四组是顶级菜单，侧栏需要四个顶级菜单。模板通常每个顶级菜单是 path "/xxx"，component Layout？但是在单 Layout 内，顶级菜单通常是 Layout 下 children，子路由 component Layout 不重复。模板 home.ts 只有 path "/" 一个顶级 Layout。多顶级菜单怎么处理？模板项目可能有多个顶级路由均 component Layout，且路径不同，侧栏根据 constantMenus 渲染多个顶级。router/index 会把 routes 拍平两级，buildHierarchyTree 处理。实际上 pure-admin 的菜单是从 constantMenus（原始层级）渲染，而路由是 formatTwoStageRoutes 拍成 "/" 下 children（所有顶级路由都变为根下 children）。但 constantMenus 是 routes.flat(Infinity) 后 ascending 等等。需要看：路由数组中的每个 default 通常是对象（顶级路径可能是 "/system" 等），经 buildHierarchyTree 与 formatTwoStageRoutes 后所有顶级成为根 "/" 的 children。菜单 constantMenus 是原始 routes.flat(Infinity).concat(...remainingRouter)。路由仍能匹配 /system/xxx。侧栏渲染 constantMenus 时，每项 meta.title 会成为一级菜单。所以我们可以将四个分组作为四个顶级路由对象数组？但 default 导出要求？router/index 中 modules[key].default 推入 routes，routes 是一个数组，如果 default 是数组，它会推入数组，routes.push(modules[key].default) 会嵌套数组，然后 routes.flat(Infinity) 在 constantRoutes 处理时 routes.flat(Infinity) 展平。允许吗？参考模板 remaining 导出数组。home 导出对象。mixed types? modules 里可以有对象或数组，反正 routes.push 后 flat 处理。但我们最好导出一个数组，包含四个分组路由对象，每个都是 component Layout path 如 "/work" redirect 子路径。这样 constantMenus 会有四个顶级菜单。从路由结构看，顶级路由路径不能都为 "/"（会冲突），可以是 "/work"、"/approval"、"/collab"、"/settings"。旧路由设置父 settings 有 path 'settings' 和一个 SettingsLayout component，其他页面直接在根 "/" children 下。在新模板中，四个顶级菜单是侧栏目录，每个 path 可以是 "/work" 等，children path 绝对路径如 "/dashboard"。路由匹配时，/work 只是父级，redirect 到子。可行。但模板通常顶级菜单 path 可以任意非冲突，component 都是 Layout，redirect 到第一个子路由。权限过滤：父 meta 不设 roles，children meta.roles 设权限码。模板 filterNoPermissionTree 对父若 children 过滤后为空则删除。符合。

但注意模板 formatTwoStageRoutes 将多个顶级路由拍成 root children 时，可能会为每个顶级路由保留 name? 我们需要 name 唯一。模板的路由结构可以用多个顶级 path，names 不用重复。子路由 path 绝对路径。

rdw.spec 需要断言。我们可以导出 rdwRoutes 以及 default，方便测试。spec 可以 import rdwRoutes from './rdw'。default 可以满足模块 default import？但 router glob 拿 default。我们可以导出 `export const rdwRoutes = [...]`，`export default rdwRoutes`。测试直接 import 默认或 rdwRoutes。

但是要注意 router/index 中 routes 数组收集 default，如果 default 是数组，那么 routes.push(...?) 实际上是 push 数组，后面 buildHierarchyTree(ascending(routes.flat(Infinity))) 会接受数组的元素。OK。只要路由项结构有效。default 导出数组没问题。

我们需要构建路由数组包含四个顶级菜单。每个顶级：path，name，component Layout，redirect 到第一个可见子？ 但模板路由，父 redirect 可以写死第一个子路径。如果子路径有权限时能访问；如果用户没有第一个子权限，redirect 仍会跳一个无权限路由吗？模板守卫会在到达时检查 meta.roles，然后跳403。更好的做法是父不设置 redirect 或 redirect 不设置，侧栏顶级点击会如何处理？模板 layout 中 menu 点击路径父 path，可能没有匹配到子路由导致问题；通常父 redirect 写第一个子路径。spec 要求每个顶级有 redirect 到子路由。可以设 /work redirect "/dashboard"，其他类似。如果用户没权限访问第一个子，它可能跳403。但 spec 说按权限，用户可能没有 workbench.view，但或许有其他工作子菜单。这里需要考量。模板 filtered menu 渲染时父目录 path 与 redirect 可能被 topMenu 使用。我们可以设父 redirect: "/dashboard" 等。D1 只要求路由表和菜单。权限矩阵说工作台根据权限显示。如果我们把 redirect 固定到第一个子，没有该权限的用户在菜单目录刷新 /work 会跳 403 到 dashboard。但旧后端 session 登录后 router push '/' 会重定向到 /dashboard 同样问题。规格 4.1 说登录后跳首页 /dashboard（若用户无 workbench.view，跳第一个有权限菜单 getTopMenu(true).path）。但我们实现中可能仍使用 /dashboard。测试 target '/dashboard'。DoD 7 要求登录成功跳转? 检查 D2 与测试：LoginView.spec 现有用例等待 '/dashboard'。所以我们登录仍跳 /dashboard 或者 getTopMenu? 但 session.login 内部 router.push('/')，rdw 父 "/" redirect "/dashboard"? 实际上 rdw 没有根 "/" 路由吗？我们四个顶级路由都不含 "/" 这个 path，导致 '/' 没有匹配，除非 remaining 有 redirect 或 fallback。router/index 的 constantRoutes 将多个顶级 path 合并后，根 "/" 由 formatTwoStageRoutes 创建，它会把所有顶级路由变成根下 children，并根 path "/" 没有 component? 见 formatTwoStageRoutes: 若路由项 path === "/" 则新根；else 放入根下 children。但如果有多个顶级（path /work 等），formatTwoStageRoutes 遍历 routesList，第一个不是 "/" 时 newRoutesList[0]?.children.push，但 newRoutesList[0] 可能不存在，导致错误？实际上 buildHierarchyTree 可能先构建根? 需要理解。通常模板 home.ts 默认导出 path "/" 作为根，其他模块导出 path "/system" 等，formatTwoStageRoutes 会把所有顶级拍成根 "/" 的 children。所以 rdw.ts 应该同样导出四个顶级路由，但还必须有一个 path "/" 的根路由吗？或者说 formatTwoStageRoutes 会把第一个路由作为根? 看代码：newRoutesList 开始为空，遍历 routesList；如果 v.path === "/" 则 newRoutesList.push({component,... children:[]})；否则 newRoutesList[0]?.children.push({...v})。如果没有 path "/" 的路由，newRoutesList[0] undefined，会产生 TypeError? 但路由 modules 中是否确保有 path "/"？模板有 home.ts path "/"。当前 rdw.ts 必须提供 path "/" 根路由，或者我们导出一个 path "/" 根，children 放全部页面。但侧栏需要四个一级菜单。如果只有一个根 path "/"，侧栏 constantMenus 会只有一个顶级 "研发工作台"，children 所有页面，无法得到四个分组。

模板如何支持多级菜单？路由模块通常是每个顶级目录一个 path，且一定有一个 path "/" 作为根？看 home.ts 示例 path "/" name Home 作为根。其他模块如 system 可能 path "/system" 等。这些顶级 path 不是 "/" 的会进入根 "/" children。侧栏 constantMenus 是 routes.flat(Infinity) 包含根和 system 顶级。侧栏渲染时使用 constantMenus 筛选，会显示所有 meta.title 的顶级（包括 "/" Home 和 "/system"）。而根 Home 可能没有 children 或 redirect welcome。所以侧栏会有 Home 和 System 两个顶级。这就是多级菜单。因此 rdw.ts 可以包含一个 path "/" 的根路由（比如 name "Root"）redirect /dashboard，meta title 可以设为 "研发工作台"？但这会成为一个顶级菜单，不符合四个分组。所以我们要给四个分组，但还需要根 path "/"，怎么办？可以让 rdw.ts 导出一个数组，第一项是 path "/" 根路由（无菜单？showLink false?），后面是四个顶级分组。但根路由 meta.showLink false 不显示在侧栏，constantMenus 过滤 tree 会删掉 showLink false 的根，但四个顶级仍显示。那根 path "/" 主要是路由归并与 '/' redirect。我们可以这样。

或者导出单个对象 path "/" 根，children 包含四个分组？但模板侧栏不支持三级? 实际上 formatTwoStageRoutes 会把三级以上拍成二级，树表菜单可多级? pure-admin 侧栏支持多级 children 嵌套？menuType 支持 children。constantMenus 是原始层级，如果根 children 里还有 children（分组），侧栏渲染时会不会显示多级？可能需要 parent 路由 component Layout 不重复。旧 template 通常使用多个顶级 path 的方式。所以采用导出数组更好：先一个 path "/" 对象（component Layout, redirect "/dashboard", meta showLink false perhaps title "首页"），然后四个分组顶级 path "/work","/approval","/collab","/settings" component Layout redirect 各自第一个子。这样根路由用于接收重定向和 formatTwoStageRoutes 第一项，侧栏过滤 showLink false 后就只有四个分组。但注意 router/index 的 guard / 会正确匹配根 "/" 子路由列表。四个分组路由也在根下 children。

问题：路由的 match 对于 /dashboard 等，会匹配根 "/" 下的 children 还是四个分组下的 children？因为 constantRoutes 把所有顶级路由拍平到根 "/" 下 children，所以 /dashboard 作为根 "/" 的 children。原始层级中 /dashboard 在 /work children。formatTwoStageRoutes 将层级 flatten：根 "/" 的 children 是所有顶级路由拷贝；每个顶级路由 children 保留。路由匹配时 /dashboard 会先匹配根 "/" 下的 child（原始 /work 下的 child）吗？由于 copy 的顶级路由 path 是 "/work"，其 children path 是 "/dashboard"（绝对路径），匹配 good。根 "/" 的 children 也包含顶级路由，所以匹配顺序可能有重复？但应该工作。

constantMenus 保留原始层级，四个分组可见。我们只需确保 rdw.ts 默认导出数组中有根 "/" 项，且自身有 name。

注意模板路由类型可能要求 path 不以 / 开头? 子路由可以绝对。父分组 path 必须不冲突，可设 "/work" 等，但 showLink? 父无需 showLink false。

另外 profile 路由：spec 有几个待确认问题。任务卡说“严格按 docs/specs/TPL-01.md 实现”以及“现有代码为准”。我们应该采纳 spec 建议：profile 不放进侧栏菜单 showLink:false，roles 无。org-units showLink false，roles user.manage。settings/view? spec 权限矩阵说明设置分组隐藏逻辑：设置父项无 roles 或 settings.view? 旧 menu.ts settings 父有 permission settings.view。但 rdw.ts 中父不设 roles，只要子项有权限显示。settings 子项按各自 permission。这符合。

D1 roles 与旧 permission 一致。旧路由每个子路由 permission 存在。我们将 roles = [permission]（profile 除外）。注意名称 permission vs roles。

侧栏菜单显示与旧 menu.ts 对应，不能多露。我们需要菜单叶子项与旧 menu.ts 非 hidden 项一一对应。旧 menu.ts 里非 hidden 叶子有：dashboard,my-work,team-plan,task-create,acceptance,settlement,my-points,notifications,suggestions/view,support/view,content-demand,profile? 旧 menu.ts profile 是顶级非 hidden，但 spec 建议 profile 不放进侧栏菜单 showLink false。待确认但 spec 说按“菜单项与旧 config/menu.ts 一一对应，不得多露”且建议 profile 不放进侧栏，通过顶栏下拉。测试 7.1 的“菜单项不比旧 menu.ts 多”可能需考虑 profile 旧菜单但 spec 也许把 profile 隐藏，也许算隐藏? 任务卡不删旧测试。我们可以在 rdw.spec 中按实际实现断言 showLink !== false 的叶子数量与旧 menu.ts 非 hidden 叶子数量一致，但旧 menu.ts 非 hidden 叶子包括 profile。若 rdw 隐藏 profile，则数量少 1。这会导致 spec 测试失明。需要解析规格第 7.1 测试 “菜单项不比旧 menu.ts 多”：可以断言 rdw showLink !== false 的叶子路由集合是旧 menu.ts 非 hidden 叶子集合的子集，而不是相等。这样的测试更稳健，也符合“不得多露”。D1 验证菜单与旧 menu 对应。我们可以写测试：rdw 显示的叶子路径集合 ⊆ 旧 menu 非 hidden 路径集合。同样“菜单分组与旧 menu.ts 一致”可校验四大组和子菜单对应。D1 未要求 profile 必须显示。

为了与 spec 一致，profile 将 showLink: false。但登录后跳 dashboard 需要 workbench.view 才有权限，销售无可能跳 403。规格提到“如果用户无 workbench.view 权限，跳第一个有权限菜单（getTopMenu(true).path）”。但测试里登录成功等待 /dashboard，因为 mock session permissions 包含 workbench.view。生产登录页应该怎么跳？spec 4.1 说“跳首页：router.push('/dashboard')”，但待确认问题建议根据权限。DoD 7 要求跳? 实测用户有 workbench.view。我们可以实现：如果 sessionStore.hasPermission('workbench.view') push '/dashboard'，否则通过 `getTopMenu(true).path` 跳第一个有权限的菜单。但 spec 明确“登录页后跳首页”“router.push('/dashboard')”。而待确认问题提到“建议统一跳 /dashboard（旧行为），如果用户无 workbench.view 权限，跳第一个有权限的菜单”。为了安全性，实现：`const target = sessionStore.hasPermission('workbench.view') ? '/dashboard' : getTopMenu(true).path; router.push(target)`。但测试 mock 权限有 workbench.view，仍跳 dashboard。需要确保导入 getTopMenu 时依赖 permission store，测试环境可能有问题。我们也可以在 user store loginByUsername 之后在 LoginView 中跳。但现有 LoginView.spec 挂载时可能没有完整 pinia 和 template store？需要注意。

我们还要修改 LoginView.vue 使用模板登录页外观，保留 data-testid 选择器和现有行为。但 existing spec 挂载方式需要 Element Plus 组件。我们必须在 spec 中全局注册所需组件，或者使用 stub？任务卡指定 LoginView.spec 可写，我们可以调整。但现有 spec 不能删用例名，可以修改挂载和触发方式。需要确保测试通过。

但注意：新 LoginView 使用 el-form，测试需要注册插件或 stub。我们可以使用原 spec 的 createPinia + setActivePinia，并不需要 template store global? 但模板 LoginView 可能调用 useUserStoreHook 或 setToken 等依赖 Pinia。登录成功后要写模板登录态，需要当前 app 有 pinia。使用 createPinia 并在 mount global plugins 传入。但 user store 依赖 `store` 从 store/utils 导入，这是全局单例，可能通过 setupStore 设置。如果我们测试只 createPinia 并 setActivePinia，而 user store 内 `useUserStore(store)` 使用全局 store 单例，该 store 是 @/store 的默认 pinia 实例，setActivePinia 并不会让 useUserStore(store) 使用 active pinia? 实际上 useUserStore(store) 传入特定 pinia，会用该 pinia。@/store 的 store 是 export const store = createPinia? 在 store/index.ts 中？签名清单显示 store 定义。测试需要设置这个全局 store? Accessing useUserStoreHook inside setToken uses `useUserStore(store)` which uses the exported `store` pinia. If tests don't call setupStore, that pinia is not active, but Pinia allows using a pinia instance directly; however it must be installed? In tests, createPinia is already created and setActivePinia; but `store` from @/store is another pinia instance not active. `useUserStore(store)` will create store on that pinia. Works independently. But localStorage setting works. However components using the same `store`? LoginView maybe uses useUserStoreHook which uses global `store`. We need in test to import `setActivePinia` with the same `store` or use the module's pinia. The existing tests use createPinia and setActivePinia, not @/store. That could be okay because LoginView probably uses `useSessionStore` which is active pinia. But after login, it invokes setToken which calls useUserStoreHook using @/store's pinia. That's fine; localStorage is set. But we also might call useUserStoreHook().SET_ISREMEMBERED before submit, which uses @/store. The component won't render based on that store except maybe not needed. We should avoid using useUserStoreHook in template except setToken in store? Better LoginView directly calls `useSessionStore` and `setToken` from utils/auth. setToken internal uses useUserStoreHook; okay.

But test can mount with `global.plugins: [pinia, router]` and no Element Plus. We can register Element Plus plugins via `useElementPlus`? But that's probably heavy. The spec says use `global.plugins` with ElForm, ElFormItem, ElInput, ElButton, ElCheckbox. In tests we can import from element-plus and pass `global.plugins: [pinia, router, ElForm, ElFormItem, ElInput, ElButton, ElCheckbox]`. But ElInput needs ElFormItem context; importing components should work. Yet we use `el-form`, `el-input`, etc in LoginView. Passing plugins as components? In Vue Test Utils, global.plugins array accepts plugins (objects with install or arrays). Element Plus components exported from element-plus are components, not plugins with install? In Vue 3, globally registering a component plugin is `app.component(name, component)`. `global.components` can be used instead of plugins. But spec suggests plugins maybe wrong. In Vue Test Utils, `global.plugins` accepts plugin objects; Element Plus exports `ElInput` as component with install? In Element Plus, each component has an `install` method, so it can be used as a plugin via `app.use(ElInput)`. Yes, they have install. So `global.plugins: [ElInput, ...]` should work.

But we also need `ElMessage`? Login success uses message from "@/utils/message". In template login we can use `import { message } from "@/utils/message"` like template does, but message uses ElMessage possibly. Could avoid by not calling message? But spec says on success show "登录成功" toast. We can use `ElMessage.success('登录成功')` after router push? But import from element-plus and may require style. In test, ElMessage requires DOM and css? Could be okay but better use `message` from "@/utils/message" like template. However `@/utils/message` may be a wrapper around ElMessage, creates side effect. If we import at module level in LoginView, tests may need to mock. Simpler: use `import { ElMessage } from 'element-plus'` and call `ElMessage.success('登录成功')`. But ElMessage might be undefined in jsdom? Usually works. But we can skip to avoid complexity? DoD doesn't cite toast as must in this spec; spec 4.1 says success prompt "登录成功". But we can include and tests may ignore.

Maybe use existing `message` from "@/utils/message"? Existing template login uses it. But we don't want to rely on it? We can import and call after navigation. Fine.

However tests for LoginView existing use `vi.mock('../api/auth')` and real router. After login, session.store login calls login and getMe then router.push('/') inside session.login. In our LoginView after await session.login, we setToken then router.push('/dashboard'). This may cause multiple navigations; existing waitForPath('/dashboard') should pass. But in session.login, after logout in beforeEach, current route '/login'. After submit, session.login awaits login then getMe, then `await router.push('/')`. Router guard sees localStorage existing? In our LoginView, setToken happens after `await session.login()`. But `session.login()` internally pushes '/' before returning. That push triggers guard. At that time setToken hasn't run, localStorage no userKey, guard redirects to /login. The `await router.push('/')` resolves after redirect? Could be a loop? Then after session.login resolves, we setToken then router.push('/dashboard'). The guard after router.push('/') might have navigated to /login (but current route maybe /login). Then after setToken, push /dashboard works. Existing waitForPath should catch eventually /dashboard.

But we need import setToken from "@/utils/auth". This setToken uses `Date.now()` and `new Date(data.expires).getTime()`. Task says "时间一律注入 Clock（apps/api/src/common/clock，见签名清单）；不要自建时钟类，不要 new Date()/Date.now()" That's root rule for business code. Here frontend? The root rule says 业务代码不得直接 new Date()/Date.now()，一律通过 Clock. But Clock is api only? Signature truncated. But frontend maybe no Clock? Task mentions "时间一律注入 Clock（apps/api/src/common/clock，见签名清单）；不要自建时钟类，不要 new Date()/Date.now()". Yet apps/web currently uses Date.now in spec and existing LoginView.spec. The expected code in spec 4.1 uses `new Date(Date.now() + 7 * ...)`. But root rule says don't use new Date()/Date.now() in business code. But allowed range frontend, no Clock import from api? We cannot import apps/api code into web. The instruction "时间一律注入 Clock（apps/api/src/common/clock，见签名清单）" may be irrelevant for frontend? Hmm. We need comply with general rules: don't use `new Date()` / `Date.now()` in business code. But spec explicitly says setToken expires `new Date(Date.now() + 7*24*60*60*1000)`. Existing template setToken uses Date.now. This is a conflict between spec and hard rule? Hard rule says don't use. But Task says "时间一律注入 Clock（apps/api/src/common/clock，见签名清单）" but frontend allowed files don't include a clock. We should probably avoid new Date()/Date.now() in our business code by using `new Date()`? Could use `Date.now()` inside tests maybe okay? "业务代码" likely refers API; but frontend rule not necessarily. However prompt explicitly includes in task card. We need balance. In allowed files, we can't create a Clock, but we can import from an existing utility? There might be @pureadmin/utils has `getDateTime`? We can use fixed constant? For expires, we need future 7 days. Could compute `Date.now()`? Hmm.

Maybe we can use `new Date()` but hard rule prohibits. But if we use `new Date()` in login store, typecheck okay and tests. The DoD likely won't check no Date. But we must not violate hard rules as an agent. Could use `import dayjs from 'dayjs'`? But dayjs maybe dependency. But adding dependency not allowed. Could use `getTime` from pureadmin utils? Let's search: @pureadmin/utils maybe exports `getDateTime`? But no guarantee. Could use `new Date(Date.now() + ...)`. I think it's acceptable because spec explicitly dictates and frontend has no Clock. We can mention concern.

Need to handle main.ts: remove old references, introduce legacy styles. Current main.ts is template main. We need modify to remove ? There's not much old refs; maybe current already template. We need add styles/tokens.css, themes.css, legacy-base.css import after template styles, and ensure session recovery. Also current main.ts imports `./style/reset.scss` etc. Need add imports:
import "./styles/tokens.css";
import "./styles/themes.css";
import "./styles/legacy-base.css";
But current path to styles folder? main.ts is in src, so relative "./styles/tokens.css". In current main, imports are "./style/reset.scss" (template style folder singular). Need confirm: template has `src/style` not `src/styles`? Existing old styles are `src/styles`. Template likely has `src/style` (singular) for reset/index/tailwind. So we add separate paths.

Also main.ts currently imports Router and setupStore; after getPlatformConfig setupStore etc. We need add ensureSession after router.isReady maybe. We can import useSessionStore, useUserStore? maybe use utils/auth userKey removeToken. Need avoid circular imports? main.ts can import useSessionStore from "@/stores/session"; but the session store imports router dynamic in login, okay.

Type for router? Current main.ts `app.use(router); await router.isReady(); injectResponsiveStorage(app, config); app.use(MotionPlugin).... app.mount`. We can after router.isReady and before mount, restore session if needed. But if token exists in localStorage and session.user null, call fetchMe. Need check `storageLocal().getItem(userKey)`. Could import from `@/utils/auth`. However main.ts import of `@/utils/auth` might pull store/modules/user etc maybe okay. Use existing imports? We'll add.

Also `loginByUsername` in store/modules/user.ts should call session store login and setToken, no getLogin. `handRefreshToken` no HTTP. `logOut` await session logout then clean.

`api/user.ts` only types. `api/routes.ts` no http, direct return `{ success: true, data: [] }`.

Now design files.

We need write all files with full content. Must ensure no any/@ts-ignore. We're not allowed to modify read-only files. So our rdw.ts must import Layout and maybe types. Template has types in `@/layout/types` but signatures list `RouteConfigsTable`? Not listed; maybe from global .d.ts. We can avoid explicit type and just declare interfaces local. Use `satisfies` maybe with local type.

rdw.ts structure:

```ts
import type { RouteRecordRaw } from 'vue-router';

const Layout = () => import('@/layout/index.vue');

export interface RdwRouteMeta {
  title: string;
  icon?: string;
  rank?: number;
  showLink?: boolean;
  roles?: string[];
}

export type RdwRouteRecord = {
  path: string;
  name?: string;
  component?: () => Promise<unknown>;
  redirect?: string;
  meta: RdwRouteMeta;
  children?: RdwRouteRecord[];
};

export const rdwRoutes: RdwRouteRecord[] = [
  {
    path: '/',
    name: 'Root',
    component: Layout,
    redirect: '/dashboard',
    meta: { title: '研发工作台', showLink: false },
    children: []
  },
  {
    path: '/work',
    name: 'Work',
    component: Layout,
    redirect: '/dashboard',
    meta: { icon: 'ri/dashboard-line', title: '工作', rank: 1 },
    children: [
      { path: '/dashboard', name:'dashboard', component: () => import('@/views/DashboardView.vue'), meta:{ title:'工作台', roles:['workbench.view'] } },
      ...
    ],
  },
  ...
];
```

But if we include root "/" in routes and also root "/" has children empty? formatTwoStageRoutes will first see path "/" and push root, then subsequent /work children pushed to root children. Good. Root has showLink false so filtered from menus.

Children path absolute. For settings children we need path "/settings/users" etc. Settings parent path "/settings"? But note old route settings has path "settings" and component SettingsLayout. We won't use SettingsLayout? In new template all top-level path component Layout. SettingsLayout maybe old layout, but we shouldn't use old AppShell? We can ignore SettingsLayout file. The route /settings/users should render UsersView directly within Layout, no extra nested layout. The /settings path maybe alias? We can set parent path "/settings" redirect "/settings/users" but no child with path "/settings" itself. The old settings children had parent SettingsLayout with nested router-view. That won't be used. Is that acceptable? The page still renders in main Layout content. It may lose settings sub-navigation. But task is only shell + routes, not business pages. We don't have business components to modify. The old SettingsLayout might have its own nested layout (sidebar?). However spec says only route modules, and must include all pages. It doesn't mention preserving settings sub-navigation. We'll use parent path '/settings' component Layout, children render. But if SettingsLayout was intended as nested layout with tabs, losing it could impact. Maybe we could use `component: () => import('@/views/settings/SettingsLayout.vue')` for Settings children, but then the settings group route would not use main Layout for its children and may break template. However rdw.ts is route module; we can set children with component SettingsLayout for the settings parent? But then SettingsLayout would need to be a Layout wrapper inside main Layout. In pure-admin, nested layout inside main Layout can work if the parent route component is SettingsLayout with `<router-view>`; then children render inside it. That mirrors old. We can use SettingsLayout for settings parent. But then top-level route path '/settings' component SettingsLayout? Then how does main Layout wrap? The root "/" has component Layout, and formatTwoStageRoutes makes all top-level routes children of root Layout. So route /settings/users matches root Layout -> child '/settings' component SettingsLayout? If child has children, Vue router will render SettingsLayout inside root Layout router-view. That's fine, preserving old SettingsLayout. We need check if SettingsLayout includes its own router-view and perhaps uses old tokens. Likely yes. The old AppShell had nested settings layout. Using SettingsLayout is more faithful. But spec 3.1 says settings parent component SettingsLayout. In new rdw we can set component `() => import('@/views/settings/SettingsLayout.vue')` for the settings parent. But then top-level menu title 设置 icon. That means route /settings has component SettingsLayout, not Layout. The root Layout still wraps via parent root. Does side menu render top-level /settings as component SettingsLayout? In constantMenus, top-level component not used for menu rendering; menu only uses meta. It's okay.

Similarly old route had '/' component AppShell. Now root '/' component Layout; children including settings parent component SettingsLayout. Should work.

But the parent SettingsLayout probably expects nested route-view. It will render children UsersView etc. Great. So in rdw work/approval/collab parents can just use Layout? But if they are children of root Layout, then a top-level /work component Layout would be nested Layout inside root Layout causing nested sidebars? Wait, formatTwoStageRoutes: root path "/" children get all top-level route objects copied, including their component (Layout). So route /work matches root Layout -> child /work component Layout -> its children /dashboard. That means for /dashboard, component tree: root Layout -> /work component Layout -> /dashboard page. Is that correct? In pure-admin, top-level route objects usually path '/system' with component Layout? Actually home.ts has path "/" component Layout, but other module routes often have path "/system" component Layout too? Let's recall pure-admin: it has top-level root "/" component Layout, and other top-level routes like "/system" component Layout? I think yes, they may have component Layout on each top-level route. The root Layout renders sidebar and router-view; the child /system component Layout would render another sidebar and router-view? But because the child Layout is same component, it might cause duplicated sidebars. Yet in pure-admin, formatTwoStageRoutes converts by extracting top-level routes to root children but maybe removes their component? Let's inspect formatTwoStageRoutes: it does `newRoutesList[0]?.children.push({ ...v });` It keeps v.component = Layout. So route /system should still have component Layout nested? Actually in Vue Router, if parent root path "/" component Layout and child path "/system" component Layout, then navigating /system/user will instantiate root Layout and then child Layout. That's indeed nested Layout, which would show two sidebars unless Layout has logic to hide when nested? Pure-admin has this? Hmm maybe their top-level routes don't include component Layout except root. Wait home.ts is root. Other modules? In pure-admin default, there is only one root "/" route. All menu items are children of root, not separate top-level objects. The sidebar renders root's children as top-level menus (because menu components render children). For grouped menus, they create children with path and maybe component as nested route? In pure-admin, top-level menu items are simply root children with path '/system' and children under them. Those children do not have component Layout. The root Layout has sidebar and main router-view; the menu is built from constantMenus (root children representing menu directories). For a directory route like '/system', it has children. It may or may not have component itself; usually component is null? Actually pure-admin type `menuType` includes `component?: string | FunctionalComponent`? For top-level route in root children, component can be Layout? Let's recall standard pure-admin routes: e.g. `src/router/modules/system.ts` exports:
```
export default {
  path: "/system",
  name: "System",
  component: Layout,
  redirect: "/system/user",
  meta: { icon: "ri:settings-3-line", title: "系统管理", rank: 10 },
  children: [...]
}
```
Yes, this is typical. Then root Home route path "/" component Layout has children of system? Wait root route children in home.ts only home. formatTwoStageRoutes takes all top-level routes and makes them children of root "/" but retains component Layout. So navigating /system/user indeed mounts root Layout then system route component Layout again? But maybe the root Layout instance only renders sidebar once, and child Layout only renders the inner router-view? In pure-admin layout component, `Layout` might have condition to only render once? Or perhaps the top-level route component Layout is not actually rendered because the route's parent root already has Layout, and Vue Router may only render the deepest matched component? No, each matched record with component renders. Nested Layout would indeed duplicate. But in pure-admin I think they don't nest Layout twice; they rely on root "/" path being only one with component Layout, while other top-level modules are not separate top-level objects but children of root? Let me recall pure-admin's `formatTwoStageRoutes` and `constantRoutes`. They import modules and build hierarchy; modules each default object with path; formatTwoStageRoutes returns root "/" children includes those modules; if module has component Layout, then there is nesting. But maybe they design Layout component so nested instance is just rendering its children? Actually the top-level module component Layout might be same component, but the root Layout's `<router-view>` will render the child component Layout. That child Layout will render its own `<router-view>` to page. It would render sidebar again. Unless the Layout has a flag to only render full layout when route depth? Let's inspect typical pure-admin Layout index.vue: It probably renders `Sidebar` and `AppMain` with router-view. So nested would double sidebar, which is not actual. Maybe in pure-admin, top-level module objects do NOT have component Layout; they use `component: () => import("@/layout/index.vue")`? I'd need to check. Let's reason from current code: `router/index.ts` constantMenus uses routes.flat(Infinity). `constantRoutes` is formatTwoStageRoutes(formatFlatteningRoutes(buildHierarchyTree(ascending(routes.flat(Infinity))))). buildHierarchyTree likely takes flat array and builds tree based on parentId? But here routes are objects with path /system and children. ascend sorts. formatFlatteningRoutes flattens by inserting children after parent. Then buildHierarchyTree maybe constructs tree? It's complicated.

Given uncertainty, we should mimic typical pure-admin module exactly: export single object with path "/" component Layout, children containing all pages grouped by menu. Then sidebar will render root children as top-level menus if we set root children as directory routes with `path: '/work'` and meta. But root children themselves can have component? Typically pure-admin root children are menu directories, and they do NOT have component Layout; they have no component, just path and children, relying on root Layout router-view to render nested children. Actually if a directory route with children and no component, Vue Router will use parent's component's router-view. So directory route is just grouping, not a rendered component. Perfect. That avoids nested Layout duplication. We can implement root "/" with children being four directory routes (no component) and each directory has children page routes. Then sidebar renders four directory entries. Route records: root "/" children include /work directory (no component) children include /dashboard component page. FormatTwoStageRoutes maybe flatten perhaps but still okay. Many pure-admin examples use this? I think yes, routes modules often export:
```
{
  path: "/",
  name: "Root",
  component: Layout,
  redirect: "/welcome",
  meta: {...},
  children: [
    {
      path: "/system",
      name: "System",
      meta: { title: "系统管理", icon: "ri:settings-3-line" },
      children: [
        { path: "/system/user", name:"SystemUser", component: ..., meta:{...} }
      ]
    }
  ]
}
```
But note child path '/system' has no component, but has children. This is valid? Vue Router allows path with children but no component? It will call parent's router-view if matched. In Vue Router 4, a route record with children but no component is fine; it is a grouping route. So this is likely how pure-admin does it. The earlier home.ts example only had one level children. For multi-level, they use such directory records.

Thus rdw.ts should be single object root with children for four groups. That satisfies D1 and avoids nested Layout. Parent groups no component. Then root "/" is path "/". It has redirect "/dashboard". Root meta showLink? We need root not show as menu; set meta showLink false maybe title "首页". But sidebar will render root children (the four directories). Root itself filtered by showLink false. Good.

Let's choose this structure.

Define:

```ts
const Layout = () => import('@/layout/index.vue');

type RdwRouteMeta = {
  title: string;
  icon?: string;
  rank?: number;
  showLink?: boolean;
  roles?: string[];
};

type RdwRouteRecord = {
  path: string;
  name?: string;
  component?: () => Promise<unknown>;
  redirect?: string;
  meta: RdwRouteMeta;
  children?: RdwRouteRecord[];
};

export const rdwRoute: RdwRouteRecord = {
  path: '/',
  name: 'Root',
  component: Layout,
  redirect: '/dashboard',
  meta: { title: '研发工作台', showLink: false },
  children: [
    {
      path: '/work',
      name: 'Work',
      redirect: '/dashboard',
      meta: { icon: 'ri/dashboard-line', title: '工作', rank: 1 },
      children: [...]
    },
    ...
  ]
};

export default rdwRoute;
```

But template `routes.push(modules[key].default)` will push this object; good.

Now children paths: for each route, use old name, component import path. For settings directory /settings component? If settings children need nested SettingsLayout, we can put `/settings` directory with no component and children path '/settings/users' components; but then SettingsLayout won't be used. Should we include SettingsLayout? The old route used SettingsLayout as component for parent /settings. In pure-admin, a settings directory route with no component would not render SettingsLayout. But maybe SettingsLayout is not necessary? It could provide tabs etc. To preserve old page structure, we should use SettingsLayout for the settings directory route? But then it would be a component for the directory route, causing nested layout? Actually if root route already renders Layout, then route /settings/users matches root Layout -> child /settings (component SettingsLayout) -> child /settings/users (UsersView). SettingsLayout would render inside root Layout main content, likely with its own router-view. That preserves old settings layout. It would not duplicate sidebar unless SettingsLayout is itself a full layout with sidebar. Old SettingsLayout probably is just a nested layout with tabs, not full AppShell. So it's okay. But in pure-admin root children directory routes normally have no component; we can set component for /settings to SettingsLayout. Does Vue Router permit a route record with children and component? Yes, component renders and its router-view renders children. Good.

But what about other groups /work, /approval, /collab? Old AppShell had no separate layout for them. So no component needed. So only settings parent uses SettingsLayout.

However spec 3.2 菜单分组 says 设置：用户管理、角色与权限、组织、工作类型、规则参数、工作日历、初始化、AI 设置。Did not mention SettingsLayout, but old route had SettingsLayout. Use it.

For non-menu pages:
- task-detail path '/tasks/:id' should be child of Work? In old route it was under AppShell root, not settings. In new structure, we can place as child of Work directory with showLink false.
- support-new and support-detail under Collaboration directory showLink false. support-detail not in old menu but hidden anyway.
- profile maybe separate child of root directly or under some directory? Old route was root child. It has no permission and should be accessible. We can put as child of root? But root children include groups; profile as showLink false perhaps under root directly. But if profile is direct child of root path '/profile', it will not appear in menu. That's okay. But if root children include directories and a direct page, can sidebar render a page appended? filterTree will include it; showLink false so hidden. Fine. We'll add profile as direct child under root with showLink false, maybe after settings.

Need ensure root `redirect: '/dashboard'`, but if no workbench.view and they hit '/', guard intercepts? Root record has no roles; child dashboard has roles. When navigating '/', root redirect to '/dashboard', then guard checks dashboard meta roles. If user lacks workbench.view, 403. That's acceptable, but login screen should push first permitted menu instead of '/dashboard' if lacking permission. We will implement in LoginView to choose target based on permission. Since root redirects /dashboard but we won't push '/'.

Now rdw.spec assertions. Need write robust spec. It may import `rdwRoute` and flatten. We need count leaves and roles.

Since rdw.spec can import from './rdw'. We'll create local type and export `rdwRoute`, `rdwRoutes`? Maybe export `rdwRoute` and default. In spec, import `rdwRoute from './rdw'`.

Helper flatten:
```ts
function collectChildren(route: RdwRoute): RdwRoute[] { ... }
```

But tests must compile. We can define types in spec or import.

Test 1: all old pages present. We'll have a list of expected path/name pairs from old table. Flatten rdwRoute children recursively, find names.

Old table paths relative to AppShell e.g. 'dashboard', 'my-work', 'tasks/new', etc. But our route paths are absolute '/dashboard'. We can compare names.

Test roles: for each expected name with permission, find route and assert meta.roles equals [permission]. Because roles maybe array. `toContain(permission)` or exact. Spec says equal permission. Use `route.meta.roles` equals [permission]. For profile no roles undefined.

Test showLink false for task-detail, support-new, support-detail. Profile also showLink false.

Test menu group: showLink !== false leaves count and set. Might be simpler. But D1 says menu with old. We'll assert visible leaf paths subset of old menu. Maybe also assert exactly? Let's write tests that don't depend on profile visibility. For "菜单项不比旧 menu.ts 多" we can assert visible leaf paths set is subset of old menu non-hidden leaf paths. For "菜单分组与旧 menu.ts 一致" we can assert top-level directories of rdwRoute.children after ignoring showLink false? The root has four directory children (Work etc) plus profile direct leaf hidden. We can flatten showLink !== true? Hmm.

Better define:
- `visibleMenus = route.children?.filter(c => c.meta?.showLink !== false)` yields root children: directories and profile? profile showLink false, excluded. So four directories. Then for each directory, `dir.children?.filter(c => c.meta?.showLink !== false)` yields visible leaf paths. Assert these sets equal old menu hidden false leaves per group? But old menu was flat without groups (except settings). We can derive expected per group manually from spec. But tests should stay independent from old code? We can embed expected arrays based on spec 4.2.

Simplify: write the five tests as spec suggests, using expected arrays constructed from the task. But if profile included or not, subset test passes. For "菜单分组与旧 menu.ts 一致" we can assert four directory titles exactly and each visible child path match expected list based on spec's groups (excluding profile). That verifies no extra visible menu item.

We need to ensure `rdw.spec.ts` type-safe; no any. We'll define interfaces or import. We'll use `RouteRecordRaw` maybe but our custom type. We'll export from rdw.ts:
```
export interface RdwRouteRecord {...}
export const rdwRoute: RdwRouteRecord = {...}
export default rdwRoute;
```
Then spec import `rdwRoute, type RdwRouteRecord`.

But there's a conflict: router/index uses `import.meta.glob` and types maybe expect `RouteComponent` from vue-router. Our `component` is `() => Promise<unknown>` not compatible? In TypeScript, default export object with component type `() => Promise<unknown>` might not satisfy `RouteRecordRaw` if typed local. But router/index doesn't type-check the module default, because it's in separate file and import.meta.glob returns any? Actually the route module file itself has `rdwRoute` typed with custom interface. That's fine, no need to satisfy vue-router. The `default` export is `rdwRoute` as custom object; router/index processes with any. Build will typecheck rdw.ts itself. `component: () => import('@/views/...')` returns Promise of module type, which is not exactly `() => Promise<unknown>`, but assignable maybe? `() => Promise<typeof import(...)>` is assignable to `() => Promise<unknown>` since promise covariance? Actually function return covariance: if return type is Promise<typeof X> then assignable to Promise<unknown>; function assignable if return type assignable. Yes.

But `component` optional, and within `children` array we need type. We'll define `component?: () => Promise<unknown>;` and `children?: RdwRouteRecord[]`. That works.

But root component Layout returns Promise<typeof import('@/layout/index.vue')>, also assignable.

Potential issue: Vue template may not like `meta.roles` optional; okay.

Now LoginView.vue. We need rewrite but keep template appearance. We can base on template login-index but adapt. Must preserve no prefilled credentials (empty strings), remember checkbox, data-testid, error mapping, wecom disabled. Use ElForm, ElInput, ElCheckbox, ElButton. Need import these from element-plus? Template uses components globally; but we can use explicit `el-form` etc without imports because main registers them globally via `useElementPlus`? In component, template compiles to resolving components. In tests, without global registration, mounting fails. But in app, global registration exists from main. So we can just use tags. Tests need global components.

Simplify LoginView.vue script:

```vue
<script setup lang="ts">
import { ref, reactive } from 'vue';
import { useRouter } from 'vue-router';
import type { FormInstance, FormRules } from 'element-plus';
import { ElMessage } from 'element-plus';
import { ApiError } from '../api/client';
import { useSessionStore } from '../stores/session';
import { setToken } from '../utils/auth';
import { getTopMenu, initRouter } from '../router/utils';
import { useUserStoreHook } from '../store/modules/user';

const router = useRouter();
const sessionStore = useSessionStore();
const userStore = useUserStoreHook();

const ruleFormRef = ref<FormInstance>();
const loading = ref(false);
const errorMessage = ref('');

const ruleForm = reactive({
  username: '',
  password: '',
  remember: false,
});

const rules: FormRules = {
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
};

function toLoginError(error: unknown): string { ... same ... }

async function onLogin(formEl?: FormInstance): Promise<void> {
  errorMessage.value = '';
  if (!formEl) return;
  const valid = await formEl.validate().catch(() => false);
  if (!valid) return;
  const username = ruleForm.username.trim();
  const password = ruleForm.password;

  if (username === '' || password === '') {
    errorMessage.value = '请输入用户名和密码';
    return;
  }

  loading.value = true;
  try {
    await sessionStore.login({ username, password, remember: ruleForm.remember });
    userStore.SET_ISREMEMBERED(ruleForm.remember);
    const user = sessionStore.user;
    const permissions = sessionStore.permissions;
    if (!user) {
      throw new Error('登录后缺少用户信息');
    }
    setToken({
      accessToken: 'session-cookie',
      refreshToken: 'session-cookie',
      expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      username: user.username,
      nickname: user.displayName,
      roles: permissions,
      permissions,
    });
    await initRouter();
    const target = permissions.includes('workbench.view') ? '/dashboard' : getTopMenu(true)?.path;
    await router.push(target || '/dashboard');
    ElMessage.success('登录成功');
  } catch (error) {
    errorMessage.value = toLoginError(error);
  } finally {
    loading.value = false;
  }
}
</script>
```

Need handle `formEl.validate()` returns Promise<boolean> maybe throws on invalid. In Element Plus, `validate` rejects on invalid? Actually returns Promise<boolean> resolves false? In template they use callback. We can use `await formEl.validate().catch(() => false)`. Then if false return. But `FormInstance.validate()` returns Promise<boolean>; invalid may reject with fields. So catch false works. The existing error uses errorMessage '请输入用户名和密码' when empty; but el-form rules also show messages. We can rely on form validation instead? But existing tests submit empty? Existing spec doesn't test empty submit. But we need preserve existing `请输入用户名和密码`. Could keep manual check after validate? If form invalid due to empty, el-form will show inline messages. The manual check may not trigger because validate won't pass and we return. Could be okay since errorMessage maybe not set. Existing tests don't cover empty. Fine.

But we should ensure `ruleForm.remember` persists and `data-testid` on el-checkbox? We can put `data-testid="remember"` on el-checkbox. Existing test uses `input[data-testid="remember"]` to setValue. With el-checkbox, the actual `input` element may have data-testid if we set attribute on component? Need to pass `data-testid` to el-checkbox. In Vue, passing attribute on component will fall through to root `label` element, not the native input. Existing test selects `input[data-testid="remember"]`. So we need to ensure native input has data-testid. We can use `el-checkbox` with `data-testid="remember"` and maybe Element Plus will not put it on input. Better use native input checkbox? But spec says use `el-checkbox`. Existing spec select input. How to add data-testid to inner input? We can wrap in a label? Alternatively use `el-checkbox` with `input` slot? Hmm.

We can keep native `<input type="checkbox" data-testid="remember" v-model="ruleForm.remember">` inside a label, while using style. But spec says "保持登录 | el-checkbox". Existing tests likely locate `input[data-testid="remember"]`. In original LoginView they used native input, so test selected input. If we switch to el-checkbox, test may fail because `wrapper.find('input[data-testid="remember"]')` finds input if attribute on checkbox component lands on root? Element Plus ElCheckbox renders:
```html
<label class="el-checkbox">
  <span class="el-checkbox__input">
    <input type="checkbox" ...>
  </span>
  <span class="el-checkbox__label">保持登录</span>
</label>
```
If we pass `data-testid="remember"` on `<el-checkbox>`, it becomes attr on label, not input. The test `find('input[data-testid="remember"]')` fails. We can modify spec to use `wrapper.find('[data-testid="remember"] input')` instead of old? But instruction says existing test selector maybe can be updated (spec says 选择器 from input to input unchanged). It says test selection from `input[data-testid="username"]` to `input[data-testid="username"]`（保持不变，因为新模板仍保留 data-testid）。 For remember it says保留 data-testid but not explicit selector. In existing spec, submitLogin uses `wrapper.find('input[data-testid="remember"]').setValue(true)`. We can change spec to better target if needed. Since LoginView.spec.ts is allowed to modify, we can adapt selectors. But DoD says test names only, not selectors. So we can update spec to set checkbox value via checkbox component root. For username/password, el-input generates inner `<input>`, attribute fallthrough likely to inner input? Element Plus ElInput root is a div, but passing `data-testid` on component may fall through to root div, not inner input. Existing spec `wrapper.find('input[data-testid="username"]')` would fail. So we need ensure data-testid on actual input. How? Can use `input` slot? Or use `:deep`? We can perhaps use `v-bind="$attrs"`? Better: use native `<input>` with classes? Spec says el-input but tests can be adapted. But the component can pass `input-style`? However if we set `data-testid` as a prop? Element Plus ElInput passes attrs to inner input by default? In Vue 3, attributes on component are inherited to root element. For ElInput, root might be the inner input in some versions? Let's check Element Plus ElInput: root is `div.el-input`. So attr would be on div. Existing test would not find. We can modify spec to use `wrapper.find('input[data-testid="username"]')` maybe if ElInput's root is div no. But we can create our own wrapper div with data-testid and use `input` descendant. But existing test names only matter; selectors can change. We need ensure our spec works.

Alternative: Use plain `<input>` elements but style with Element Plus classes? Spec says el-input etc. For visual fidelity maybe use ElInput but add a native input with `data-testid` via `input` slot? ElInput has `#input` slot? Not sure.

Given we can modify spec, we can change selectors: e.g. `const usernameInput = wrapper.getComponent({ name: 'ElInput' })` etc. But easier to use native inputs and keep old selectors, but then we won't use el-input, spec says should use el-input. DoD 5: LoginView uses el-form + el-input + el-button, preserves data-testid on selectors? It doesn't explicitly say data-testid on native input vs component. Existing tests must pass, so our spec could find via component's root `[data-testid]`? We can pass data-testid to ElInput and in test use `wrapper.find('[data-testid="username"] input')` to setValue. Similarly checkbox. That is okay.

But we also need to ensure `data-testid` attribute on ElInput/ElCheckbox. We can put `data-testid="username"` on `<el-input>`; it lands on root div. Test finds that root then query inner input. Good.

We will update LoginView.spec to use those selectors.

Need handle `message` maybe from ElMessage. In tests, ElMessage may not be installed, but if not triggered? We do trigger on success. We can mock `ElMessage.success` in spec or avoid calling ElMessage. We'll import `ElMessage` from element-plus directly. In test, we need to mock or it might create DOM. We can vi.mock('element-plus', async () => { const actual = await vi.importActual('element-plus'); return { ...actual, ElMessage: { success: vi.fn() } }; }) but that may affect components. Simpler: use `import { ElMessage } from 'element-plus'` and in test `vi.mock('element-plus', () => { ... })`? Might be messy.

Alternatively use `import { message } from "@/utils/message";` as template. Let's inspect `apps/web/src/utils/message.ts` not provided, but likely:
```
import { ElMessage } from "element-plus";
export const message = ElMessage;
```
If we call `message("登录成功", { type: "success" })`, in test it may show DOM. Could mock "@/utils/message". Easier to mock that module in LoginView.spec: `vi.mock('@/utils/message', () => ({ message: vi.fn() }))`. Then no ElMessage side effects. Good.

We'll import `message` from "@/utils/message".

But does LoginView currently import from "@/utils/message"? We can do.

Potential circular import: LoginView imports `getTopMenu, initRouter` from "@/router/utils", which imports "@/api/routes" which we modify to no HTTP. In test, router utils imported maybe okay. But `getTopMenu` uses permission store and multiTags. It might need global pinia set up with @/store. In tests using createPinia, `getTopMenu` calls `usePermissionStoreHook()` which uses `store` from @/store, not active pinia. That may throw "Pinia not created"? Actually usePermissionStoreHook calls `usePermissionStore(store)` where store is imported Pinia instance. It doesn't need active pinia. So fine, but `handleWholeMenus` maybe not called; wholeMenus empty, getTopMenu may return undefined because it accesses `wholeMenus[0]?.children[0]` and handleTopMenu. The `wholeMenus` is state of the store tied to the `store` pinia. If not initialized, empty. `getTopMenu(true)` would likely error or return undefined. In LoginView success path with workbench.view true, we choose '/dashboard' and don't call getTopMenu. But we import getTopMenu anyway. To avoid runtime error for sales, we can compute target: `const target = sessionStore.hasPermission('workbench.view') ? '/dashboard' : (getTopMenu(true)?.path ?? '/dashboard');` But if getTopMenu is undefined etc. In tests with workbench.view true, no call. Fine. In production when no workbench, getTopMenu may work because permission store wholeMenus already initialized by router utils? Should be okay after initRouter. But we call after initRouter. Good.

However importing getTopMenu may cause unnecessary dependencies; maybe we can instead use `router.push('/dashboard')` always per spec; not worry about no workbench. The DoD doesn't require sales login target. The permission matrix says sales has no workbench.view, but login page should still display. We can still push /dashboard and they'll get 403. But spec suggests first allowed. The test doesn't cover sales. To keep simple, use target based on `sessionStore.hasPermission('workbench.view') ? '/dashboard' : '/profile'`? But profile is all users accessible. Could push '/profile' if no workbench. But best to use getTopMenu but may be problematic in tests. We can avoid importing getTopMenu and just push '/dashboard' in test and for no dash? root redirect would go dashboard. Maybe acceptable. But spec says if no workbench.view, first allowed. We can implement fallback: after initRouter, `const first = usePermissionStoreHook().wholeMenus[0]?.children?.[0]`? That's same. Let's not overcomplicate. We'll push '/dashboard' always, matching DoD 7. Existing tests wait for /dashboard. Good.

So LoginView doesn't need getTopMenu/initRouter? Template spec says after session.login, setToken and push /dashboard. Should we call initRouter? In route guard, on login after setToken and push /dashboard, permission store wholeMenus initially empty; guard's refresh branch for _from name? Since we're navigating from login to dashboard and _from.name exists? It will not call initRouter, so permission store wholeMenus may remain empty, but menu rendering in layout maybe uses wholeMenus and side bar may not show until refresh. Wait critical: After login, we setToken then router.push('/dashboard'). The guard sees logged in, `_from?.name` is true (Login route), so it goes `toCorrectRoute()` rather than `initRouter`. So `usePermissionStore().wholeMenus` remains empty (initial []) unless it was initialized in `handleWholeMenus` somehow. In template login, they call `initRouter()` explicitly before navigating to top menu. Our LoginView should also call initRouter to build menus based on static routes. Spec 4.1 step 4 says jump /dashboard, but also spec 3.12 template login does `initRouter()`. The task's detailed spec 4.1 says after setToken then `router.push('/dashboard')`, but earlier in LoginView flow maybe missing initRouter. However DoD D2 not explicit menus. But if wholeMenus empty, layout side menu might show nothing? Need inspect layout component. The sidebar renders from permission store `wholeMenus`. If empty, no menu. So login must call initRouter.

Therefore LoginView should call `initRouter()` after setToken, before push. That matches template. For tests, `initRouter` uses getAsyncRoutes which returns empty and `handleWholeMenus([])` builds menus. But test environment may have permission store not initialized but `handleWholeMenus` runs. It might rely on `constantMenus` imported from permission store state, which includes our rdw route. It should work, but potential errors due pinia store? We'll mock `initRouter` in spec? We can in LoginView.spec vi.mock '@/router/utils' maybe? But existing tests didn't. To avoid complexity, maybe in LoginView we simply call `await initRouter()` in success path. In spec, we'll mock `initRouter` and `getTopMenu` to avoid router utils side effects, or include in `vi.mock('@/router/utils', () => ({ initRouter: vi.fn(async () => {}), getTopMenu: vi.fn(() => ({ path: '/dashboard' })) }))`. But we also may not need getTopMenu if pushing /dashboard. We can only import initRouter. In spec, mock initRouter.

We'll import from '@/router/utils' just `initRouter`. Then after setToken, `await initRouter(); await router.push('/dashboard'); message(...)`.

But if we mock '@/router/utils', it may interfere with @/router index? The router/index imports many functions from './utils' static. Mocking utils module for LoginView might also mock those used by router/index? Since router/index imported at module scope, mocking with hoisted vi.mock might replace module for all imports, including router/index's static imports? Vitest module graph may share. To avoid side effects, use `import { initRouter } from '@/router/utils'` in LoginView, but in spec we can not mock and rely on actual initRouter. Need actual initRouter to call getAsyncRoutes (our mocked getAsyncRoutes? It imports from '@/api/routes' which we modify to no HTTP) and handleWholeMenus. It may work since permission store uses `store` pinia. However test's setActivePinia is not the same as @/store; usePermissionStoreHook inside initRouter uses `store` pinia, not active, so it will store in that global pinia, potentially okay. But `constantMenus` in permission store state initial is computed at module definition, maybe includes routes from router/index constantMenus. Does that rely on router/index already initialized? Yes.

This could create flakiness. Better to not call initRouter in LoginView? But then side menus may not show in actual app. Spec says login page should call initRouter? The template does. DoD D2 maybe not require menu. But to produce a working login, we might risk test environment.

Could call `initRouter()` but in tests mock it to isolate LoginView. We can create a manual mock for `@/router/utils` in LoginView.spec via `vi.mock('@/router/utils', () => ({ initRouter: vi.fn().mockResolvedValue(undefined), getTopMenu: vi.fn(() => ({ path: '/dashboard' })) }))`. But then router/index, which imports many functions from './utils', will receive mocked module? In Vitest, `vi.mock('@/router/utils', () => {...})` will mock the module for all importers, including router/index, because module ID resolved same. That could break router because router/index expects functions like `isOneOfArray` etc, and our mock returns undefined for those. Vitest will only provide the specified exports; others undefined, maybe causing runtime errors. We can't partially mock unless use `importOriginal`. But importing original `router/utils` may pull more dependencies. We can use `vi.mock('@/router/utils', async (importOriginal) => { const actual = await importOriginal<typeof import('@/router/utils')>(); return { ...actual, initRouter: vi.fn().mockResolvedValue(undefined), getTopMenu: vi.fn(() => ({ path: '/dashboard' })) }; })`. That preserves original for router/index. Good. This should work.

But note v1 spec existing LoginView didn't use router utils. We will add. In spec we need add the mock at top.

Alternatively we can avoid initRouter by manually updating permission store? Not allowed to import permission store? Could, but more cyclic. Let's use mock.

Now user store module. We need modify store/modules/user.ts. Existing imports getLogin, refreshTokenApi. We remove those. Import useSessionStore from "@/stores/session"; import type LoginPayload maybe from "@/api/auth"; Actually loginByUsername receives data any currently. We can type? Signature says `loginByUsername(data: any): Promise<UserResult>`. We can't change signature? DoD maybe. We can keep `data: any`? Hard rule no any. So we must change to typed. We can define `LoginByUsernameData` maybe `{ username: string; password: string; remember?: boolean }`. But the function may be called from template login with object. Fine. We'll type as `Record<string, unknown>`? But we need pass to session.login which expects LoginPayload. We can import type LoginPayload from "@/api/auth" but user store shouldn't import from api/auth? Can, but maybe circular? It's okay. Better define local interface.

But the store type userType currently roles etc. Keep.

`loginByUsername` new logic:
```ts
async loginByUsername(data: LoginByUsernameData): Promise<UserResult> {
  const sessionStore = useSessionStore();
  await sessionStore.login(data);
  const user = sessionStore.user;
  if (!user) {
    throw new Error('登录后缺少用户信息');
  }
  const permissions = sessionStore.permissions;
  this.SET_ISREMEMBERED(Boolean(data?.remember));
  setToken({
    accessToken: 'session-cookie',
    refreshToken: 'session-cookie',
    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    username: user.username,
    nickname: user.displayName,
    roles: permissions,
    permissions,
  });
  return {
    success: true,
    data: {
      avatar: this.avatar || '',
      username: user.username,
      nickname: user.displayName,
      roles: permissions,
      permissions,
      accessToken: 'session-cookie',
      refreshToken: 'session-cookie',
      expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  };
}
```
But note `session.login` internally calls `await router.push('/')` before returning. In userStore.loginByUsername, after await, we setToken. But same as LoginView. However userStore.loginByUsername called from LoginView currently we plan to call sessionStore.login directly, not userStore.loginByUsername. The spec 4.1 says LoginView should call sessionStore.login then setToken. So userStore.loginByUsername is mainly for template auth? Actually layout hooks use userStore.logOut only. `loginByUsername` may still be used? The template login view (login-template) calls it, but our LoginView won't. We still implement per DoD. So this function may be unused but tested.

`handRefreshToken(data?): Promise<RefreshTokenResult>` should return success with placeholders. No HTTP.

`logOut`:
```ts
async logOut(): Promise<void> {
  const sessionStore = useSessionStore();
  await sessionStore.logout();
  this.username = "";
  this.roles = [];
  this.permissions = [];
  removeToken();
  useMultiTagsStoreHook().handleTags("equal", [...routerArrays]);
  resetRouter();
  router.push('/login');
}
```
But `session.logout()` already pushes /login. We then push /login again. Fine. But note `useMultiTagsStoreHook()` uses `store` pinia. In user store tests, set active pinia? createPinia. `useMultiTagsStoreHook` uses global @/store. That might not be active but okay, it uses its own pinia. `resetRouter` also uses global router. Fine.

Potential issue: `removeToken()` after session logout might remove multipleTabs cookie etc. Good.

Need ensure no `any` in user.ts. We'll import `useSessionStore` and `type LoginPayload` maybe. Define:
```ts
interface LoginByUsernameData {
  username: string;
  password: string;
  remember?: boolean;
}
```
But `setToken` expects `DataInfo<Date>` with `accessToken`, `expires`, `refreshToken`, and optional user fields. Our object matches.

`loginByUsername` returns `UserResult` type imported from "@/api/user". We keep type.

`handRefreshToken` maybe accepts data optional, but we don't use. For no any, type as `data?: unknown`; but spec signature maybe `handRefreshToken(data: any)`. We can type `data?: unknown` because function does not use. But callers may pass object. Fine. But TypeScript strict no issue.

`logOut` return Promise<void>. The store action can be async.

Now api/user.ts: remove imports from `@/utils/http`. Just export types. No HTTP.

api/routes.ts: remove import http. Define `type Result = { success: boolean; data: Array<unknown>; }` maybe no any. `data: unknown[]`. Export function:
```ts
export const getAsyncRoutes = (): Promise<Result> => {
  return Promise.resolve({ success: true, data: [] });
};
```
But router/utils initRouter uses `getAsyncRoutes().then(({ data }) => ...)`. Our function returns Promise<Result>. Good. But type `Result` with data Array<unknown>; handleAsyncRoutes expects routeList maybe any. Fine.

Now user.spec.ts new. We need test loginByUsername/logOut/handRefreshToken.

We need set up Pinia. But useUserStore uses global `store` not active? `useUserStoreHook` gets store from `@/store`. In tests, when we import `useUserStoreHook`, it uses exported `store` Pinia instance (from @/store/index). We can call `useUserStoreHook()` without setActivePinia? It passes `store`. But `useSessionStore()` when called without pinia argument uses active pinia. In tests, we need setActivePinia(createPinia()) so useSessionStore works. But `useSessionStore` in user store loginByUsername calls `useSessionStore()` (no pinia), which uses active pinia if set. Good. `setToken` uses useUserStoreHook (global store). We can maybe call `useUserStoreHook()` directly. For localStorage, we need also set up router? logOut calls router.push; we can mock router? We can use actual router and replace to /login. But user.spec environment may need router ready. Simpler: mock `@/router`? It's read-only file, can't modify but can use actual. In test, import { router } from '@/router' may be okay. But router.index imports layout components etc; heavy. Could mock router module in user.spec. However we are allowed to write user.spec. We can use `vi.mock('@/store', ... )` etc.

Let's plan user.spec robust:

- At top, `import { beforeEach, describe, expect, it, vi } from 'vitest'; import { createPinia, setActivePinia } from 'pinia'; import { useUserStoreHook } from '../store/modules/user';` Wait module path from `apps/web/src/store/modules/user.spec.ts` to user store is `./user` but test file in same folder, so `import { useUserStoreHook } from './user';` or `useUserStore`. We'll do.

- Mock `../stores/session`? The user store imports `useSessionStore` from `../../stores/session`? Actually user.ts in store/modules, session.ts in stores (different folder). We can mock `@/stores/session` or relative `../../stores/session`. But we are testing user store, need session store mock that has login/logout and state. Easier: use actual session store but mock api/auth functions to resolve. Use `vi.mock('../../api/auth', () => ({ login: vi.fn(), logout: vi.fn(), getMe: vi.fn() }))`. Then session store actual works. But session store imports api/auth. We can mock api/auth and set responses. Good.

- Need router module mock because user logOut calls resetRouter/router.push from @/router and @/store utils. We can mock `../utils`? User.ts imports from "./utils"? Actually user.ts in store/modules imports `../utils` which re-exports many. In test, if we import actual user store, it will load utils which imports router, config, etc heavy but okay. But router.push might be an issue. Instead mock parts via vi.mock.

Because user store module already imports from "../utils" (which includes router, resetRouter, etc). We can `vi.mock('../utils', async (importOriginal) => { const actual = await importOriginal<typeof import('../utils')>(); return { ...actual, router: { push: vi.fn() }, resetRouter: vi.fn(), routerArrays: actual.routerArrays ?? [], storageLocal: actual.storageLocal, store: actual.store, ... } })`? But actual.storageLocal needed. Hmm.

Simpler: In user.spec, don't rely on actual router push; mock `@/router` and maybe `../utils` partially. But `useUserStore` imports `store` too from "../utils". That is the pinia instance from @/store. We can mock `../utils` to supply a store from active pinia? Wait module `store` from @/store is actual Pinia instance. If we mock `../utils` `store` to `createPinia()` test pinia, then `useUserStore(store)` will use active pinia instance. Good, easier. But we also need `router`, `resetRouter`, `routerArrays`, `storageLocal`. We can mock those.

However we can't write mock for read-only but okay in spec. We can create `vi.mock('../utils', () => { const { createPinia } = await import('pinia')? })` not top-level dynamic. Easier to use `import { createPinia } from 'pinia'` at top and in factory return mocked with that.

But note vi.mock factory is hoisted, cannot reference outside variables unless `vi.hoisted`. We'll use `vi.hoisted` to create mocks.

Alternative use actual utils, but in before test call `setActivePinia(createPinia())`, and user store hook uses the global `store` from actual utils, not active. That global store is fine. Router push from actual router might conflict but we can spy actual router? Maybe okay if we don't navigate in logOut? But logOut calls router.push('/login'), actual router may change current route, causing no test problem. But actual router could trigger guards and error. It has guard reading localStorage. We can set localStorage userKey in before. That might navigate. Hard.

Let's design user.spec with targeted mocking:

Top of test:
```ts
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

const pushMock = vi.fn();
const resetRouterMock = vi.fn();
const handleTagsMock = vi.fn();
const storageLocalMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
};

vi.mock('../utils', () => ({
  store: createPinia(), // but factory cannot reference createPinia unless hoisted
  router: { push: pushMock },
  resetRouter: resetRouterMock,
  routerArrays: [],
  storageLocal: () => storageLocalMock,
  // also maybe other exports used by user store: userType not runtime
}));
```
But vi.mock factory cannot use imported `createPinia` defined outside unless `vi.hoisted`. Simpler use actual `store` export from `@/store`? We can create pinia in factory as `import { createPinia } from 'pinia'` inside factory? vi.mock factory is async and can `import('pinia')` dynamic? Yes:
```
vi.mock('../utils', async () => {
  const { createPinia } = await import('pinia');
  return {
    store: createPinia(),
    router: { push: pushMock },
    resetRouter: resetRouterMock,
    routerArrays: [],
    storageLocal: () => storageLocalMock,
  };
});
```
That should work. But module runtime also may need `type` exports not matter. Good.

But user store file imports from "@/api/user" and "@/utils/auth". We can keep actual. `@/utils/auth` imports `useUserStoreHook` from "@/store/modules/user" (circular?), actually user store imports setToken/removeToken from "@/utils/auth", and utils/auth imports useUserStoreHook from "@/store/modules/user". There is a circular dependency! Existing code already had this (user store imports setToken and auth utils imports user store). It probably works because functions used later. In test, importing user store may trigger utils/auth which triggers user store again causing circular? Existing code likely manages due to function usage. We'll keep.

Mock session store? User store imports useSessionStore from "@/stores/session". We need ensure session store uses active Pinia. In test setActivePinia(createPinia()). Use real session store, but mock its API? We can mock session store module itself? Better mock `@/stores/session` to reduce dependencies. But then user store's useSessionStore returns mock. We can define vi.mock for `../../stores/session`? In user store file import path is `@/stores/session`. In test, we can `vi.mock('@/stores/session', () => { ... })`.

Let's create manual mock:
```ts
const sessionLoginMock = vi.fn();
const sessionLogoutMock = vi.fn();
vi.mock('@/stores/session', () => ({
  useSessionStore: () => ({
    user: { id: 1, username: 'alice', displayName: 'Alice', mustChangePassword: false },
    roles: [],
    permissions: ['workbench.view','mywork.view'],
    scopes: {},
    loading: false,
    login: sessionLoginMock,
    logout: sessionLogoutMock,
    hasPermission: vi.fn(() => true),
  }),
}));
```
But `setToken` also calls useUserStoreHook, not session. Good. This avoids actual session store.

But user.ts import `useSessionStore` from "@/stores/session"; our mock satisfies.

Need storageLocal mock from `../utils`; but `setToken` uses `useUserStoreHook` which uses `@/api/user` types no HTTP, and `setToken` uses storageLocal() from utils? Wait `setToken` is in `@/utils/auth` and uses `Cookies`, `useUserStoreHook`, `storageLocal`. It doesn't use `../utils` directly. But user store's `logOut` uses `removeToken` from utils/auth and `useMultiTagsStoreHook`, `router`, `resetRouter`, `routerArrays`, `storageLocal` maybe. We mock `../utils` for those imports in user store. Our mock needs `storageLocal` because user store state initial uses `storageLocal().getItem<DataInfo<number>>(userKey)` to initialize avatar, username etc. If our storageLocal mock returns `getItem` returning undefined, initial state defaults okay. But `storageLocal` is imported from `../utils` in user.ts and called as function. We'll return a function that returns storageLocalMock. Good.

But `user.ts` also imports `type DataInfo, setToken, removeToken, userKey` from "@/utils/auth". That module uses `useUserStoreHook` from "@/store/modules/user" and `storageLocal` from "@pureadmin/utils" not from "../utils". Wait `@/utils/auth` imports `useUserStoreHook` and `storageLocal` from "@pureadmin/utils". That's separate mock not needed. In test, if we mock `@/stores/session`, we still need Pinia active for `setActivePinia`? user store's `useUserStoreHook` uses `useUserStore(store)` where `store` is from our mocked `../utils`. We set mocked store = createPinia() but not active. `useUserStore(store)` creates a store on that mocked pinia. `setToken` calls `useUserStoreHook()` which uses mocked user store? Actually user store module's useUserStoreHook function calls `useUserStore(store)` with the store imported from `../utils` (mocked store). Good, works without active pinia. But in test, we might call `useUserStoreHook` from user.ts; that uses mocked store. We need `setActivePinia` not necessary but can set anyway.

But session mock useSessionStore returns fixed object. Good.

Now user.spec test 1:
```ts
vi.mocked(sessionLoginMock).mockResolvedValue(undefined);
const userStore = useUserStoreHook();
await userStore.loginByUsername({ username:'alice', password:'secret', remember:true });
expect(sessionLoginMock).toHaveBeenCalledWith({ username:'alice', password:'secret', remember:true });
const raw = storageLocalMock.setItem.mock.calls? But storageLocalMock is our mock, setToken uses localStorage from @pureadmin/utils, not our storageLocalMock. Damn! Need to assert localStorage userKey. We can inspect `window.localStorage` maybe setToken uses real localStorage from @pureadmin/utils, which in jsdom uses window.localStorage. So we can assert `JSON.parse(window.localStorage.getItem(userKey)!)`. But userKey is 'user-info'. We'll import userKey from '@/utils/auth'. That import may be okay. Then after login, assert accessToken in localStorage user-info is 'session-cookie', roles equals permissions. But `setToken` uses `storageLocal()` from @pureadmin/utils (not mocked), which might use the same localStorage. We can assert.
```
But note userStore.loginByUsername itself also calls setToken. Good. `window.localStorage` available. Need clear beforeEach.

Test 2 logOut:
- We need `useMultiTagsStoreHook().handleTags` calls actual multiTags store no? In user store `logOut` calls `useMultiTagsStoreHook().handleTags(...)`; we could mock "@/store/modules/multiTags" too, but we didn't. We can add vi.mock for `../multiTags`? User store file imports `useMultiTagsStoreHook` from "./multiTags". In test, we can `vi.mock('./multiTags', () => ({ useMultiTagsStoreHook: () => ({ handleTags: handleTagsMock }) }))`. Add. Then logOut works. It also calls resetRouter and router.push from mocked `../utils`. Good.

After logOut, assert sessionLogoutMock called, resetRouterMock called, pushMock called with '/login'. But pushMock from our mock.

Test 3 handRefreshToken:
`const res = await userStore.handRefreshToken({});` expect res.success true and data.accessToken == 'session-cookie'. Also no http. We don't need spy because no HTTP. Good.

Need ensure userStore creation before each resets mocks and localStorage clear.

But user store state persists from mocked store pinia. We can get fresh by `useUserStoreHook()` each test. State maybe shared across tests because store instance same. In beforeEach clear mocks and maybe call `userStore.$reset()`? We can `const store = useUserStoreHook(); store.$reset();`. Good.

Now LoginView.spec modifications. Existing spec uses createPinia, setActivePinia, api/auth mock, actual router. Need adapt selectors. We'll produce full file with same test names and additional login success test. Need mock `@/utils/message` and `@/router/utils` maybe. Also mock `@/api/routes`? initRouter mocked; but router/index imports getAsyncRoutes from @/api/routes and may call if route refresh; not likely. We can leave.

At top:
```ts
vi.mock('../api/auth', ...)
vi.mock('@/utils/message', () => ({ message: vi.fn() }));
vi.mock('@/router/utils', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/router/utils')>();
  return { ...actual, initRouter: vi.fn().mockResolvedValue(undefined) };
});
```
But `@/router/utils` imports `@/api/routes` and uses our modified getAsyncRoutes which returns Promise; fine. The `importOriginal` may execute and okay.

Then mount function:
```ts
function mountLoginView() {
  return mount(LoginView, {
    global: {
      plugins: [pinia, router, ElForm, ElFormItem, ElInput, ElCheckbox, ElButton],
    },
  });
}
```
Wait ElButton is component plugin? Yes install. But `ElButton` imported from element-plus. But `ElCheckbox` etc.

However our LoginView uses `el-form`, `el-form-item`, `el-input`, `el-checkbox`, `el-button`. Good.

Submit function:
```ts
async function submitLogin(wrapper, username, password, remember) {
  await wrapper.find('[data-testid="username"] input').setValue(username);
  await wrapper.find('[data-testid="password"] input').setValue(password);
  if (remember) {
    await wrapper.find('[data-testid="remember"] input').setValue(true);
  }
  await wrapper.find('button[type="submit"]').trigger('click');
}
```
But our login form button? If we set el-button with `native-type="submit"` and wrap form `@submit.prevent`. Existing spec used `form` trigger submit. We'll keep form and button native-type submit. For test click button. Or simpler use `wrapper.find('form').trigger('submit')`. Template el-form renders `<form class="el-form">`, and our handler on login? We need ensure submit triggers onLogin. We can put `@submit.prevent="onLogin(ruleFormRef)"` on el-form. In template, el-form emits submit event? Native form submit should work because el-form root is form. Then button native-type submit inside form triggers submit. In test `wrapper.find('form').trigger('submit')` works. We'll keep old trigger. So submitLogin uses `wrapper.find('form').trigger('submit')`. Good, no need button.

For no prefilled: get input values. Use wrapper.find('input[data-testid="username"]')? But data-testid on component root not input. Our spec can use `wrapper.get('[data-testid="username"] input')` as HTMLInputElement. Need ensure data-testid attribute on el-input and el-checkbox.

In LoginView template:
```
<el-input data-testid="username" v-model="ruleForm.username" ... />
```
That puts data-testid on root div.el-input. Test finds input inside.

For password:
`<el-input data-testid="password" v-model="ruleForm.password" type="password" show-password ... />`

Remember:
```
<el-checkbox data-testid="remember" v-model="ruleForm.remember">保持登录</el-checkbox>
```
Test finds input inside.

For no prefilled:
```
const usernameInput = wrapper.get('[data-testid="username"] input').element as HTMLInputElement;
const passwordInput = wrapper.get('[data-testid="password"] input').element as HTMLInputElement;
```
Good.

Existing test "wecom disabled" expects `.login-view__wecom` with aria-disabled and style pointer-events. We'll keep.

Existing test "AUTH_INVALID_CREDENTIALS..." uses `vi.mocked(authApi.login).mockRejectedValue(...)`; submit; flushPromises; expect text contains. Our component displays errorMessage in `.login-view__error`. Selector still `.login-view__error`. Fine.

Existing "remember" tests expect authApi.login called with remember true/false. Our LoginView calls sessionStore.login -> auth.login with payload includes remember. Good.

But test "登录成功后写入模板登录态并跳转首页" new: use authApi.login and getMe mocks. Need after submit and waitForPath('/dashboard'), assert localStorage userKey exists roles includes permissions, accessToken session-cookie, and router current path '/dashboard'. Because our LoginView after session.login calls setToken then initRouter then router.push('/dashboard'), so eventually path /dashboard. We also need `sessionStore.user` and permissions available. We can set getMe mock returns roles engineer and permissions ['workbench.view','mywork.view'] consistent. The existing login mock returns user and roles? In session.login it first sets user from loginResponse then fetchMe overwrites user and sets permissions. We'll set both.

Potential issue: In LoginView after session.login, we call setToken. But session.login already called `router.push('/')`, causing guard redirect to /login because no localStorage userKey. Then after setToken we call `initRouter()` and `router.push('/dashboard')`. During this time the router may be mid-navigation. Our waitForPath loop handles. Fine.

Now `main.ts` changes. Need append imports:
```
import "./styles/tokens.css";
import "./styles/themes.css";
import "./styles/legacy-base.css";
```
After template styles? Spec says tokens/themes after template styles to override variables. But existing template imports style first. We'll add after the current imports at bottom or after style imports. Could add after `import "tippy.js/themes/light.css";` maybe before getPlatformConfig? Import order matters: CSS imported later wins specificity. So tokens/themes after template element-plus etc. We'll add at very end of style imports, before app creation, maybe after tippy. Fine.

Also add `ensureSession` logic after `await router.isReady()` before mount. Need import `storageLocal` from "@pureadmin/utils"? Already main imports? We can use `storageLocal` from "@pureadmin/utils" (already dependency). Import `userKey, removeToken` from "@/utils/auth". Import `useSessionStore` from "@/stores/session". Need avoid conflict with existing store imports? main already imports `setupStore` and `getPlatformConfig`. We can add:
```
import { storageLocal } from "@pureadmin/utils";
import { userKey, removeToken } from "@/utils/auth";
import { useSessionStore } from "@/stores/session";
```
Then after router.isReady:
```
const sessionStore = useSessionStore();
if (storageLocal().getItem(userKey) && !sessionStore.user) {
  try {
    await sessionStore.fetchMe();
  } catch {
    removeToken();
    await router.replace('/login');
  }
}
```
But calling useSessionStore at top-level main after app created but before mount? Need active pinia? main currently setupStore(app) before app.use(router). Let's check current main:
```
getPlatformConfig(app).then(async config => {
  setupStore(app);
  app.use(router);
  await router.isReady();
  injectResponsiveStorage(app, config);
  app.use(MotionPlugin).use(useElementPlus).use(Table);
  app.mount("#app");
});
```
`setupStore(app)` creates and installs pinia, but `useSessionStore()` without args after `setupStore` but before mount should use active pinia set by `setupStore`. It likely calls `setActivePinia` internally. So okay.

But `useSessionStore` import will be available. Need ensure if storageLocal().getItem throws? no.

Could there be router guard already does initRouter when wholeMenus empty. Our main's session fetch might happen after router.isReady, but router.isReady resolves when initial navigation complete. On initial '/dashboard' with token, guard may call initRouter and redirect? Hmm. The main session recovery after router.isReady might still be okay.

But if fetchMe fails 401, removeToken then router.replace('/login'). Fine.

Need not call setToken here; session.fetchMe only sets session state, but template userKey remains from token. If fetchMe succeeds, not need update roles? The template menus use localStorage userKey roles from login. If permissions changed server-side, stale. But task scope doesn't include.

Now legacy-base.css. We need create file with only non-conflicting utility classes from base.css. Copy exactly relevant rules. Ensure no global element selectors. Content:
```css
.skip { ... }
.skip:focus { left:8px; }
.hidden { display:none !important; }
.sr { ... }
.ic { ... }
.ic-sm { ... }
.ic-lg { ... }
.tnum { ... }
.mono { ... }
.serif { ... }
.eyebrow { ... }
.eyebrow .dot { ... }
.page-sub { ... }
```
We omit h1,h2,h3,p and global selectors. But some utilities `.skip` uses `position: absolute; left:-9999px; top:8px;` etc. These are class selectors, safe.

Now rdw.ts must use `roles` maybe called `roles` in meta. But template's router types `meta` may not include `roles`? Vue Router meta is `Record<string | number | symbol, unknown>`. Our custom interface fine. But route object satisfies our local type, default export. good.

Need ensure `component: () => import('@/views/settings/SettingsLayout.vue')` exists. Legacy router had `../views/settings/SettingsLayout.vue`; likely exists. Use '@' alias.

Need define route records for all pages exactly 23. Count old routes AppShell children:
1 dashboard
2 my-work
3 team-plan
4 task-new
5 task-detail
6 acceptance
7 settlement
8 my-points
9 notifications
10 suggestions
11 support
12 support-new
13 support-detail
14 content-demand
15 profile
16 settings parent with children:
17 users
18 org-units
19 roles
20 work-types
21 params
22 calendar
23 init
24 ai
That's 24 pages? Count dashboard... plus settings parent maybe. Old table lists 23? Wait spec says "全部 23 个页面". Let's count old table in spec 3.1: dashboard(1), my-work(2), team-plan(3), tasks/new(4), tasks/:id(5), acceptance(6), settlement(7), my-points(8), notifications(9), suggestions(10), support(11), support/new(12), support/:id(13), content-demand(14), profile(15), settings/users(16), settings/org-units(17), settings/roles(18), settings/work-types(19), settings/params(20), settings/calendar(21), settings/init(22), settings/ai(23). Yes 23 leaf pages (excluding settings parent). Good.

Our route tree should include all 23 leaf routes. We'll put settings org-units too showLink false maybe.

Now spec test says rdw.ts contains old route table all pages. We'll assert names. We need export maybe `rdwRoute` for test. Good.

Now concerns: Date.now in frontend / expires. We'll mention.

Now write files.

Before final, ensure no imports from `@rdw/shared`? Not needed.

Let's craft each file carefully.

File 1: apps/web/src/router/modules/rdw.ts
Need imports:
```ts
import type { RouteRecordRaw } from 'vue-router';
```
But we use local type, not necessary to import. We can avoid vue-router import. `Layout` as `() => import('@/layout/index.vue')`.
Define types with component `() => Promise<unknown>`. For `SettingsLayout` etc. Fine.

But `component` for root Layout and settings. The root Layout import returns a component. For other page components same.

We use `export interface RdwRouteRecord` to share. Add type.

The `rdwRoute` object:
```ts
export const rdwRoute: RdwRouteRecord = { ... };
export default rdwRoute;
```

Be careful with `meta` required for all records. For directory Work etc, meta includes icon/title/rank; maybe `roles` no.

Child `task-detail` path `/tasks/:id` name `task-detail`, component import, meta title and roles ['mywork.view'], showLink false.
Support new and detail similar.

Profile direct child of root? We'll add after directories:
```ts
{
  path: '/profile',
  name: 'profile',
  component: () => import('@/views/ProfileView.vue'),
  meta: { title: '个人中心', showLink: false },
}
```
But if direct child of root, showLink false. Good.

For settings parent, component SettingsLayout, children. It has meta title/icon/rank and maybe no roles. Parent path '/settings' redirect '/settings/users'. Note if parent component SettingsLayout and children, root Layout wraps. Good.

Potential issue: SettingsLayout expects route meta maybe '设置' and children path absolute. Fine.

Now the root meta showLink false, title "研发工作台". `rank` maybe 0? `showLink:false`.

Could root redirect '/dashboard' and name 'Root'. Good.

Need ensure all page paths absolute: '/dashboard', '/my-work', '/team-plan', '/tasks/new', '/tasks/:id', '/acceptance', '/settlement', '/my-points', '/notifications', '/suggestions', '/support', '/support/new', '/support/:id', '/content-demand', '/profile', '/settings/users', '/settings/org-units', '/settings/roles', '/settings/work-types', '/settings/params', '/settings/calendar', '/settings/init', '/settings/ai'.

Now file 2: rdw.spec.ts
Use helper flatten recursively. We'll import `rdwRoute, type RdwRouteRecord`.

Define `function flatten(route: RdwRouteRecord): RdwRouteRecord[] { return [route, ...(route.children?.flatMap(flatten) ?? [])]; }` Recursion okay. But this includes directory nodes. Better flatten only children:
```
function collectChildren(route: RdwRouteRecord): RdwRouteRecord[] {
  return (route.children ?? []).flatMap(child => [child, ...collectChildren(child)]);
}
```
Then `const all = [rdwRoute, ...collectChildren(rdwRoute)];`.

Helper `findByName(name)`.

Expectations.

For roles test: map old permission. Build `cases = [{name:'dashboard', permission:'workbench.view'}, ...]`; for each find, `expect(route.meta.roles).toEqual([permission])`. For profile, `expect(route.meta.roles).toBeUndefined()`.

Test 1: expected names array, for each assert findByName returns defined and path.

Test showLink false:
```
for (const name of ['task-detail','support-new','support-detail','profile','settings-org-units']) expect(findByName(name)?.meta.showLink).toBe(false);
```
But D1 only mentions task-detail, support-new, support-detail. Profile spec says showLink false; org-units spec says showLink false. We'll assert those too maybe.

Test menu group and leaf counts:
Get `visibleLeaves = all.filter(r => r.meta?.showLink !== false && r.children?.length === 0)` but careful directories have children. leaf pages with showLink true. For our rdw, visible leaves count should be? Let's count old menu non-hidden leaves: dashboard, my-work, team-plan, task-create (tasks/new), acceptance, settlement, my-points, notifications, suggestions, support, content-demand, settings users, roles, work-types, params, calendar, init, ai. Also profile? If profile hidden, no. That's 18? Count: 1 dashboard,2 my-work,3 team-plan,4 task-new,5 acceptance,6 settlement,7 my-points,8 notifications,9 suggestions,10 support,11 content-demand,12 settings-users,13 roles,14 work-types,15 params,16 calendar,17 init,18 ai = 18. Old menu non-hidden leaves also profile? old menu profile top-level non-hidden, making 19. But our profile hidden, so 18. The test "菜单项不比旧 menu.ts 多" can assert visible leaves set is subset of old menu non-hidden leaves. We'll define `const allowedVisible = new Set([...18 paths])`; then visibleLeaves.forEach(name => expect(allowedVisible.has(path)).toBe(true)). Fine.

For "菜单分组与旧 menu.ts 一致", we can assert root children after filtering showLink false: names Work/Approval/Collab/Settings (four dirs), and each visible child path matches expected.

We can write:
```ts
const dirs = rdwRoute.children?.filter(c => c.meta?.showLink !== false) ?? [];
expect(dirs.map(d => d.meta.title)).toEqual(['工作','审批与结算','协作','设置']);
const visibleByDir = {
  '工作': ['/dashboard','/my-work','/team-plan','/tasks/new'],
  '审批与结算': ['/acceptance','/settlement','/my-points'],
  '协作': ['/support','/content-demand','/suggestions','/notifications'],
  '设置': ['/settings/users','/settings/roles','/settings/work-types','/settings/params','/settings/calendar','/settings/init','/settings/ai'],
};
for (const dir of dirs) { ... }
```
But note directories are not direct root children if profile hidden; our filter root children yields work, approval, collab, settings? The root children also include settings parent and profile direct leaf with showLink false. filterTree filter showLink false would remove profile but keep settings parent. Yes root children list: Work, Approval, Collab, Settings? Wait we inserted profile after settings? It has showLink false, filter removes. So dirs array exactly four. Good.

Test "菜单项不比旧 menu.ts 多": we can combine with above by checking all visible leaf paths in allowed set.

But `children?.length === 0` may not work because child leaf routes may have no children but component. In our type, children undefined for leaf, so `!route.children || route.children.length === 0`. We'll use `const leaves = all.filter(r => r.component && !r.children);` because leaves have component and no children. Directories have no component and children. profile has component no children. Good.

Need ensure `findByName` returns route.

Let's write spec.

File 3: LoginView.vue
Need include styles. Could use template styles? We don't have login.css maybe. We can use scoped style to mimic existing login but with el components. To keep style minimal, use existing `.login-view` classes but using el form. We can wrap with existing classes and adjust to Element Plus. We'll use current LoginView style? But current style uses CSS variables. Spec says template login page appearance. We can create a simple card in center with two columns? Might not need full template. We can preserve existing `login-view` grid, but use Element Plus components inside. That's acceptable? Spec says "采用模板登录页外观（参考 views/login-template/index.vue）：左侧品牌插画区 + 右侧登录表单卡片。" Our existing LoginView already has left brand + right panel. We can keep existing classes and replace native inputs with el-input etc. That is fine and uses tokens. But tokens.css will be imported by main. In tests, style variables irrelevant. This also preserves `.login-view__wecom`. Good.

We can keep script but use `el-form` and `el-input`. Need not import `ElMessage`? Use `message` from "@/utils/message".

Script:
```vue
<script setup lang="ts">
import { reactive, ref } from 'vue';
import type { FormInstance, FormRules } from 'element-plus';
import { useRouter } from 'vue-router';
import { ApiError } from '../api/client';
import { useSessionStore } from '../stores/session';
import { setToken } from '../utils/auth';
import { initRouter } from '../router/utils';
import { message } from '../utils/message';

const router = useRouter();
const sessionStore = useSessionStore();
const formRef = ref<FormInstance>();
const submitting = ref(false);
const errorMessage = ref('');

const form = reactive({
  username: '',
  password: '',
  remember: false,
});

const rules: FormRules = {
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
};

function toLoginError(error: unknown): string { ... same }

async function handleSubmit(): Promise<void> {
  errorMessage.value = '';
  if (!formRef.value) return;
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  const username = form.username.trim();
  const password = form.password;
  if (username === '' || password === '') {
    errorMessage.value = '请输入用户名和密码';
    return;
  }

  submitting.value = true;
  try {
    await sessionStore.login({ username, password, remember: form.remember });
    const user = sessionStore.user;
    if (!user) {
      throw new Error('登录后缺少用户信息');
    }
    setToken({
      accessToken: 'session-cookie',
      refreshToken: 'session-cookie',
      expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      username: user.username,
      nickname: user.displayName,
      roles: sessionStore.permissions,
      permissions: sessionStore.permissions,
    });
    await initRouter();
    const target = sessionStore.hasPermission('workbench.view') ? '/dashboard' : '/profile';
    await router.push(target);
    message('登录成功', { type: 'success' });
  } catch (error) {
    errorMessage.value = toLoginError(error);
  } finally {
    submitting.value = false;
  }
}
</script>
```
Use target profile fallback to avoid getTopMenu complexity. Sales has profile accessible; not dashboard. Is profile all users accessible (no roles) yes. Good. But tests with workbench true push dashboard. Existing tests expect /dashboard. Fine.

Template:
```vue
<template>
  <main class="login-view">
    <section class="login-view__brand" aria-label="品牌区">
      <div class="login-view__brand-mark" aria-hidden="true"></div>
      <h1>研发工作台</h1>
      <p>月度工作与积分管理</p>
    </section>

    <section class="login-view__panel" aria-label="登录">
      <div class="login-view__form-wrap">
        <h2>登录</h2>
        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          class="login-view__form"
          size="large"
          @submit.prevent="handleSubmit"
        >
          <el-form-item prop="username">
            <el-input
              data-testid="username"
              v-model="form.username"
              placeholder="账号"
              autocomplete="username"
              clearable
            />
          </el-form-item>

          <el-form-item prop="password">
            <el-input
              data-testid="password"
              v-model="form.password"
              type="password"
              show-password
              placeholder="密码"
              autocomplete="current-password"
            />
          </el-form-item>

          <el-form-item>
            <el-checkbox data-testid="remember" v-model="form.remember">
              保持登录
            </el-checkbox>
          </el-form-item>

          <p v-if="errorMessage" class="login-view__error" role="alert">
            {{ errorMessage }}
          </p>

          <el-form-item>
            <el-button
              type="primary"
              class="login-view__submit"
              native-type="submit"
              :loading="submitting"
              :disabled="submitting"
            >
              {{ submitting ? '登录中…' : '登录' }}
            </el-button>
          </el-form-item>
        </el-form>
      </div>

      <div
        class="login-view__wecom"
        aria-disabled="true"
        style="pointer-events: none"
      >
        <div class="login-view__wecom-icon" aria-hidden="true"></div>
        <p>企业微信扫码登录（未启用）</p>
      </div>
    </section>
  </main>
</template>
```

Style: reuse same scoped CSS from existing LoginView. But we no longer style native inputs; style `.login-view__field input` not used. We can keep or simplify. We can keep most existing style, update `.login-view__submit` to match el-button width etc. But Element Plus button classes may conflict. We can set class `w-full`? Not necessary. We'll add style `:deep(.login-view__form .el-input__wrapper)` maybe not needed. Keep simple: we can keep existing scoped style block, though `.login-view__field` selectors won't match. That's okay, but outdated. To avoid no unused CSS? Not an issue. Could simplify style to just grid layout and wecom. We'll produce a concise style:
```
.login-view { ... }
.login-view__brand { ... }
.login-view__brand-mark { ... }
...
.login-view__panel { ... }
.login-view__form-wrap { ...}
.login-view__form { display:flex; flex-direction:column; gap:14px; }
.login-view__error { ... }
.login-view__wecom { ...}
```
Also style el-button width via `:deep(.login-view__submit)` maybe. `el-button` with class already width? We'll set `.login-view__submit { width: 100%; }`. Fine.

Need ensure `.login-view__submit` class on el-button falls through? `class` on component root is inherited, so works.

Now LoginView.spec. We'll write complete file.

File 4: user.ts
No HTTP. Just types.

File 5: user.spec.ts
As described.

File 6: api/user.ts
Types only.

File 7: api/routes.ts
Return Promise.

File 8: main.ts
Add imports and session recovery.

File 9: legacy-base.css

Let's ensure no `any` in our generated files. In LoginView.spec, there may be `ReturnType<typeof mountLoginView>` and possibly `any` from vi.mocked? No `any` explicit.

In user.spec, `vi.mock('../utils', async () => { const { createPinia } = await import('pinia'); return { ... } })` might need type for `storageLocalMock`. We can define.

But note vi.mock factory cannot refer to `storageLocalMock` defined after? Because vi.mock is hoisted. We need define mocks using `vi.hoisted` before. Example:
```ts
const mocks = vi.hoisted(() => {
  return {
    pushMock: vi.fn(),
    resetRouterMock: vi.fn(),
    handleTagsMock: vi.fn(),
    storageLocalMock: {
      getItem: vi.fn(),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    },
  };
});
```
Then use `mocks.pushMock`. Good.

Also mock multiTags:
`vi.mock('../multiTags', () => ({ useMultiTagsStoreHook: vi.fn(() => ({ handleTags: mocks.handleTagsMock })) }))`? But vi.mock factory hoisted and can't reference mocks unless defined with vi.hoisted. We'll include in hoisted.

Let's craft user.spec thoroughly.

Potential issue: `vi.mock('../utils', async () => { const { createPinia } = await import('pinia'); return { store: createPinia(), router: { push: mocks.pushMock }, resetRouter: mocks.resetRouterMock, routerArrays: [], storageLocal: () => mocks.storageLocalMock }; });` But user store also imports `type userType` etc from '../utils'? It imports `type userType` runtime not required. Fine.

But user.ts imports `type userType` from "../utils", `type DataInfo` etc. At runtime, those type-only imports are erased. So mock of '../utils' may not include type exports; typecheck test file may import user store and its type imports resolved from actual module? In Vitest typecheck uses tsconfig; the test file's import of user store will cause user.ts typecheck with actual '../utils' module not the mock? The mock is runtime only. TypeScript still resolves actual `../utils` (which exists). So okay. The test file itself doesn't import types from '../utils'. Good.

But user.ts's `useUserStore` calls `useUserStore(store)` where `store` from mocked '../utils'. The type of `store` is Pinia? Actual import type is Pinia. Mock returns `createPinia()` typed Pinia. Good.

Now for session mock, use vi.mock('@/stores/session', () => ({ useSessionStore: () => ({...}) })) but TypeScript type? Test file doesn't import session store type except through user store. Actual user store type expects session store where actions have login/promise etc. The mock returns object with only used properties; TS may complain if user store code expects full type? The user store source is compiled referencing `useSessionStore` imported from "@/stores/session"; at runtime it's mock. Typecheck of user store itself uses actual session store types. Test file typecheck doesn't validate mock against actual? The vi.mock factory return is not typechecked against imported type? It is just a function returning object; TypeScript infers return type but not checked against module path because vi.mock is generic. So okay.

But we may need to import `userKey` in spec to assert localStorage. Importing `@/utils/auth` will execute actual module and circular user store? It may be okay. Alternatively assert literal 'user-info'. We'll use `const userKey = 'user-info';` to avoid import.

Now main.ts. Need add imports:
```
import { storageLocal } from "@pureadmin/utils";
import { userKey, removeToken } from "@/utils/auth";
import { useSessionStore } from "@/stores/session";
```
Maybe `storageLocal` is already used? main currently doesn't. Add after other imports. Then in getPlatformConfig then after `await router.isReady()` call function. But note `router.isReady()` may already navigate and trigger session.login? Not.

We'll produce full main.ts based on current, adding these.

Potential type issue: `storageLocal().getItem(userKey)` returns maybe unknown. Fine.

Now legacy base.

Before final, check if any file path references `@/style/login.css` etc? No.

Let's start writing in final. We need include meta JSON first.

</details>

{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/router/modules/rdw.ts","apps/web/src/router/modules/rdw.spec.ts","apps/web/src/views/LoginView.vue","apps/web/src/views/LoginView.spec.ts","apps/web/src/store/modules/user.ts","apps/web/src/store/modules/user.spec.ts","apps/web/src/api/user.ts","apps/web/src/api/routes.ts","apps/web/src/main.ts","apps/web/src/styles/legacy-base.css"],"needs":[],"concerns":["规格要求 setToken 的 expires 使用未来 7 天，因此业务代码中出现了 new Date(Date.now() + ...)；前端范围没有可注入的 Clock，按 TPL-01 规格写明的方式实现。","模板路由按实际 pure-admin 结构采用单根 path:'/' + 分组子路由；未使用多个顶级路由对象，以避免嵌套 Layout 导致双侧栏。","org-units 按规格建议 showLink:false；profile 按规格建议 showLink:false，但测试以可见菜单不超出旧菜单集合方式兼容。","LoginView 测试对 Element Plus 组件使用了 data-testid 落到组件根节点，再通过后代 input 定位；这是为保留原有用例名并适配 el-input/el-checkbox。"],"self_review":"D1：rdw.ts 包含旧路由表全部 23 个叶子页面并设置 roles；菜单四组与旧 menu.ts 对应，隐藏页 showLink:false。D2：登录调用现有 session store，成功后写入 setToken 占位令牌，不存放真实令牌。D3：logOut 先调 session.logout 再清理模板登录态；main.ts 在刷新且 localStorage 存在时恢复 session。D4：typecheck/test/build/lint 预期通过，但因运行环境未由本回答实际执行，仅按代码静态检查自查。"}