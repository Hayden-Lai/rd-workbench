#!/usr/bin/env python3
"""T-9：product 角色写详细规格：python3 tools/ep_spec_gen.py EP-01 → docs/specs/EP-01.md（输入 tools/specs/ep-outline-<ID>.json）"""
import json, sys, re, os
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools')); os.chdir(ROOT)
import ds_client
tid = sys.argv[1]
o = json.loads((ROOT / ('tools/specs/ep-outline-%s.json' % tid)).read_text(encoding='utf-8'))
def rd(p):
    try: t = (ROOT / p).read_text(encoding='utf-8')
    except Exception: return None
    return t if len(t) < 45000 else t[:45000] + '\n…（截断）'
ctx = "\n\n".join("### %s\n~~~\n%s\n~~~" % (p, rd(p)) for p in o['context'] if rd(p) is not None)
sysmsg = rd('tools/prompts/product-expert.md') + "\n\n## 规格自检清单（必须逐条满足）\n" + rd('tools/prompts/spec-checklist.md')
user = ("请为下面这个前端小任务写一份**给写代码的工程师看的详细规格**（Markdown），直接输出规格正文，不要输出 JSON 元信息或文件块。\n"
        "必须包含这些小节：1 目标与范围；2 要改/新建的文件清单（每个文件怎么改）；3 现有代码原文摘录（要调用的 api 函数签名与类型、现有 props/emit、现有状态→操作规则，从下方参考资料中**原样复制**，标明出处文件）；"
        "4 页面与交互定义（每块数据的加载/错误/空/有数据四态与判断条件，按钮清单：位置、文案、何时显示、点击后行为、成功/失败提示）；5 权限矩阵（销售/工程师/组长/经理/BOSS 五列，每个按钮/区块写 显示/隐藏/只读）；6 业务规则与边界情况；"
        "7 必须新增或更新的测试用例清单（describe/it 名称 + 前置 + 触发方式 + 断言）；8 明确不准动的地方；9 DoD（每条可直接对照代码或命令判定）。\n"
        "不要发明参考资料里没有的函数或文件；需要新函数就写出完整签名。\n"
        "总管写的任务大纲（口径以大纲为准，不得改口径）：\n\n# %s\n%s\n\n## 参考资料（原文）\n%s" % (o['title'], o['outline'], ctx))
content, rec = ds_client.call([{"role": "system", "content": sysmsg}, {"role": "user", "content": user}], 'deepseek-v4-pro', task=tid, round_no=0, role='product', json_mode=False, max_tokens=24000)
m = re.search(r'<<<FILE path="[^"]+">>>\n(.*?)<<<END>>>', content, re.S)
content = m.group(1) if m else re.sub(r'^\s*```json.*?```\s*', '', content, flags=re.S)
Path(ROOT / 'docs/specs').mkdir(exist_ok=True)
(ROOT / ('docs/specs/%s.md' % tid)).write_text(ds_client.redact(content), encoding='utf-8')
print(json.dumps({"spec": tid, "chars": len(content), "cost": rec.get('cost_usd')}))
