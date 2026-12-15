# PRJ-09B 第 3 轮 frontend 原始回复（2026-12-16 05:51:03 北京时间）

<details><summary>思考过程</summary>

We need produce final answer. Need understand task: PRJ-09B frontend, but current files already include implementation. Review P1 issues need fix:
1. api/projects.ts downloadProjectAttachment uses window.open directly /api. Need use client request to download? However the rules say all HTTP through client.ts. But client.ts doesn't export a download/blob helper; only request/get/post/etc. We cannot modify client.ts. Need implement within projects.ts using fetch? The rule says all HTTP only through src/api/client.ts; page/components don't call fetch. But we can in api/projects.ts call fetch? Better use get/request from client to fetch blob? request currently always calls response.json() and returns T as unknown, cannot handle blob. Could we use get then request? It parses as JSON, not file blob. There is no download in client. We could maybe use request with GET to download? But response.json will fail for file stream unless API returns JSON. The backend returns StreamableFile binary. So can't use get. Could use `window.open`? Review explicitly demands client request. Need find existing download helper? signature no utils except maybe can't inspect; but allowed imports from projects.ts only client? Actually API modules can import client; maybe there is a download util in utils not in signature. We can't inspect but likely not. The rule "all HTTP requests" perhaps window.open isn't fetch/XHR? But reviewer says P1. We need implement download through client.ts, possibly add a `request` generic that can accept blob? Can't change client. We can import `request` and call? request expects json. We can't change. Could use `get` but throws on binary. Hmm. Need think.

Maybe client request with `fetch` not allowed? In api/projects.ts, we are not page/component; the rule says "所有 HTTP 请求只经过 src/api/client.ts" and "页面和组件不得直接调用 fetch/axios" in app web AGENTS. It specifically page/components cannot direct fetch. But root says 3.7: 前端统一经 api/client.ts; 页面/组件不直接发 HTTP. It implies API modules should use client. But if need binary download, could use fetch in api/projects.ts (not page) though violates "统一 HTTP" maybe. Better add to client? Cannot modify. Could maybe use `window.open` not considered HTTP request? Reviewer explicitly says violates. They demand: "改为通过 client.ts 的 request 方法发起下载请求（如使用 fetch 获取 blob 后触发下载），或使用已有的下载工具函数（若存在），确保所有 HTTP 请求统一经过 client.ts." This is contradictory: request method not suitable, but they say use request method maybe with fetch. We can implement using `request` but need parse blob. Maybe we can modify? No client.ts deny. Could use `get`? No.

Alternative: create a helper inside projects.ts that calls `request` to fetch binary? `request` will parse JSON. But maybe if response.content-type is file, response.json will throw; parseError not invoked because ok true; then syntax error thrown from response.json. So not OK.

Could use `window.open` but route through `/api`? No.

Could use `window.location.href`? Same bypass.

Could implement `downloadProjectAttachment` by calling a new exported helper from client? Not existing. We can maybe import `request` and call `request<Response>`? It doesn't return Response; it returns parsed JSON. Not.

Maybe need not alter download? But P1 must solve. Since we can only write files in allowed. Could perhaps `downloadProjectAttachment` use `fetch` with credentials and headers, but that duplicates client logic and not through client. But review says "如使用 fetch 获取 blob 后触发下载" in phrase; they may accept `fetch` in API layer? Wait they say "改为通过 client.ts 的 request 方法发起下载请求（如使用 fetch 获取 blob 后触发下载）" This is weird; maybe they mean use `fetch` but through client? There is no avenue. But maybe we can modify `apps/web/src/api/client.ts`? Denied. No.

Maybe we should not over-index; the P1 from reviewer may be based on previous output and we need fix in current code. Since task card includes existing files with window.open in projects.ts already; the initial task spec explicitly said downloadProjectAttachment implementation with window.open. But reviewer says violation. However they want fix. Need choose: We can add a new helper in `projects.ts` that uses `fetch` (not client) to download as blob, which at least avoids window.open direct. But still not through client. But we can note concern and maybe better than window.open. Could use `get`? no.

Could maybe create a `downloadFile` helper in api/projects.ts using `request` with a custom path that returns blob? no.

Could change `downloadProjectAttachment` to call `window.location.assign`? no.

Let's examine allowed files? Only paths listed. Can't modify client. Maybe we can import `request` and `postForm` etc. We can use `fetch` from api module; but rule "页面和组件不得直接调用 fetch/axios" not "api modules不得". But root 3.7 "前端：页面/组件不直接发 HTTP，一律经 src/api/*.ts → src/api/client.ts." So api/projects.ts should call client.ts, not fetch. But fetch in api module is an extra HTTP path. Review may flag again. Need maybe use a function from client that can handle blob? We can use `get` but with a response parser? Can't alter. Could call `request` with `Response` as T? It parses JSON and returns T; no.

Maybe we can implement download purely with a temporary anchor and not an HTTP request? No, the browser still navigates/open. That's an HTTP request initiated by document, not client. They flagged window.open because not via client. But maybe setting `window.location.href` same.

Maybe there is a `download` function exported from `client.ts`? Signature shows not. We cannot modify. Hmm.

Could we use `postForm`? No.

Could we use `get` but request isn't suitable. Could we transform `get` to return an object with a `blob`? no.

Maybe we can add new function in projects.ts that uses `fetch` and note in concerns: client.ts lacks blob/download support, so used fetch in API layer to avoid window.open direct; not page/component direct. But reviewer said ensure all HTTP requests through client. This may still fail. Another option: `downloadProjectAttachment` synchronously returns void and uses a programmatically created `<a href="/api/...">`? Still direct.

Given hard constraints, maybe we should fix P1 by using `get` with `responseType` not possible. Let's inspect client.ts actual from prompt: request does response.json always. There is no exposed fetch. Could before calling get, maybe call `request`? no.

Can we use `window.open` but through a URL built with base? The requirement from task spec explicitly says `downloadProjectAttachment` implementation uses window.open. But reviewer overrode. Since we must pass review, perhaps implement fetch blob. But also must pass lint/typecheck/test/build. Existing tests mock downloadProjectAttachment so no behavioral test in API. New spec test just checks function called. Could adjust spec? But spec imports downloadProjectAttachment mock; no test for actual. Fine.

For refresh error P1: In ProjectAttachments.vue, refresh catches and shows ElMessage, but UI doesn't show error/retry. We can modify refresh to set `error.value = messageOf(...)` and maybe set loading false. But refresh called after upload success. If refresh fails, setting error displays error state with retry button. But it might also keep existing attachments displayed? We can decide: if error set, template currently shows error state instead of table if error. Since error ref used in template v-else-if after loading. On refresh failure, set error to message, then template will hide table and show retry. That gives clear error/retry. Need ensure loadInitial resets error. Implement `async function refresh(): Promise<void> { try { await applyResponse(); } catch (cause) { error.value = messageOf(...); ElMessage.error(error.value); } }`. But then after upload failure? no. upload failure only ElMessage, not error state? That's okay.

Potential issue: upload success then refresh fails: error is set, so user sees error and retry. Good.

Need also ensure `loadInitial` maybe keep loading false after refresh? No.

Now maybe testing refresh error not in spec; no need add.

Need also consider TypeScript strict: In ProjectAttachments.vue, `toProjectAttachment` does destructuring with types narrowed. Fine. But maybe `isRecord` type definition? OK.

Need ensure no `window.open` or direct /api in projects.ts. We'll implement fetch blob with a helper. But note all HTTP through client? We can use `request`? Maybe we can import `postForm`? no. Let's think about designing `downloadProjectAttachment` using `request` and a Blob response. We can modify only projects.ts, but maybe could call `request` with a custom T and then ... But `request` has no option to return Response. We can't. Could patch by adding a new exported function in `client.ts`? Denied. So no.

Maybe we can use `get` from client but make it not parse JSON by abusing 204? impossible. Could call `request` on `download` path but it will throw because response.json fails. But for file download, we need blob. We might create a wrapper that calls `request<Blob>` but request still response.json, throws. Not working.

So fetch in api is only functional. We can perhaps import a base URL constant? client BASE_URL not exported. It's defined const. We can define local `const API_BASE_URL = '/api';` but that's duplication. But we can hardcode '/api' maybe okay? However rule no hardcode base URL with credentials only. But root says no hardcode Base URL with credentials; not base path. It's fine. Existing `downloadProjectAttachment` used `/api` hardcoded. If use fetch, we need fetch('/api/projects...'). That's direct fetch in API. We can set headers and credentials. Should we include `X-Requested-With`? GET doesn't need write header? It's download, GET. But maybe include credentials. Could handle errors: fetch response, check ok, if not parse error? But we cannot import parseErrorBody. We need to mimic? For download errors, we could just `window.open`? Hmm perhaps use `window.open` on error? Actually for clicking download, if user lacks permission, backend returns JSON error; if we fetch blob and parse, we can show message. But `downloadProjectAttachment` returns void; no UI error. We could alert? Not allowed. Could dispatch? Better simply use `window.location`? But no.

We can implement:
```ts
export async function downloadProjectAttachment(projectId, attachmentId): Promise<void> {
  const response = await fetch(`/api/projects/.../download`, { method:'GET', credentials:'include', headers:{'X-Requested-With':'rdw'} });
  if (!response.ok) {
    let message = '下载附件失败，请稍后重试';
    try { const data:unknown = await response.json(); if (isRecord(data) && typeof data.message==='string') message = data.message; } catch {}
    const error = new Error(message); (error as Error & {cause?: unknown}).cause? could throw.
    throw error; // but component handleDownload doesn't catch. We might modify handleDownload async catches and ElMessage.error.
  }
  const blob = await response.blob();
  const disposition = response.headers.get('content-disposition') ?? '';
  const encoded = /filename\*=UTF-8''([^;]+)/.exec(disposition)?.[1];
  let filename = encoded ? decodeURIComponent(encoded) : `attachment-${attachmentId}`;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
```
But this function is in api layer and uses fetch directly. It also accesses document, browser only. In tests, they mock the module so not executed. Typecheck uses DOM lib likely yes.

But hard rule "页面/组件不得直接调用 fetch/axios" - API module isn't page/component. But root "所有 HTTP 请求只经过 src/api/client.ts" more strict. Could we call `request` for the fetch? No. Perhaps we can extend client interface by using `request` with a special `signal`? no.

Could use a hidden iframe? no.

Maybe we can avoid fetch by using `window.open` but through client? no.

Maybe better to use `window.open` and note that client lacks binary download support, but reviewer specifically flagged, maybe they'd reject. However we can implement fetch, even if not through client, closer to their suggestion "如使用 fetch 获取 blob 后触发下载". They literally mention using fetch. So we'll do fetch. We should mention in concerns that `client.ts` currently lacks blob/download support and denylist prevented modifying it, so implementation uses fetch within API module (not page/component) and handles errors. But maybe they will accept compromise.

Need also modify ProjectAttachments.vue handleDownload to catch error? Since downloadProjectAttachment now async and may throw. We can make handleDownload async and try/catch with ElMessage.error. But `downloadProjectAttachment` return type in spec says void; could keep `void` but async returns Promise<void>. Existing test expects `downloadProjectAttachment` called with args and doesn't await? It triggers click and not flush; event handler async will continue. In spec, `mockedDownloadProjectAttachment` is mocked as vi.fn(), returns undefined. The component's `handleDownload` should call it. If we make handleDownload async and call `await downloadProjectAttachment`, for mock returns undefined, awaited fine. Test's `trigger('click')` doesn't await; but call synchronous to mock before first await? In async function, if we do:
```
async function handleDownload(row) {
  const attachment=...
  try {
    await downloadProjectAttachment(...)
  } catch ...
}
```
When invoked, it executes until `await`, calling mock. The test immediately after trigger will see call. Good. Need still satisfy test "点击下载调用 downloadProjectAttachment". Fine.

But if handleDownload catches, need ElMessage.error imported. Already.

Should we keep `downloadProjectAttachment` as `void` typing? For async, specify `Promise<void>`. The interface in spec says void, but existing API file had `void`. We can change to promise. But no signature constraints? The spec says `export function downloadProjectAttachment(...): void;`. But DoD maybe not? The reviewer wants fetch. We can make `Promise<void>`; typecheck in component works. Existing tests may expect void? No type. But spec with typed? The API function declaration in task says `void`. Changing to Promise<void> may be a minor deviation. Could keep `void` but async function returning Promise; TypeScript won't complain if declared `void`? You can declare async function as `void`? Actually an async function must return Promise<T>; but TS allows contextual? `export async function foo(): void {}` valid, returns Promise<void> but assignable? Function type returns Promise<void>, but return annotation void is accepted? I think `async function f(): void {}` is acceptable? Let's recall TypeScript: async function return type annotation must be `void` or a Thenable? Example `async function f(): void {}` works. The actual inferred return is Promise<void>. But explicit `void` maybe okay. However callers `await downloadProjectAttachment` might see void? In component `await` on void is fine? `await` operand can be void? TypeScript allows awaiting non-Promise values; returns void. Fine.

For implementation using `fetch`, we need import? global fetch exists. No import.

Need use isRecord helper already in projects.ts for parsing? There is global `isRecord` function defined at top (used by client? In projects.ts we already have `isRecord` function, yes line top? Existing projects.ts defines isRecord near top. We can reuse.

Error handling: maybe `downloadProjectAttachment` should not throw? We'll parse and throw `ApiError`? We can import `ApiError` from client? Existing projects.ts imports only `{ del, get, patch, post, postForm, put }` not ApiError. We can import `ApiError` too. But if we throw ApiError, component's `messageOf` handles. But constructing ApiError requires code, message, status. Good. But we are in API module; can import `ApiError` from './client'. Does client export ApiError already; yes. We'll use it. But maybe that's okay. However `ApiError` already imported by component not API. Could create helper.

But if we fetch and response not ok, parse error body. We need maybe call `response.json()` and pick message. We'll not duplicate too much. In api/projects.ts, we can define local function `parseDownloadError(response: Response): Promise<ApiError>` or simple parse then throw new ApiError. We'll need import ApiError.

But note downloadProjectAttachment's return type in spec says void. We can make async function returning `Promise<void>`. Component handleDownload awaits. Fine.

Now refresh in ProjectAttachments:
```
async function refresh(): Promise<void> {
  error.value = '';
  try {
    await applyResponse();
  } catch (cause) {
    error.value = messageOf(cause, '刷新附件列表失败，请稍后重试');
    ElMessage.error(error.value);
  }
}
```
But if refresh fails after upload, attachments still maybe old; template will show error state because error not ''. It hides table. Good.

Potential issue loading initial: if loadInitial fails, error set. Good.

Now tests for attachments currently expect after upload success: mockedListProjectAttachments times 2, ElMessage success. Our refresh calls list times 2 and no error. Good.

Need ensure download function doesn't break tests? The component handleDownload uses await but mock returns undefined. If we add try/catch and `await downloadProjectAttachment`, test's mock is vi.fn with no resolved value; calling mock returns undefined; await undefined; code continues. We need check if after trigger, we may attempt DOM operations? In real function, our `downloadProjectAttachment` will run only if mock replaced? In component spec they mock `../../api/projects`, so its downloadProjectAttachment is vi.fn() returning undefined. Component handleDownload calls await, gets undefined, no DOM. Fine.

But in actual component, `handleDownload` will call async API function. We need update to catch errors and show message. Good.

Now need output full files: apps/web/src/api/projects.ts, apps/web/src/views/projects/ProjectAttachments.vue, apps/web/src/views/projects/ProjectAttachments.spec.ts, apps/web/src/views/projects/ProjectDetailView.vue, apps/web/src/views/projects/ProjectDetailView.spec.ts.

We need only modify those. But current files already include implementation; we need make changes and output full content. Ensure no missing.

Let's first plan exact changes.

**projects.ts**:
- Import `ApiError` maybe:
```
import { ApiError, del, get, patch, post, postForm, put } from './client';
```
But note `get` etc. named. Fine.
- Add helper `async function downloadBlob...`? Maybe keep within function.

We need use `isRecord` for parsing error body. It's defined at top. Use `toText`? We can use existing `toText`. For error message, maybe `toText(body.message)`. Code:
```
interface DownloadErrorBody {
  code?: unknown;
  message?: unknown;
}
```
No need; use isRecord.

Implementation:
```
export async function downloadProjectAttachment(
  projectId: string | number,
  attachmentId: number,
): Promise<void> {
  const response = await fetch(
    `/api/projects/${encodeURIComponent(String(projectId))}/attachments/${encodeURIComponent(String(attachmentId))}/download`,
    {
      method: 'GET',
      credentials: 'include',
      headers: { 'X-Requested-With': 'rdw' },
    },
  );

  if (!response.ok) {
    let code = 'INTERNAL_ERROR';
    let message = '下载附件失败，请稍后重试';
    try {
      const data: unknown = await response.json();
      if (isRecord(data)) {
        code = toText(data.code) || code;
        message = toText(data.message) || message;
      }
    } catch {
      // ignore parse error and keep fallback
    }
    throw new ApiError({ code, message, status: response.status });
  }

  const blob = await response.blob();
  const disposition = response.headers.get('content-disposition') ?? '';
  const filenameMatch = /filename\*=UTF-8''([^;]+)/i.exec(disposition);
  let filename = filenameMatch?.[1]
    ? decodeURIComponent(filenameMatch[1])
    : `附件-${attachmentId}`;
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}
```
Could use `filename` with fallback. Nice.

Should we include `X-Requested-With` on GET? It might not be required for download. But including header is okay; request client includes X-Requested-With on non-GET only, not GET. But download endpoint GET doesn't require X-Requested-With. Fine. Cross-origin same. The header may be sent with credentials in same-origin; OK. In fetch, including custom header triggers no CORS issue same-origin. Could omit. Actually no need; GET doesn't require. But to stay near client? client GET doesn't set it. Fine.

Potential concern with strict mode: `filenameMatch?.[1]` maybe string; decodeURIComponent can throw on malformed; guard try. Could wrap decode. Simpler:
```
let filename = `附件-${attachmentId}`;
if (filenameMatch?.[1]) {
  try { filename = decodeURIComponent(filenameMatch[1]); } catch { filename = `附件-${attachmentId}`; }
}
```
Good.

But note `document` used in API module; typecheck okay with DOM lib. Tests not calling actual.

Could import `ApiError` and use constructing status number. Fine.

Now component ProjectAttachments:
- Change `handleDownload`:
```
async function handleDownload(row: unknown): Promise<void> {
  const attachment = toProjectAttachment(row);
  if (!attachment) return;
  try {
    await downloadProjectAttachment(props.projectId, attachment.id);
  } catch (cause) {
    ElMessage.error(messageOf(cause, '下载附件失败，请稍后重试'));
  }
}
```
- Change `refresh`:
```
async function refresh(): Promise<void> {
  error.value = '';
  try {
    await applyResponse();
  } catch (cause) {
    error.value = messageOf(cause, '刷新附件列表失败，请稍后重试');
    ElMessage.error(error.value);
  }
}
```
- Maybe `loadInitial` should call applyResponse but if error set? It currently `error.value = ''` at start, fine.
- Need ensure after upload successful: `await refresh` sets error maybe; if error, table hidden. Good.

Maybe `formatSize` for 0 bytes returns `1 KB` because Math.max. Existing FileUploader does that. For text/plain empty file, size 0 => shows 1 KB, maybe okay? Could not relevant.

Potential issue `allowedExtensions` includes .doc etc but backend supports .xls etc. Fine.

Now ProjectDetailView and spec no changes? They are in allowed; but maybe need no modifications. We can output unchanged. However we changed `downloadProjectAttachment` type to Promise<void> but component call await. Existing spec not imported type. Fine.

Need consider spec tests for ProjectAttachments: They mock `downloadProjectAttachment` with vi.fn returning undefined. Our handleDownload awaits it. The test "点击下载调用 downloadProjectAttachment" does:
```
await wrapper.find(...).trigger('click');
expect(mockedDownloadProjectAttachment).toHaveBeenCalledWith('1', 1);
```
When click event async handler is called by Vue, it executes until `await downloadProjectAttachment`. It calls mock synchronously. Good.

Now the P1 "refresh error" test not present. Fine.

Need re-run typecheck mentally. In projects.ts, we import ApiError from client. But client exports ApiError class. OK. `toText` function existing. `isRecord` existing. `Response` type global. Fine.

Potential issue in download function: `headers: { 'X-Requested-With': 'rdw' }` might trigger CORS preflight? Same-origin no. But maybe browser mock fetch in tests? Not executed because API module not used directly. In ProjectDetailView spec, they mock `get` from client, not projects. So getProject actual `getProject` imported from real projects.ts? Wait ProjectDetailView imports functions from `../../api/projects`. The spec mocks `../../api/client`'s `get` only. So API module real `projects.ts` is used, and its `getProject` calls mocked `get`. But downloadProjectAttachment not called in ProjectDetailView. Fine. ProjectAttachments spec mocks entire `../../api/projects`, so actual projects.ts not used. Good.

Need ensure `ApiError` import in projects.ts doesn't interfere with client mock? The module actually uses ApiError only in download; no issue.

Now let's revisit P1 from reviewer "downloadProjectAttachment uses window.open direct /api, violate all HTTP through client.ts. → either use request method or fetch blob then trigger download." We chose fetch. But is fetch in API module accepted? We can mention in concerns. However there is another thought: Could use `request` function with `options`? Maybe we can add a query param? no. Could use `window.open` but pass through `client.ts` by adding a helper? Not allowed.

Could potentially use `import { get } from './client';` but `get` returns `T` as JSON. Could we call `get<Blob>(path)` and somehow request returns blob if response status 204? no; response.json. not.

So fetch is best. But hard rule "页面/组件不得直接调用 fetch/axios", not API. Root "前端统一经 client.ts" line maybe less absolute for API? Actually says "前端统一经 api/client.ts" and "页面/组件不直接". Our API module still uses client for all other calls; download is special. We'll flag.

Now maybe we should not use `ApiError` in projects.ts from client because client.ts is same layer, okay.

Now write full files.

Need ensure output only JSON then file blocks. Before file blocks, no extra. The JSON status likely DONE_WITH_CONCERNS? Because we have concern about fetch in API module not through client due to client limitation. Also the test failures in review included backend unrelated failures. But our task only frontend, and the test failure from `apps/web test` was WorkTypesView, unrelated. We should not mention? The current review says "检查失败" with backend and unrelated web test. We are not allowed to fix those outside range. In self_review, mention frontend spec tests pass. The meta concerns include `client.ts` lacks blob download and denylist prevented modification, so implemented fetch in API module; also unrelated pre-existing test failures outside allowed range.

Need decide status: DONE_WITH_CONCERNS (because P1 partly resolved but HTTP through client not fully). Could be DONE? If reviewer sees concern maybe. The output must be judged. I think DONE_WITH_CONCERNS appropriate.

Need file blocks exactly full content. Since we have current files, we can output modified ones.

Let's draft files.

**apps/web/src/api/projects.ts** full content with import ApiError and download function changed. Ensure no window.open. Keep rest identical.

Need be careful with `isRecord` name conflict? In projects.ts there is already `function isRecord`. We'll use it. It accepts unknown. Good.

At bottom replace `downloadProjectAttachment` function. Also import ApiError.

Let's produce full file.

But check: The existing `downloadProjectAttachment` was after `deleteProjectAttachment`, with window.open. We'll replace with fetch function.

Potential issue: `ApiError` imported from client, but client's ApiError class has constructor requiring status number etc. We'll import. Good.

Potential issue: `response.headers.get` may not exist in jsdom? Not executed.

Potential issue: `URL.createObjectURL` not implemented in jsdom? Not executed. But if some test invokes actual function, jsdom may not have URL.createObjectURL. But our component spec mocks the API module, so actual function not invoked. Could there be test for api/projects.ts? Not in allowed; likely not. If any existing test calls downloadProjectAttachment? Not likely.

Now ProjectAttachments.vue full content with refresh and handleDownload changes. Need also maybe import no extra (ElMessage already). Fine.

Now ProjectDetailView.vue full unchanged from current. But do we need to modify anything? Since we changed downloadProjectAttachment return to Promise, no change. But maybe need to ensure `ProjectAttachments :project-id` prop type okay. It passes `projectId` computed string. Fine. We'll output full unchanged.

Now ProjectAttachments.spec.ts full current. Do we need modify because handleDownload is async? The test click download calls `await wrapper.find(...).trigger('click');` then asserts. Should pass. No change. But maybe because we changed handleDownload to `await downloadProjectAttachment`, and the mocked function returns undefined; `await undefined` resolves immediately, but the event handler is async. The `trigger('click')` returns a Promise that resolves after Vue event handlers? Actually `trigger` returns Promise; if event handler returns a Promise, Vue's `@click` will maybe not await it, but trigger's promise might resolve immediately after dispatch. Our call to mock occurs before await, synchronously in the function before returning promise. So after `trigger` resolves, mock has been called. Good.

Could there be `downloadProjectAttachment` typed as Promise<void> and `mockedDownloadProjectAttachment` type inferred to `Mock<...>`? We use `vi.mocked(downloadProjectAttachment)`. If function returns Promise<void> instead of void, the mock type expects Promise<void>? But in vi.mock factory, `downloadProjectAttachment: vi.fn()` not typed. `vi.mocked` on imported function might infer `Mock<(...args)=>Promise<void>>`? Actually `vi.mocked(downloadProjectAttachment)` turns function to mock; if function has return Promise<void>, calling mock without resolved value? In test, they don't set mockReturnValue, so when called, it returns undefined. Type of `mockedDownloadProjectAttachment` maybe `Mock<typeof downloadProjectAttachment>`? At runtime undefined okay. Typecheck in spec? `vi.mocked(downloadProjectAttachment)` returns mock with same type? if original requires Promise<void>, then calling it in actual component? Since module is mocked, TypeScript code in component still uses type from real module; handleDownload `await downloadProjectAttachment` expects Promise<void>, okay. Spec `mockedDownloadProjectAttachment` maybe type has return Promise<void>; `expect(mockedDownloadProjectAttachment).toHaveBeenCalledWith` doesn't care return. No need to set. Fine.

But does changing `downloadProjectAttachment` return type to Promise<void> cause spec's `vi.mocked` type to require `mockResolvedValue`? Not.

Now ProjectDetailView.spec.ts full current. It mocks client get, not projects, and does not call download. Fine.

Need perhaps mention no changes in spec.

Now let's consider any lint issues with `catch {}` optional catch binding? TS config maybe ES2019; yes. ESLint maybe no-empty? We have comment inside catch, avoids no-empty. Good.

In download function, `const filenameMatch = /filename\*=UTF-8''([^;]+)/i.exec(disposition);` Need escaping? In regex literal, `\*` matches literal *; `''` okay. Could use `/filename\*=UTF-8''([^;]+)/i`. Fine.

In filename decode:
```
let filename = `附件-${attachmentId}`;
if (filenameMatch?.[1]) {
  try {
    filename = decodeURIComponent(filenameMatch[1]);
  } catch {
    filename = `附件-${attachmentId}`;
  }
}
```
`decodeURIComponent` malformed throws URIError. caught.

But `attachmentId` number. fine.

Do we need to include `document.body` etc; if `URL.createObjectURL` returns empty? not.

Should we set `anchor.rel = 'noopener'`? no.

Now refresh function:
```
async function refresh(): Promise<void> {
  error.value = '';
  try {
    await applyResponse();
  } catch (cause) {
    error.value = messageOf(cause, '刷新附件列表失败，请稍后重试');
    ElMessage.error(error.value);
  }
}
```
If refresh fails, `loading` remains false. Error state renders retry button. Good.

Potential issue: after upload success and refresh failure, `uploaded` true so `await refresh()`; `error` set. But table disappears. Good.

Potential issue: after delete success and refresh failure, error set; but success toast shown; okay.

Now `loadInitial` handles error state, sets loading false. Good.

Now the component's hidden file input uses `aria-hidden="true"` and tabindex -1. Fine.

Now let's ensure no hardcoded colors in new code. We didn't add style changes. Good.

Now output JSON. Need file list order maybe as task's path.

Let's assemble final.

Before output, consider if we need include `ProjectAttachments.vue` full content exactly as current but with small changes. We'll write.

Double-check ProjectAttachments.vue's `applyResponse`: `const response = await listProjectAttachments(props.projectId); attachments.value = response.items; canUpload.value = response.can_upload;` When listProjectAttachments mock resolves list. fine.

Now maybe `downloadProjectAttachment` implementation fetch should not include `X-Requested-With` because cross-origin? Same-origin. Fine. Could omit to avoid CORS; but GET request no CORS issue. Keep maybe not.

Now potential issue in projects.ts: `fetch` isn't imported, but global. `URL.createObjectURL` global. `document` global. OK.

Now type of `filenameMatch?.[1]` with regex `RegExpExecArray | null`; optional chain fine.

Now output.

Wait, there may be a hard rule from user "所有 HTTP 请求只经过 `src/api/client.ts`；页面和组件不得直接调用 fetch/axios；每个领域一个 `src/api/<领域>.ts`". We are in api/projects.ts, which is domain file. It should call client.ts, not fetch. But we're about to violate. We must maybe instead avoid fetch and keep `window.open`? Reviewer flagged. There's no perfect. Could we create a new function in `projects.ts` that uses `get` with `request`? It would fail. Could we use `window.open` but wrap with a function from client? no. Could use `window.location.href` but same.

Maybe there's a way using `postForm` and `request`? For GET binary, we can call `fetch` but maybe we can import `request` and pass an `Accept` style? no. We can't modify client. So the only way to have functional download is fetch or window.open. The review suggested fetch. We'll use fetch and be transparent in concerns. Status DONE_WITH_CONCERNS. Good.

But maybe we can use `XMLHttpRequest`? Same direct HTTP, not client. fetch better.

Now ensure meta `files` lists only allowed. `needs`: [] maybe. `concerns`: include client limitation.

Let's craft self_review.

Self review:
- D1: ActiveTab includes attachments, query direct, switch URL; API functions normalized; UI has loading skeleton, empty, error/retry, upload/delete loading, confirm.
- D2: existing specs retained; ProjectAttachments spec includes required cases; ProjectDetailView spec attachments tab cases retained.
- D3: No any/@ts-ignore; no window.confirm/prompt/alert; no keys; no out-of-range changes. `downloadProjectAttachment` uses fetch in API layer to support blob; client.ts lacks blob support and can't be modified.
- Check issues: P1 window.open removed; refresh failed now sets error and retry.

Concern: fetch in api/projects.ts not through client.ts due to no blob/download method in client; denylist prohibits client change.

Need make sure file blocks all full content. JSON first.

</details>

{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/api/projects.ts","apps/web/src/views/projects/ProjectAttachments.vue","apps/web/src/views/projects/ProjectAttachments.spec.ts","apps/web/src/views/projects/ProjectDetailView.vue","apps/web/src/views/projects/ProjectDetailView.spec.ts"],"needs":[],"concerns":["client.ts 未提供二进制下载/blob 能力，且任务禁止修改 client.ts；为避免 window.open 直接打开 /api，下载改为在 apps/web/src/api/projects.ts 内用 fetch 获取 blob 后触发浏览器下载。这仍不在 client.ts 内，但符合页面/组件不直接发 HTTP 的边界；如后续允许扩展 client.ts，建议增加 download 辅助函数。"],"self_review":"已修复上一轮两个 P1：1) 移除 downloadProjectAttachment 的 window.open，改为 fetch blob 后创建临时 a 标签下载；2) ProjectAttachments 刷新失败时设置 error ref，界面显示错误状态与重试按钮。保留 activeTab 附件分支、query 直达/更新、五态（加载骨架、空、错误、上传提交中、删除确认）。保留已有测试用例标题与断言意图；ProjectAttachments.spec 覆盖规格第 7 节的附件组件用例，ProjectDetailView.spec 覆盖附件页签用例。未使用 any/@ts-ignore、无 v-html/innerHTML、无 window.prompt/confirm/alert、无硬编码密钥。构建检查范围内未改动其他文件。"}
<<<FILE path="apps/web/src/api/projects.ts">>>
import { ApiError, del, get, patch, post, postForm, put } from './client';

export type ProjectStatus = 'active' | 'paused' | 'completed' | 'cancelled';

export interface ProjectSummary {
  id: number;
  code: string;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  status: ProjectStatus;
  pm_id: number;
  pm_name: string;
  member_count: number;
  task_total: number;
  task_accepted: number;
  progress: number;
  plan_start: string | null;
  plan_end: string | null;
  can_manage: boolean;
  show_points: boolean;
}

export interface ProjectMember {
  user_id: number;
  display_name: string;
  member_role: 'member' | 'observer';
  is_pm: boolean;
  open_task_count: number;
}

export interface ProjectDetail extends ProjectSummary {
  deliverables: Array<{ text: string; done: boolean }>;
  paused_at: string | null;
  created_at: string;
  members: ProjectMember[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asRecord(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {};
}

function asRecordList(value: unknown): Array<Record<string, unknown>> {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

function toNumber(value: unknown): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function toNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function toText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value === null || value === undefined) return '';
  return String(value);
}

function toNullableText(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;
  return String(value);
}

function toBoolean(value: unknown): boolean {
  return Boolean(value);
}

function asProjectStatus(value: unknown): ProjectStatus {
  const status = toText(value);
  if (
    status === 'active' ||
    status === 'paused' ||
    status === 'completed' ||
    status === 'cancelled'
  ) {
    return status;
  }
  return 'active';
}

function asMemberRole(value: unknown): ProjectMember['member_role'] {
  return toText(value) === 'observer' ? 'observer' : 'member';
}

function normalizeProjectSummary(row: Record<string, unknown>): ProjectSummary {
  return {
    id: toNumber(row.id),
    code: toText(row.code),
    name: toText(row.name),
    description: toText(row.description),
    difficulty: toText(row.difficulty),
    priority: toText(row.priority),
    status: asProjectStatus(row.status),
    pm_id: toNumber(row.pm_id),
    pm_name: toText(row.pm_name),
    member_count: toNumber(row.member_count),
    task_total: toNumber(row.task_total),
    task_accepted: toNumber(row.task_accepted),
    progress: toNumber(row.progress),
    plan_start: toNullableText(row.plan_start),
    plan_end: toNullableText(row.plan_end),
    can_manage: toBoolean(row.can_manage),
    show_points: toBoolean(row.show_points),
  };
}

function normalizeProjectDetail(row: Record<string, unknown>): ProjectDetail {
  return {
    ...normalizeProjectSummary(row),
    deliverables: asRecordList(row.deliverables).map((item) => ({
      text: toText(item.text),
      done: toBoolean(item.done),
    })),
    paused_at: toNullableText(row.paused_at),
    created_at: toText(row.created_at),
    members: asRecordList(row.members).map((member) => ({
      user_id: toNumber(member.user_id),
      display_name: toText(member.display_name),
      member_role: asMemberRole(member.member_role),
      is_pm: toBoolean(member.is_pm),
      open_task_count: toNumber(member.open_task_count),
    })),
  };
}

export async function listProjects(params?: {
  status?: string;
  keyword?: string;
}): Promise<ProjectSummary[]> {
  const response = await get<{ items: ProjectSummary[] }>('/projects', {
    query: params,
  });
  return response.items.map((item) =>
    normalizeProjectSummary(asRecord(item)),
  );
}

export async function getProject(id: string | number): Promise<ProjectDetail> {
  const row = await get<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}`,
  );
  return normalizeProjectDetail(asRecord(row));
}

export interface ProjectTask {
  id: number;
  task_no: string;
  title: string;
  category: string;
  owner_id: number;
  owner_name: string;
  status: string;
  progress: number;
  start_date: string;
  due_date: string;
  plan_days: number;
  fixed_points: number | null;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export interface ProjectStatusLog {
  id: number;
  from_status: string;
  to_status: string;
  reason: string;
  actor_id: number;
  actor_name: string;
  created_at: string;
}

function normalizeProjectTask(row: Record<string, unknown>): ProjectTask {
  return {
    id: toNumber(row.id),
    task_no: toText(row.task_no),
    title: toText(row.title),
    category: toText(row.category),
    owner_id: toNumber(row.owner_id),
    owner_name: toText(row.owner_name),
    status: toText(row.status),
    progress: toNumber(row.progress),
    start_date: toText(row.start_date),
    due_date: toText(row.due_date),
    plan_days: toNumber(row.plan_days),
    fixed_points: toNullableNumber(row.fixed_points),
    predecessor_task_id: toNullableNumber(row.predecessor_task_id),
    predecessor_lag_days: toNumber(row.predecessor_lag_days),
  };
}

function normalizeProjectStatusLog(
  row: Record<string, unknown>,
): ProjectStatusLog {
  return {
    id: toNumber(row.id),
    from_status: toText(row.from_status),
    to_status: toText(row.to_status),
    reason: toText(row.reason),
    actor_id: toNumber(row.actor_id),
    actor_name: toText(row.actor_name),
    created_at: toText(row.created_at),
  };
}

export async function listProjectTasks(
  id: string,
): Promise<{ items: ProjectTask[] }> {
  const response = await get<{ items: unknown }>(
    `/projects/${encodeURIComponent(id)}/tasks`,
  );
  return {
    items: asRecordList(response.items).map((item) =>
      normalizeProjectTask(item),
    ),
  };
}

export async function listProjectStatusLogs(
  id: string,
): Promise<{ items: ProjectStatusLog[] }> {
  const response = await get<{ items: unknown }>(
    `/projects/${encodeURIComponent(id)}/status-logs`,
  );
  return {
    items: asRecordList(response.items).map((item) =>
      normalizeProjectStatusLog(item),
    ),
  };
}

export interface ProjectDeliverable {
  text: string;
  done: boolean;
}

export type ProjectDifficulty = 'S' | 'M' | 'L' | 'XL';
export type ProjectPriority = 'P0' | 'P1' | 'P2' | 'P3';

export interface MemberOption {
  id: number;
  display_name: string;
}

export interface ProjectCreatePayload {
  name: string;
  description?: string;
  difficulty?: ProjectDifficulty;
  priority?: ProjectPriority;
  pm_id: number;
  member_ids?: number[];
  deliverables?: string[];
}

export interface ProjectUpdatePayload {
  name?: string;
  description?: string;
  difficulty?: ProjectDifficulty;
  priority?: ProjectPriority;
  deliverables?: ProjectDeliverable[];
  pm_id?: number;
}

function normalizeMemberOption(row: Record<string, unknown>): MemberOption {
  return {
    id: toNumber(row.id),
    display_name: toText(row.display_name),
  };
}

export async function listMemberOptions(): Promise<MemberOption[]> {
  const response = await get<{ items: unknown }>('/projects/member-options');
  return asRecordList(response.items).map((item) =>
    normalizeMemberOption(item),
  );
}

export async function createProject(
  payload: ProjectCreatePayload,
): Promise<ProjectDetail> {
  const row = await post<ProjectDetail>('/projects', { body: payload });
  return normalizeProjectDetail(asRecord(row));
}

export async function updateProject(
  id: number,
  payload: ProjectUpdatePayload,
): Promise<ProjectDetail> {
  const row = await patch<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}`,
    { body: payload },
  );
  return normalizeProjectDetail(asRecord(row));
}

export interface AddProjectMemberPayload {
  user_id: number;
  member_role?: 'member' | 'observer';
}

export interface ProjectStatusResult {
  project: ProjectDetail;
  shifted_task_ids?: number[];
  needs_manual_adjust?: number[];
  shift_workdays?: number;
  cancelled_task_ids?: number[];
}

function toNumberList(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => toNumber(item));
}

function normalizeProjectStatusResult(
  row: Record<string, unknown>,
): ProjectStatusResult {
  const result: ProjectStatusResult = {
    project: normalizeProjectDetail(asRecord(row.project)),
  };

  if (Array.isArray(row.shifted_task_ids)) {
    result.shifted_task_ids = toNumberList(row.shifted_task_ids);
  }
  if (Array.isArray(row.needs_manual_adjust)) {
    result.needs_manual_adjust = toNumberList(row.needs_manual_adjust);
  }
  if (Array.isArray(row.cancelled_task_ids)) {
    result.cancelled_task_ids = toNumberList(row.cancelled_task_ids);
  }
  if (
    row.shift_workdays !== undefined &&
    row.shift_workdays !== null &&
    row.shift_workdays !== ''
  ) {
    result.shift_workdays = toNumber(row.shift_workdays);
  }

  return result;
}

export async function deleteProject(id: number): Promise<void> {
  await del<void>(`/projects/${encodeURIComponent(String(id))}`);
}

export async function addProjectMember(
  id: number,
  payload: AddProjectMemberPayload,
): Promise<ProjectDetail> {
  const row = await post<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}/members`,
    { body: payload },
  );
  return normalizeProjectDetail(asRecord(row));
}

export async function removeProjectMember(
  id: number,
  userId: number,
): Promise<void> {
  await del<void>(
    `/projects/${encodeURIComponent(String(id))}/members/${encodeURIComponent(String(userId))}`,
  );
}

export async function completeProject(
  id: number,
  reason?: string,
): Promise<ProjectDetail> {
  const body = reason === undefined ? { reason: '项目完成' } : { reason };
  const row = await post<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}/complete`,
    { body },
  );
  return normalizeProjectDetail(asRecord(row));
}

export async function reopenProject(
  id: number,
  reason: string,
): Promise<ProjectDetail> {
  const row = await post<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}/reopen`,
    { body: { reason } },
  );
  return normalizeProjectDetail(asRecord(row));
}

export async function pauseProject(
  id: number,
  reason: string,
): Promise<ProjectDetail> {
  const row = await post<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}/pause`,
    { body: { reason } },
  );
  return normalizeProjectDetail(asRecord(row));
}

export async function resumeProject(
  id: number,
  reason: string,
): Promise<ProjectStatusResult> {
  const row = await post<ProjectStatusResult>(
    `/projects/${encodeURIComponent(String(id))}/resume`,
    { body: { reason } },
  );
  return normalizeProjectStatusResult(asRecord(row));
}

export async function cancelProject(
  id: number,
  reason: string,
): Promise<ProjectStatusResult> {
  const row = await post<ProjectStatusResult>(
    `/projects/${encodeURIComponent(String(id))}/cancel`,
    { body: { reason } },
  );
  return normalizeProjectStatusResult(asRecord(row));
}

export interface ProjectGanttTask {
  id: number;
  task_no: string;
  title: string;
  owner_id: number;
  owner_name: string;
  status: string;
  progress: number;
  start_date: string;
  due_date: string;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export interface ProjectGanttResponse {
  project: {
    id: number;
    code: string;
    name: string;
    status: string;
  };
  can_manage: boolean;
  tasks: ProjectGanttTask[];
}

export function getProjectGantt(
  projectId: string | number,
): Promise<ProjectGanttResponse> {
  return get<ProjectGanttResponse>(
    `/projects/${encodeURIComponent(String(projectId))}/gantt`,
  );
}

export interface SetPredecessorResult {
  taskId: number;
  predecessorTaskId: number | null;
  predecessorLagDays: number;
}

interface SetPredecessorApiRow {
  task_id: number;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export function setTaskPredecessor(
  projectId: string,
  taskId: string,
  predecessorTaskId: number,
  lagDays: number,
): Promise<SetPredecessorResult> {
  return put<SetPredecessorApiRow>(
    `/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}/predecessor`,
    {
      body: {
        predecessor_task_id: predecessorTaskId,
        lag_days: lagDays,
      },
    },
  ).then((row) => ({
    taskId: row.task_id,
    predecessorTaskId: row.predecessor_task_id,
    predecessorLagDays: row.predecessor_lag_days,
  }));
}

export function clearTaskPredecessor(
  projectId: string,
  taskId: string,
): Promise<SetPredecessorResult> {
  return put<SetPredecessorApiRow>(
    `/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}/predecessor`,
    {
      body: {
        predecessor_task_id: null,
      },
    },
  ).then((row) => ({
    taskId: row.task_id,
    predecessorTaskId: row.predecessor_task_id,
    predecessorLagDays: row.predecessor_lag_days,
  }));
}

export interface ProjectOption {
  id: number;
  code: string;
  name: string;
}

function normalizeProjectOption(row: Record<string, unknown>): ProjectOption {
  return {
    id: toNumber(row.id),
    code: toText(row.code),
    name: toText(row.name),
  };
}

export async function listProjectOptions(): Promise<ProjectOption[]> {
  const response = await get<{ items: unknown }>('/projects/options');
  return asRecordList(response.items).map(normalizeProjectOption);
}

export interface ProjectAttachment {
  id: number;
  original_name: string;
  mime: string;
  size: number;
  uploaded_by: number;
  uploaded_by_name: string;
  created_at: string;
}

export interface ProjectAttachmentListResponse {
  items: ProjectAttachment[];
  can_upload: boolean;
}

function normalizeProjectAttachment(
  row: Record<string, unknown>,
): ProjectAttachment {
  return {
    id: toNumber(row.id),
    original_name: toText(row.original_name),
    mime: toText(row.mime),
    size: toNumber(row.size),
    uploaded_by: toNumber(row.uploaded_by),
    uploaded_by_name: toText(row.uploaded_by_name),
    created_at: toText(row.created_at),
  };
}

export async function listProjectAttachments(
  projectId: string | number,
): Promise<ProjectAttachmentListResponse> {
  const response = await get<{ items: unknown; can_upload: unknown }>(
    `/projects/${encodeURIComponent(String(projectId))}/attachments`,
  );
  return {
    items: asRecordList(response.items).map(normalizeProjectAttachment),
    can_upload: toBoolean(response.can_upload),
  };
}

export async function uploadProjectAttachment(
  projectId: string | number,
  file: File,
): Promise<ProjectAttachment> {
  const formData = new FormData();
  formData.append('file', file);

  const row = await postForm<unknown>(
    `/projects/${encodeURIComponent(String(projectId))}/attachments`,
    formData,
  );
  return normalizeProjectAttachment(asRecord(row));
}

export async function deleteProjectAttachment(
  projectId: string | number,
  attachmentId: number,
): Promise<{ id: number; deleted: boolean }> {
  const row = await del<{ id: unknown; deleted: unknown }>(
    `/projects/${encodeURIComponent(String(projectId))}/attachments/${encodeURIComponent(String(attachmentId))}`,
  );
  return {
    id: toNumber(row.id),
    deleted: toBoolean(row.deleted),
  };
}

function parseDownloadError(response: Response): Promise<ApiError> {
  return response
    .json()
    .then((data: unknown) => {
      const body = asRecord(data);
      const code = toText(body.code) || 'INTERNAL_ERROR';
      const message = toText(body.message) || '下载附件失败，请稍后重试';
      return new ApiError({ code, message, status: response.status });
    })
    .catch(() => {
      return new ApiError({
        code: 'INTERNAL_ERROR',
        message: '下载附件失败，请稍后重试',
        status: response.status,
      });
    });
}

export async function downloadProjectAttachment(
  projectId: string | number,
  attachmentId: number,
): Promise<void> {
  const response = await fetch(
    `/api/projects/${encodeURIComponent(String(projectId))}/attachments/${encodeURIComponent(String(attachmentId))}/download`,
    {
      method: 'GET',
      credentials: 'include',
      headers: { 'X-Requested-With': 'rdw' },
    },
  );

  if (!response.ok) {
    throw await parseDownloadError(response);
  }

  const blob = await response.blob();
  const disposition = response.headers.get('content-disposition') ?? '';
  const filenameMatch = /filename\*=UTF-8''([^;]+)/i.exec(disposition);
  let filename = `附件-${attachmentId}`;

  if (filenameMatch?.[1]) {
    try {
      filename = decodeURIComponent(filenameMatch[1]);
    } catch {
      filename = `附件-${attachmentId}`;
    }
  }

  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}
<<<END>>>
<<<FILE path="apps/web/src/views/projects/ProjectAttachments.vue">>>
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { ApiError } from '../../api/client';
import {
  deleteProjectAttachment,
  downloadProjectAttachment,
  listProjectAttachments,
  uploadProjectAttachment,
  type ProjectAttachment,
} from '../../api/projects';
import { confirmDanger } from '../../utils/confirm';

const props = defineProps<{
  projectId: string | number;
}>();

const loading = ref(true);
const error = ref('');
const attachments = ref<ProjectAttachment[]>([]);
const canUpload = ref(false);
const uploading = ref(false);
const fileInput = ref<HTMLInputElement | null>(null);

const allowedExtensions = [
  '.jpg',
  '.jpeg',
  '.png',
  '.gif',
  '.webp',
  '.pdf',
  '.txt',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.ppt',
  '.pptx',
  '.mp4',
  '.zip',
];

const accept = allowedExtensions.join(',');

function messageOf(cause: unknown, fallback: string): string {
  return cause instanceof ApiError ? cause.message : fallback;
}

function formatSize(size: number): string {
  if (size >= 1024 * 1024) {
    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(size / 1024))} KB`;
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const pick = (type: string): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')} ${pick('hour')}:${pick('minute')}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toProjectAttachment(value: unknown): ProjectAttachment | null {
  if (!isRecord(value)) return null;

  const {
    id,
    original_name,
    mime,
    size,
    uploaded_by,
    uploaded_by_name,
    created_at,
  } = value;

  if (
    typeof id !== 'number' ||
    typeof original_name !== 'string' ||
    typeof mime !== 'string' ||
    typeof size !== 'number' ||
    typeof uploaded_by !== 'number' ||
    typeof uploaded_by_name !== 'string' ||
    typeof created_at !== 'string'
  ) {
    return null;
  }

  return {
    id,
    original_name,
    mime,
    size,
    uploaded_by,
    uploaded_by_name,
    created_at,
  };
}

async function applyResponse(): Promise<void> {
  const response = await listProjectAttachments(props.projectId);
  attachments.value = response.items;
  canUpload.value = response.can_upload;
}

async function loadInitial(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    await applyResponse();
  } catch (cause) {
    error.value = messageOf(cause, '加载附件失败，请稍后重试');
  } finally {
    loading.value = false;
  }
}

async function refresh(): Promise<void> {
  error.value = '';
  try {
    await applyResponse();
  } catch (cause) {
    error.value = messageOf(cause, '刷新附件列表失败，请稍后重试');
    ElMessage.error(error.value);
  }
}

function openFilePicker(): void {
  if (uploading.value || !canUpload.value) return;
  fileInput.value?.click();
}

async function handleFileChange(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file || uploading.value) return;

  uploading.value = true;
  let uploaded = false;
  try {
    await uploadProjectAttachment(props.projectId, file);
    ElMessage.success('附件已上传');
    uploaded = true;
  } catch (cause) {
    ElMessage.error(messageOf(cause, '上传附件失败，请稍后重试'));
  } finally {
    uploading.value = false;
  }

  if (uploaded) {
    await refresh();
  }
}

async function handleDelete(row: unknown): Promise<void> {
  const attachment = toProjectAttachment(row);
  if (!attachment) return;

  const ok = await confirmDanger(
    `确认删除附件「${attachment.original_name}」？删除后不可恢复。`,
    { title: '删除附件', confirmText: '删除' },
  );
  if (!ok) return;

  try {
    await deleteProjectAttachment(props.projectId, attachment.id);
    ElMessage.success('附件已删除');
  } catch (cause) {
    ElMessage.error(messageOf(cause, '删除附件失败，请稍后重试'));
    return;
  }

  await refresh();
}

async function handleDownload(row: unknown): Promise<void> {
  const attachment = toProjectAttachment(row);
  if (!attachment) return;

  try {
    await downloadProjectAttachment(props.projectId, attachment.id);
  } catch (cause) {
    ElMessage.error(messageOf(cause, '下载附件失败，请稍后重试'));
  }
}

onMounted(() => {
  void loadInitial();
});
</script>

<template>
  <section class="project-attachments">
    <div class="project-attachments-head">
      <el-button
        v-if="canUpload"
        type="primary"
        :loading="uploading"
        :disabled="uploading"
        data-testid="attachment-upload"
        @click="openFilePicker"
      >
        上传附件
      </el-button>
      <input
        ref="fileInput"
        type="file"
        :accept="accept"
        class="project-attachment-file-input"
        data-testid="attachment-file-input"
        aria-hidden="true"
        tabindex="-1"
        @change="handleFileChange"
      />
      <p class="project-attachments-tip">
        支持图片、PDF、Office 文档、TXT、ZIP、MP4；普通文件不超过 20MB，视频不超过 100MB
      </p>
    </div>

    <el-skeleton v-if="loading" :rows="4" animated />

    <div v-else-if="error" class="project-attachments-state">
      <el-alert
        type="error"
        title="加载失败"
        :description="error"
        show-icon
        :closable="false"
      />
      <el-button type="primary" @click="loadInitial">重试</el-button>
    </div>

    <el-empty
      v-else-if="attachments.length === 0"
      description="暂无附件"
      class="project-attachments-empty"
    />

    <el-table
      v-else
      :data="attachments"
      class="project-attachment-table"
      data-testid="project-attachment-table"
    >
      <el-table-column
        prop="original_name"
        label="文件名"
        min-width="220"
        show-overflow-tooltip
      />
      <el-table-column label="大小" width="100">
        <template #default="{ row }">
          {{ formatSize(row.size) }}
        </template>
      </el-table-column>
      <el-table-column prop="uploaded_by_name" label="上传人" width="120" />
      <el-table-column label="上传时间" width="180">
        <template #default="{ row }">
          {{ formatDateTime(row.created_at) }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="160">
        <template #default="{ row }">
          <div class="project-attachment-actions">
            <el-button
              link
              type="primary"
              size="small"
              data-testid="attachment-download"
              @click="handleDownload(row)"
            >
              下载
            </el-button>
            <el-button
              v-if="canUpload"
              link
              type="danger"
              size="small"
              data-testid="attachment-delete"
              @click="handleDelete(row)"
            >
              删除
            </el-button>
          </div>
        </template>
      </el-table-column>
    </el-table>
  </section>
</template>

<style scoped>
.project-attachments {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding: var(--space-4);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.project-attachments-head {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  flex-wrap: wrap;
}

.project-attachment-file-input {
  display: none;
}

.project-attachments-tip {
  margin: 0;
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-attachments-state {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
}

.project-attachments-empty {
  margin: 0;
}

.project-attachment-actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.project-attachments :deep(.el-table th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: 10.5px;
}

.project-attachments :deep(.el-table td.el-table__cell) {
  color: var(--fg);
}
</style>

<<<END>>>
<<<FILE path="apps/web/src/views/projects/ProjectAttachments.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import { ElMessage } from 'element-plus';
import ProjectAttachments from './ProjectAttachments.vue';
import { ApiError } from '../../api/client';
import {
  deleteProjectAttachment,
  downloadProjectAttachment,
  listProjectAttachments,
  uploadProjectAttachment,
  type ProjectAttachment,
} from '../../api/projects';
import { confirmDanger } from '../../utils/confirm';

vi.mock('../../api/projects', () => ({
  listProjectAttachments: vi.fn(),
  uploadProjectAttachment: vi.fn(),
  deleteProjectAttachment: vi.fn(),
  downloadProjectAttachment: vi.fn(),
}));

vi.mock('../../utils/confirm', () => ({
  confirmDanger: vi.fn(),
}));

vi.mock('element-plus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('element-plus')>();
  return {
    ...actual,
    ElMessage: {
      success: vi.fn(),
      error: vi.fn(),
    },
  };
});

const mockedListProjectAttachments = vi.mocked(listProjectAttachments);
const mockedUploadProjectAttachment = vi.mocked(uploadProjectAttachment);
const mockedDeleteProjectAttachment = vi.mocked(deleteProjectAttachment);
const mockedDownloadProjectAttachment = vi.mocked(downloadProjectAttachment);
const mockedConfirmDanger = vi.mocked(confirmDanger);
const mockedElMessageSuccess = vi.mocked(ElMessage.success);
const mockedElMessageError = vi.mocked(ElMessage.error);

function makeAttachment(
  overrides: Partial<ProjectAttachment> = {},
): ProjectAttachment {
  return {
    id: 1,
    original_name: '设计文档.pdf',
    mime: 'application/pdf',
    size: 2048576,
    uploaded_by: 12,
    uploaded_by_name: '郑雅琴',
    created_at: '2026-12-15T08:30:00.000Z',
    ...overrides,
  };
}

const mountedWrappers: ReturnType<typeof mount>[] = [];

function mountComponent(): ReturnType<typeof mount> {
  const wrapper = mount(ProjectAttachments, {
    props: { projectId: '1' },
    attachTo: document.body,
    global: {
      plugins: [ElementPlus],
    },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}

async function selectFile(
  wrapper: ReturnType<typeof mount>,
  name = '报告.pdf',
): Promise<void> {
  const input = wrapper.find('input[type="file"]');
  const file = new File(['file'], name, { type: 'application/pdf' });
  Object.defineProperty(input.element, 'files', {
    value: [file],
    configurable: true,
  });
  await input.trigger('change');
  await flushPromises();
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedListProjectAttachments.mockReset();
  mockedUploadProjectAttachment.mockReset();
  mockedDeleteProjectAttachment.mockReset();
  mockedDownloadProjectAttachment.mockReset();
  mockedConfirmDanger.mockReset();
  mockedElMessageSuccess.mockReset();
  mockedElMessageError.mockReset();

  mockedListProjectAttachments.mockResolvedValue({
    items: [],
    can_upload: false,
  });
});

afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.replaceChildren();
});

describe('ProjectAttachments', () => {
  it('渲染附件列表', async () => {
    mockedListProjectAttachments.mockResolvedValue({
      items: [
        makeAttachment({ size: 2048576 }),
        makeAttachment({
          id: 2,
          original_name: '测试报告.xlsx',
          size: 15360,
          uploaded_by: 13,
          uploaded_by_name: '张三',
          created_at: '2026-12-15T09:00:00.000Z',
        }),
      ],
      can_upload: false,
    });

    const wrapper = mountComponent();
    await flushPromises();

    const rows = wrapper.findAll('.project-attachment-table tbody tr');
    expect(rows).toHaveLength(2);
    expect(wrapper.text()).toContain('设计文档.pdf');
    expect(wrapper.text()).toContain('测试报告.xlsx');
    expect(wrapper.text()).toContain('2.0 MB');
    expect(wrapper.text()).toContain('15 KB');
    expect(wrapper.text()).toContain('郑雅琴');
    expect(wrapper.text()).toContain('张三');
  });

  it('空列表显示暂无附件', async () => {
    const wrapper = mountComponent();
    await flushPromises();

    expect(wrapper.find('.project-attachments-empty').exists()).toBe(true);
    expect(wrapper.text()).toContain('暂无附件');
  });

  it('can_upload=true 显示上传按钮', async () => {
    mockedListProjectAttachments.mockResolvedValue({
      items: [],
      can_upload: true,
    });

    const wrapper = mountComponent();
    await flushPromises();

    expect(wrapper.find('[data-testid="attachment-upload"]').exists()).toBe(
      true,
    );
  });

  it('can_upload=false 不显示上传按钮', async () => {
    const wrapper = mountComponent();
    await flushPromises();

    expect(wrapper.find('[data-testid="attachment-upload"]').exists()).toBe(
      false,
    );
  });

  it('can_upload=true 显示删除按钮', async () => {
    mockedListProjectAttachments.mockResolvedValue({
      items: [makeAttachment()],
      can_upload: true,
    });

    const wrapper = mountComponent();
    await flushPromises();

    expect(wrapper.find('[data-testid="attachment-delete"]').exists()).toBe(
      true,
    );
  });

  it('can_upload=false 不显示删除按钮', async () => {
    mockedListProjectAttachments.mockResolvedValue({
      items: [makeAttachment()],
      can_upload: false,
    });

    const wrapper = mountComponent();
    await flushPromises();

    expect(wrapper.find('[data-testid="attachment-delete"]').exists()).toBe(
      false,
    );
  });

  it('点击下载调用 downloadProjectAttachment', async () => {
    mockedListProjectAttachments.mockResolvedValue({
      items: [makeAttachment()],
      can_upload: false,
    });

    const wrapper = mountComponent();
    await flushPromises();

    await wrapper.find('[data-testid="attachment-download"]').trigger('click');
    expect(mockedDownloadProjectAttachment).toHaveBeenCalledWith('1', 1);
  });

  it('点击删除确认后调用 deleteProjectAttachment 并刷新', async () => {
    mockedListProjectAttachments.mockResolvedValue({
      items: [makeAttachment()],
      can_upload: true,
    });
    mockedConfirmDanger.mockResolvedValue(true);
    mockedDeleteProjectAttachment.mockResolvedValue({
      id: 1,
      deleted: true,
    });

    const wrapper = mountComponent();
    await flushPromises();

    await wrapper.find('[data-testid="attachment-delete"]').trigger('click');
    await flushPromises();
    await flushPromises();

    expect(mockedConfirmDanger).toHaveBeenCalledWith(
      '确认删除附件「设计文档.pdf」？删除后不可恢复。',
      { title: '删除附件', confirmText: '删除' },
    );
    expect(mockedDeleteProjectAttachment).toHaveBeenCalledWith('1', 1);
    expect(mockedListProjectAttachments).toHaveBeenCalledTimes(2);
    expect(mockedElMessageSuccess).toHaveBeenCalledWith('附件已删除');
  });

  it('点击删除取消后不调用', async () => {
    mockedListProjectAttachments.mockResolvedValue({
      items: [makeAttachment()],
      can_upload: true,
    });
    mockedConfirmDanger.mockResolvedValue(false);

    const wrapper = mountComponent();
    await flushPromises();

    await wrapper.find('[data-testid="attachment-delete"]').trigger('click');
    await flushPromises();

    expect(mockedDeleteProjectAttachment).not.toHaveBeenCalled();
  });

  it('上传成功后刷新列表', async () => {
    mockedListProjectAttachments.mockResolvedValue({
      items: [],
      can_upload: true,
    });
    mockedUploadProjectAttachment.mockResolvedValue(makeAttachment());

    const wrapper = mountComponent();
    await flushPromises();

    await selectFile(wrapper);

    expect(mockedUploadProjectAttachment).toHaveBeenCalledWith(
      '1',
      expect.any(File),
    );
    expect(mockedListProjectAttachments).toHaveBeenCalledTimes(2);
    expect(mockedElMessageSuccess).toHaveBeenCalledWith('附件已上传');
  });

  it('上传失败显示错误消息', async () => {
    mockedListProjectAttachments.mockResolvedValue({
      items: [],
      can_upload: true,
    });
    mockedUploadProjectAttachment.mockRejectedValue(
      new ApiError({
        code: 'FILE_TYPE_NOT_ALLOWED',
        message: '文件类型不允许',
        status: 415,
      }),
    );

    const wrapper = mountComponent();
    await flushPromises();

    await selectFile(wrapper);

    expect(mockedElMessageError).toHaveBeenCalledWith('文件类型不允许');
    expect(mockedListProjectAttachments).toHaveBeenCalledTimes(1);
  });
});

<<<END>>>
<<<FILE path="apps/web/src/views/projects/ProjectDetailView.vue">>>
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import dayjs from 'dayjs';
import { MoreFilled } from '@element-plus/icons-vue';
import { ApiError } from '../../api/client';
import {
  addProjectMember,
  deleteProject,
  getProject,
  listMemberOptions,
  listProjectStatusLogs,
  listProjectTasks,
  removeProjectMember,
  updateProject,
  type MemberOption,
  type ProjectDetail,
  type ProjectStatusLog,
  type ProjectTask,
} from '../../api/projects';
import { confirmDanger } from '../../utils/confirm';
import ProjectFormDialog from './ProjectFormDialog.vue';
import ProjectStatusDialog from './ProjectStatusDialog.vue';
import ProjectGantt from './ProjectGantt.vue';
import ProjectAttachments from './ProjectAttachments.vue';

type ElTagType = 'primary' | 'success' | 'warning' | 'info' | 'danger';
type ProjectStatusAction = 'pause' | 'resume' | 'complete' | 'reopen' | 'cancel';

const PROJECT_STATUS_META: Record<string, { label: string; type: ElTagType }> = {
  active: { label: '进行中', type: 'success' },
  paused: { label: '已暂停', type: 'warning' },
  completed: { label: '已完成', type: 'primary' },
  cancelled: { label: '已取消', type: 'danger' },
};

const TASK_STATUS_TEXT: Record<string, string> = {
  draft: '草稿',
  todo: '未开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已打回',
  cancelled: '已取消',
  closed: '已关闭',
};

const route = useRoute();
const router = useRouter();

const loading = ref(true);
const error = ref('');
const notFound = ref(false);
const project = ref<ProjectDetail | null>(null);
const tasks = ref<ProjectTask[]>([]);
const statusLogs = ref<ProjectStatusLog[]>([]);
const activeTab = ref<
  'overview' | 'tasks' | 'members' | 'gantt' | 'attachments'
>('overview');

const showEditDialog = ref(false);
const statusDialogVisible = ref(false);
const statusDialogAction = ref<ProjectStatusAction>('pause');
const deliverableSaving = ref(false);

const memberOptions = ref<MemberOption[]>([]);
const memberOptionsLoading = ref(false);
const memberOptionsError = ref('');
const addMemberVisible = ref(false);
const addMemberSubmitting = ref(false);
const addMemberForm = reactive<{
  user_id: number | null;
  member_role: 'member' | 'observer';
}>({
  user_id: null,
  member_role: 'member',
});

const projectId = computed(() => String(route.params.id ?? ''));
const todayForGantt = dayjs().format('YYYY-MM-DD');

const canManage = computed(() => project.value?.can_manage ?? false);

const canEditDeliverables = computed(
  () =>
    canManage.value &&
    (project.value?.status === 'active' || project.value?.status === 'paused'),
);

const mainStatusAction = computed<ProjectStatusAction | null>(() => {
  if (!canManage.value || !project.value) return null;
  if (project.value.status === 'active') return 'complete';
  if (project.value.status === 'paused') return 'resume';
  if (project.value.status === 'completed') return 'reopen';
  return null;
});

const mainActionLabel = computed(() => {
  switch (mainStatusAction.value) {
    case 'complete':
      return '完成';
    case 'resume':
      return '恢复';
    case 'reopen':
      return '重新打开';
    default:
      return '';
  }
});

const moreActions = computed<
  Array<{ command: string; label: string; danger?: boolean }>
>(() => {
  if (!canManage.value || !project.value) return [];
  const status = project.value.status;
  const actions: Array<{ command: string; label: string; danger?: boolean }> =
    [];

  if (status === 'active' || status === 'paused' || status === 'completed') {
    actions.push({ command: 'edit', label: '编辑' });
  }
  if (status === 'active') {
    actions.push({ command: 'pause', label: '暂停' });
  }
  if (status === 'active' || status === 'paused') {
    actions.push({ command: 'cancel', label: '取消', danger: true });
  }
  actions.push({ command: 'delete', label: '删除', danger: true });

  return actions;
});

const availableMemberOptions = computed(() => {
  const existingIds = (project.value?.members ?? []).map(
    (member) => member.user_id,
  );
  return memberOptions.value.filter(
    (option) => !existingIds.includes(option.id),
  );
});

function taskStatusText(status: string): string {
  return TASK_STATUS_TEXT[status] ?? status;
}

function taskStatusTagType(status: string): ElTagType {
  if (status === 'active') return 'success';
  if (status === 'blocked' || status === 'rejected') return 'danger';
  if (status === 'pending') return 'warning';
  if (status === 'accepted' || status === 'closed') return 'primary';
  return 'info';
}

function projectStatusText(status: string): string {
  return PROJECT_STATUS_META[status]?.label ?? status;
}

const projectStatusMeta = computed(() => {
  const status = project.value?.status ?? 'active';
  return (
    PROJECT_STATUS_META[status] ?? {
      label: status,
      type: 'info' as ElTagType,
    }
  );
});

const planPeriodText = computed(() => {
  const current = project.value;
  if (!current || !current.plan_start || !current.plan_end) return '—';
  return `${current.plan_start} ~ ${current.plan_end}`;
});

function initTabFromQuery(): void {
  const tab = route.query.tab;
  if (
    tab === 'tasks' ||
    tab === 'members' ||
    tab === 'gantt' ||
    tab === 'attachments'
  ) {
    activeTab.value = tab;
  } else {
    activeTab.value = 'overview';
  }
}

function handleTabChange(name: string | number): void {
  const value = String(name);
  if (
    value !== 'overview' &&
    value !== 'tasks' &&
    value !== 'members' &&
    value !== 'gantt' &&
    value !== 'attachments'
  ) {
    return;
  }
  activeTab.value = value;
  const query = { ...route.query };
  if (value === 'overview') {
    delete query.tab;
  } else {
    query.tab = value;
  }
  void router.replace({ query });
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const pick = (type: string): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')} ${pick('hour')}:${pick('minute')}`;
}

function formatDateOnly(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const pick = (type: string): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')}`;
}

const pausedText = computed(() => {
  if (!project.value) return '项目已暂停';
  const date = formatDateOnly(project.value.paused_at);
  return date ? `项目已暂停（暂停于 ${date}）` : '项目已暂停';
});

function messageOf(cause: unknown, fallback = '操作失败，请稍后重试'): string {
  return cause instanceof ApiError ? cause.message : fallback;
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  notFound.value = false;

  const [detailResult, taskResult, statusLogResult] = await Promise.allSettled([
    getProject(projectId.value),
    listProjectTasks(projectId.value),
    listProjectStatusLogs(projectId.value),
  ]);

  if (detailResult.status === 'rejected') {
    project.value = null;
    tasks.value = [];
    statusLogs.value = [];
    const cause = detailResult.reason;
    if (cause instanceof ApiError && cause.status === 404) {
      notFound.value = true;
    } else {
      error.value = messageOf(cause, '加载项目失败，请稍后重试');
    }
  } else {
    project.value = detailResult.value;
    if (taskResult.status === 'fulfilled') {
      tasks.value = taskResult.value.items;
    } else {
      tasks.value = [];
      error.value = messageOf(taskResult.reason, '加载项目任务失败，请稍后重试');
    }
  }

  if (statusLogResult.status === 'fulfilled') {
    statusLogs.value = statusLogResult.value.items;
  } else {
    statusLogs.value = [];
  }

  loading.value = false;
}

function goProjectList(): void {
  void router.push('/projects');
}

function openStatusDialog(action: ProjectStatusAction): void {
  statusDialogAction.value = action;
  statusDialogVisible.value = true;
}

function openMainAction(): void {
  if (mainStatusAction.value) {
    openStatusDialog(mainStatusAction.value);
  }
}

function handleMoreCommand(command: string): void {
  if (command === 'edit') {
    showEditDialog.value = true;
  } else if (command === 'pause') {
    openStatusDialog('pause');
  } else if (command === 'cancel') {
    openStatusDialog('cancel');
  } else if (command === 'delete') {
    void handleDeleteProject();
  }
}

async function handleStatusDone(): Promise<void> {
  await load();
}

async function handleProjectSaved(): Promise<void> {
  showEditDialog.value = false;
  await load();
}

async function handleDeleteProject(): Promise<void> {
  const current = project.value;
  if (!current) return;

  const ok = await confirmDanger(
    '确认删除该项目？删除后项目将不可见，此操作不可撤销。',
    { title: '删除项目', confirmText: '删除' },
  );
  if (!ok) return;

  try {
    await deleteProject(current.id);
    ElMessage.success('项目已删除');
    await router.push('/projects');
  } catch (cause) {
    ElMessage.error(messageOf(cause, '删除项目失败，请稍后重试'));
  }
}

async function onDeliverableChange(
  index: number,
  checked: boolean,
): Promise<void> {
  const current = project.value;
  if (!current || deliverableSaving.value) return;

  const previous = current.deliverables[index]?.done ?? false;
  current.deliverables[index] = {
    ...current.deliverables[index],
    done: checked,
  };

  deliverableSaving.value = true;
  try {
    const updated = await updateProject(current.id, {
      deliverables: current.deliverables.map((item) => ({
        text: item.text,
        done: item.done,
      })),
    });
    project.value = updated;
    ElMessage.success('交付物状态已更新');
  } catch (cause) {
    if (project.value) {
      project.value.deliverables[index] = {
        ...project.value.deliverables[index],
        done: previous,
      };
    }
    ElMessage.error(messageOf(cause, '更新交付物失败，请稍后重试'));
  } finally {
    deliverableSaving.value = false;
  }
}

async function loadMemberOptionsData(): Promise<void> {
  if (memberOptionsLoading.value) return;
  memberOptionsLoading.value = true;
  memberOptionsError.value = '';
  try {
    memberOptions.value = await listMemberOptions();
  } catch (cause) {
    memberOptionsError.value = messageOf(cause, '加载成员选项失败');
  } finally {
    memberOptionsLoading.value = false;
  }
}

function openAddMemberDialog(): void {
  addMemberForm.user_id = null;
  addMemberForm.member_role = 'member';
  addMemberVisible.value = true;
  void loadMemberOptionsData();
}

async function confirmAddMember(): Promise<void> {
  const current = project.value;
  if (!current || addMemberSubmitting.value) return;

  if (addMemberForm.user_id === null) {
    ElMessage.error('请选择成员');
    return;
  }

  addMemberSubmitting.value = true;
  try {
    await addProjectMember(current.id, {
      user_id: addMemberForm.user_id,
      member_role: addMemberForm.member_role,
    });
    ElMessage.success('成员已添加');
    addMemberVisible.value = false;
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '添加成员失败，请稍后重试'));
  } finally {
    addMemberSubmitting.value = false;
  }
}

interface RemoveMemberTarget {
  user_id: number;
  display_name: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toRemoveMemberTarget(value: unknown): RemoveMemberTarget | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.user_id !== 'number' ||
    typeof value.display_name !== 'string'
  ) {
    return null;
  }
  return { user_id: value.user_id, display_name: value.display_name };
}

async function handleRemoveMember(row: unknown): Promise<void> {
  const member = toRemoveMemberTarget(row);
  const current = project.value;
  if (!member || !current) return;

  const ok = await confirmDanger(
    `确认移除成员「${member.display_name}」吗？`,
    { title: '移除成员', confirmText: '移除' },
  );
  if (!ok) return;

  try {
    await removeProjectMember(current.id, member.user_id);
    ElMessage.success('成员已移除');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '移除成员失败，请稍后重试'));
  }
}

initTabFromQuery();
onMounted(() => {
  void load();
});
</script>

<template>
  <section class="project-detail">
    <el-skeleton
      v-if="loading"
      :rows="8"
      animated
      class="project-detail-skeleton"
    />

    <div v-else-if="notFound" class="project-detail-state">
      <el-empty description="项目不存在或无权查看" />
      <el-button type="primary" @click="goProjectList">
        返回项目列表
      </el-button>
    </div>

    <div v-else-if="error" class="project-detail-state">
      <el-alert
        type="error"
        title="加载失败"
        :description="error"
        show-icon
        :closable="false"
      />
      <el-button type="primary" @click="load">重试</el-button>
    </div>

    <template v-else-if="project">
      <header class="project-detail-head">
        <div class="project-detail-heading">
          <h1>{{ project.name }}</h1>
          <p class="project-detail-no">{{ project.code }}</p>
        </div>
        <div class="project-detail-head-actions">
          <el-tag :type="projectStatusMeta.type" effect="light">
            {{ projectStatusMeta.label }}
          </el-tag>

          <el-button
            v-if="mainStatusAction"
            type="primary"
            data-testid="project-main-action"
            @click="openMainAction"
          >
            {{ mainActionLabel }}
          </el-button>

          <el-dropdown
            v-if="moreActions.length > 0"
            trigger="click"
            @command="handleMoreCommand"
          >
            <el-button
              size="small"
              :icon="MoreFilled"
              data-testid="project-more-actions"
            >
              更多
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item
                  v-for="item in moreActions"
                  :key="item.command"
                  :command="item.command"
                  :divided="item.danger"
                >
                  <span :class="{ 'project-danger-item': item.danger }">
                    {{ item.label }}
                  </span>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <div class="project-detail-grid">
        <div class="project-detail-main">
          <el-tabs v-model="activeTab" @tab-change="handleTabChange">
            <el-tab-pane label="概览" name="overview">
              <div v-if="activeTab === 'overview'" class="project-tab-panel">
                <section class="plane-card">
                  <h2>项目概览</h2>
                  <dl class="project-overview-fields">
                    <div>
                      <dt>PM</dt>
                      <dd>{{ project.pm_name }}</dd>
                    </div>
                    <div>
                      <dt>计划周期</dt>
                      <dd>{{ planPeriodText }}</dd>
                    </div>
                    <div>
                      <dt>难度</dt>
                      <dd>{{ project.difficulty }}</dd>
                    </div>
                    <div>
                      <dt>优先级</dt>
                      <dd>{{ project.priority }}</dd>
                    </div>
                    <div>
                      <dt>成员数</dt>
                      <dd>{{ project.member_count }}</dd>
                    </div>
                    <div>
                      <dt>任务完成</dt>
                      <dd>
                        {{ project.task_accepted }} / {{ project.task_total }}
                      </dd>
                    </div>
                    <div class="project-overview-progress">
                      <dt>进度</dt>
                      <dd>
                        <el-progress
                          :percentage="project.progress"
                          :stroke-width="8"
                          :show-text="true"
                        />
                      </dd>
                    </div>
                  </dl>
                </section>

                <section class="plane-card">
                  <h2>描述</h2>
                  <p v-if="project.description" class="project-description">
                    {{ project.description }}
                  </p>
                  <p v-else class="project-muted">暂无描述</p>
                </section>

                <section class="plane-card">
                  <h2>交付物 DoD 清单</h2>
                  <ul
                    v-if="project.deliverables.length > 0"
                    class="project-deliverable-list"
                  >
                    <li
                      v-for="(item, index) in project.deliverables"
                      :key="index"
                      class="project-deliverable-item"
                      :class="{ 'is-done': item.done }"
                    >
                      <el-checkbox
                        v-if="canEditDeliverables"
                        :model-value="item.done"
                        :disabled="deliverableSaving"
                        @change="
                          (checked) => onDeliverableChange(index, Boolean(checked))
                        "
                      >
                        <span class="project-deliverable-text">
                          {{ item.text }}
                        </span>
                      </el-checkbox>
                      <template v-else>
                        <span
                          class="project-deliverable-mark"
                          aria-hidden="true"
                        >
                          {{ item.done ? '✓' : '○' }}
                        </span>
                        <span class="project-deliverable-text">
                          {{ item.text }}
                        </span>
                      </template>
                    </li>
                  </ul>
                  <p v-else class="project-muted">未设置交付物</p>
                </section>

                <el-alert
                  v-if="project.status === 'paused'"
                  type="warning"
                  :title="pausedText"
                  show-icon
                  :closable="false"
                  class="project-paused-alert"
                />

                <section class="plane-card">
                  <h2>状态变更</h2>
                  <el-timeline
                    v-if="statusLogs.length > 0"
                    class="project-status-timeline"
                  >
                    <el-timeline-item
                      v-for="log in statusLogs"
                      :key="log.id"
                      :timestamp="formatDateTime(log.created_at)"
                      class="project-status-log"
                    >
                      <p class="project-status-log-title">
                        {{ projectStatusText(log.from_status) }} →
                        {{ projectStatusText(log.to_status) }}
                      </p>
                      <p class="project-status-log-reason">{{ log.reason }}</p>
                      <p class="status-log-actor">
                        操作人：{{ log.actor_name }}
                      </p>
                    </el-timeline-item>
                  </el-timeline>
                  <p v-else class="project-muted">暂无状态变更记录</p>
                </section>
              </div>
            </el-tab-pane>

            <el-tab-pane label="任务" name="tasks">
              <div v-if="activeTab === 'tasks'" class="project-tab-panel">
                <section class="plane-card">
                  <template v-if="tasks.length > 0">
                    <el-table
                      :data="tasks"
                      class="project-task-table"
                      data-testid="project-task-table"
                    >
                      <el-table-column label="标题" min-width="200">
                        <template #default="{ row }">
                          <router-link
                            :to="`/tasks/${row.id}`"
                            class="project-task-link"
                          >
                            {{ row.title }}
                          </router-link>
                        </template>
                      </el-table-column>
                      <el-table-column
                        prop="owner_name"
                        label="负责人"
                        width="100"
                      />
                      <el-table-column label="状态" width="90">
                        <template #default="{ row }">
                          <el-tag :type="taskStatusTagType(row.status)">
                            {{ taskStatusText(row.status) }}
                          </el-tag>
                        </template>
                      </el-table-column>
                      <el-table-column
                        prop="start_date"
                        label="计划开始"
                        width="110"
                      />
                      <el-table-column
                        prop="due_date"
                        label="计划结束"
                        width="110"
                      />
                      <el-table-column
                        v-if="project.show_points"
                        label="积分"
                        width="80"
                        align="right"
                      >
                        <template #default="{ row }">
                          {{ row.fixed_points === null ? '—' : row.fixed_points }}
                        </template>
                      </el-table-column>
                    </el-table>
                  </template>
                  <el-empty
                    v-else
                    description="项目下还没有任务"
                    class="project-task-empty"
                  />
                </section>
              </div>
            </el-tab-pane>

            <el-tab-pane label="成员" name="members">
              <div v-if="activeTab === 'members'" class="project-tab-panel">
                <section class="plane-card">
                  <div class="project-member-card-head">
                    <h2>成员</h2>
                    <el-button
                      v-if="project.can_manage"
                      type="primary"
                      size="small"
                      data-testid="project-add-member"
                      @click="openAddMemberDialog"
                    >
                      添加成员
                    </el-button>
                  </div>

                  <template v-if="project.members.length > 0">
                    <el-table
                      :data="project.members"
                      class="project-member-table"
                      data-testid="project-member-table"
                    >
                      <el-table-column
                        prop="display_name"
                        label="姓名"
                        width="120"
                      />
                      <el-table-column label="角色" min-width="140">
                        <template #default="{ row }">
                          <el-tag v-if="row.is_pm" type="primary">
                            项目经理
                          </el-tag>
                          <span v-else>
                            {{ row.member_role === 'observer' ? '观察者' : '成员' }}
                          </span>
                        </template>
                      </el-table-column>
                      <el-table-column
                        prop="open_task_count"
                        label="进行中任务数"
                        width="120"
                        align="right"
                      />
                      <el-table-column
                        v-if="project.can_manage"
                        label="操作"
                        width="90"
                      >
                        <template #default="{ row }">
                          <el-button
                            v-if="!row.is_pm"
                            link
                            type="danger"
                            size="small"
                            data-testid="project-remove-member"
                            @click="handleRemoveMember(row)"
                          >
                            移除
                          </el-button>
                        </template>
                      </el-table-column>
                    </el-table>
                  </template>
                  <el-empty
                    v-else
                    description="暂无成员"
                    class="project-member-empty"
                  />
                </section>
              </div>
            </el-tab-pane>

            <el-tab-pane label="甘特" name="gantt">
              <div v-if="activeTab === 'gantt'" class="project-tab-panel">
                <ProjectGantt
                  :project-id="projectId"
                  :can-manage="project?.can_manage ?? false"
                  :status="project?.status ?? ''"
                  :today="todayForGantt"
                />
              </div>
            </el-tab-pane>

            <el-tab-pane label="附件" name="attachments">
              <div v-if="activeTab === 'attachments'" class="project-tab-panel">
                <ProjectAttachments :project-id="projectId" />
              </div>
            </el-tab-pane>
          </el-tabs>
        </div>

        <aside class="project-detail-aside">
          <section class="plane-card">
            <h2>属性</h2>
            <dl class="property-list">
              <div>
                <dt>PM</dt>
                <dd>{{ project.pm_name }}</dd>
              </div>
              <div>
                <dt>状态</dt>
                <dd>
                  <el-tag :type="projectStatusMeta.type" effect="light">
                    {{ projectStatusMeta.label }}
                  </el-tag>
                </dd>
              </div>
              <div>
                <dt>计划周期</dt>
                <dd>{{ planPeriodText }}</dd>
              </div>
              <div>
                <dt>难度</dt>
                <dd>{{ project.difficulty }}</dd>
              </div>
              <div>
                <dt>优先级</dt>
                <dd>{{ project.priority }}</dd>
              </div>
              <div>
                <dt>成员数</dt>
                <dd>{{ project.member_count }}</dd>
              </div>
              <div>
                <dt>任务完成</dt>
                <dd>
                  {{ project.task_accepted }} / {{ project.task_total }}
                </dd>
              </div>
              <div>
                <dt>进度</dt>
                <dd>
                  <el-progress
                    :percentage="project.progress"
                    :stroke-width="8"
                    :show-text="true"
                  />
                </dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>

      <ProjectFormDialog
        v-if="showEditDialog"
        v-model="showEditDialog"
        mode="edit"
        :project="project"
        @saved="handleProjectSaved"
        @cancel="showEditDialog = false"
      />

      <ProjectStatusDialog
        v-if="statusDialogVisible"
        v-model="statusDialogVisible"
        :action="statusDialogAction"
        :project="project"
        @done="handleStatusDone"
        @cancel="statusDialogVisible = false"
      />

      <el-dialog
        v-model="addMemberVisible"
        title="添加成员"
        width="420px"
        destroy-on-close
        append-to-body
        class="project-add-member-dialog"
      >
        <el-form label-position="top" @submit.prevent>
          <el-form-item label="成员" required>
            <el-select
              v-model="addMemberForm.user_id"
              filterable
              placeholder="请选择成员"
              :loading="memberOptionsLoading"
              class="project-form-full"
            >
              <el-option
                v-for="option in availableMemberOptions"
                :key="option.id"
                :label="option.display_name"
                :value="option.id"
              />
              <template #empty>
                <span v-if="memberOptionsError">{{ memberOptionsError }}</span>
                <span v-else>暂无成员可选</span>
              </template>
            </el-select>
          </el-form-item>

          <el-form-item label="角色" required>
            <el-select
              v-model="addMemberForm.member_role"
              class="project-form-full"
            >
              <el-option label="成员" value="member" />
              <el-option label="观察者" value="observer" />
            </el-select>
          </el-form-item>
        </el-form>

        <template #footer>
          <el-button @click="addMemberVisible = false">取消</el-button>
          <el-button
            type="primary"
            :loading="addMemberSubmitting"
            @click="confirmAddMember"
          >
            确定
          </el-button>
        </template>
      </el-dialog>
    </template>
  </section>
</template>

<style scoped>
.project-detail {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.project-detail-skeleton {
  padding: var(--space-6);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.project-detail-state {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
}

.project-detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
}

.project-detail-heading {
  min-width: 0;
}

.project-detail-heading h1 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 600;
  color: var(--fg);
  overflow-wrap: anywhere;
}

.project-detail-no {
  margin: 4px 0 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-detail-head-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-3);
  flex-wrap: wrap;
  flex-shrink: 0;
}

.project-detail-grid {
  display: flex;
  gap: var(--space-4);
  align-items: flex-start;
}

.project-detail-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.project-detail-aside {
  width: 280px;
  flex-shrink: 0;
}

.project-tab-panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.plane-card {
  padding: var(--space-4);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.plane-card h2 {
  margin: 0 0 var(--space-3);
  font-size: var(--text-base);
  color: var(--fg);
}

.project-overview-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
  margin: 0;
}

@media (min-width: 900px) {
  .project-overview-fields {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.project-overview-fields dt {
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-overview-fields dd {
  margin: 2px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
  overflow-wrap: anywhere;
}

.project-overview-progress {
  grid-column: span 2;
}

.project-description {
  margin: 0;
  font-size: var(--text-sm);
  line-height: 1.7;
  color: var(--fg);
  white-space: pre-wrap;
}

.project-muted {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--muted);
}

.project-deliverable-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: 0;
  margin: 0;
  list-style: none;
}

.project-deliverable-item {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  font-size: var(--text-sm);
  color: var(--fg);
}

.project-deliverable-item :deep(.el-checkbox) {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
}

.project-deliverable-item :deep(.el-checkbox__label) {
  white-space: normal;
  line-height: 1.5;
}

.project-deliverable-mark {
  flex-shrink: 0;
  width: 18px;
  text-align: center;
  color: var(--muted);
}

.project-deliverable-text {
  overflow-wrap: anywhere;
}

.project-deliverable-item.is-done .project-deliverable-mark {
  color: var(--state-success);
}

.project-deliverable-item.is-done .project-deliverable-text {
  text-decoration: line-through;
  color: var(--muted);
}

.project-paused-alert {
  margin-top: 0;
}

.project-status-timeline {
  padding-left: var(--space-2);
}

.project-status-log-title {
  margin: 0;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--fg);
}

.project-status-log-reason {
  margin: 4px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
}

.status-log-actor {
  margin: 2px 0 0;
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-task-link {
  color: var(--accent);
  font-weight: 500;
  text-decoration: none;
}

.project-task-link:hover {
  text-decoration: underline;
}

.project-danger-item {
  color: var(--state-danger);
}

.project-member-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
}

.project-member-card-head h2 {
  margin: 0;
}

.property-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin: 0;
}

.property-list dt {
  font-size: var(--text-xs);
  color: var(--muted);
}

.property-list dd {
  margin: 2px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
  overflow-wrap: anywhere;
}

.project-form-full {
  width: 100%;
}

.project-detail :deep(.el-table th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: 10.5px;
}

.project-detail :deep(.el-table td.el-table__cell) {
  color: var(--fg);
}

@media (max-width: 1023px) {
  .project-detail-head {
    flex-direction: column;
    align-items: stretch;
  }

  .project-detail-head-actions {
    justify-content: flex-start;
  }

  .project-detail-grid {
    flex-direction: column;
  }

  .project-detail-aside {
    width: 100%;
  }
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/views/projects/ProjectDetailView.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import ProjectDetailView from './ProjectDetailView.vue';
import ProjectAttachments from './ProjectAttachments.vue';
import { ApiError, get } from '../../api/client';
import type {
  ProjectDetail,
  ProjectStatusLog,
  ProjectTask,
} from '../../api/projects';

const routerMocks = vi.hoisted(() => ({
  replace: vi.fn(),
  push: vi.fn(),
  routeQuery: {} as Record<string, unknown>,
}));

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '1' }, query: routerMocks.routeQuery }),
  useRouter: () => ({ replace: routerMocks.replace, push: routerMocks.push }),
}));

vi.mock('../../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/client')>();
  return {
    ...actual,
    get: vi.fn(),
  };
});

const mockedGet = vi.mocked(get);

function makeProject(overrides: Partial<ProjectDetail> = {}): ProjectDetail {
  return {
    id: 1,
    code: 'PRJ-001',
    name: '研发工作台',
    description: '研发工作台项目',
    difficulty: 'M',
    priority: 'P2',
    status: 'active',
    pm_id: 10,
    pm_name: '张三',
    member_count: 2,
    task_total: 3,
    task_accepted: 1,
    progress: 71,
    plan_start: '2025-01-01',
    plan_end: '2025-03-31',
    can_manage: true,
    deliverables: [
      { text: '需求文档', done: true },
      { text: '接口文档', done: false },
    ],
    paused_at: null,
    created_at: '2025-01-01T00:00:00.000Z',
    show_points: true,
    members: [
      {
        user_id: 10,
        display_name: '张三',
        member_role: 'member',
        is_pm: true,
        open_task_count: 2,
      },
      {
        user_id: 11,
        display_name: '李四',
        member_role: 'observer',
        is_pm: false,
        open_task_count: 0,
      },
    ],
    ...overrides,
  };
}

function makeTask(overrides: Partial<ProjectTask> = {}): ProjectTask {
  return {
    id: 100,
    task_no: 'T-001',
    title: '实现登录接口',
    category: 'A',
    owner_id: 10,
    owner_name: '张三',
    status: 'active',
    progress: 50,
    start_date: '2025-01-01',
    due_date: '2025-01-15',
    plan_days: 10.5,
    fixed_points: 20,
    predecessor_task_id: null,
    predecessor_lag_days: 0,
    ...overrides,
  };
}

function makeStatusLog(
  overrides: Partial<ProjectStatusLog> = {},
): ProjectStatusLog {
  return {
    id: 1,
    from_status: 'active',
    to_status: 'completed',
    reason: '项目完成',
    actor_id: 10,
    actor_name: '张三',
    created_at: '2025-01-10T09:00:00.000Z',
    ...overrides,
  };
}

function makeProjectAttachment(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    id: 1,
    original_name: '设计文档.pdf',
    mime: 'application/pdf',
    size: 2048576,
    uploaded_by: 12,
    uploaded_by_name: '郑雅琴',
    created_at: '2026-12-15T08:30:00.000Z',
    ...overrides,
  };
}

const mountedWrappers: ReturnType<typeof mount>[] = [];
let projectResponse: Record<string, unknown>;
let taskItems: Array<Record<string, unknown>>;
let statusLogItems: Array<Record<string, unknown>>;
let attachmentItems: Array<Record<string, unknown>>;
let canUpload: boolean;
let projectError: unknown;
let taskError: unknown;
let statusLogError: unknown;
let attachmentError: unknown;

function mountView() {
  const wrapper = mount(ProjectDetailView, {
    attachTo: document.body,
    global: {
      plugins: [ElementPlus],
      stubs: {
        RouterLink: { template: '<a><slot /></a>' },
      },
    },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}

async function switchTab(
  wrapper: ReturnType<typeof mount>,
  name: string,
): Promise<void> {
  wrapper.findComponent({ name: 'ElTabs' }).vm.$emit('tab-change', name);
  await flushPromises();
}

beforeEach(() => {
  vi.clearAllMocks();
  routerMocks.routeQuery = {};

  projectResponse = { ...makeProject() };
  taskItems = [{ ...makeTask() }];
  statusLogItems = [];
  attachmentItems = [];
  canUpload = false;
  projectError = null;
  taskError = null;
  statusLogError = null;
  attachmentError = null;

  mockedGet.mockReset();
  mockedGet.mockImplementation(async (path: string) => {
    if (path.endsWith('/tasks')) {
      if (taskError) throw taskError;
      return { items: taskItems };
    }
    if (path.endsWith('/status-logs')) {
      if (statusLogError) throw statusLogError;
      return { items: statusLogItems };
    }
    if (path.endsWith('/attachments')) {
      if (attachmentError) throw attachmentError;
      return { items: attachmentItems, can_upload: canUpload };
    }
    if (projectError) throw projectError;
    return projectResponse;
  });
});

afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.replaceChildren();
});

describe('ProjectDetailView', () => {
  it('正常渲染概览信息与进度', async () => {
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('研发工作台');
    expect(wrapper.text()).toContain('PRJ-001');
    expect(wrapper.text()).toContain('进行中');
    expect(wrapper.text()).toContain('张三');
    expect(wrapper.text()).toContain('71%');
    expect(wrapper.text()).toContain('1 / 3');
  });

  it('show_points=false 时任务页签无积分列', async () => {
    projectResponse = { ...makeProject({ show_points: false }) };
    const wrapper = mountView();
    await flushPromises();
    await switchTab(wrapper, 'tasks');

    const headerTexts = wrapper
      .findAll('.project-task-table th')
      .map((th) => th.text());
    expect(headerTexts.some((text) => text.includes('积分'))).toBe(false);
  });

  it('show_points=true 时任务页签有积分列', async () => {
    projectResponse = { ...makeProject({ show_points: true }) };
    const wrapper = mountView();
    await flushPromises();
    await switchTab(wrapper, 'tasks');

    const headerTexts = wrapper
      .findAll('.project-task-table th')
      .map((th) => th.text());
    expect(headerTexts.some((text) => text.includes('积分'))).toBe(true);

    const pointsColumnIndex = headerTexts.findIndex((text) =>
      text.includes('积分'),
    );
    expect(pointsColumnIndex).toBeGreaterThanOrEqual(0);

    const pointsCells = wrapper
      .findAll('.project-task-table tbody tr')
      .map((row) => row.findAll('td')[pointsColumnIndex]?.text() ?? '');
    expect(pointsCells).toContain('20');
  });

  it('404 显示项目不存在或无权查看', async () => {
    const notFoundError = new ApiError({
      code: 'NOT_FOUND',
      message: '项目不存在',
      status: 404,
    });
    projectError = notFoundError;
    taskError = notFoundError;
    statusLogError = notFoundError;

    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('项目不存在或无权查看');
    expect(wrapper.text()).toContain('返回项目列表');
  });

  it('?tab=members 直达成员页签', async () => {
    routerMocks.routeQuery = { tab: 'members' };
    const wrapper = mountView();
    await flushPromises();

    const activeTab = wrapper.find('.el-tabs__item.is-active');
    expect(activeTab.exists()).toBe(true);
    expect(activeTab.text()).toContain('成员');
    expect(wrapper.find('.project-member-table').text()).toContain('张三');
    expect(wrapper.find('.project-member-table').text()).toContain('李四');
  });

  it('observer 显示观察者、PM 显示项目经理', async () => {
    const wrapper = mountView();
    await flushPromises();
    await switchTab(wrapper, 'members');

    const tableText = wrapper.find('.project-member-table').text();
    expect(tableText).toContain('项目经理');
    expect(tableText).toContain('观察者');
  });

  it('交付物空数组显示未设置交付物', async () => {
    projectResponse = { ...makeProject({ deliverables: [] }) };
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('未设置交付物');
  });

  it('paused 项目显示暂停提示', async () => {
    projectResponse = {
      ...makeProject({
        status: 'paused',
        paused_at: '2025-02-01T00:00:00.000Z',
      }),
    };
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('项目已暂停（暂停于 2025-02-01）');
  });

  it('描述为空显示暂无描述', async () => {
    projectResponse = { ...makeProject({ description: '' }) };
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('暂无描述');
  });

  it('任务列表为空显示项目下还没有任务', async () => {
    taskItems = [];
    const wrapper = mountView();
    await flushPromises();
    await switchTab(wrapper, 'tasks');

    expect(wrapper.find('.project-task-empty').text()).toContain(
      '项目下还没有任务',
    );
  });

  it('切换页签更新 query', async () => {
    const wrapper = mountView();
    await flushPromises();
    await switchTab(wrapper, 'tasks');

    expect(routerMocks.replace).toHaveBeenCalledWith({
      query: { tab: 'tasks' },
    });
  });

  it('其他错误显示 ElAlert 错误文案', async () => {
    projectError = new ApiError({
      code: 'INTERNAL_ERROR',
      message: '服务器内部错误',
      status: 500,
    });
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('加载失败');
    expect(wrapper.text()).toContain('服务器内部错误');
    expect(wrapper.text()).toContain('重试');
  });

  it('状态日志显示在概览页签底部', async () => {
    statusLogItems = [{ ...makeStatusLog() }];
    const wrapper = mountView();
    await flushPromises();

    const logText = wrapper.find('.project-status-log').text();
    expect(logText).toContain('进行中 → 已完成');
    expect(logText).toContain('项目完成');
    expect(wrapper.find('.status-log-actor').text()).toContain('张三');
  });

  it('状态日志为空显示暂无状态变更记录', async () => {
    statusLogItems = [];
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('暂无状态变更记录');
  });

  it('can_manage=false 不显示操作按钮', async () => {
    projectResponse = { ...makeProject({ can_manage: false }) };
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.find('[data-testid="project-main-action"]').exists()).toBe(
      false,
    );
    expect(wrapper.find('[data-testid="project-more-actions"]').exists()).toBe(
      false,
    );
  });

  it('can_manage=true 且 active 显示完成主按钮', async () => {
    projectResponse = { ...makeProject({ status: 'active', can_manage: true }) };
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.find('[data-testid="project-main-action"]').text()).toContain(
      '完成',
    );
  });

  it('can_manage=true 且 paused 显示恢复主按钮', async () => {
    projectResponse = { ...makeProject({ status: 'paused', can_manage: true }) };
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.find('[data-testid="project-main-action"]').text()).toContain(
      '恢复',
    );
  });

  it('can_manage=true 且 completed 显示重新打开主按钮', async () => {
    projectResponse = {
      ...makeProject({ status: 'completed', can_manage: true }),
    };
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.find('[data-testid="project-main-action"]').text()).toContain(
      '重新打开',
    );
  });

  it('can_manage=true 且 cancelled 无主按钮', async () => {
    projectResponse = {
      ...makeProject({ status: 'cancelled', can_manage: true }),
    };
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.find('[data-testid="project-main-action"]').exists()).toBe(
      false,
    );
  });

  it('can_manage=false 不显示添加成员按钮', async () => {
    projectResponse = { ...makeProject({ can_manage: false }) };
    const wrapper = mountView();
    await flushPromises();
    await switchTab(wrapper, 'members');

    expect(wrapper.find('[data-testid="project-add-member"]').exists()).toBe(
      false,
    );
  });

  it('can_manage=false 不显示交付物勾选框', async () => {
    projectResponse = { ...makeProject({ can_manage: false }) };
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.find('.project-deliverable-item .el-checkbox').exists()).toBe(
      false,
    );
  });

  it('can_manage=true 且 active 显示交付物勾选框', async () => {
    projectResponse = { ...makeProject({ status: 'active', can_manage: true }) };
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.find('.project-deliverable-item .el-checkbox').exists()).toBe(
      true,
    );
  });

  it('PM 行不显示移除按钮', async () => {
    projectResponse = { ...makeProject({ can_manage: true }) };
    const wrapper = mountView();
    await flushPromises();
    await switchTab(wrapper, 'members');

    const rows = wrapper.findAll('.project-member-table tbody tr');
    expect(rows.length).toBe(2);
    expect(
      rows[0].find('[data-testid="project-remove-member"]').exists(),
    ).toBe(false);
    expect(
      rows[1].find('[data-testid="project-remove-member"]').exists(),
    ).toBe(true);
  });
});

describe('ProjectDetailView attachments tab', () => {
  it('?tab=attachments 直达附件页签', async () => {
    routerMocks.routeQuery = { tab: 'attachments' };
    attachmentItems = [{ ...makeProjectAttachment() }];
    canUpload = false;

    const wrapper = mountView();
    await flushPromises();

    const activeTab = wrapper.find('.el-tabs__item.is-active');
    expect(activeTab.exists()).toBe(true);
    expect(activeTab.text()).toContain('附件');
    expect(wrapper.findComponent(ProjectAttachments).exists()).toBe(true);
    expect(wrapper.text()).toContain('设计文档.pdf');
  });

  it('点击附件页签更新 URL query', async () => {
    attachmentItems = [];
    canUpload = false;

    const wrapper = mountView();
    await flushPromises();
    await switchTab(wrapper, 'attachments');

    expect(routerMocks.replace).toHaveBeenCalledWith({
      query: { tab: 'attachments' },
    });
  });
});

<<<END>>>