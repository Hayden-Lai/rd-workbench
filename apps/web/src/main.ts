import { createApp } from 'vue';
import App from './App.vue';
import { router } from './router';
import { createAppPinia } from './stores';

createApp(App).use(createAppPinia()).use(router).mount('#app');
