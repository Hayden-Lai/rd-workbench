# TPL-02b 修复 apps/web/src/store/modules/user.spec.ts（只改这一个文件）

由 TPL-02 拆出，范围极小：**只改一行断言。**

## 当前问题（原样）
```
FAIL  src/store/modules/user.spec.ts > pure-user store 登录/登出 > logOut 先调 session store 的 logout 再清理模板登录态
AssertionError: expected null to be undefined
- Expected: undefined
+ Received: null
 ❯ src/store/modules/user.spec.ts:100:45
     98|
     99|     expect(sessionLogout).toHaveBeenCalledTimes(1);
    100|     expect(storageLocal().getItem(userKey)).toBeUndefined();
```
被测代码 logOut() 会调用 removeToken() 清掉 userKey，responsive-storage 的 getItem 对不存在的键返回 `null`（不是 undefined）——这是实测结果。

## 必须做的修改
第 100 行改为：`expect(storageLocal().getItem(userKey)).toBeNull();`
该用例其余断言（sessionLogout 调用 1 次、router.push("/login")、resetRouter 调用 1 次）原样保留，不得削弱。

## 明确不要做
不要用 toBeFalsy；不要改其他用例；不要改 user.ts 或其他任何文件。

## 验收
vitest 全部通过（含 user.spec.ts 全部用例）；vue-tsc 无错；lint 干净；build 通过。只输出 apps/web/src/store/modules/user.spec.ts 一个文件。
