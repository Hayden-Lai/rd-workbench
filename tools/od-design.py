#!/usr/bin/env python3
"""Open Design 无界面驱动脚本（开发总管 / bot 用）。
子命令:
  run     创建项目(若不存在)并用 Grok Build 跑一条设计提示词，等待完成，列出产物
  files   列出项目产物文件
  shot    用无头 Chromium 给项目里的 HTML 截图
  export  把项目里的 HTML/截图 导出到某个代码仓库的 docs/design/P-XX-名称/
"""
import argparse, json, os, subprocess, sys, time, urllib.request, urllib.error, shutil, uuid

URL = os.environ.get("OD_URL", "http://127.0.0.1:7456")
DATA = os.environ.get("OD_DATA_DIR", "/workspace/tools/open-design/data")

def api(method, path, body=None, timeout=60):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(URL + path, data=data, method=method,
        headers={"content-type": "application/json", "Origin": URL})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            txt = r.read().decode()
            return json.loads(txt) if txt else {}
    except urllib.error.HTTPError as e:
        raise SystemExit(f"HTTP {e.code} {path}: {e.read().decode()[:500]}")

def ensure_project(pid, name, ds):
    try:
        api("GET", f"/api/projects/{pid}")
        return
    except SystemExit:
        pass
    body = {"id": pid, "name": name or pid, "skipDiscoveryBrief": True}  # 跳过"先问需求"的发现表单，直接出稿
    if ds: body["designSystemId"] = ds
    api("POST", "/api/projects", body)

def list_files(pid):
    d = api("GET", f"/api/projects/{pid}/files")
    return d.get("files", d)

def cmd_run(a):
    ensure_project(a.project, a.name, a.design_system)
    prompt = open(a.prompt_file, encoding="utf8").read() if a.prompt_file else a.prompt
    if not a.no_suffix:
        prompt += "\n\n执行要求：我已授权你直接制作，不需要先给方案、不需要等我确认。请立刻用文件工具把完整页面写成项目根目录的 " + a.entry + "（项目里已有的图片用相对路径引用），写完后用一两句话说明即可。"
    body = {"projectId": a.project, "message": prompt, "agentId": a.agent,
            "clientRequestId": str(uuid.uuid4()), "locale": "zh-CN"}
    if a.model: body["model"] = a.model
    if a.skill: body["skillId"] = a.skill
    if a.design_system: body["designSystemId"] = a.design_system
    r = api("POST", "/api/runs", body)
    rid = r.get("runId"); print("runId:", rid, flush=True)
    t0 = time.time()
    while time.time() - t0 < a.timeout:
        s = api("GET", f"/api/runs/{rid}")
        if s.get("status") in ("succeeded", "failed", "canceled"):
            print(json.dumps({k: s.get(k) for k in ("status","errorCode","error","deliverableValid","deliverableEntryFile")}, ensure_ascii=False))
            break
        time.sleep(5)
    else:
        print("timeout; run still going:", rid)
    for f in list_files(a.project):
        print("file:", f.get("name") if isinstance(f, dict) else f)

def cmd_files(a):
    for f in list_files(a.project):
        print(f.get("name") if isinstance(f, dict) else f)

def chrome_shot(html, png, w, h):
    subprocess.run(["google-chrome", "--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars",
        f"--window-size={w},{h}", "--virtual-time-budget=8000", f"--screenshot={png}", "file://" + html], check=True,
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

def cmd_shot(a):
    src = os.path.join(DATA, "projects", a.project, a.file)
    out = a.out or os.path.splitext(src)[0] + ".png"
    chrome_shot(src, out, a.width, a.height)
    print(out)

def cmd_export(a):
    # 目标: <repo>/docs/design/P-XX-名称/ ，含 index.html(及其资源) 和 preview.png
    page = f"P-{a.page:02d}" + (f"-{a.slug}" if a.slug else "")
    dest = os.path.join(a.repo, "docs", "design", page)
    os.makedirs(dest, exist_ok=True)
    pdir = os.path.join(DATA, "projects", a.project)
    shutil.copytree(pdir, dest, dirs_exist_ok=True, ignore=shutil.ignore_patterns(".od*", ".git", "node_modules"))
    entry = os.path.join(dest, a.file)
    if os.path.exists(entry):
        chrome_shot(entry, os.path.join(dest, "preview.png"), a.width, a.height)
    print(dest)

p = argparse.ArgumentParser()
sub = p.add_subparsers(dest="cmd", required=True)
r = sub.add_parser("run"); r.add_argument("--project", required=True); r.add_argument("--name")
r.add_argument("--prompt"); r.add_argument("--prompt-file"); r.add_argument("--agent", default="grok-build")
r.add_argument("--model"); r.add_argument("--skill", default="frontend-design"); r.add_argument("--design-system", default="ant")
r.add_argument("--entry", default="index.html"); r.add_argument("--no-suffix", action="store_true", help="不自动追加『直接制作、别先给方案』的授权句"); r.add_argument("--timeout", type=int, default=1500); r.set_defaults(f=cmd_run)
f = sub.add_parser("files"); f.add_argument("--project", required=True); f.set_defaults(f=cmd_files)
s = sub.add_parser("shot"); s.add_argument("--project", required=True); s.add_argument("--file", default="index.html")
s.add_argument("--out"); s.add_argument("--width", type=int, default=1440); s.add_argument("--height", type=int, default=900); s.set_defaults(f=cmd_shot)
e = sub.add_parser("export"); e.add_argument("--project", required=True); e.add_argument("--repo", required=True)
e.add_argument("--page", type=int, required=True); e.add_argument("--slug", default=""); e.add_argument("--file", default="index.html")
e.add_argument("--width", type=int, default=1440); e.add_argument("--height", type=int, default=900); e.set_defaults(f=cmd_export)
a = p.parse_args(); a.f(a)
