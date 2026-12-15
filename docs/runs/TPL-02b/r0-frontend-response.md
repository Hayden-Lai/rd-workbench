# TPL-02b 第 0 轮 frontend 原始回复（2026-12-15 19:19:38 北京时间）

```json
{"status":"DONE","files":["apps/web/src/store/modules/user.spec.ts"],"needs":[],"concerns":[],"self_review":"D1：仅将第 100 行断言从 toBeUndefined() 改为 toBeNull()，其余内容与原文件完全一致。D2：该修改符合规格 docs/specs/TPL-02b.md 要求，responsive-storage 的 getItem 对不存在的键返回 null，toBeNull() 断言正确。未改动 mock 结构、未增删用例、未削弱其他断言。无 any/@ts-ignore、无密钥、无 SQL。写入范围外零改动。"}
```

<<<FILE path="apps/web/src/store/modules/user.spec.ts">>>
import { beforeEach, describe, expect, it, vi } from "vitest";
import { setActivePinia } from "pinia";
import { store } from "@/store";
import { storageLocal } from "@pureadmin/utils";
import { removeToken, userKey } from "@/utils/auth";
import { useUserStore } from "./user";

const { sessionLogin, sessionLogout, mockRouter, mockResetRouter } =
  vi.hoisted(() => {
    const push = vi.fn((_path: string) => Promise.resolve());
    const replace = vi.fn((_path: string) => Promise.resolve());
    return {
      sessionLogin: vi.fn(),
      sessionLogout: vi.fn(),
      mockRouter: {
        push,
        replace,
        clearRoutes: vi.fn(),
        options: { routes: [] }
      },
      mockResetRouter: vi.fn()
    };
  });

vi.mock("@/stores/session", () => ({
  useSessionStore: () => ({
    user: {
      id: 1,
      username: "alice",
      displayName: "爱丽丝",
      mustChangePassword: false
    },
    roles: [],
    permissions: ["workbench.view"],
    scopes: {},
    loading: false,
    isLoggedIn: true,
    fetchMe: vi.fn(),
    login: sessionLogin,
    logout: sessionLogout,
    hasPermission: vi.fn()
  })
}));

vi.mock("@/router", () => ({
  router: mockRouter,
  resetRouter: mockResetRouter,
  constantMenus: []
}));

vi.mock("./multiTags", () => ({
  useMultiTagsStoreHook: () => ({
    handleTags: vi.fn()
  })
}));

describe("pure-user store 登录/登出", () => {
  beforeEach(() => {
    setActivePinia(store);
    removeToken();
    useUserStore(store).$reset();
    sessionLogin.mockReset();
    sessionLogout.mockReset();
    sessionLogin.mockResolvedValue(undefined);
    sessionLogout.mockResolvedValue(undefined);
    mockRouter.push.mockClear();
    mockResetRouter.mockClear();
  });

  it("loginByUsername 调用 session store 的 login 并写入模板登录态", async () => {
    const result = await useUserStore(store).loginByUsername({
      username: "alice",
      password: "secret",
      remember: true
    });

    expect(sessionLogin).toHaveBeenCalledWith({
      username: "alice",
      password: "secret",
      remember: true
    });
    expect(result.success).toBe(true);
    expect(result.data.accessToken).toBe("session-cookie");
    expect(result.data.roles).toEqual(["workbench.view"]);

    const stored = storageLocal().getItem<{
      roles?: string[];
      permissions?: string[];
      username?: string;
    }>(userKey);
    expect(stored?.roles).toEqual(["workbench.view"]);
    expect(stored?.permissions).toEqual(["workbench.view"]);
    expect(stored?.username).toBe("alice");
  });

  it("logOut 先调 session store 的 logout 再清理模板登录态", async () => {
    await useUserStore(store).logOut();

    expect(sessionLogout).toHaveBeenCalledTimes(1);
    expect(storageLocal().getItem(userKey)).toBeNull();
    expect(mockRouter.push).toHaveBeenCalledWith("/login");
    expect(mockResetRouter).toHaveBeenCalledTimes(1);
  });

  it("handRefreshToken 不发请求直接返回成功", async () => {
    const result = await useUserStore(store).handRefreshToken({});

    expect(result.success).toBe(true);
    expect(result.data.accessToken).toBe("session-cookie");
    expect(result.data.refreshToken).toBe("session-cookie");
  });
});
<<<END>>>