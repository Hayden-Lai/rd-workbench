#!/usr/bin/env node
// 契约与路由一致性检查：Nest 实际路由 vs OpenAPI paths。
// 用法：node scripts/check-openapi-routes.mjs
// 退出码 0 表示一致；1 表示存在缺失或解析错误。
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const HERE = dirname(fileURLToPath(import.meta.url));
const API_SRC_DIR = join(HERE, '..', 'apps', 'api', 'src');
const OPENAPI_FILE = join(HERE, '..', 'docs', 'api', 'openapi.yaml');

const HTTP_METHODS = new Set(['get', 'post', 'put', 'patch', 'delete']);

function fail(message) {
  process.stderr.write(`check-openapi-routes: ${message}\n`);
  process.exit(1);
}

function listControllerFiles(dir) {
  const out = [];
  const entries = readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...listControllerFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.controller.ts')) {
      out.push(full);
    }
  }
  return out;
}

// 从字符串字面量中提取内容；支持单引号与双引号。
function extractStringLiteral(text) {
  const trimmed = text.trim();
  if (trimmed.length < 2) {
    return null;
  }
  const first = trimmed[0];
  const last = trimmed[trimmed.length - 1];
  if ((first === "'" && last === "'") || (first === '"' && last === '"')) {
    return trimmed.slice(1, -1);
  }
  return null;
}

// 提取装饰器参数中的第一个字符串字面量。
function extractDecoratorStringArg(decoratorText) {
  const openParen = decoratorText.indexOf('(');
  if (openParen === -1) {
    return '';
  }
  const closeParen = decoratorText.lastIndexOf(')');
  if (closeParen === -1 || closeParen <= openParen) {
    return null;
  }
  const argsText = decoratorText.slice(openParen + 1, closeParen).trim();
  if (argsText === '') {
    return '';
  }
  return extractStringLiteral(argsText);
}

// 将 Nest 的 :param 形式转换为 OpenAPI 的 {param} 形式。
function nestPathToOpenApiPath(path) {
  return path.replace(/:([A-Za-z_][A-Za-z0-9_]*)/g, '{$1}');
}

function normalizePath(path) {
  if (path === '') {
    return '/';
  }
  const withSlash = path.startsWith('/') ? path : `/${path}`;
  return withSlash.replace(/\/+$/, '') || '/';
}

function joinPaths(prefix, subPath) {
  const normalizedPrefix = normalizePath(prefix);
  const normalizedSub = subPath === '' ? '' : normalizePath(subPath);
  if (normalizedSub === '') {
    return normalizedPrefix;
  }
  if (normalizedPrefix === '/') {
    return normalizedSub;
  }
  return `${normalizedPrefix}${normalizedSub}`;
}

function scanNestRoutes() {
  const routes = new Map(); // key: "METHOD /path" -> 源文件
  const files = listControllerFiles(API_SRC_DIR);
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    // 逐行扫描装饰器；本项目控制器均为单行装饰器。
    const lines = text.split('\n');
    let controllerPrefix = null;
    for (const line of lines) {
      const trimmed = line.trim();
      const controllerMatch = trimmed.match(/^@Controller\(/);
      if (controllerMatch) {
        const arg = extractDecoratorStringArg(trimmed);
        if (arg === null) {
          fail(`无法解析 @Controller 路径：${file}`);
        }
        controllerPrefix = arg;
        continue;
      }
      if (controllerPrefix === null) {
        continue;
      }
      for (const method of HTTP_METHODS) {
        const methodDecorator = `@${method.charAt(0).toUpperCase()}${method.slice(1)}(`;
        if (trimmed.startsWith(methodDecorator)) {
          const arg = extractDecoratorStringArg(trimmed);
          if (arg === null) {
            fail(`无法解析 @${method} 路径：${file}`);
          }
          const fullPath = joinPaths(controllerPrefix, arg);
          const openApiPath = nestPathToOpenApiPath(fullPath);
          const key = `${method.toUpperCase()} ${openApiPath}`;
          if (routes.has(key)) {
            fail(`路由重复：${key}（${routes.get(key)} 与 ${file}）`);
          }
          routes.set(key, file);
        }
      }
    }
  }
  return routes;
}

function readOpenApiPaths() {
  if (!existsSync(OPENAPI_FILE)) {
    fail(`缺少契约文件：${OPENAPI_FILE}`);
  }
  const text = readFileSync(OPENAPI_FILE, 'utf8');
  const doc = parse(text);
  if (doc === null || typeof doc !== 'object' || Array.isArray(doc)) {
    fail('openapi.yaml 解析结果不是对象');
  }
  const paths = doc.paths;
  if (paths === null || typeof paths !== 'object' || Array.isArray(paths)) {
    fail('openapi.yaml 缺少 paths 对象');
  }
  const routes = new Map(); // key: "METHOD /path" -> true
  for (const [pathKey, pathItem] of Object.entries(paths)) {
    if (pathItem === null || typeof pathItem !== 'object' || Array.isArray(pathItem)) {
      fail(`openapi.yaml 路径项不是对象：${pathKey}`);
    }
    for (const method of HTTP_METHODS) {
      if (pathItem[method] !== undefined) {
        const key = `${method.toUpperCase()} ${pathKey}`;
        routes.set(key, true);
      }
    }
  }
  return routes;
}

function main() {
  let nestRoutes;
  let openApiRoutes;
  try {
    nestRoutes = scanNestRoutes();
    openApiRoutes = readOpenApiPaths();
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error));
  }

  const missingInOpenApi = [];
  for (const key of nestRoutes.keys()) {
    if (!openApiRoutes.has(key)) {
      missingInOpenApi.push(`${key}（Nest: ${nestRoutes.get(key)}）`);
    }
  }

  const missingInNest = [];
  for (const key of openApiRoutes.keys()) {
    if (!nestRoutes.has(key)) {
      missingInNest.push(key);
    }
  }

  if (missingInOpenApi.length > 0 || missingInNest.length > 0) {
    if (missingInOpenApi.length > 0) {
      process.stderr.write('以下 Nest 路由在 openapi.yaml 中缺失：\n');
      for (const item of missingInOpenApi) {
        process.stderr.write(`  - ${item}\n`);
      }
    }
    if (missingInNest.length > 0) {
      process.stderr.write('以下 openapi.yaml 路径在 Nest 中缺失：\n');
      for (const item of missingInNest) {
        process.stderr.write(`  - ${item}\n`);
      }
    }
    process.exit(1);
  }

  process.stdout.write(`契约与路由一致：${nestRoutes.size} 条\n`);
}

main();
