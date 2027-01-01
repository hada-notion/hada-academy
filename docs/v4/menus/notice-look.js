// 알림톡 설정 줄의 「미리 보기」 탭 — 받는 분에게 보이는 알림톡 그대로(view/alim.js). 그 구분이 쓰는 서식의 글에 변수마다 예시 값을 채워 보인다. 읽기만 — 여기서는 아무것도 보내지 않는다(대표 261228).
//   noticeLook({ call }) → 딸린 부품 { key, draw(자리, { row 줄 }) → { destroy, editing } } — 구성의 side { part: "알림톡미리보기" } 가 이 부품(menus/server-list.js)
//   창구: { op: "noticeLook", id } → { ok, kind, channel 관 이름, body 서식 글(없으면 null), buttons, vars { 변수: 예시 값 } }
import { css, style } from "../core/dom.js?v=eb02f395";
import { stateBox, stateCss } from "../page/state.js?v=eb02f395";
import { alimHtml } from "../view/alim.js?v=eb02f395";
const lookCss = css`
.nsm{min-height:var(--크기-320);border-radius:var(--모서리-8);overflow:hidden}
`;
export const noticeLook = (X) => ({ key: "알림톡미리보기", draw(host, o) {
  style(stateCss); style(lookCss); let dead = false; const el = document.createElement("div"); el.className = "nsm"; el.dataset.part = "알림톡 설정 미리 보기"; host.appendChild(el);
  const say = (title, sub) => { el.innerHTML = stateBox({ icon: "bell", title, sub }); };
  X.call({ op: "noticeLook", id: String(o.row || "").slice(4) }).then((r) => { if (dead) return;
    if (!r || !r.ok) return say("미리 보기를 읽지 못했습니다", (r && r.why) || "");
    if (!r.body) return say("이 알림톡의 서식 글이 아직 없습니다", "서식 글을 넣으면 받는 분에게 보이는 모습이 여기에 나옵니다");
    el.innerHTML = alimHtml({ from: r.channel || "", body: r.body, buttons: r.buttons || [], vars: r.vars || {} });
  }, () => { if (!dead) say("미리 보기를 읽지 못했습니다", ""); });
  return { destroy() { dead = true; el.remove(); }, editing: () => false };
} });
