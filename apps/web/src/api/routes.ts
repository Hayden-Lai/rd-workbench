export type AsyncRoutesResult = {
  success: boolean;
  data: Array<unknown>;
};

/** 静态路由已由模板自动扫描接入，后端动态路由接口不再使用。 */
export const getAsyncRoutes = (): Promise<AsyncRoutesResult> => {
  return Promise.resolve({ success: true, data: [] });
};
