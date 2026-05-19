#!/usr/bin/env node
/** Check local Helper: FastAPI :8000, Vite :5174 */
const BACKEND = "http://127.0.0.1:8000/api/health";
const FRONTEND = "http://127.0.0.1:5174/";

async function check(name, url, ok) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(4000) });
    const pass = ok(r);
    console.log(pass ? `OK ${name} ${url} HTTP ${r.status}` : `FAIL ${name} ${url} HTTP ${r.status}`);
    return pass;
  } catch (e) {
    console.log(`FAIL ${name} ${url} (${e.message})`);
    return false;
  }
}

const backendOk = await check("Backend API", BACKEND, (r) => r.ok);
const frontendOk = await check("Frontend Vite", FRONTEND, (r) => r.ok);

if (!backendOk || !frontendOk) {
  console.log("\nNot all checks passed. Run: course-helper/./local_start.sh");
  process.exit(1);
}
console.log("\nAll checks passed. Set VITE_HELPER_ORIGIN=http://localhost:5174 on the shop frontend.");
