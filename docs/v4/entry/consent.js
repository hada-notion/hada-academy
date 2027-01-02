// Claude 앱 연결 승인 — Claude 앱에서 「연결」을 누르면 로그인 서버가 이 화면으로 보낸다(주소에 ?authorization_id=). 로그인한 원장에게 한 번 묻고, 답을 로그인 서버에 전한 뒤 Claude 로 돌아간다.
//   catchLink()   앱이 켜질 때 맨 먼저: 주소의 번호를 이 탭에 적어 두고 주소에서 지움(구글 로그인을 다녀와도 남음)
//   askLink(SRV, toast)   로그인한 뒤: 적어 둔 번호가 있으면 묻는다. 없으면 아무 일도 없음
// 허락하는 곳은 서버가 알려 준 Claude 앱의 주소 하나(callback)뿐 — 다른 프로그램의 부탁은 묻지도 않고 거절
import { ask } from "../core/ask.js?v=4a5f2ed3";
const KEEP = "hada-v3-link", ID = /^[\w-]{8,128}$/;
export function catchLink() {
  const q = new URLSearchParams(location.search), id = q.get("authorization_id"); if (!id) return;
  try { if (ID.test(id)) sessionStorage.setItem(KEEP, id); } catch (e) {}
  q.delete("authorization_id"); const s = q.toString(); history.replaceState(history.state, "", location.pathname.replace(/index\.html$/, "") + (s ? "?" + s : "") + location.hash);
}
const take = () => { try { const id = sessionStorage.getItem(KEEP); sessionStorage.removeItem(KEEP); return id; } catch (e) { return null; } };
export async function askLink(SRV, toast) {
  const id = take(); if (!id) return;
  const late = "연결 요청이 끝났습니다 · Claude 앱에서 다시 연결해 주세요", path = "oauth/authorizations/" + encodeURIComponent(id);
  const say = (action) => SRV.auth(path + "/consent", "POST", { action }), [K, D] = await Promise.all([SRV.call({ op: "connector" }).catch(() => null), SRV.auth(path)]);
  if (!K || !K.ok) { await say("deny"); return toast((K && K.why) || "연결하지 못했습니다 · 잠시 뒤 다시 해 주세요"); }
  const home = (u) => { try { const x = new URL(u); return x.origin + x.pathname === K.callback; } catch (e) { return false; } }, back = (r) => { if (r && home(r.redirect_url)) location.assign(r.redirect_url); else toast(late); };
  if (!D) return toast(late);
  if (D.redirect_url) return back(D);   /* 이미 허락한 연결 */
  if (!home(D.redirect_uri)) { await say("deny"); return toast("Claude 앱의 요청이 아니어서 연결하지 않았습니다"); }
  const yes = await ask({ title: "Claude 앱과 연결할까요?", sub: "내 Claude 계정에서 이 학원의 자료를 읽을 수 있게 됩니다", ok: "연결", lines: ["학생 · 클래스 · 수업 · 학습기록 · 일정 같은 자료를 읽기만 합니다", "수정 · 삭제 · 알림톡 전송은 할 수 없습니다", "수강료와 손익은 읽지 않고, 전화번호는 끝 네 자리만 보입니다", "설정 › 연동에서 언제든 끊을 수 있습니다"] });
  back(await say(yes ? "approve" : "deny"));
}
