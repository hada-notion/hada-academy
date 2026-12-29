// 손으로 보내는 안내 부품 — 정보 묶음 아래에 두 줄(안내 이름 + [전송] · 전송 내역). [전송]을 누르면 보조창에 알림톡 미리 보기가 뜨고, 거기서 [전송]을 눌러야 나간다(직원이 눌러야만 나감 · 다시 보내기 허용, 대표 261227).
//   noticeParts({ call 창구 }) → { 부품 이름: 딸린 목록 선언(D.draw) } — 지금은 접수안내 하나(창구 op inquiryNoticePreview · sendInquiryNotice, 내역 = 보기 발송기록을 학생id 로 거름)
//   자리: 보조창 안이면 한 단계 들어감 · 개별 페이지 본문이면 오른쪽 보조창(o.pane) · 둘 다 없으면 그 줄 아래
// 약속 원본: 서버 저장소 docs/결정/화면/신청서-학교-찾기와-접수안내.md · 설계 230
import { css, esc, style } from "../core/dom.js?v=ace447cb";
import { pickCell } from "../inputs/pick-board/draw.js?v=ace447cb";
import { cellText } from "../server/rows.mjs?v=ace447cb";
import { alimHtml } from "../view/alim.js?v=ace447cb";
import { stepIn } from "../view/sub-win.js?v=ace447cb";
import { sender } from "./cell-parts.js?v=ace447cb";

const partCss = css`
.np-r{display:flex;align-items:flex-start;column-gap:var(--간격-붙임);min-height:var(--크기-36)}
.np-l{flex:none;width:var(--정보-이름-폭);padding:var(--간격-기본) 0;color:var(--회색-6)}
.np-v{flex:1;min-width:0;padding:var(--간격-붙임) 0 var(--간격-붙임) var(--간격-칸여백);display:flex;flex-direction:column;gap:var(--간격-붙임)}
.np-h{display:flex;align-items:center;gap:var(--간격-기본);min-height:var(--크기-28);font-size:var(--글자-12);color:var(--회색-6)}
.np-v>.ak-b{align-self:flex-start;height:var(--크기-28);padding:0 var(--간격-칸여백)}
.np-p{display:flex;flex-direction:column;gap:var(--간격-묶음);padding:var(--간격-틀)}
.sl-sb>.np-p,.np-in>.np-p{padding:0}
.np-in{padding:var(--간격-기본) 0}
.np-to{color:var(--회색-6);font-size:var(--글자-12)}
.np-k{border-radius:var(--모서리-8);overflow:hidden}
.np-k>.al{height:auto}
.np-w{color:var(--빨강-6)}
.np-a{display:flex;justify-content:flex-end;gap:var(--간격-기본)}
`;
const when = (v) => { const d = new Date(String(v || "").replace(" ", "T")); if (isNaN(d)) return String(v || ""); const z = (n) => String(n).padStart(2, "0"); return d.getFullYear() + "." + z(d.getMonth() + 1) + "." + z(d.getDate()) + " " + z(d.getHours()) + ":" + z(d.getMinutes()); };
const clockNow = () => { const d = new Date(), h = d.getHours(); return (h < 12 ? "오전 " : "오후 ") + (h % 12 || 12) + ":" + String(d.getMinutes()).padStart(2, "0"); };
const truthy = (v) => v === true || v === "true" || v === "t";
function notice(call, K) {
  const send = sender(call);
  return { key: K.key, title: "", noun: K.name, cols: [], live: () => ({ m: null, off() {} }), draw(host, o) {
    style(partCss); const id = o.row.slice(4); let dead = false, busy = false, pane = null, hist = null;
    host.innerHTML = '<div class="np" data-part="' + esc(K.name) + '"><div class="np-r"><span class="np-l">' + esc(K.name) + '</span><span class="np-v"><button type="button" class="ak-b" data-np="open">전송</button><div class="np-in" hidden></div></span></div><div class="np-r"><span class="np-l">전송 내역</span><span class="np-v" data-np="hist"></span></div></div>';
    const box = host.querySelector('[data-np="hist"]'), inl = host.querySelector(".np-in");
    const paint = () => { box.innerHTML = hist == null ? "" : hist.length ? hist.map((h) => '<span class="np-h">' + pickCell({ opts: [{ v: h.t, t: h.t, c: h.ok ? "초록" : "빨강", dot: true }] }, h.t) + "<span>" + esc(when(h.at)) + "</span></span>").join("") : '<span class="np-h">보낸 적 없음</span>'; };
    const read = () => send({ op: "slice", name: K.view, eq: { 학생id: id } }).then((r) => { if (dead) return; hist = !r.ok ? [] : r.rows.map((x) => x.c || x).filter((c) => cellText(c.구분) === K.kind || c.구분 === K.kind).map((c) => { const ok = truthy(c.접수 && typeof c.접수 === "object" ? c.접수.v : c.접수), at = c.발송일시 && typeof c.발송일시 === "object" ? c.발송일시.v : c.발송일시; return { ok, t: ok ? "전송 완료" : "전송 실패", at }; }).sort((a, b) => (String(a.at) < String(b.at) ? 1 : -1)).slice(0, 5); paint(); });
    /* 미리 보기 한 장: 받는 번호 끝자리 · 알림톡 글 · [취소][전송]. close = 이 자리를 닫는 함수 */
    const sheet = (home, close) => {
      home.innerHTML = '<div class="np-p"></div>'; const el = home.firstChild;
      send({ op: K.preview, student: id }).then((r) => {
        if (dead || !el.isConnected) return; const ready = r.ok && r.ready, why = !r.ok ? r.why : r.why || "";
        el.innerHTML = (r.ok && r.last4 ? '<div class="np-to">받는 번호 끝자리 ' + esc(r.last4) + " · 알림톡</div>" : "") + (r.ok ? '<div class="np-k">' + alimHtml({ from: r.channel || "", body: r.tpl || K.plain, buttons: r.buttons || [], vars: r.vars || {}, time: clockNow() }) + "</div>" : "") + (why ? '<div class="np-w">' + esc(why) + "</div>" : "") + '<div class="np-a"><button type="button" class="ak-b" data-np="no">취소</button><button type="button" class="ak-b ok" data-np="go"' + (ready ? "" : " disabled") + ">전송</button></div>";
      });
      el.addEventListener("click", (e) => {
        const b = e.target.closest("[data-np]"); if (!b) return; e.stopPropagation();
        if (b.dataset.np === "no") return close();
        if (b.dataset.np !== "go" || busy || b.disabled) return; busy = true; b.disabled = true;
        send({ op: K.send, student: id, request: crypto.randomUUID() }).then((r) => { busy = false; if (dead) return; o.notice(!r.ok ? r.why : r.sent ? K.name + "를 보냈습니다" : "보내지 못했습니다 · " + (r.why || "")); read(); close(); });
      });
    };
    const shut = () => { const p = pane; pane = null; if (p) p(); };
    function open(from) {
      if (pane) return shut(); const st = stepIn(from, { title: K.name, back: () => shut() });
      if (st) { pane = () => st.close(); return sheet(st.home, shut); }
      if (o.pane) return void o.pane({ title: K.name, sub: "알림톡 미리 보기" }, (b) => { if (dead) return null; pane = () => b.over(); sheet(b.home, shut); return { close() { pane = null; } }; });
      inl.hidden = false; pane = () => { inl.hidden = true; inl.innerHTML = ""; }; sheet(inl, shut);
    }
    host.addEventListener("click", (e) => { const b = e.target.closest('[data-np="open"]'); if (b) { e.stopPropagation(); open(b); } });
    read();
    return { editing: () => false, destroy() { dead = true; shut(); host.innerHTML = ""; } };
  } };
}
export const noticeParts = ({ call }) => ({ "접수안내": notice(call, { key: "접수안내", name: "접수안내", kind: "상담 신청 접수 안내", view: "발송기록", preview: "inquiryNoticePreview", send: "sendInquiryNotice", plain: "#{접수정보}\n  • 연락처  #{학부모연락처}" /* 서식 버전을 아직 안 고른 관 = 변수 둘만 */ }) });
