// 학부모 보고서를 서버와 이음 — 주소 ?t=<열쇠>&open=report-<id> · class-<클래스 이름>(수강학생에서 염) · letter-YYYY-MM · fee-YYYY-MM. 알림톡의 링크가 이 꼴이라 이름을 바꾸지 않는다.
import { SERVER } from "../server/address.mjs";
import { start } from "./app.js";
const Q = new URLSearchParams(location.search), t = Q.get("t") || "", open = Q.get("open") || "";
async function call(body) {
  let r; try { r = await fetch(SERVER.url + "/functions/v1/academy-guardian", { method: "POST", headers: { "content-type": "application/json", apikey: SERVER.key }, body: JSON.stringify(Object.assign({ t }, body)), cache: "no-store", referrerPolicy: "no-referrer" }); } catch (e) { return { status: 0, body: {} }; }
  return { status: r.status, body: await r.json().catch(() => ({})) };
}
start({ box: document.getElementById("app"), call, open });
