// 손으로 보내는 안내 부품 — 정보 묶음 아래에 두 줄(안내 이름 + [전송] · 전송 내역). [전송]을 누르면 알림톡 창(view/notice-win.js)이 뜨고, 거기서 「보내기」를 눌러야 나간다(직원이 눌러야만 나감 · 다시 보내기 허용, 대표 261227).
//   noticeParts({ call 창구 }) → { 부품 이름: 딸린 목록 선언(D.draw) } — 지금은 접수안내 하나(창구 op inquiryNoticePreview · sendInquiryNotice, 내역 = 보기 발송기록을 학생id 로 거름)
//   자리: 어디서 누르든 화면 가운데 알림톡 창(대표 261228 — 알림톡이 나가는 곳은 모두 같은 창)
// 약속 원본: 서버 저장소 docs/결정/화면/신청서-학교-찾기와-접수안내.md · 설계 230
import { css, esc, style } from "../core/dom.js?v=ccf1ecce";
import { pickCell } from "../inputs/pick-board/draw.js?v=ccf1ecce";
import { cellText } from "../server/rows.mjs?v=ccf1ecce";
import { noticeWin } from "../view/notice-win.js?v=ccf1ecce";
import { sender } from "./cell-parts.js?v=ccf1ecce";

const partCss = css`
.np-r{display:flex;align-items:flex-start;column-gap:var(--간격-붙임);min-height:var(--크기-36)}
.np-l{flex:none;width:var(--정보-이름-폭);padding:var(--간격-기본) 0;color:var(--회색-6)}
.np-v{flex:1;min-width:0;padding:var(--간격-붙임) 0 var(--간격-붙임) var(--간격-칸여백);display:flex;flex-direction:column;gap:var(--간격-붙임)}
.np-h{display:flex;align-items:center;gap:var(--간격-기본);min-height:var(--크기-28);font-size:var(--글자-12);color:var(--회색-6)}
.np-v>.ak-b{align-self:flex-start;height:var(--크기-28);padding:0 var(--간격-칸여백)}
`;
const when = (v) => { const d = new Date(String(v || "").replace(" ", "T")); if (isNaN(d)) return String(v || ""); const z = (n) => String(n).padStart(2, "0"); return d.getFullYear() + "." + z(d.getMonth() + 1) + "." + z(d.getDate()) + " " + z(d.getHours()) + ":" + z(d.getMinutes()); };
const truthy = (v) => v === true || v === "true" || v === "t";
function notice(call, K) {
  const send = sender(call);
  return { key: K.key, title: "", noun: K.name, cols: [], live: () => ({ m: null, off() {} }), draw(host, o) {
    style(partCss); const id = o.row.slice(4); let dead = false, busy = false, pane = null, hist = null;
    host.innerHTML = '<div class="np" data-part="' + esc(K.name) + '"><div class="np-r"><span class="np-l">' + esc(K.name) + '</span><span class="np-v"><button type="button" class="ak-b" data-np="open">전송</button></span></div><div class="np-r"><span class="np-l">전송 내역</span><span class="np-v" data-np="hist"></span></div></div>';
    const box = host.querySelector('[data-np="hist"]');
    const paint = () => { box.innerHTML = hist == null ? "" : hist.length ? hist.map((h) => '<span class="np-h">' + pickCell({ opts: [{ v: h.t, t: h.t, c: h.ok ? "초록" : "빨강", dot: true }] }, h.t) + "<span>" + esc(when(h.at)) + "</span></span>").join("") : '<span class="np-h">보낸 적 없음</span>'; };
    const read = () => send({ op: "slice", name: K.view, eq: { 학생id: id } }).then((r) => { if (dead) return; hist = !r.ok ? [] : r.rows.map((x) => x.cells || x.c || x).filter((c) => cellText(c.구분) === K.kind || c.구분 === K.kind).map((c) => { const ok = truthy(c.접수 && typeof c.접수 === "object" ? c.접수.v : c.접수), at = c.발송일시 && typeof c.발송일시 === "object" ? c.발송일시.v : c.발송일시; return { ok, t: ok ? "발송 완료" : "실패", at }; }).sort((a, b) => (String(a.at) < String(b.at) ? 1 : -1)).slice(0, 5); paint(); });
    /* [전송] = 알림톡 창(view/notice-win.js — 모든 알림톡이 같은 창). 거기서 「보내기」를 눌러야 나간다 */
    const shut = () => { const p = pane; pane = null; if (p) p.close(); };
    function open() {
      if (pane || busy) return; busy = true;
      send({ op: K.preview, student: id }).then((r) => { busy = false; if (dead) return; if (!r.ok) return o.notice(r.why);
        pane = noticeWin(document.body, { title: K.name, notice: o.notice, from: r.channel || "", tpl: r.tpl || K.plain, buttons: r.buttons || [], why: r.ready ? "" : r.why || "", over() { pane = null; },
          people: [{ who: "우선 연락처", sub: r.last4 ? "끝 번호 " + r.last4 : "", vars: r.vars || {} }],
          send: () => send({ op: K.send, student: id, request: crypto.randomUUID() }).then((z) => { read(); return z; }) }); });
    }
    host.addEventListener("click", (e) => { const b = e.target.closest('[data-np="open"]'); if (b) { e.stopPropagation(); open(); } });
    read();
    return { editing: () => false, destroy() { dead = true; shut(); host.innerHTML = ""; } };
  } };
}
export const noticeParts = ({ call }) => ({ "접수안내": notice(call, { key: "접수안내", name: "접수안내", kind: "상담 신청 접수 안내", view: "발송기록", preview: "inquiryNoticePreview", send: "sendInquiryNotice", plain: "#{접수정보}\n  • 연락처  #{학부모연락처}" /* 서식 버전을 아직 안 고른 관 = 변수 둘만 */ }) });
