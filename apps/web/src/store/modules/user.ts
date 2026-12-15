import { defineStore } from "pinia";
import type { LoginPayload } from "@/api/auth";
import {
  type userType,
  store,
  router,
  resetRouter,
  routerArrays,
  storageLocal
} from "../utils";
import { type UserResult, type RefreshTokenResult } from "@/api/user";
import { useMultiTagsStoreHook } from "./multiTags";
import { type DataInfo, setToken, removeToken, userKey } from "@/utils/auth";
import { useSessionStore } from "@/stores/session";
import rdwRoutes from "@/router/modules/rdw";
import type { RouteRecordRaw } from "vue-router";

/** 通配权限（'*'，如老板）展开为全部路由权限码，使模板 meta.roles 校验放行。 */
function expandWildcard(perms: string[]): string[] {
  if (!perms.includes("*")) return [...perms];
  const codes = new Set<string>(perms);
  const walk = (r: RouteRecordRaw) => {
    (r.meta?.roles as string[] | undefined)?.forEach(c => codes.add(c));
    r.children?.forEach(walk);
  };
  walk(rdwRoutes);
  return [...codes];
}

const SESSION_TOKEN = "session-cookie";
const SESSION_EXPIRES_MS = 7 * 24 * 60 * 60 * 1000;

function sessionExpires(): Date {
  return new Date(Date.now() + SESSION_EXPIRES_MS);
}

export const useUserStore = defineStore("pure-user", {
  state: (): userType => ({
    // 头像
    avatar: storageLocal().getItem<DataInfo<number>>(userKey)?.avatar ?? "",
    // 用户名
    username: storageLocal().getItem<DataInfo<number>>(userKey)?.username ?? "",
    // 昵称
    nickname: storageLocal().getItem<DataInfo<number>>(userKey)?.nickname ?? "",
    // 页面级别权限
    roles: storageLocal().getItem<DataInfo<number>>(userKey)?.roles ?? [],
    // 按钮级别权限
    permissions:
      storageLocal().getItem<DataInfo<number>>(userKey)?.permissions ?? [],
    // 是否勾选了登录页的免登录
    isRemembered: false,
    // 登录页的免登录存储几天，默认7天
    loginDay: 7
  }),
  actions: {
    /** 存储头像 */
    SET_AVATAR(avatar: string) {
      this.avatar = avatar;
    },
    /** 存储用户名 */
    SET_USERNAME(username: string) {
      this.username = username;
    },
    /** 存储昵称 */
    SET_NICKNAME(nickname: string) {
      this.nickname = nickname;
    },
    /** 存储角色 */
    SET_ROLES(roles: Array<string>) {
      this.roles = roles;
    },
    /** 存储按钮级别权限 */
    SET_PERMS(permissions: Array<string>) {
      this.permissions = permissions;
    },
    /** 存储是否勾选了登录页的免登录 */
    SET_ISREMEMBERED(bool: boolean) {
      this.isRemembered = bool;
    },
    /** 设置登录页的免登录存储几天 */
    SET_LOGINDAY(value: number) {
      this.loginDay = Number(value);
    },
    /** 登入 */
    async loginByUsername(data: LoginPayload): Promise<UserResult> {
      const sessionStore = useSessionStore();
      await sessionStore.login(data);

      const user = sessionStore.user;
      if (!user) {
        throw new Error("登录后未获取到用户信息");
      }

      const roles = expandWildcard(sessionStore.permissions);
      const expires = sessionExpires();

      setToken({
        accessToken: SESSION_TOKEN,
        refreshToken: SESSION_TOKEN,
        expires,
        avatar: "",
        username: user.username,
        nickname: user.displayName,
        roles,
        permissions: roles
      });

      return {
        success: true,
        data: {
          avatar: "",
          username: user.username,
          nickname: user.displayName,
          roles,
          permissions: roles,
          accessToken: SESSION_TOKEN,
          refreshToken: SESSION_TOKEN,
          expires
        }
      };
    },
    /** 登出（同时清服务端会话与模板登录态） */
    async logOut(): Promise<void> {
      try {
        await useSessionStore().logout();
      } catch {
        // 即使服务端登出失败也继续清理本地登录态，避免残留。
      } finally {
        this.avatar = "";
        this.username = "";
        this.nickname = "";
        this.roles = [];
        this.permissions = [];
        removeToken();
        useMultiTagsStoreHook().handleTags("equal", [...routerArrays]);
        resetRouter();
      }

      await router.push("/login");
    },
    /** 刷新`token`：真实会话由 HttpOnly Cookie 维持，这里返回占位成功结果 */
    async handRefreshToken(_data?: unknown): Promise<RefreshTokenResult> {
      return {
        success: true,
        data: {
          accessToken: SESSION_TOKEN,
          refreshToken: SESSION_TOKEN,
          expires: sessionExpires()
        }
      };
    }
  }
});

export function useUserStoreHook() {
  return useUserStore(store);
}
