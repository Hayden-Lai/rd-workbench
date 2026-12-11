#!/usr/bin/env node
// 合并 OpenAPI 契约：openapi.base.yaml + components/*.yaml + paths/*.yaml → openapi.yaml
// 用法：
//   node scripts/openapi-merge.mjs          生成 docs/api/openapi.yaml
//   node scripts/openapi-merge.mjs --check  只比对，不一致退出码 1（用于 CI）
// 约定：paths/<模块>.yaml 是 { "/路径": PathItem } 映射；组件引用一律用 "#/components/..."。
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse, stringify } from 'yaml';

const HERE = dirname(fileURLToPath(import.meta.url));
const API_DIR = join(HERE, '..', 'docs', 'api');
const BASE_FILE = join(API_DIR, 'openapi.base.yaml');
const COMPONENTS_DIR = join(API_DIR, 'components');
const PATHS_DIR = join(API_DIR, 'paths');
const OUT_FILE = join(API_DIR, 'openapi.yaml');
const HEADER = '# 生成文件，勿手改：node scripts/openapi-merge.mjs\n';

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// 深合并：对象递归合并；数组与标量以来源覆盖目标；同名冲突由调用方先行检查。
function deepMerge(target, source) {
  if (!isPlainObject(target) || !isPlainObject(source)) {
    return source;
  }
  const out = { ...target };
  for (const [key, value] of Object.entries(source)) {
    if (key in out && isPlainObject(out[key]) && isPlainObject(value)) {
      out[key] = deepMerge(out[key], value);
    } else {
      out[key] = value;
    }
  }
  return out;
}

function listYamlFiles(dir) {
  if (!existsSync(dir)) {
    return [];
  }
  return readdirSync(dir)
    .filter((name) => name.endsWith('.yaml') || name.endsWith('.yml'))
    .sort();
}

function readYaml(file) {
  const text = readFileSync(file, 'utf8');
  const data = parse(text);
  if (data === null || data === undefined) {
    return {};
  }
  if (!isPlainObject(data)) {
    throw new Error(`文件内容必须是对象：${file}`);
  }
  return data;
}

function fail(message) {
  process.stderr.write(`openapi-merge: ${message}\n`);
  process.exit(1);
}

function build() {
  if (!existsSync(BASE_FILE)) {
    fail(`缺少基础文件：${BASE_FILE}`);
  }
  const base = readYaml(BASE_FILE);
  const result = { ...base };
  result.components = isPlainObject(base.components) ? { ...base.components } : {};
  result.paths = isPlainObject(base.paths) ? { ...base.paths } : {};

  // 合并 components/*.yaml
  for (const name of listYamlFiles(COMPONENTS_DIR)) {
    const file = join(COMPONENTS_DIR, name);
    const part = readYaml(file);
    for (const [section, value] of Object.entries(part)) {
      if (!isPlainObject(value)) {
        fail(`components/${name} 的 "${section}" 必须是对象`);
      }
      const existing = result.components[section];
      if (isPlainObject(existing)) {
        for (const key of Object.keys(value)) {
          if (key in existing) {
            fail(`组件重名：components.${section}.${key}（来自 components/${name}）`);
          }
        }
        result.components[section] = deepMerge(existing, value);
      } else {
        result.components[section] = value;
      }
    }
  }

  // 合并 paths/*.yaml
  for (const name of listYamlFiles(PATHS_DIR)) {
    const file = join(PATHS_DIR, name);
    const part = readYaml(file);
    for (const [pathKey, pathItem] of Object.entries(part)) {
      if (!pathKey.startsWith('/')) {
        fail(`paths/${name} 的键必须以 "/" 开头：${pathKey}`);
      }
      if (pathKey in result.paths) {
        fail(`路径重名：${pathKey}（来自 paths/${name}）`);
      }
      result.paths[pathKey] = pathItem;
    }
  }

  return result;
}

function main() {
  const checkMode = process.argv.includes('--check');
  let merged;
  try {
    merged = build();
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error));
  }

  const output = HEADER + stringify(merged, { lineWidth: 0 });

  if (checkMode) {
    if (!existsSync(OUT_FILE)) {
      fail('openapi.yaml 不存在，请先运行 node scripts/openapi-merge.mjs');
    }
    const current = readFileSync(OUT_FILE, 'utf8');
    if (current !== output) {
      fail('openapi.yaml 与合并结果不一致，请重新生成');
    }
    process.stdout.write('openapi-merge: 一致\n');
    return;
  }

  writeFileSync(OUT_FILE, output, 'utf8');
  process.stdout.write(`openapi-merge: 已生成 ${OUT_FILE}\n`);
}

main();
