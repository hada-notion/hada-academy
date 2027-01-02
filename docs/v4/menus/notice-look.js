// 알림톡 설정 줄의 딸린 탭 둘 — 같은 서식을 두 모습으로(view/alim.js). 읽기만 — 여기서는 아무것도 보내지 않는다.
//   「미리 보기」 = 변수마다 예시 값을 채운, 받는 분에게 보이는 알림톡(대표 261228)
//   「변수」 = 변수가 #{이름} 그대로 든 서식 + 그 변수에 이어져 들어가는 값(대표 270102 — 변수 하나는 작은 묶음을 이어 만든다)
//   noticeLook({ call }) · noticeVars({ call }) → 딸린 부품 { key, draw(자리, { row 줄 }) → { destroy, editing } } — 구성의 side { part } 가 부르는 이름이 key(menus/server-list.js)
//   창구: { op: "noticeLook", id } → { ok, kind, channel 관 이름, body 서식 글(없으면 null), buttons, vars { 변수: 예시 값 }, of { 변수: { desc 무엇인지, of [이어지는 값] } } }
import { css, esc, style } from "../core/dom.js?v=c4bd0948";
import { stateBox, stateCss } from "../page/state.js?v=c4bd0948";
import { alimHtml } from "../view/alim.js?v=c4bd0948";
const lookCss = css`
.nsm{min-height:var(--크기-320);border-radius:var(--모서리-8);overflow:hidden}
.nsv{display:flex;flex-direction:column;gap:var(--간격-칸여백);margin:0;padding:var(--간격-묶음) 0 0;font-size:var(--글자-14);line-height:1.5}
.nsv dt{color:var(--강조);font-weight:var(--굵기-600)}
.nsv dd{margin:0;color:var(--회색-9);overflow-wrap:anywhere}
.nsv small{display:block;font-size:var(--글자-12);color:var(--회색-6)}
`;
const part = (key, name, html) => (X) => ({ key, draw(host, o) {
  style(stateCss); style(lookCss); let dead = false; const el = document.createElement("div"); el.dataset.part = name; host.appendChild(el);
  const say = (title, sub) => { el.innerHTML = '<div class="nsm">' + stateBox({ icon: "bell", title, sub }) + "</div>"; };
  X.call({ op: "noticeLook", id: String(o.row || "").slice(4) }).then((r) => { if (dead) return;
    if (!r || !r.ok) return say("알림톡 서식을 읽지 못했습니다", (r && r.why) || "");
    if (!r.body) return say("이 알림톡의 서식 글이 아직 없습니다", "서식 글을 넣으면 받는 분에게 보이는 모습이 여기에 나옵니다");
    el.innerHTML = html(r);
  }, () => { if (!dead) say("알림톡 서식을 읽지 못했습니다", ""); });
  return { destroy() { dead = true; el.remove(); }, editing: () => false };
} });
const talk = (r, vars) => '<div class="nsm">' + alimHtml({ from: r.channel || "", body: r.body, buttons: r.buttons || [], vars }) + "</div>";
export const noticeLook = part("알림톡미리보기", "알림톡 설정 미리 보기", (r) => talk(r, r.vars || {}));
/* 서식에 든 차례대로. 한 가지 값만 드는 변수(학생이름 …)는 이름이 곧 설명이라 목록에서 뺀다 */
export const noticeVars = part("알림톡변수", "알림톡 설정 변수", (r) => { const O = r.of || {}, text = r.body + JSON.stringify(r.buttons || []), L = Object.keys(O).filter((k) => (O[k].of || []).length || O[k].desc).sort((a, b) => text.indexOf("#{" + a + "}") - text.indexOf("#{" + b + "}"));
  return talk(r, {}) + (L.length ? '<dl class="nsv">' + L.map((k) => "<div><dt>#{" + esc(k) + "}</dt><dd>" + esc((O[k].of || []).join(" + ") || O[k].desc) + ((O[k].of || []).length && O[k].desc ? "<small>" + esc(O[k].desc) + "</small>" : "") + "</dd></div>").join("") + "</dl>" : ""); });
