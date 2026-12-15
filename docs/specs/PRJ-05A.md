# PRJ-05A 前端引入 Element Plus（按需）、主题变量对接与中文语言包

## 1 目标与范围

**目标**：在 `apps/web` 前端引入 Element Plus 2.14，按需引入组件（不全量注册），把 Element Plus 的 CSS 变量映射到现有设计令牌（tokens.css / themes.css），配置中文语言包，并写一个示例测试验证接入正确。

**范围**：
- 只做「依赖 + 主题对接 + 中文语言包 + 一个示例测试」。
- **不改任何现有页面**（views / components / styles 下除新建的 element-theme.css 外）。
- 不新增 unplugin 等其它依赖。
- 不调用 `app.use(ElementPlus)`。

**不在范围**：
- 不改造现有页面使用 Element Plus 组件。
- 不改路由、vite.config.ts。
- 不改后端接口。

---

## 2 要改/新建的文件清单

| 文件 | 操作 | 怎么改 |
|---|---|---|
| `apps/web/package.json` | 修改 | `dependencies` 只新增一行 `"element-plus": "^2.14.9"`，**其它行一个字符都不准改**（包括逗号、缩进、换行）。 |
| `pnpm-lock.yaml` | 不写 | 由流水线 `pnpm install` 生成，写手不要输出。 |
| `apps/web/src/styles/element-theme.css` | 新建 | 在 `:root` 和暗色主题选择器下，把 Element Plus 变量映射到现有设计令牌（详见第 6 节）。 |
| `apps/web/src/main.ts` | 修改 | 在现有样式 import 之后**只新增 2 行**：`import 'element-plus/theme-chalk/base.css';` 和 `import './styles/element-theme.css';`。其它行一个字符都不准改。 |
| `apps/web/src/App.vue` | 修改 | 用 `ElConfigProvider` 包住 `RouterView`，`locale` 用 `element-plus/es/locale/lang/zh-cn`；新增 `import 'element-plus/es/components/config-provider/style/css'`。 |
| `apps/web/src/components/base/element-plus.spec.ts` | 新建 | 写 3 个测试用例（详见第 7 节）。 |

**明确不准动**：
- `apps/web/src/router/` 下所有文件
- `apps/web/vite.config.ts`
- `apps/web/src/styles/tokens.css`、`themes.css`、`base.css`
- 任何现有 `views/`、`components/`（除新建的 spec）、`stores/`、`api/` 文件
- `apps/web/package.json` 中除 `dependencies` 新增一行外的任何内容

---

## 3 现有代码原文摘录

### 3.1 `apps/web/package.json`（原文）

```json
{
  "name": "@rdw/web",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "build": "vite build",
    "typecheck": "vue-tsc --noEmit -p tsconfig.json",
    "test": "vitest run --passWithNoTests",
    "dev": "vite"
  },
  "dependencies": {
    "@rdw/shared": "workspace:*",
    "echarts": "^5.6.0",
    "pinia": "^3.0.4",
    "vue": "^3.5.13",
    "vue-router": "^4.6.5"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "^6.1.1",
    "@vue/test-utils": "^2.6.0",
    "jsdom": "^26.1.0",
    "typescript": "~5.9.3",
    "vite": "^7.3.8",
    "vitest": "^3.2.7",
    "vue-tsc": "^3.4.1"
  }
}
```

**改后**（只加一行，注意 `echarts` 行尾逗号保持原样，新增行在 `vue-router` 之后）：

```json
  "dependencies": {
    "@rdw/shared": "workspace:*",
    "echarts": "^5.6.0",
    "element-plus": "^2.14.9",
    "pinia": "^3.0.4",
    "vue": "^3.5.13",
    "vue-router": "^4.6.5"
  },
```

> 注意：新增行按字母序放在 `echarts` 和 `pinia` 之间，行尾带逗号。**其它任何行（包括 scripts、devDependencies）一个字符都不准改。**

### 3.2 `apps/web/src/main.ts`（原文）

```ts
import { createApp } from 'vue';
import App from './App.vue';
import { router } from './router';
import { createAppPinia } from './stores';
import { useThemeStore } from './stores/theme';
import './styles/tokens.css';
import './styles/themes.css';
import './styles/base.css';

const app = createApp(App);
const pinia = createAppPinia();
app.use(pinia);
app.use(router);

useThemeStore(pinia).initTheme();

app.mount('#app');
```

**改后**（只在 `import './styles/base.css';` 之后新增 2 行）：

```ts
import { createApp } from 'vue';
import App from './App.vue';
import { router } from './router';
import { createAppPinia } from './stores';
import { useThemeStore } from './stores/theme';
import './styles/tokens.css';
import './styles/themes.css';
import './styles/base.css';
import 'element-plus/theme-chalk/base.css';
import './styles/element-theme.css';

const app = createApp(App);
const pinia = createAppPinia();
app.use(pinia);
app.use(router);

useThemeStore(pinia).initTheme();

app.mount('#app');
```

### 3.3 `apps/web/src/App.vue`（原文）

```vue
<script setup lang="ts"></script>

<template>
  <RouterView />
</template>
```

**改后**：

```vue
<script setup lang="ts">
import { ElConfigProvider } from 'element-plus';
import zhCn from 'element-plus/es/locale/lang/zh-cn';
import 'element-plus/es/components/config-provider/style/css';
</script>

<template>
  <ElConfigProvider :locale="zhCn">
    <RouterView />
  </ElConfigProvider>
</template>
```

### 3.4 `apps/web/src/styles/tokens.css` 中真实存在的变量（核对用）

以下变量在 `tokens.css` 的 `:root` 中真实存在，element-theme.css 只能引用这些：

| 变量名 | 值 | 用途 |
|---|---|---|
| `--accent` | `#4f46e5`（亮）/ `#818cf8`（暗） | 主色 |
| `--accent-hover` | `#4338ca`（亮）/ `#a5b4fc`（暗） | 主色 hover |
| `--accent-active` | `#3730a3`（亮）/ `#6366f1`（暗） | 主色 active |
| `--radius-sm` | `8px` | 小圆角 |
| `--radius-md` | `8px` | 中圆角 |
| `--radius-lg` | `12px` | 大圆角 |
| `--font-body` | `Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif` | 正文字体 |
| `--fg` | `#18181b`（亮）/ `#fafafa`（暗） | 主文字 |
| `--fg-2` | `#3f3f46`（亮）/ `#d4d4d8`（暗） | 次级文字 |
| `--muted` | `#71717a`（亮）/ `#a1a1aa`（暗） | 弱化文字 |
| `--border` | `#e4e4e7`（亮）/ `#27272a`（暗） | 边框 |
| `--surface` | `#ffffff`（亮）/ `#18181b`（暗） | 卡片/表面背景 |
| `--surface-warm` | `#f1f5f9`（亮）/ `#1f1f23`（暗） | 浅填充背景 |
| `--bg` | `#f8fafc`（亮）/ `#09090b`（暗） | 页面背景 |

### 3.5 `apps/web/src/styles/themes.css` 暗色选择器（原文）

```css
html[data-theme="dark"],
html[data-theme="night"] {
  color-scheme: dark;

  --bg: #09090b;
  --surface: #18181b;
  --surface-warm: #1f1f23;
  --fg: #fafafa;
  --fg-2: #d4d4d8;
  --muted: #a1a1aa;
  --meta: #93c5fd;

  --border: #27272a;
  --border-soft: #1f1f23;
  --accent: #818cf8;
  --accent-on: #ffffff;
  --danger-on: #ffffff;
  --accent-hover: #a5b4fc;
  --accent-active: #6366f1;
  /* ... 其余省略，见参考资料原文 ... */
}
```

### 3.6 `apps/web/vitest.config.ts`（原文）

```ts
import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.spec.ts'],
  },
});
```

### 3.7 现有测试写法参考（`apps/web/src/components/base/base-components.spec.ts` 节选）

```ts
import { describe, expect, it, vi, afterEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, h } from 'vue';
// ...

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('base components A', () => {
  describe('BaseButton', () => {
    it('渲染默认插槽内容', () => {
      const wrapper = mount(BaseButton, {
        slots: { default: '保存' },
      });
      expect(wrapper.text()).toContain('保存');
      expect(wrapper.classes()).toContain('btn');
      expect(wrapper.classes()).toContain('btn-primary');
    });
    // ...
  });
});
```

---

## 4 接口定义

本任务**不涉及任何后端接口**，无请求/响应定义。

---

## 5 权限矩阵

本任务不涉及任何接口或按钮权限，无权限矩阵。

---

## 6 业务规则与边界情况

### 6.1 element-theme.css 变量映射规则

**只能引用 tokens.css / themes.css 中真实存在的变量名**（见 3.4 节表格）。映射关系如下：

#### 亮色主题（`:root`）

```css
:root {
  /* 主色 */
  --el-color-primary: var(--accent);
  --el-color-primary-light-3: color-mix(in srgb, var(--accent) 70%, white);
  --el-color-primary-light-5: color-mix(in srgb, var(--accent) 50%, white);
  --el-color-primary-light-7: color-mix(in srgb, var(--accent) 30%, white);
  --el-color-primary-light-8: color-mix(in srgb, var(--accent) 20%, white);
  --el-color-primary-light-9: color-mix(in srgb, var(--accent) 10%, white);
  --el-color-primary-dark-2: color-mix(in srgb, var(--accent) 80%, black);

  /* 圆角 */
  --el-border-radius-base: var(--radius-md);

  /* 字体 */
  --el-font-family: var(--font-body);

  /* 文字 */
  --el-text-color-primary: var(--fg);
  --el-text-color-regular: var(--fg-2);

  /* 边框 */
  --el-border-color: var(--border);

  /* 背景 */
  --el-bg-color: var(--surface);
  --el-fill-color-light: var(--surface-warm);
}
```

#### 暗色主题（照 themes.css 现有选择器写）

```css
html[data-theme="dark"],
html[data-theme="night"] {
  --el-color-primary: var(--accent);
  --el-color-primary-light-3: color-mix(in srgb, var(--accent) 70%, white);
  --el-color-primary-light-5: color-mix(in srgb, var(--accent) 50%, white);
  --el-color-primary-light-7: color-mix(in srgb, var(--accent) 30%, white);
  --el-color-primary-light-8: color-mix(in srgb, var(--accent) 20%, white);
  --el-color-primary-light-9: color-mix(in srgb, var(--accent) 10%, white);
  --el-color-primary-dark-2: color-mix(in srgb, var(--accent) 80%, black);

  --el-border-radius-base: var(--radius-md);
  --el-font-family: var(--font-body);
  --el-text-color-primary: var(--fg);
  --el-text-color-regular: var(--fg-2);
  --el-border-color: var(--border);
  --el-bg-color: var(--surface);
  --el-fill-color-light: var(--surface-warm);
}
```

**算例**（亮色主题下）：
- `--accent` = `#4f46e5`，则 `--el-color-primary-light-5` = `color-mix(in srgb, #4f46e5 50%, white)`，浏览器计算为约 `#a7a2f2`。
- `--accent` = `#4f46e5`，则 `--el-color-primary-dark-2` = `color-mix(in srgb, #4f46e5 80%, black)`，浏览器计算为约 `#3f38b7`。

**边界情况**：
- 暗色主题下 `--accent` 变为 `#818cf8`，`color-mix` 会自动用新值计算，无需额外处理。
- 旧的四套 `data-theme` 值（如 `data-theme="blue"` 等）不在本任务处理范围，只处理 `dark` / `night` 两个暗色选择器（与 themes.css 现有选择器一致）。

### 6.2 按需引入规则

- **不调用** `app.use(ElementPlus)`。
- 页面/组件里按需 `import { ElButton, ElTable } from 'element-plus'` 使用。
- 组件样式由各使用处 `import 'element-plus/es/components/<name>/style/css'`。
- 本任务中：
  - `App.vue` 引入 `ElConfigProvider` 并 import 其样式。
  - 测试文件引入 `ElButton`、`ElDatePicker`、`ElConfigProvider` 并 import 对应样式。

### 6.3 中文语言包

- `App.vue` 中 `ElConfigProvider` 的 `locale` 属性用 `element-plus/es/locale/lang/zh-cn` 的默认导出。
- 效果：日期选择器、分页等组件显示中文。

### 6.4 样式引入顺序

`main.ts` 中样式引入顺序必须是：
1. `./styles/tokens.css`
2. `./styles/themes.css`
3. `./styles/base.css`
4. `element-plus/theme-chalk/base.css`
5. `./styles/element-theme.css`

> 原因：element-theme.css 必须最后引入，才能覆盖 Element Plus 的默认变量值。

---

## 7 必须新增的测试用例清单

文件：`apps/web/src/components/base/element-plus.spec.ts`

```ts
import { describe, expect, it, afterEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, h } from 'vue';
import { ElButton, ElDatePicker, ElConfigProvider } from 'element-plus';
import zhCn from 'element-plus/es/locale/lang/zh-cn';
import 'element-plus/es/components/button/style/css';
import 'element-plus/es/components/date-picker/style/css';
import 'element-plus/es/components/config-provider/style/css';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('element plus setup', () => {
  it('ElButton type=primary 渲染出 el-button--primary 类', () => {
    const wrapper = mount(ElButton, {
      props: { type: 'primary' },
      slots: { default: '按钮' },
    });
    expect(wrapper.find('.el-button--primary').exists()).toBe(true);
  });

  it('ElConfigProvider zh-cn 下 ElDatePicker 可自定义 placeholder 且不报错', () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              ElConfigProvider,
              { locale: zhCn },
              {
                default: () =>
                  h(ElDatePicker, {
                    type: 'date',
                    placeholder: '请选择日期',
                  }),
              },
            );
        },
      }),
    );
    expect(wrapper.find('input').attributes('placeholder')).toBe('请选择日期');
  });

  it('element-theme.css 包含 --el-color-primary 且不含十六进制硬编码色值', () => {
    const cssPath = resolve(__dirname, '../../styles/element-theme.css');
    const css = readFileSync(cssPath, 'utf-8');
    expect(css).toContain('--el-color-primary');
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
});
```

**断言要点**：
1. 第一个用例：挂载 `ElButton`（`type="primary"`），断言 `.el-button--primary` 类存在。
2. 第二个用例：挂载 `ElConfigProvider`（`locale=zhCn`）包住 `ElDatePicker`（`type="date"`，`placeholder="请选择日期"`），断言 input 的 placeholder 属性为「请选择日期」，且挂载过程不抛错。
3. 第三个用例：用 `node:fs` 读 `apps/web/src/styles/element-theme.css` 文件内容，断言包含 `--el-color-primary`，且正则 `/#[0-9a-fA-F]{3,8}\b/` 不匹配（即文件中没有十六进制硬编码色值）。

> 注意：`__dirname` 在 ESM 下不可用，需用 `import.meta.url` 转换。参考写法：
> ```ts
> import { fileURLToPath } from 'node:url';
> const cssPath = resolve(fileURLToPath(new URL('../../styles/element-theme.css', import.meta.url)));
> ```

---

## 8 明确不准动的地方

| 不准动 | 原因 |
|---|---|
| `apps/web/src/router/` 下所有文件 | 任务范围外 |
| `apps/web/vite.config.ts` | 任务范围外 |
| `apps/web/src/styles/tokens.css` | 现有设计令牌，只读引用 |
| `apps/web/src/styles/themes.css` | 现有主题，只读引用 |
| `apps/web/src/styles/base.css` | 现有基础样式 |
| 任何现有 `views/` 文件 | 任务范围外 |
| 任何现有 `components/` 文件（除新建的 spec） | 任务范围外 |
| `apps/web/package.json` 中除 `dependencies` 新增一行外的任何内容 | 任务卡明确要求 |
| 不新增 unplugin 等其它依赖 | 任务卡明确要求 |
| 不调用 `app.use(ElementPlus)` | 任务卡明确要求按需引入 |

---

## 9 DoD（验收标准）

1. `apps/web/package.json` 的 `dependencies` 中新增了 `"element-plus": "^2.14.9"`，且其它行与原文完全一致（可用 `git diff` 核对只有一行新增）。
2. `apps/web/src/main.ts` 在 `import './styles/base.css';` 之后新增了 `import 'element-plus/theme-chalk/base.css';` 和 `import './styles/element-theme.css';` 两行，其它行与原文完全一致。
3. `apps/web/src/styles/element-theme.css` 存在，包含 `:root` 和 `html[data-theme="dark"], html[data-theme="night"]` 两个选择器块，每个块都定义了 `--el-color-primary`、`--el-color-primary-light-3/5/7/8/9`、`--el-color-primary-dark-2`、`--el-border-radius-base`、`--el-font-family`、`--el-text-color-primary`、`--el-text-color-regular`、`--el-border-color`、`--el-bg-color`、`--el-fill-color-light`。
4. `element-theme.css` 中引用的所有 `var(--xxx)` 变量名都在 `tokens.css` 或 `themes.css` 中真实存在（可 grep 核对）。
5. `element-theme.css` 中不含任何十六进制硬编码色值（正则 `/#[0-9a-fA-F]{3,8}\b/` 不匹配）。
6. `apps/web/src/App.vue` 使用 `ElConfigProvider` 包住 `RouterView`，`locale` 为 `zhCn`，并 import 了 `element-plus/es/components/config-provider/style/css`。
7. `apps/web/src/components/base/element-plus.spec.ts` 存在，包含 3 个测试用例，运行 `pnpm --filter @rdw/web test -t "element plus setup"` 全部通过。
8. 运行 `pnpm --filter @rdw/web typecheck` 无类型错误。
9. 运行 `pnpm --filter @rdw/web build` 构建成功。
10. 没有修改任何「明确不准动」清单中的文件。