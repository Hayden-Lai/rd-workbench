# 第三方代码：pure-admin-thin

- 项目：pure-admin-thin（vue-pure-admin 精简版），https://github.com/pure-admin/pure-admin-thin
- 版本：6.2.0（提交 f0ff132，2025-10-30）
- 许可证：MIT，Copyright (c) 2020-present, pure-admin。许可证全文见 apps/web/LICENSE-pure-admin-thin
- 引入日期：2026-12-15（用户 17:47 决定）
- 引入范围：apps/web 下 build/、types/、public/、src/{layout,store,style,plugins,directives,assets,components/Re*,config/index.ts,utils/(auth,http,message,...),router/utils.ts,router/modules/{error,remaining}.ts,views/error}、src/views/login-template（参考，接线完成后删除）。
- 改动：去掉 mock 服务与 code-inspector 插件；加 /api 代理；标题、主题色（#4f46e5）、路由模式（h5）；接线部分（路由模块 rdw.ts、登录、会话、权限）见 docs/specs/TPL-01.md。
