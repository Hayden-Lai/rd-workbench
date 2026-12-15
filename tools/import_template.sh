#!/usr/bin/env bash
# T-9：把 pure-admin-thin（MIT）引入 apps/web 当底子。机械拷贝，不写业务代码。
set -e
T=/workspace/tmp-ep/pat
W=/workspace/projects/rd-ep/apps/web
cd $W
mkdir -p src/assets src/components src/config src/directives src/layout src/plugins src/store src/style src/utils src/router/modules src/views/error
cp -r $T/build $T/types $T/postcss.config.js $T/public $W/ 2>/dev/null || true
cp $T/.env $T/.env.development $T/.env.production $T/.browserslistrc $W/
cp -rn $T/src/assets/. src/assets/
for d in ReAuth RePerms ReIcon ReCol ReDialog RePureTableBar ReSegmented ReText; do cp -r $T/src/components/$d src/components/; done
cp $T/src/config/index.ts src/config/index.ts
cp -r $T/src/directives/. src/directives/
cp -r $T/src/layout/. src/layout/
cp -r $T/src/plugins/. src/plugins/
cp -r $T/src/store/. src/store/
cp -r $T/src/style/. src/style/
cp -rn $T/src/utils/. src/utils/
cp $T/src/router/utils.ts src/router/utils.ts
cp $T/src/router/modules/error.ts $T/src/router/modules/remaining.ts src/router/modules/
cp -r $T/src/views/error/. src/views/error/
cp $T/src/App.vue src/App.vue
mkdir -p src/views/login-template && cp -r $T/src/views/login/. src/views/login-template/
mkdir -p src/api-template && cp $T/src/api/*.ts src/api-template/
cp $T/index.html index.html
cp $T/LICENSE LICENSE-pure-admin-thin
echo copied
