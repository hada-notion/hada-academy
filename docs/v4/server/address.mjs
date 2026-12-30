// 서버 주소 한 곳 — 직원 앱(server.js) · 학부모 보고서(report/main.js) · 키오스크(kiosk/main.js)가 같이 쓴다. 값은 첫 파일이 먼저 싣는 hada-config.js(학원마다 하나)에서 읽음. 키는 공개용(publishable) — 비밀값 아님
const C = globalThis.HADA_CONFIG || {};
export const SERVER = { url: String(C.supabaseUrl || "").replace(/\/+$/, ""), region: C.region || "", key: C.publishableKey || "" };
