#!/usr/bin/env node
/**
 * 检查本地 Helper 是否在运行：FastAPI :8000、Vite :5174
 * 用法：node scripts/verify-dev.mjs   或  npm run verify:dev（在 frontend 目录）
 */

const BACKEND = process.env.HELPER_HEALTH_URL ?? "http://127.0.0.1:8000/api/health";
const FRONTEND = process.env.HELPER_FRONTEND_URL ?? "http://127.0.0.1:5174/";

async function check(name, url, okWhen) {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 5000);
    const r = await fetch(url, { signal: ctrl.signal });
    clearTimeout(t);
    const pass = okWhen(r);
    console.log(pass ? `✓ ${name}  ${url} → HTTP ${r.status}` : `✗ ${name}  ${url} → HTTP ${r.status}（不符合预期）`);
    return pass;
  } catch (e) {
    console.log(`✗ ${name}  ${url} → ${e?.name || "Error"}: ${e?.message || e}`);
    return false;
  }
}

const backendOk = await check("后端 API", BACKEND, (r) => r.ok);
const frontendOk = await check("前端 Vite", FRONTEND, (r) => r.ok);

if (!backendOk || !frontendOk) {
  console.log("\n未全部通过：请先在本机执行 course-helper/./local_start.sh");
  process.exit(1);
}
console.log("\n全部通过：可与商城一并使用（商城需 VITE_HELPER_ORIGIN=http://localhost:5174）。");
process.exit(0);
