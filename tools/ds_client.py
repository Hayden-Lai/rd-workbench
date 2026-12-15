#!/usr/bin/env python3
"""DeepSeek 调用封装（基于 _standards/templates/ds_client.py 改写，零第三方依赖）。

- base_url: https://api.deepseek.com（OpenAI 兼容 /chat/completions）
- 模型：deepseek-flash（常规）/ deepseek-v4-pro（难题、审核员）；旧名 deepseek-chat/deepseek-reasoner 已停用，禁止使用
- 一律关闭思考（thinking disabled）+ temperature=0
- 密钥只从环境变量 DEEPSEEK_API_KEY 读取；绝不打印、不写文件、不写日志；异常信息不回显请求内容
- 每次调用追加一行到 docs/cost-ledger/ledger.csv（token 与估算费用）
"""
import csv, http.client, json, os, re, sys, time, urllib.request, urllib.error
from datetime import datetime, timedelta, timezone
from pathlib import Path

BASE_URL = "https://api.deepseek.com"
ALLOWED_MODELS = {"deepseek-flash", "deepseek-v4-pro"}
# 美元/百万 token，峰值价；非峰值按 50%。来源：_standards 调研（官方 pricing 页 2026-12-11），属估算。
PRICES = {
    "deepseek-flash": {"hit": 0.006, "miss": 0.30, "out": 1.20},
    "deepseek-v4-pro": {"hit": 0.044, "miss": 1.32, "out": 3.96},
}
ROOT = Path(__file__).resolve().parent.parent
LEDGER = ROOT / "docs" / "cost-ledger" / "ledger.csv"
FIELDS = ["ts_utc", "task", "round", "role", "model", "finish", "hit", "miss", "out", "secs", "peak", "cost_usd"]


def is_peak(now=None):
    now = now or datetime.now(timezone.utc)
    return now.weekday() < 5 and (1 <= now.hour < 4 or 6 <= now.hour < 10)


def estimate_cost(model, hit, miss, out, now=None):
    p = PRICES[model]
    k = 1.0 if is_peak(now) else 0.5
    return k * (hit * p["hit"] + miss * p["miss"] + out * p["out"]) / 1_000_000


def _ledger(rec):
    LEDGER.parent.mkdir(parents=True, exist_ok=True)
    new = not LEDGER.exists()
    with open(LEDGER, "a", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        if new:
            w.writeheader()
        w.writerow({k: rec.get(k, "") for k in FIELDS})

# ---- 过程留痕（12/15 用户要求）：流式实时日志 + 每次调用的完整提示词/原始回复 ----
LIVE_STREAM = Path("/workspace/projects/rd-diag/live/stream.log")
RUNS_DIR = ROOT / "docs" / "runs"
_SECRET_ENV = ("DEEPSEEK_API_KEY", "GITHUB_TOKEN", "CONCAT_API_TOKEN", "OPENAI_IMAGE_API_KEY", "RUNNINGHUB_API_KEY", "RUNNINGHUB_MEMBER_API_KEY")
_HOLD = 160  # 流式写日志时保留尾部若干字符，防止密钥跨片段被拆开漏过过滤
try:
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import guard as _guard
    _SECRET_RE = _guard.SECRET
except Exception:  # guard 不可用时用最小规则兜底
    _SECRET_RE = re.compile(r"(sk-[A-Za-z0-9]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})")
_EXTRA_RE = re.compile(r"(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|Bearer\s+[A-Za-z0-9._\-]{20,})")


def redact(text):
    """写任何过程文件前的密钥过滤：环境变量里的密钥原值 + guard 规则 + GitHub/Bearer 规则。"""
    if not text:
        return text
    for k in _SECRET_ENV:
        v = os.environ.get(k)
        if v and len(v) >= 8:
            text = text.replace(v, "[REDACTED]")
    text = _SECRET_RE.sub("[REDACTED]", text)
    return _EXTRA_RE.sub("[REDACTED]", text)


def _bj_now():
    return datetime.now(timezone.utc).astimezone(timezone(timedelta(hours=8))).strftime("%Y-%m-%d %H:%M:%S")


def _live_write(text):
    try:
        LIVE_STREAM.parent.mkdir(parents=True, exist_ok=True)
        with open(LIVE_STREAM, "a", encoding="utf-8") as f:
            f.write(text)
    except Exception:
        pass


def _save_run(task, round_no, role, messages, content, reasoning=""):
    if not task:
        return
    try:
        d = RUNS_DIR / re.sub(r"[^A-Za-z0-9_.-]", "_", str(task))
        d.mkdir(parents=True, exist_ok=True)
        base = "r%s-%s" % (round_no, re.sub(r"[^A-Za-z0-9_-]", "_", str(role)))
        n, suffix = 1, ""
        while (d / (base + suffix + "-prompt.md")).exists():
            n += 1
            suffix = "-%d" % n
        prompt = "\n\n".join("## %s\n\n%s" % (m.get("role"), m.get("content") or "") for m in messages)
        (d / (base + suffix + "-prompt.md")).write_text(redact("# %s 第 %s 轮 %s 提示词（%s 北京时间）\n\n%s" % (task, round_no, role, _bj_now(), prompt)), encoding="utf-8")
        body = ("<details><summary>思考过程</summary>\n\n%s\n\n</details>\n\n" % reasoning if reasoning else "") + content
        (d / (base + suffix + "-response.md")).write_text(redact("# %s 第 %s 轮 %s 原始回复（%s 北京时间）\n\n%s" % (task, round_no, role, _bj_now(), body)), encoding="utf-8")
    except Exception:
        pass


def _read_stream(r):
    """解析 SSE 流：实时写 stream.log（过滤后），返回 (content, reasoning, finish, usage, model)。"""
    content, reasoning, finish, usage, model = [], [], None, {}, None
    pending, in_reason = "", False
    for raw in r:
        line = raw.decode("utf-8", "replace").strip()
        if not line.startswith("data:"):
            continue
        payload = line[5:].strip()
        if payload == "[DONE]":
            break
        ev = json.loads(payload)
        model = ev.get("model") or model
        if ev.get("usage"):
            usage = ev["usage"]
        for ch in ev.get("choices") or []:
            delta = ch.get("delta") or {}
            piece = ""
            rc = delta.get("reasoning_content")
            if rc:
                reasoning.append(rc)
                piece += ("\n[思考] " if not in_reason else "") + rc
                in_reason = True
            c = delta.get("content")
            if c:
                content.append(c)
                piece += ("\n[正文]\n" if in_reason else "") + c
                in_reason = False
            if ch.get("finish_reason"):
                finish = ch["finish_reason"]
            if piece:
                pending = redact(pending + piece)
                if len(pending) > _HOLD:
                    _live_write(pending[:-_HOLD])
                    pending = pending[-_HOLD:]
    _live_write(redact(pending) + "\n")
    return "".join(content), "".join(reasoning), finish, usage, model



def call(messages, model="deepseek-flash", *, task="", round_no=0, role="writer",
         json_mode=False, max_tokens=64000, retries=5, timeout=900, thinking=False):
    """返回 (content, rec)。rec 含 token 与费用。"""
    if model not in ALLOWED_MODELS:
        raise ValueError("不允许的模型名：" + model)
    key = os.environ.get("DEEPSEEK_API_KEY")
    if not key:
        raise RuntimeError("缺少环境变量 DEEPSEEK_API_KEY")
    body = {"model": model, "messages": messages, "max_tokens": max_tokens,
            "temperature": 0, "thinking": {"type": "enabled" if thinking else "disabled"}}
    if json_mode:
        body["response_format"] = {"type": "json_object"}
    body["stream"] = True
    body["stream_options"] = {"include_usage": True}
    data = json.dumps(body).encode("utf-8")
    last = None
    for attempt in range(retries):
        req = urllib.request.Request(BASE_URL + "/chat/completions", data=data, method="POST",
                                     headers={"Content-Type": "application/json",
                                              "Authorization": "Bearer " + key})
        t0 = time.time()
        try:
            _live_write("\n\n===== %s 北京时间 | 任务 %s | 角色 %s | 第 %s 轮 | 模型 %s%s =====\n" % (_bj_now(), task, role, round_no, model, "" if attempt == 0 else " | 重试 %d" % attempt))
            with urllib.request.urlopen(req, timeout=timeout) as r:
                content, reasoning, finish, u, rmodel = _read_stream(r)
            ch = {"finish_reason": finish}
            resp = {"model": rmodel or model}
            u = u or {}
            hit = u.get("prompt_cache_hit_tokens", 0) or 0
            miss = u.get("prompt_cache_miss_tokens", u.get("prompt_tokens", 0)) or 0
            out = u.get("completion_tokens", 0) or 0
            rec = dict(ts_utc=datetime.now(timezone.utc).isoformat(timespec="seconds"), task=task,
                       round=round_no, role=role, model=resp.get("model", model), finish=ch.get("finish_reason"),
                       hit=hit, miss=miss, out=out, secs=round(time.time() - t0, 1), peak=is_peak(),
                       cost_usd=round(estimate_cost(model, hit, miss, out), 6))
            _ledger(rec)
            _save_run(task, round_no, role, messages, content, reasoning)
            if json_mode and not content.strip():
                last = "JSON 模式返回空内容"
                continue
            return content, rec
        except urllib.error.HTTPError as e:
            last = "HTTP %s" % e.code  # 不回显响应体以外的请求内容
            try:
                detail = json.loads(e.read().decode("utf-8")).get("error", {}).get("message", "")
                # 只保留 API 错误文本前 200 字符，并抹去任何形似密钥的片段
                last += " " + re.sub(r"sk-[A-Za-z0-9]{6,}", "sk-***", str(detail))[:200]
            except Exception:
                pass
            if e.code in (400, 401, 403, 404, 422):
                break
        except (urllib.error.URLError, TimeoutError, KeyError, json.JSONDecodeError, http.client.HTTPException, OSError, ValueError) as e:  # IncompleteRead 属于 HTTPException，此前未捕获，会直接把任务/审核判失败
            last = type(e).__name__
        time.sleep(3 * 2 ** attempt)
    raise RuntimeError("DeepSeek 调用失败：" + str(last))


CONTINUE_MSG = "你的输出在上一条被长度上限截断。请紧接最后一个字符继续输出剩余内容：不要重复已输出的内容、不要加任何解释或新的代码围栏开头，直接续写。"


def call_full(messages, model="deepseek-flash", *, max_tokens=64000, thinking=False, max_continue=6, **kw):
    """finish=length 时自动续写并拼接，不算返工。DeepSeek V4 单次最大输出 384K（官方 pricing 页 MAX OUTPUT），
    此前 32000 是本项目自设上限。开启思考时推理 token 也占 max_tokens，思考档上限至少 128000；
    若思考把预算耗尽而正文为空，则关闭思考重试一次。返回 (全文, 汇总 rec)；续写次数用尽仍截断则抛 RuntimeError。"""
    msgs = list(messages)
    parts, total_cost, total_out, n_cont = [], 0.0, 0, 0
    mt = max(max_tokens, 128000) if thinking else max_tokens
    for _ in range(max_continue + 2):
        text, rec = call(msgs, model, max_tokens=mt, thinking=thinking, **kw)
        total_cost += rec["cost_usd"]; total_out += rec["out"]
        if rec["finish"] != "length":
            parts.append(text)
            rec = dict(rec, cost_usd=round(total_cost, 6), out=total_out, continuations=n_cont)
            return "".join(parts), rec
        if not text.strip() and thinking:  # 推理耗尽预算，正文为空：关思考重试
            thinking, mt = False, max(max_tokens, 64000)
            continue
        parts.append(text)
        n_cont += 1
        if n_cont > max_continue:
            break
        msgs = msgs + [{"role": "assistant", "content": text}, {"role": "user", "content": CONTINUE_MSG}]
    raise RuntimeError("输出过长：续写 %d 次仍被截断，任务需要拆分" % max_continue)


def ping():
    """首次调用：对两个模型各发 1-token 请求，验证模型名与连通性。"""
    ok = True
    for m in ["deepseek-flash", "deepseek-v4-pro"]:
        try:
            _, rec = call([{"role": "user", "content": "ping"}], m, task="PING", role="ping", max_tokens=1)
            print(m, "OK", "返回模型=", rec["model"], "费用≈$", rec["cost_usd"])
        except Exception as e:
            ok = False
            print(m, "FAIL", e)
    return ok


if __name__ == "__main__":
    if "--ping" in sys.argv:
        sys.exit(0 if ping() else 1)
    if "--selftest" in sys.argv:
        c = estimate_cost("deepseek-flash", 0, 15000, 4000, datetime(2026, 12, 12, 2, tzinfo=timezone.utc))
        assert abs(c - 0.00465) < 1e-6, c
        assert is_peak(datetime(2026, 12, 14, 2, tzinfo=timezone.utc)) and not is_peak(datetime(2026, 12, 12, 2, tzinfo=timezone.utc))
        try:
            call([], "deepseek-chat")
            raise SystemExit("应拒绝旧模型名")
        except ValueError:
            pass
        print("ds_client selftest OK")
