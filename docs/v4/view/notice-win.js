// 알림톡 창 — 알림톡이 나가는 모든 곳이 쓰는 확인 창 하나(가운데 작은 창 두 칸, view/sub-win.js). 한 명이든 여럿이든 같은 창이고, 무엇의 안내인지 모른다.
//   왼쪽 = 탭 둘: 「입력창」(이 안내에서 적을 수 있는 변수 — 적는 동안 오른쪽이 바뀜) · 「학생목록」(받는 사람을 누르면 그 사람에게 나갈 글 · 여럿이면 체크로 빼고 보냄 · 건너뛰는 사람과 까닭)
//   오른쪽 = 받는 분에게 보이는 알림톡 그대로(view/alim.js). 아래 = 「보내기」 — 눌러야만 나간다. 보낸 뒤에는 닫지 않고 결과를 목록에 남긴다(단추 = 닫기)
//   noticeWin(home, { title, notice(글), from 채널 이름, tpl 서식 글(#{변수}), buttons, sideNote 미리 보기 옆 흐린 글, why 보낼 수 없는 까닭(있으면 보내기 막음),
//     edit [적을 수 있는 변수 이름], many 여럿(체크 · 「N명 보내기」), unit "명", hint 목록 머리 옆 흐린 글,
//     people [{ who, sub 흐린 글(끝 번호 · 받는 사람 수), vars { 변수: 값 }, tpl(사람마다 다르면), why 건너뛰는 까닭, again 까닭이 있어도 체크하면 보냄 }],
//     send(보낼 사람들, { 변수: 적은 글 }) → Promise<{ ok, sent, failed, why }>, over() 닫힌 뒤 }) → { close }
// 약속 원본: 서버 저장소 docs/결정/화면/알림톡-창은-하나.md · 작은-창은-가운데-두-칸.md
import { css, esc, style } from "../core/dom.js?v=8e4f408a";
import { checkCell } from "../inputs/check/draw.js?v=8e4f408a";
import { longText } from "../inputs/long-text/draw.js?v=8e4f408a";
import { tabs, tabsCss } from "../page/tabs.js?v=8e4f408a";
import { alimHtml } from "./alim.js?v=8e4f408a";
import { subWin } from "./sub-win.js?v=8e4f408a";

export const LIMIT = 1000;   /* 알림톡 한 건의 글자 수 한도 */
const nwCss = css`
.sw:has(.nw){height:min(var(--알림톡창-높이),calc(100dvh - 2 * var(--간격-묶음)))}   /* 알림톡 창은 크게 — 받는 사람 목록과 미리 보기를 한눈에(대표 261229) */
.sw:has(.nw) .sw-l{width:var(--알림톡창-왼폭)}
.sw:has(.nw) .sw-r{width:var(--알림톡창-옆폭)}
.nw{display:flex;flex-direction:column;gap:var(--간격-묶음);font-size:var(--글자-14);line-height:1.5;color:var(--회색-9)}
.nw-w{color:var(--빨강-6)}
.nw-d{font-weight:var(--굵기-600)}
.nw-tabs{border-bottom:var(--선-1) solid var(--회색-2)}   /* 탭 줄은 공용 부품(page/tabs.js) — 여기는 아래 선만 */
.nw-tabs .pt-b{height:var(--크기-36);padding:0 var(--간격-기본) 0 0}
.nw-l button:focus-visible,.nw [role=checkbox]:focus-visible{outline:var(--선-초점);outline-offset:var(--선-1)}
.nw-p{display:flex;flex-direction:column;gap:var(--간격-묶음)}
.nw-p[hidden]{display:none}
.nw-none{color:var(--회색-6)}
.nw-h{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 var(--간격-기본);font-weight:var(--굵기-600);white-space:nowrap}
.nw-h>[role=checkbox]{align-self:center}   /* "받는 사람 27명"은 한 줄로, 안내 글은 자리가 모자라면 통째로 다음 줄 */
.nw-h small{min-width:0;white-space:normal;font-weight:var(--굵기-400);font-size:var(--글자-12);color:var(--회색-5)}
.nw-l{display:grid;gap:var(--간격-붙임);margin:0;padding:0;list-style:none}
.nw-l li{display:flex;align-items:center;gap:var(--간격-기본);min-height:var(--크기-28)}
.nw-l{padding-bottom:var(--간격-기본)}   /* 스크롤 끝에서 마지막 체크 칸이 잘려 보이지 않게 */
.nw [role=checkbox]{flex:none;box-sizing:border-box;width:var(--크기-20);height:var(--크기-20);cursor:pointer;display:grid;place-items:center}
.nw [role=checkbox][aria-checked=false]{border:var(--선-1-5) solid var(--회색-4);border-radius:var(--모서리-6)}
.nw [role=checkbox][aria-checked=false]>*{display:none}
.nw [role=checkbox][aria-disabled=true]{visibility:hidden}
.nw-l button[data-nw]{all:unset;box-sizing:border-box;flex:1;min-width:0;cursor:pointer;display:flex;justify-content:space-between;gap:var(--간격-기본);padding:var(--간격-붙임) var(--간격-기본);border-radius:var(--모서리-6);color:var(--회색-8)}
.nw-l button[data-nw]:hover{background:var(--회색-1)}
.nw-l button[data-nw][aria-current=true]{background:var(--강조-연한바탕);color:var(--강조)}
.nw-l button[data-nw] span{flex:none;font-size:var(--글자-12);color:var(--회색-5)}
.nw-l button[data-nw] span.bad{color:var(--빨강-6)}
.nw-e{display:grid;gap:var(--간격-붙임)}
.nw-e small{font-size:var(--글자-12);color:var(--회색-6)}
.nw-i{position:relative;min-height:var(--크기-36)}
`;
const has = (v) => typeof v === "string" && v.trim() !== "";
/* 서식 글에 값을 끼운 글(글자 수를 셀 때) — 못 채운 변수는 그대로 */
export const filled = (t, V) => String(t || "").replace(/#\{([^}]*)\}/g, (m, k) => (V && V[k] != null && V[k] !== "" ? String(V[k]) : m));

export function noticeWin(home, o) {
  style(tabsCss); style(nwCss);
  const P = o.people || []; for (const p of P) p.on = !p.why;   /* 건넨 줄 그대로 씀 — send 가 받는 것 · 결과(rows)의 열쇠가 그 줄 */
  const edit = o.edit || [], many = !!o.many, unit = o.unit || "명", typed = {}, ins = [];
  let cur = Math.max(0, P.findIndex((p) => !p.why)), tab = edit.length ? "in" : "to", box = null, sideEl = null, busy = false, dead = false, done = null, w = null;
  const varsOf = (p) => { const v = Object.assign({}, p.vars); for (const k of edit) if (has(typed[k])) v[k] = typed[k].trim(); return v; };
  const tplOf = (p) => p.tpl || o.tpl || "";
  const long = (p) => filled(tplOf(p), varsOf(p)).length > LIMIT;
  const picked = () => P.filter((p) => p.on);
  const right = () => { if (!sideEl) return; const p = P[cur] || (o.vars ? { who: "", vars: o.vars } : null); const all = p ? [p].concat(p.more || []).map((q) => alimHtml({ from: o.from || "", body: tplOf(q), buttons: o.buttons || [], vars: varsOf(q) })) : []; sideEl.innerHTML = all.length > 1 ? '<div class="al-all">' + all.join("") + "</div>" : all.join("");   /* more = 같은 사람에게 같이 나가는 다른 통(반마다 한 통) */
    const n = sideEl.parentNode.querySelector(".sw-rh span"); if (n) n.textContent = [p ? p.who : "", o.sideNote || "받는 분에게 보이는 모습"].filter(Boolean).join(" · "); };
  const tail = (p) => (p.res ? '<span class="' + (p.res.ok ? "" : "bad") + '">' + esc(p.res.ok ? "보냄" : p.res.why || "못 보냄") + "</span>" : p.why ? "<span>" + esc(p.why) + "</span>" : long(p) ? '<span class="bad">1,000자 넘음</span>' : p.sub ? "<span>" + esc(p.sub) + "</span>" : "");
  const row = (p) => { const i = P.indexOf(p), can = !done && (!p.why || p.again);
    return "<li>" + (many ? '<span role="checkbox" tabindex="' + (can ? 0 : -1) + '" data-nw-k="' + i + '" aria-checked="' + !!p.on + '" aria-disabled="' + !can + '" aria-label="' + esc(p.who) + ' 전송">' + checkCell({}, !!p.on) + "</span>" : "") + '<button type="button" data-nw="' + i + '" aria-current="' + (i === cur) + '">' + esc(p.who) + tail(p) + "</button></li>"; };
  const paintTo = () => { const go = P.filter((p) => !p.why), out = P.filter((p) => p.why), n = picked().length, el = box.querySelector('[data-nw-p="to"]');
    const all = go.length > 0 && go.every((p) => p.on);
    el.innerHTML = (go.length ? '<div class="nw-h">' + (many && !done && go.length > 1 ? '<span role="checkbox" tabindex="0" data-nw-all aria-checked="' + all + '" aria-label="모두 ' + (all ? "끄기" : "켜기") + '">' + checkCell({}, all) + "</span>" : "") + '받는 사람 ' + (many ? n + unit : go.length + "명") + "<small>" + esc(many ? o.hint || "체크한 사람에게만 나갑니다" : go.length > 1 ? "누르면 그 사람에게 나갈 글" : "") + '</small></div><ul class="nw-l">' + go.map(row).join("") + "</ul>" : '<div class="nw-none">보낼 사람이 없습니다</div>') +
      (out.length ? '<div class="nw-h">건너뜀 ' + out.length + unit + "<small>" + (out.some((p) => p.again) ? "체크하면 다시 보냅니다" : "이번에는 나가지 않습니다") + '</small></div><ul class="nw-l">' + out.map(row).join("") + "</ul>" : "");
    tabRow();
    const b = box.closest(".sw").querySelector('[data-sw="done"]'); if (b) b.textContent = done ? "닫기" : many ? n + unit + " 전송" : "전송"; };
  const top = () => { const t = box.querySelector(".nw-top"); t.innerHTML = (o.why ? '<div class="nw-w">' + esc(o.why) + "</div>" : "") + (done ? '<div class="nw-d">' + esc(done) + "</div>" : ""); };
  const show = () => { for (const p of box.querySelectorAll("[data-nw-p]")) p.hidden = p.dataset.nwP !== tab; tabRow(); };
  const TABS = ["in", "to"], tabRow = () => { const n = many ? picked().length : P.filter((p) => !p.why).length; box.querySelector(".nw-tabs").innerHTML = tabs({ tabs: [{ label: "입력창" }, { label: "학생목록", num: n }], cur: TABS.indexOf(tab) }); };
  const pick = (i) => { const p = P[i]; if (!p || done || (p.why && !p.again)) return; p.on = !p.on; if (p.on) cur = i; paintTo(); if (p.on) right(); };   /* 체크한 사람의 글을 바로 미리 보기에 */
  const pickAll = () => { if (done) return; const go = P.filter((p) => !p.why), to = !go.every((p) => p.on); for (const p of go) p.on = to; paintTo(); };   /* 머리 줄 체크 = 보낼 사람 모두 켜기 · 끄기(몇 명만 보낼 때) */
  function draw(host) {
    box = host;
    box.innerHTML = '<div class="nw" data-part="알림톡 창"><div class="nw-top"></div><div class="nw-tabs"></div>' +
      '<div class="nw-p" data-nw-p="in">' + (edit.length ? edit.map((k) => '<div class="nw-e" data-nw-e="' + esc(k) + '"><small>' + esc(k) + (P.length > 1 ? " · 모두에게 같은 글" : "") + '</small><div class="nw-i"></div></div>').join("") : '<div class="nw-none">이 안내는 여기서 적는 칸이 없습니다. 글은 그 줄 · 본문에서 온 값입니다.</div>') + '</div><div class="nw-p" data-nw-p="to"></div></div>';
    for (const h of box.querySelectorAll("[data-nw-e]")) { const k = h.dataset.nwE, T = longText(h.lastChild, { v: "", ph: k === "전달사항" ? "비우면 「없음」으로 나갑니다" : "비우면 - 로 나갑니다", label: k, frame: true, max: 500, size: "기본" }, (f) => { if (f.t === "save") { typed[k] = f.v; right(); paintTo(); } });
      ins.push(T); h.lastChild.addEventListener("click", (e) => { if (!e.target.closest("textarea,button")) T.send({ type: "open" }); }); }   /* 칸을 누르면 바로 적기 */
    box.addEventListener("input", (e) => { const t = e.target.closest("[data-nw-e]"); if (t) { typed[t.dataset.nwE] = e.target.value; right(); } });
    box.addEventListener("click", (e) => { const t = e.target.closest(".nw-tabs [data-i]"); if (t) { tab = TABS[Number(t.dataset.i)]; return show(); }
      const a = e.target.closest("[data-nw-all]"); if (a) return pickAll();
      const k = e.target.closest("[data-nw-k]"); if (k) return pick(Number(k.dataset.nwK));
      const b = e.target.closest("[data-nw]"); if (b) { cur = Number(b.dataset.nw); paintTo(); right(); } });
    box.addEventListener("keydown", (e) => { if (e.target.closest("[data-nw-all]") && (e.key === " " || e.key === "Enter")) { e.preventDefault(); pickAll(); const a = box.querySelector("[data-nw-all]"); if (a) a.focus(); return; } const k = e.target.closest("[data-nw-k]"); if (k && (e.key === " " || e.key === "Enter")) { e.preventDefault(); pick(Number(k.dataset.nwK)); const again = box.querySelector('[data-nw-k="' + k.dataset.nwK + '"]'); if (again) again.focus(); } });
    top(); paintTo(); show();
    return { focus() {}, editing: () => busy, refresh() {}, destroy() { for (const T of ins.splice(0)) T.destroy(); box = null; } };
  }
  function run() {
    if (done) return w.close(); if (busy || dead) return;
    const L = picked(); if (o.why) return o.notice(o.why); if (!L.length) return o.notice("보낼 사람이 없습니다");
    if (L.some(long)) { tab = "to"; show(); return o.notice("1,000자를 넘는 글이 있어 보낼 수 없습니다"); }
    busy = true; const said = {}; for (const k of edit) if (has(typed[k])) said[k] = typed[k].trim();
    Promise.resolve(o.send(L, said)).then((r) => { busy = false; if (dead) return; r = r || { ok: false, why: "" };
      done = !r.ok && !r.sent ? "보내지 못했습니다" + (r.why ? " · " + r.why : "") : (r.sent === true ? 1 : Number(r.sent) || 0) + unit + " 보냈습니다"   /* 한 건짜리 일은 sent 를 참으로 줌 */ + (r.failed ? " · 못 보냄 " + r.failed + unit : "") + (r.why ? " · " + r.why : "");
      if (r.rows) for (const p of L) if (r.rows.has(p)) p.res = r.rows.get(p);
      o.notice(done); tab = "to"; top(); paintTo(); show(); });
  }
  w = subWin(home, { title: o.title, note: "전송을 눌러야 나갑니다 · 이미 나간 알림톡은 거둘 수 없습니다", stay: true, notice: o.notice, over() { dead = true; if (o.over) o.over(); }, value: () => "", save() {},
    body: draw, side: { title: "미리 보기", note: "받는 분에게 보이는 모습", draw(host) { sideEl = host; right(); return { refresh: right, destroy() { sideEl = null; } }; } },
    done: { label: "전송", run } });
  w.at(); paintTo();
  return { close: () => w.close() };
}
