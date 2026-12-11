# 审核报告 TK-14b 认证 B：登录/登出/当前用户/改密 HTTP 接口（JWT httpOnly Cookie）

- 最终状态：**blocked**　审核方式：DeepSeek 自审（审核员 deepseek-v4-pro）；代码由 deepseek-v4-pro 编写
- 返工轮次：3（上限 3）　本任务费用（估算）：$0.2819
- 敏感类别：认证

## 最后一轮审核员结论
- verdict：**needs_changes**　typecheck 与 build 失败，根因是 auth.controller.ts 中 `@Catch` 装饰器被错误地用于 `@Injectable` 类（ExceptionFilter 应通过 `@Catch` 装饰器注册，但当前写法导致类型错误），且 `AuthHttpExceptionFilter` 被同时注册为 provider 和 `@UseFilters`，需修正。
### P0（1）
- `apps/api/src/modules/auth/auth.controller.ts` typecheck 与 build 失败：`@Catch(AppError, ZodError)` 装饰器被用于 `@Injectable()` 类 `AuthHttpExceptionFilter`，但 NestJS 的 `@Catch` 装饰器只能用于实现 `ExceptionFilter` 接口的类，且当前类同时被注册为 provider 和 `@UseFilters`，导致类型不匹配。 → 移除 `@Injectable()` 装饰器，仅保留 `@Catch(AppError, ZodError)` 并实现 `ExceptionFilter` 接口；在 `AuthModule` 的 providers 中移除 `AuthHttpExceptionFilter`（或改为在 `@UseFilters` 中直接引用类，不注册为 provider）。确保 `AuthHttpExceptionFilter` 的 `catch` 方法签名与 NestJS `ExceptionFilter` 接口一致。
### P1（2）
- `apps/api/src/modules/auth/auth.controller.ts` `normalizeAppError` 将 `PERM_FORBIDDEN` 转换为 `AUTH_DISABLED`，但注释说明业务层当前未使用 `AUTH_DISABLED`，这属于 HTTP 层对业务错误的临时转换，违反分层规则（业务错误码应由 service 层决定），且可能导致后续 TK-14a 统一后需要返工。 → 与 TK-14a 协调，由 AuthService 直接抛出 `AUTH_DISABLED` 错误码，移除 HTTP 层的转换逻辑；若 TK-14a 尚未合入，应在任务卡中明确该转换的临时性并记录待办。
- `apps/api/src/modules/auth/auth.controller.ts` `assertWriteRequest` 对 `X-Requested-With` 的校验返回 `VALIDATION_FAILED`（400），但契约中该错误码通常用于字段校验失败，且写操作防护头缺失应属于 400 或 403 的语义需与契约一致；当前契约中 login/logout/change-password 的 400 描述为 `VALIDATION_FAILED`，但未明确区分字段校验与请求头缺失。 → 在契约中明确 `X-Requested-With` 缺失的错误码（建议使用 `VALIDATION_FAILED` 或新增专用错误码），并确保实现与契约一致；若使用 `VALIDATION_FAILED`，需在 details 中说明缺失的请求头。
### P2（2）
- `apps/api/src/modules/auth/auth.controller.ts` `asErrorCode` 函数使用类型断言 `code as ErrorCode`，虽然当前错误码字符串与 `ErrorCode` 类型匹配，但属于大范围类型断言，违反 AGENTS.md 中“不用大范围类型断言”的规则。 → 将错误码常量直接定义为 `ErrorCode` 类型（如 `const CODE_VALIDATION_FAILED: ErrorCode = 'VALIDATION_FAILED'`），移除 `asErrorCode` 函数。
- `apps/api/src/modules/auth/auth.controller.ts` `AuthHttpExceptionFilter` 中 `mapErrorToStatus` 的 default 分支返回 500，但未处理 `AUTH_PASSWORD_WEAK` 等错误码的映射（当前已处理），建议补充对未知错误码的日志记录，避免静默返回 500。 → 在 default 分支添加结构化日志（带 requestId），记录未映射的错误码，便于排查。

## 四项检查与额外检查（最后一轮）
- lint：✅ 通过
- typecheck：❌ 失败
- test：✅ 通过
- build：❌ 失败
- OpenAPI 校验：✅ 通过
- 路由与契约一致：✅ 通过
- OpenAPI 合并一致：✅ 通过

## 各轮记录
- 第 0 轮：{"verdict": "needs_changes", "summary": "typecheck 与 build 失败，且存在多个 P0/P1 问题：JWT 插件注册时机错误、AuthGuard 吞掉业务错误、logout 未鉴权、OpenAPI 错误码不完整、测试未覆盖 D1 的 argon2id 验证。", "checks": {"lint": true, "typecheck": false, "test": true, "build": false, "OpenAPI 校验": true, "路由与契约一致": true, "OpenAPI 合并一致": true}, "violations": [], "scan": []}
- 第 1 轮：{"verdict": "needs_changes", "summary": "typecheck 与 build 失败，且存在多个 P0/P1 问题：控制器缺少 @Body 导入、错误码映射与契约不一致、logout 契约 security 错误、测试未覆盖写操作头校验等。", "checks": {"lint": true, "typecheck": false, "test": true, "build": false, "OpenAPI 校验": true, "路由与契约一致": true, "OpenAPI 合并一致": true}, "violations": [], "scan": []}
- 第 2 轮：{"verdict": "needs_changes", "summary": "typecheck 与 build 失败，且存在多个 P0/P1 问题：错误码 AUTH_DISABLED 未按契约实现、写操作头校验缺失、JWT 注册位置错误、测试断言与 DoD 不符等。", "checks": {"lint": true, "typecheck": false, "test": true, "build": false, "OpenAPI 校验": true, "路由与契约一致": true, "OpenAPI 合并一致": true}, "violations": [], "scan": []}
- 第 3 轮：{"verdict": "needs_changes", "summary": "typecheck 与 build 失败，根因是 auth.controller.ts 中 `@Catch` 装饰器被错误地用于 `@Injectable` 类（ExceptionFilter 应通过 `@Catch` 装饰器注册，但当前写法导致类型错误），且 `AuthHttpExceptionFilter` 被同时注册为 provider 和 `@UseFilters`，需修正。", "checks": {"lint": true, "typecheck": false, "test": true, "build": false, "OpenAPI 校验": true, "路由与契约一致": true, "OpenAPI 合并一致": true}, "violations": [], "scan": []}

## 改动文件
```
apps/api/package.json                        |   2 +
 apps/api/src/app.module.ts                   |   4 +-
 apps/api/src/common/guards/auth.guard.ts     |  39 ++++
 apps/api/src/modules/auth/auth.controller.ts | 193 ++++++++++++++++
 apps/api/src/modules/auth/auth.dto.ts        |  16 ++
 apps/api/src/modules/auth/auth.module.ts     |  44 ++++
 apps/api/test/auth.spec.ts                   | 176 +++++++++++++++
 docs/api/openapi.yaml                        | 218 ++++++++++++++++++
 docs/api/paths/auth.yaml                     | 198 ++++++++++++++++
 packages/shared/src/api-types.gen.ts         | 322 ++++++++++++++++++++++++++-
 10 files changed, 1209 insertions(+), 3 deletions(-)
```

## 总管修复+亲审 12/12
见 progress.md。
