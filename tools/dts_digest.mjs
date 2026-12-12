// 生成现有代码的 .d.ts 签名摘要（只含导出声明，无函数体），供写手 prompt 使用。
// 用法：node tools/dts_digest.mjs <prefix1,prefix2,...>   prefix 为仓库相对路径前缀，仅输出匹配的文件；shared 的导出入口总是输出。
import ts from 'typescript';
import path from 'node:path';
import fs from 'node:fs';
const root = process.cwd();
const prefixes = (process.argv[2] || '').split(',').filter(Boolean);
function emitDts(project) {
  const cfgPath = path.join(root, project, 'tsconfig.json');
  const cfg = ts.getParsedCommandLineOfConfigFile(cfgPath, { declaration: true, emitDeclarationOnly: true, noEmit: false, incremental: false, composite: false, declarationMap: false, sourceMap: false, noEmitOnError: false }, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {} });
  if (!cfg) return {};
  const out = {};
  const host = ts.createCompilerHost(cfg.options);
  const program = ts.createProgram({ rootNames: cfg.fileNames, options: cfg.options, host });
  for (const sf of program.getSourceFiles()) {
    const rel = path.relative(root, sf.fileName).split(path.sep).join('/');
    if (rel.startsWith('..') || rel.includes('node_modules') || /\.(spec|test)\.ts$/.test(rel) || rel.endsWith('.gen.ts') || sf.isDeclarationFile) continue;
    program.emit(sf, (fileName, text) => { if (fileName.endsWith('.d.ts')) out[rel] = text; }, undefined, true);
  }
  return out;
}
const all = { ...emitDts('packages/shared'), ...emitDts('apps/api'), ...emitDts('apps/web') };
const keys = Object.keys(all).sort();
// shared：只输出 index.ts 实际再导出（可达）的文件；其余列为「未导出」，避免写手 import 不存在的符号
const idxSrc = fs.readFileSync(path.join(root, 'packages/shared/src/index.ts'), 'utf8');
const reach = new Set(['packages/shared/src/index.ts']);
for (const m of idxSrc.matchAll(/from\s+'(\.[^']+?)(?:\.js)?'/g)) {
  for (const c of [m[1] + '.ts', m[1] + '/index.ts']) {
    const rel = path.posix.normalize('packages/shared/src/' + c);
    if (all[rel]) reach.add(rel);
  }
}
const notExported = keys.filter((k) => k.startsWith('packages/shared/src/') && !reach.has(k));
const sel = keys.filter((k) => reach.has(k) || prefixes.some((p) => k.startsWith(p)));
const lines = [];
for (const k of sel) {
  const t = all[k].replace(/\/\/# sourceMappingURL=.*\n?/g, '').trim();
  if (t && t !== 'export {};') lines.push('// ' + k + '\n' + t);
}
if (notExported.length) lines.push('// 以下 packages/shared 文件存在，但 **没有** 从 @rdw/shared 入口导出（无法 import，除非任务允许修改 packages/shared/src/index.ts）：\n// ' + notExported.join('\n// '));
process.stdout.write(lines.join('\n\n') + '\n');
