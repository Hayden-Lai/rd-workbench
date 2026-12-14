#!/usr/bin/env python3
"""护栏：写入范围白名单、危险路径、密钥与危险写法扫描、测试文件只读检查。"""
import re, sys

DENY = [re.compile(p) for p in [r"(^|/)\.env(?!\.example$)(\..*)?$", r"(^|/)\.git(/|$)", r"^/", r"(^|/)\.\.(/|$)", r"(^|/)node_modules/"]]
ALWAYS_IGNORE = [re.compile(p) for p in [r"(^|/)node_modules/", r"(^|/)dist/", r"(^|/)\.ai-runs/", r"(^|/)\.data/", r"(^|/)coverage/", r"\.tsbuildinfo$", r"(^|/)__pycache__/", r"\.pyc$"]]
SECRET = re.compile(r"(sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN (RSA |EC )?PRIVATE KEY-----|(api[_-]?key|secret|password)\s*[:=]\s*['\"][^'\"\s]{12,}['\"])", re.I)
DANGER = [(re.compile(r"\beval\s*\("), "eval("), (re.compile(r"\.innerHTML\s*="), "innerHTML="),
          (re.compile(r"\bv-html\b"), "v-html"),
          (re.compile(r"(query|execute)\s*\(\s*`[^`]*\$\{", re.S), "模板字符串拼接 SQL"),
          (re.compile(r"(SELECT|INSERT|UPDATE|DELETE)[^;\n]*['\"]\s*\+\s*\w", re.I), "字符串拼接 SQL")]


def glob_to_re(g):
    out, i = "", 0
    while i < len(g):
        c = g[i]
        if g.startswith("**/", i):
            out += "(?:.*/)?"; i += 3; continue
        if g.startswith("**", i):
            out += ".*"; i += 2; continue
        if c == "*":
            out += "[^/]*"
        elif c == "?":
            out += "[^/]"
        elif c == "{":
            j = g.index("}", i)
            out += "(?:" + "|".join(re.escape(x) for x in g[i + 1:j].split(",")) + ")"; i = j + 1; continue
        else:
            out += re.escape(c)
        i += 1
    return re.compile("^" + out + "$")


EXTRA_DENY = []  # 由 run_task 按 spec['deny'] 设置：命中即禁止写入，优先于 allowed


def allowed(path, patterns):
    if any(d.search(path) for d in DENY) or any(d.match(path) for d in EXTRA_DENY):
        return False
    return any(glob_to_re(p).match(path) for p in patterns)


def ignored(path):
    return any(r.search(path) for r in ALWAYS_IGNORE)


def scan_text(path, text):
    hits = []
    if SECRET.search(text) and not path.endswith(".example"):
        hits.append("疑似密钥")
    for r, name in DANGER:
        if r.search(text):
            hits.append(name)
    return hits


def is_test(path):
    return bool(re.search(r"(\.spec\.|\.test\.|/test/|/tests/|/__tests__/)", path))


if __name__ == "__main__" and "--selftest" in sys.argv:
    pats = ["apps/api/src/**", "docs/api/paths/*.yaml", "apps/*/package.json", "apps/web/src/{api,stores}/**"]
    assert allowed("apps/api/src/a/b.ts", pats) and allowed("apps/api/src/x.ts", pats)
    assert allowed("docs/api/paths/auth.yaml", pats) and not allowed("docs/api/paths/a/b.yaml", pats)
    assert allowed("apps/web/package.json", pats) and allowed("apps/web/src/api/client.ts", pats)
    assert not allowed("apps/web/src/views/x.vue", pats) and not allowed(".env", ["**"]) and not allowed(".env.local", ["**"]) and allowed(".env.example", [".env.example"]) and allowed(".nvmrc", [".nvmrc"]) and not allowed("../x", ["**"])
    assert "模板字符串拼接 SQL" in scan_text("a.ts", "db.query(`select * from t where id=${id}`)")
    assert not scan_text("a.ts", "db.query('select * from t where id=$1',[id])")
    assert scan_text("a.ts", "const apiKey = 'abcdefghijklmnopqrstuvwxyz'")
    assert is_test("apps/api/test/a.spec.ts") and not is_test("apps/api/src/a.ts")
    print("guard selftest OK")
