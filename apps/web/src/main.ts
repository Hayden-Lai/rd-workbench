import App from "./App.vue";
import router from "./router";
import { setupStore } from "@/store";
import { getPlatformConfig } from "./config";
import { MotionPlugin } from "@vueuse/motion";
import { createApp, type Directive } from "vue";
import { useElementPlus } from "@/plugins/elementPlus";
import { injectResponsiveStorage } from "@/utils/responsive";
import { removeToken } from "@/utils/auth";
import { useSessionStore } from "@/stores/session";

import Table from "@pureadmin/table";

// 引入模板重置与公共样式
import "./style/reset.scss";
import "./style/index.scss";
import "./style/tailwind.css";
import "element-plus/dist/index.css";
// 导入字体图标
import "./assets/iconfont/iconfont.js";
import "./assets/iconfont/iconfont.css";
import "tippy.js/dist/tippy.css";
import "tippy.js/themes/light.css";

// 旧业务页面依赖的令牌与工具类，放在模板样式之后避免旧页面变量失效。
// element-theme.css 不再引入，ElementPlus 保持按需注册。
import "./styles/tokens.css";
import "./styles/themes.css";
import "./styles/legacy-base.css";

const app = createApp(App);

// 自定义指令
import * as directives from "@/directives";
Object.keys(directives).forEach(key => {
  app.directive(key, (directives as { [key: string]: Directive })[key]);
});

// 全局注册@iconify/vue图标库
import {
  IconifyIconOffline,
  IconifyIconOnline,
  FontIcon
} from "./components/ReIcon";
app.component("IconifyIconOffline", IconifyIconOffline);
app.component("IconifyIconOnline", IconifyIconOnline);
app.component("FontIcon", FontIcon);

// 全局注册按钮级别权限组件
import { Auth } from "@/components/ReAuth";
import { Perms } from "@/components/RePerms";
app.component("Auth", Auth);
app.component("Perms", Perms);

// 全局注册vue-tippy
import VueTippy from "vue-tippy";
app.use(VueTippy);

getPlatformConfig(app).then(async config => {
  setupStore(app);
  app.use(router);
  await router.isReady();

  // 应用启动时恢复内存 session；失败则清理模板登录态并回登录页。
  const sessionStore = useSessionStore();
  if (!sessionStore.user && router.currentRoute.value.path !== "/login") {
    try {
      await sessionStore.fetchMe();
    } catch {
      removeToken();
      if (router.currentRoute.value.path !== "/login") {
        await router.replace("/login");
      }
    }
  }

  injectResponsiveStorage(app, config);
  app.use(MotionPlugin).use(useElementPlus).use(Table);
  app.mount("#app");
});
