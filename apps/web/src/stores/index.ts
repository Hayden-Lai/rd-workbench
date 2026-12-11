import { createPinia } from 'pinia';

/**
 * 创建 Pinia 实例。应用入口与测试共用同一工厂，避免全局单例污染。
 */
export function createAppPinia() {
  return createPinia();
}
