import { createApp } from 'vue';
import ElementPlus from 'element-plus';
import zhCn from 'element-plus/es/locale/lang/zh-cn';
import App from './App.vue';
import { router } from './router';
import { createAppPinia } from './stores';
import { useThemeStore } from './stores/theme';
import 'element-plus/dist/index.css';
import './styles/tokens.css';
import './styles/themes.css';
import './styles/base.css';
import './styles/element-theme.css';

const app = createApp(App);
const pinia = createAppPinia();
app.use(pinia);
app.use(router);
app.use(ElementPlus, { locale: zhCn });

useThemeStore(pinia).initTheme();

app.mount('#app');
