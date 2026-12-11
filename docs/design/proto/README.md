# 原型切片（docs/design/proto）

本目录由 `scripts/proto-slice.py` 从原型单文件 `docs/source/rd-workbench-prototype.html` 自动切片生成，供前端任务（TK-04 起）做视觉与交互参考。

## 生成命令

```bash
python3 scripts/proto-slice.py
```

脚本只使用 Python 3 标准库，输出到本目录。原型文件更新后重新执行即可。

## 文件清单含义

| 文件 | 内容 |
|---|---|
| `tokens.css` | 原型中所有 `:root` 规则块原文（颜色、间距、字号等设计令牌） |
| `themes.css` | 所有选择器包含 `[data-theme=` 的规则块原文，按出现顺序（四套色调：indigo / mist / night / sand） |
| `components.css` | 其余样式规则，含 `@media`、`@keyframes` 等嵌套块，按块完整保留 |
| `pages/P-xx.txt` | 对应页面（`docs/pages.md` 的 P-xx）的原型渲染函数源码 + 函数清单 + class 名清单 |
| `pages/C-xx.txt` | 公共组件（侧栏、顶栏等）的渲染函数源码 + class 名清单 |

每个 `pages/*.txt` 文件结构：

1. 标题行「# <ID> 原型片段（只读参考）」
2. 「函数清单」：该页对应的 render 函数名；找不到的标注「未找到」
3. 「class 名清单」：从片段中提取的 class 名，去重排序
4. 「源码」：render 函数原文（单文件超过 60000 字符会截断并注明）

## 脱敏

所有输出已做脱敏：邮箱替换为 `user@example.invalid`；`password`/`密码` 后的引号字符串值替换为 `***`；演示账号相关字符串替换为 `REDACTED`。

## 使用约定

**只读参考，不要整页复制到 Vue。**

- 颜色只用 CSS 变量（来自 `tokens.css`），四套主题用 `data-theme` 切换。
- 原型中的「视角」切换、快速角色按钮、预填演示账号密码、写死的月份、假的上传提示等元素**不要照搬**（见 `docs/pages.md` §7）。
- 页面要拆成 Vue 组件（base → form/table → 领域组件 → 页面），不要整段 HTML 塞进一个组件。
- 渲染不得使用 `v-html`/`innerHTML`；用户输入、任务标题/描述、文件名一律视为不可信数据。
