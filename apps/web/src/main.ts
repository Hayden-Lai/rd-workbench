import { createApp } from 'vue';
import App from './App.vue';
import { router } from './router';
import { createAppPinia } from './stores';
import { useThemeStore } from './stores/theme';
import './styles/tokens.css';
import './styles/themes.css';
import './styles/base.css';

const app = createApp(App);
const pinia = createAppPinia();
app.use(pinia);
app.use(router);

useThemeStore(pinia).initTheme();

app.mount('#app');
