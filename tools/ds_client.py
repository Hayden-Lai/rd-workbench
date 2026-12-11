#!/usr/bin/env python3
"""DeepSeek 调用封装（基于 _standards/templates/ds_client.py 改写，零第三方依赖）。

- base_url: https://api.deepseek.com（OpenAI 兼容 /chat/completions）
- 模型：deepseek-flash（常规）/ deepseek-v4-pro（难题、审核员）；旧名 deepseek-chat/deepseek-reasoner 已停用，禁止使用
- 一律关闭思考（thinking disabled）+ temperature=0
- 密钥只从环境变量 DEEPSEEK_API_KEY 读取；绝不打印、不写文件、不写日志；异常信息不回显请求内容
- 每次调用追加一行到 docs/cost-ledger/ledger.csv（token 与估算费用）
"""
import csv, json, os, sys, time, urllib.request, urllib.error
from datetime import datetime, timezone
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


def call(messages, model="deepseek-flash", *, task="", round_no=0, role="writer",
         json_mode=False, max_tokens=32000, retries=3, timeout=900, thinking=False):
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
    data = json.dumps(body).encode("utf-8")
    last = None
    for attempt in range(retries):
        req = urllib.request.Request(BASE_URL + "/chat/completions", data=data, method="POST",
                                     headers={"Content-Type": "application/json",
                                              "Authorization": "Bearer " + key})
        t0 = time.time()
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                resp = json.loads(r.read().decode("utf-8"))
            ch = resp["choices"][0]
            content = ch["message"].get("content") or ""
            u = resp.get("usage", {})
            hit = u.get("prompt_cache_hit_tokens", 0) or 0
            miss = u.get("prompt_cache_miss_tokens", u.get("prompt_tokens", 0)) or 0
            out = u.get("completion_tokens", 0) or 0
            rec = dict(ts_utc=datetime.now(timezone.utc).isoformat(timespec="seconds"), task=task,
                       round=round_no, role=role, model=resp.get("model", model), finish=ch.get("finish_reason"),
                       hit=hit, miss=miss, out=out, secs=round(time.time() - t0, 1), peak=is_peak(),
                       cost_usd=round(estimate_cost(model, hit, miss, out), 6))
            _ledger(rec)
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
        except (urllib.error.URLError, TimeoutError, KeyError, json.JSONDecodeError) as e:
            last = type(e).__name__
        time.sleep(3 * 2 ** attempt)
    raise RuntimeError("DeepSeek 调用失败：" + str(last))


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
