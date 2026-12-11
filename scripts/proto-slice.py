#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""原型切片脚本（TK-03）。

把 docs/source/rd-workbench-prototype.html 切成前端任务可用的参考片段：
- docs/design/proto/tokens.css      所有 :root 规则块原文
- docs/design/proto/themes.css      所有选择器含 [data-theme= 的规则块原文
- docs/design/proto/components.css  其余规则（含 @media/@keyframes 等嵌套块）
- docs/design/proto/pages/<ID>.txt  每个页面/组件对应的 render 函数源码 + class 清单

只使用 Python 3 标准库。由流水线执行：python3 scripts/proto-slice.py
"""

from __future__ import annotations

import json
import os
import re
import sys
from typing import Dict, List, Optional, Tuple

# 仓库根：脚本位于 <root>/scripts/proto-slice.py
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOURCE_HTML = os.path.join(ROOT, "docs", "source", "rd-workbench-prototype.html")
OUT_DIR = os.path.join(ROOT, "docs", "design", "proto")
PAGES_DIR = os.path.join(OUT_DIR, "pages")

# 单文件最大字符数，超出则截断并注明
MAX_PAGE_CHARS = 60000

# 页面 ID → render 函数名（逗号分隔）；"@login" 表示登录页特殊处理
PAGE_MAP: Dict[str, str] = {
    "P-01": "@login",
    "P-02": "renderWorkbench",
    "P-03": "renderMyWork,renderPlanTab,renderTasksTab",
    "P-04": "renderTaskDetail,renderDodEditor,renderDeliveryEditorBlocks,renderTaskInfoEditor",
    "P-05": "renderNewTask",
    "P-06": "renderSuggestions",
    "P-07": "renderProjects",
    "P-08": "renderProjectDetail",
    "P-09": "renderContentPool",
    "P-10": "renderContentDemand",
    "P-11": "renderCommunity",
    "P-12": "renderSupport",
    "P-13": "renderSupportNew",
    "P-14": "renderSupportDetailPage",
    "P-15": "renderPoints,renderBossPoints",
    "P-16": "renderAppeals",
    "P-17": "renderNotificationCenter",
    "P-18": "renderProfilePage",
    "P-19": "renderPlanTasksPage,renderPtPlanTab,renderPtTaskTab,renderTeamPlan,renderTaskCenter",
    "P-20": "renderTeamAdmin",
    "P-21": "renderAcceptance",
    "P-22": "renderSettlement",
    "P-23": "renderAnomalies",
    "P-24": "renderReports",
    "P-25": "renderOverview",
    "P-26": "renderSettingsOverview,renderSettingsV2",
    "P-27": "renderSettingsUsers",
    "P-28": "renderSettingsPersonalPermissions",
    "P-29": "renderSettingsRoles,renderSettingsRoleDetail",
    "P-30": "renderSettingsOrg",
    "P-31": "renderSettingsWorkTypes",
    "P-32": "renderSettingsKpiRoles",
    "P-33": "renderSettingsDod",
    "P-34": "renderSettingsParams",
    "P-35": "renderSettingsVersions",
    "P-36": "renderSettingsCalendar",
    "P-37": "renderSettingsNotifications",
    "P-38": "renderSettingsSuggestions,renderSuggestionRulesTab,renderSuggestionRunsTab,renderSuggestionRulePreview",
    "P-39": "renderSettingsAI,renderAIProvidersTab,renderAIProviderCard,renderAIProviderEmpty,renderAIModelRouting,renderAISecurity,renderAIPromptsTab,renderAIRuntimeTab",
    "P-40": "renderSettingsAudit",
    "P-41": "renderSettingsBackup",
    "P-42": "renderSettingsExport",
    "P-43": "renderSettingsInit",
    "P-44": "renderSettingsHelp",
    "P-45": "renderForbidden",
    "C-01": "renderSidebar",
    "C-02": "renderTopbar,renderChrome",
}

# 脱敏：邮箱、password/密码 后的引号字符串、演示账号
EMAIL_RE = re.compile(r"[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}")
PASSWORD_RE = re.compile(
    r"(?i)(password|密码)(\s*[:=]\s*)([\"'])(?:\\.|(?!\3).)*\3"
)
DEMO_RE = re.compile(r"(?i)chenmo|tide\.dev|demo123")

# class 名提取：class="..." 与 class='...'
CLASS_ATTR_RE = re.compile(r"class\s*=\s*(\"([^\"]*)\"|'([^']*)')")

# 顶层 function 声明（行首或分号/花括号后，允许前导空白）
TOP_FUNC_RE = re.compile(r"(?m)^[ \t]*function\s+([A-Za-z_$][\w$]*)\s*\(")


def redact(text: str) -> str:
    """对文本做脱敏处理。"""
    text = EMAIL_RE.sub("user@example.invalid", text)
    text = PASSWORD_RE.sub(lambda m: f"{m.group(1)}{m.group(2)}{m.group(3)}***{m.group(3)}", text)
    text = DEMO_RE.sub("REDACTED", text)
    return text


def read_source() -> str:
    with open(SOURCE_HTML, "r", encoding="utf-8") as fh:
        return fh.read()


def extract_style_blocks(html: str) -> List[str]:
    """提取所有 <style ...>...</style> 的内容（不含标签）。"""
    blocks: List[str] = []
    for m in re.finditer(r"<style\b[^>]*>(.*?)</style>", html, re.DOTALL | re.IGNORECASE):
        blocks.append(m.group(1))
    return blocks


def extract_script_blocks(html: str) -> List[str]:
    """提取所有 <script ...>...</script> 的内容（不含标签）。"""
    blocks: List[str] = []
    for m in re.finditer(r"<script\b[^>]*>(.*?)</script>", html, re.DOTALL | re.IGNORECASE):
        blocks.append(m.group(1))
    return blocks


def split_css_rules(css: str) -> List[Tuple[str, str]]:
    """把 CSS 切成 (选择器/前导文本, 完整规则块原文) 列表。

    正确处理花括号嵌套、/* 注释 */ 与字符串。返回的原文包含选择器与花括号块。
    顶层 @media/@keyframes 等作为整体块保留。
    """
    rules: List[Tuple[str, str]] = []
    i = 0
    n = len(css)
    while i < n:
        # 跳过空白
        while i < n and css[i].isspace():
            i += 1
        if i >= n:
            break
        # 跳过注释
        if css.startswith("/*", i):
            end = css.find("*/", i + 2)
            i = n if end == -1 else end + 2
            continue
        # 收集选择器直到 '{' 或 ';'（@import 等无块语句）
        start = i
        depth = 0
        in_str: Optional[str] = None
        j = i
        while j < n:
            ch = css[j]
            if in_str is not None:
                if ch == "\\":
                    j += 2
                    continue
                if ch == in_str:
                    in_str = None
                j += 1
                continue
            if ch in ("\"", "'"):
                in_str = ch
                j += 1
                continue
            if css.startswith("/*", j):
                end = css.find("*/", j + 2)
                j = n if end == -1 else end + 2
                continue
            if ch == "{":
                depth += 1
                j += 1
                continue
            if ch == "}":
                depth -= 1
                j += 1
                if depth == 0:
                    break
                continue
            if ch == ";" and depth == 0:
                # 无块语句（如 @import），作为一条规则
                j += 1
                break
            j += 1
        block = css[start:j]
        # 选择器部分：到第一个 '{' 之前
        brace = block.find("{")
        selector = block[:brace].strip() if brace != -1 else block.strip()
        rules.append((selector, block))
        i = j
    return rules


def is_root_selector(selector: str) -> bool:
    return ":root" in selector


def is_theme_selector(selector: str) -> bool:
    return "[data-theme=" in selector


def build_css_files(style_blocks: List[str]) -> Tuple[str, str, str]:
    tokens: List[str] = []
    themes: List[str] = []
    components: List[str] = []
    for css in style_blocks:
        for selector, block in split_css_rules(css):
            if is_root_selector(selector):
                tokens.append(block.strip())
            elif is_theme_selector(selector):
                themes.append(block.strip())
            else:
                components.append(block.strip())
    tokens_css = "/* tokens.css —— 原型 :root 令牌（只读参考，由 scripts/proto-slice.py 生成） */\n\n" + "\n\n".join(tokens) + "\n"
    themes_css = "/* themes.css —— 原型四套主题（只读参考，由 scripts/proto-slice.py 生成） */\n\n" + "\n\n".join(themes) + "\n"
    components_css = "/* components.css —— 原型其余样式（只读参考，由 scripts/proto-slice.py 生成） */\n\n" + "\n\n".join(components) + "\n"
    return tokens_css, themes_css, components_css


def find_top_functions(script: str) -> List[Tuple[str, int, int]]:
    """返回 [(函数名, 起始偏移, 结束偏移)]，结束到下一个顶层 function 或 script 末尾。"""
    matches = list(TOP_FUNC_RE.finditer(script))
    result: List[Tuple[str, int, int]] = []
    for idx, m in enumerate(matches):
        name = m.group(1)
        start = m.start()
        end = matches[idx + 1].start() if idx + 1 < len(matches) else len(script)
        result.append((name, start, end))
    return result


def collect_functions(script_blocks: List[str]) -> Dict[str, str]:
    """把两个 script 块里的顶层函数汇总为 名称 → 源码。"""
    funcs: Dict[str, str] = {}
    for script in script_blocks:
        for name, start, end in find_top_functions(script):
            # 同名函数保留第一次出现
            if name not in funcs:
                funcs[name] = script[start:end]
    return funcs


def extract_login_snippet(html: str) -> str:
    """登录页：找第一个包含 'login' 的 class 或 id 的位置，取前 200 后 8000 字符。"""
    m = re.search(r"(?:class|id)\s*=\s*[\"'][^\"']*login[^\"']*[\"']", html, re.IGNORECASE)
    if not m:
        return ""
    pos = m.start()
    start = max(0, pos - 200)
    end = min(len(html), pos + 8000)
    return html[start:end]


def extract_class_names(text: str) -> List[str]:
    names: set[str] = set()
    for m in CLASS_ATTR_RE.finditer(text):
        value = m.group(2) if m.group(2) is not None else m.group(3)
        if value is None:
            continue
        for token in value.split():
            token = token.strip()
            if token:
                names.add(token)
    return sorted(names)


def write_page(page_id: str, func_names: List[str], funcs: Dict[str, str], html: str) -> List[str]:
    """写单个页面文件，返回未找到的函数名列表。"""
    missing: List[str] = []
    parts: List[str] = []
    if func_names == ["@login"]:
        snippet = extract_login_snippet(html)
        if snippet:
            parts.append(snippet)
        else:
            missing.append("@login")
    else:
        for name in func_names:
            src = funcs.get(name)
            if src is None:
                missing.append(name)
            else:
                parts.append(src)

    body = "\n\n".join(parts)
    class_names = extract_class_names(body)

    header_lines: List[str] = []
    header_lines.append(f"# {page_id} 原型片段（只读参考）")
    header_lines.append("")
    header_lines.append("## 函数清单")
    header_lines.append("")
    if func_names == ["@login"]:
        header_lines.append("- @login（登录页片段）")
    else:
        for name in func_names:
            if name in missing:
                header_lines.append(f"- {name}（未找到）")
            else:
                header_lines.append(f"- {name}")
    header_lines.append("")
    header_lines.append("## class 名清单")
    header_lines.append("")
    if class_names:
        for cn in class_names:
            header_lines.append(f"- {cn}")
    else:
        header_lines.append("- （无）")
    header_lines.append("")
    header_lines.append("## 源码")
    header_lines.append("")

    content = "\n".join(header_lines) + "\n" + body + "\n"
    content = redact(content)

    if len(content) > MAX_PAGE_CHARS:
        content = content[:MAX_PAGE_CHARS] + "\n\n/* 已截断：超过 60000 字符，仅保留前 60000 字符 */\n"

    out_path = os.path.join(PAGES_DIR, f"{page_id}.txt")
    with open(out_path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(content)
    return missing


def main() -> int:
    if not os.path.isfile(SOURCE_HTML):
        print(f"[proto-slice] 找不到原型文件：{SOURCE_HTML}", file=sys.stderr)
        return 1

    html = read_source()
    os.makedirs(PAGES_DIR, exist_ok=True)

    style_blocks = extract_style_blocks(html)
    script_blocks = extract_script_blocks(html)

    tokens_css, themes_css, components_css = build_css_files(style_blocks)
    css_outputs = {
        "tokens.css": tokens_css,
        "themes.css": themes_css,
        "components.css": components_css,
    }
    for filename, content in css_outputs.items():
        with open(os.path.join(OUT_DIR, filename), "w", encoding="utf-8", newline="\n") as fh:
            fh.write(redact(content))

    funcs = collect_functions(script_blocks)

    generated = len(css_outputs)
    for page_id, spec in PAGE_MAP.items():
        func_names = [s.strip() for s in spec.split(",") if s.strip()]
        missing = write_page(page_id, func_names, funcs, html)
        generated += 1
        for name in missing:
            print(f"[proto-slice] 警告：{page_id} 未找到函数 {name}", file=sys.stderr)

    print(f"[proto-slice] 生成文件数：{generated}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
