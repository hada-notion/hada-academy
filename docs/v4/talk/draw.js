// 댓글 — 줄 하나의 댓글 방을 그 자리에서 읽고 쓴다. 피드(최근 둘만 · 말풍선을 누르면 쓰는 칸)와 보조창(모두 · 쓰는 칸이 늘 열림)이 같이 씀.
//   talk(host, { at { m 방, off() }(server/thread.mjs), count 읽기 전에 보일 수, me 내 이름, notice, full 모두 보임, dock 채팅 칸 꼴(쓰는 칸이 아래에 붙음 · 원본 Full.dc.html 채팅 입력창) }) → { editing(), destroy() }
//   키: Enter 보내기 · Shift+Enter 줄바꿈 · Esc 답글 풀기 → 쓰는 칸 닫기
// 모양 원본: 서버 저장소 docs/기준/화면/시안/보기-시안-41판.html 피드(cm2 · cmBox) · 규칙: 보기-어긋남-261219.md 19장
import { ask } from "../core/ask.js?v=8d0b251a";
import { css, esc, put, style } from "../core/dom.js?v=8d0b251a";
import { avatar } from "../icons/avatar.js?v=8d0b251a";
import { icon } from "../icons/icon.js?v=8d0b251a";
import { RX, tree } from "../server/thread.mjs?v=8d0b251a";
import { atPop, rich } from "./at.js?v=8d0b251a";
import { MAX, filesCss, filesHtml, fill, pendHtml, split, tokens } from "./files.js?v=8d0b251a";
import { HOOK } from "./hooks.mjs?v=8d0b251a";
import { planCard, planCss, planDo } from "./plan.js?v=8d0b251a";
const MARK = "[Claude] ", AI = "Claude";   /* 방에서 부른 Claude 의 답 = 부른 사람의 답글 · 글머리 MARK(서버 design.claude.mark) — Claude 의 글로 그림 */
const talkCss = css`
.tk{display:flex;flex-direction:column;gap:var(--간격-칸여백);cursor:default;font-size:var(--글자-14);color:var(--회색-9)}
.tk [hidden]{display:none}
.tk button{font-family:inherit;border:0;background:transparent;cursor:pointer;border-radius:var(--모서리-4)}
.tk-o{align-self:flex-start;display:flex;align-items:center;gap:var(--간격-기본);height:var(--크기-32);margin-left:calc(var(--간격-기본) * -1);padding:0 var(--간격-기본);color:var(--회색-6)}
.tk-o[aria-expanded="true"]{color:var(--강조)}
.tk-p{display:inline-flex;margin-left:var(--간격-붙임)}
.tk-p>.av{box-shadow:0 0 0 var(--선-굵게) var(--회색-1)}
.tk-p>.av+.av{margin-left:calc(var(--간격-6) * -1)}
[aria-expanded="true"]>.tk-p{visibility:hidden}
.tk-o:hover,.tk-a>button:hover{background:var(--회색-2);color:var(--회색-9)}
.tk-l{display:flex;flex-direction:column;gap:var(--간격-칸여백);padding:var(--간격-붙임) 0 0 var(--간격-칸여백);border-left:var(--선-굵게) solid var(--회색-2)}
.tk-l:empty{display:none}
.tk.full .tk-l{padding:0;border:0}
.tk-c{display:flex;gap:var(--간격-기본);min-width:0}
.tk-c.re{margin-left:var(--크기-30)}
.tk-c.ok .tk-t{color:var(--회색-6)}
.tk-m{flex:1;min-width:0}
.tk-h{display:flex;align-items:baseline;gap:var(--간격-기본);color:var(--회색-5)}
.tk-h>b{font-weight:var(--굵기-700);color:var(--회색-9)}
.tk-ok{color:var(--초록-6)}
.tk-t{line-height:1.6;color:var(--회색-8);white-space:pre-wrap;overflow-wrap:anywhere}
.tk-a{display:flex;gap:var(--간격-붙임);margin:var(--간격-붙임) 0 0 calc(var(--간격-6) * -1)}
.tk-a>button{display:flex;align-items:center;gap:var(--간격-붙임);height:var(--크기-26);padding:0 var(--간격-기본);font-size:var(--글자-12);color:var(--회색-6)}
.tk-a>button.on{color:var(--강조)}
.tk-a>.tk-ok{color:var(--초록-6)}
.tk-a{position:relative}
.tk-x{display:flex;flex-wrap:wrap;gap:var(--간격-붙임);margin-top:var(--간격-붙임)}
.tk .tk-rx{height:var(--크기-26);display:inline-flex;align-items:center;gap:var(--간격-3);padding:0 var(--간격-기본);border-radius:var(--모서리-둥근);background:var(--댓글칸-바탕);font-size:var(--글자-13);font-weight:var(--굵기-500);color:var(--회색-8)}
.tk-rx svg{color:var(--회색-6)}
.tk-pk{position:absolute;left:0;top:calc(100% + var(--간격-2));z-index:var(--층-고정);display:flex;gap:var(--간격-2);padding:var(--간격-2);border-radius:var(--모서리-4);background:var(--회색-1);box-shadow:var(--그림자-팝오버)}
.tk .tk-pb{width:var(--크기-32);height:var(--크기-32);display:flex;align-items:center;justify-content:center;padding:0}
.tk .tk-pb:hover,.tk .tk-pb.on{background:var(--회색-2)}
.tk-pb.t-a,.tk-rx[aria-pressed="true"].t-a svg{color:var(--강조)}
.tk-pb.t-r,.tk-rx[aria-pressed="true"].t-r svg{color:var(--빨강-6)}
.tk-pb.t-g,.tk-rx[aria-pressed="true"].t-g svg{color:var(--초록-6)}
.tk .tk-more{align-self:flex-start;padding:0;font-size:inherit;color:var(--회색-6)}
.tk .tk-more:hover{color:var(--회색-9);text-decoration:underline}
.tk-w{display:flex;align-items:flex-end;gap:var(--간격-기본);margin-left:var(--간격-붙임);padding:var(--간격-6) var(--간격-기본);border-radius:var(--모서리-4);background:var(--댓글칸-바탕);cursor:text}
.tk-w:focus-within{outline:var(--선-1) solid var(--강조);background:var(--회색-1)}
.tk-w>.av{margin-bottom:var(--간격-5)}
.tk-in{flex:1;min-width:0}
.tk-in>textarea{display:block;width:100%;height:var(--h);min-height:var(--크기-32);max-height:var(--크기-160);box-sizing:border-box;margin:0;padding:var(--간격-6) var(--간격-붙임);border:0;outline:none;resize:none;background:transparent;font:inherit;line-height:var(--크기-20);color:inherit;caret-color:var(--강조)}
.tk-re{display:inline-flex;align-items:center;gap:var(--간격-붙임);padding:0 var(--간격-6);border-radius:var(--모서리-4);background:var(--강조-연한바탕);font-size:var(--글자-12);color:var(--강조)}
.tk .tk-go{height:var(--크기-30);margin-bottom:var(--간격-1);padding:0 var(--간격-칸여백);background:var(--강조);font-size:inherit;color:var(--회색-1)}
.tk .tk-go:disabled{background:var(--회색-2);color:var(--회색-6);cursor:default}
.tk.dock{flex:1;gap:0}
.tk.dock .tk-l{flex:1;padding:var(--간격-칸여백) var(--간격-묶음)}
.tk.dock .tk-l:empty{display:flex}
.tk.dock .tk-w{position:sticky;bottom:0;z-index:var(--층-고정);display:block;margin:0;padding:var(--간격-칸여백) var(--간격-묶음) var(--간격-묶음);border-top:var(--선-구분);border-radius:0;background:var(--회색-1);outline:0;cursor:default}
/* 채팅 칸에서는 글이 말풍선(원본 채팅 틀): 내 글 = 연한 파랑 · 다른 사람 = 연한 회색 */
.tk.dock .tk-t{width:fit-content;max-width:100%;box-sizing:border-box;margin-top:var(--간격-붙임);padding:var(--간격-기본) var(--간격-칸여백);border-radius:var(--모서리-8);background:var(--말풍선-바탕);line-height:1.55;color:var(--회색-9)}
.tk.dock .tk-c.me .tk-t{background:var(--강조-연한바탕)}
.tk-box{border:var(--선-테두리);border-radius:var(--모서리-4);background:var(--회색-1);cursor:text}
.tk-box textarea{min-height:var(--크기-44);padding:var(--간격-10) var(--간격-칸여백) var(--간격-기본);line-height:var(--줄-21)}
.tk-bar{display:flex;align-items:center;gap:var(--간격-2);padding:0 var(--간격-기본) var(--간격-기본) var(--간격-3)}
.tk-bar i{flex:1}
.tk .tk-ib,.tk .tk-pt,.tk .tk-up{flex:none;display:flex;align-items:center;justify-content:center;height:var(--크기-36)}
.tk .tk-ib{width:var(--크기-36);color:var(--회색-8)}
.tk .tk-ib:hover{background:var(--회색-2)}
.tk .tk-pt{gap:var(--간격-6);padding:0 var(--간격-10);border-radius:var(--모서리-둥근);background:var(--강조-연한바탕);font-size:var(--글자-13);font-weight:var(--굵기-500);color:var(--강조);white-space:nowrap}
.tk .tk-up{width:var(--크기-40);height:var(--크기-40);padding:0;border-radius:var(--모서리-둥근)}
.tk .tk-up:disabled{background:var(--틀-고리);color:var(--채팅-발송-꺼짐)}
`;
const LAST = 2, two = (n) => String(n).padStart(2, "0");
const when = (at) => { const d = new Date(at), y = d.getFullYear(), h = d.getHours(); if (d.toDateString() === new Date().toDateString()) return (h < 12 ? "오전 " : "오후 ") + (h % 12 || 12) + ":" + two(d.getMinutes());
  return (y === new Date().getFullYear() ? "" : y + ".") + two(d.getMonth() + 1) + "." + two(d.getDate()) + " " + two(h) + ":" + two(d.getMinutes()); };
export const talkLook = () => style(talkCss);   /* Claude 방(talk/claude.js)이 같은 모양을 씀 */
const isAi = (x) => String(x.body || "").startsWith(MARK), nameOf = (x) => (isAi(x) ? AI : x.author || "직원");
export const btn = (act, say, cls, more) => '<button type="button" data-tk="' + act + '" class="' + (cls || "") + '"' + (more || "") + ">" + say + "</button>";
function one(x, re, done, pick, plan) {
  const B = split(isAi(x) ? x.body.slice(MARK.length) : x.body);   /* 글 + 첨부(talk/files.js) */
  const N = x.reactions || {}, mine = x.my_reactions || [];
  const chips = RX.filter((r) => N[r.kind]).map((r) => { const on = mine.includes(r.kind), say = r.kind + " " + N[r.kind] + "명" + (on ? " (나 포함 · 누르면 취소)" : ""); return btn("pick", icon(r.icon, 14, 2) + N[r.kind], "tk-rx t-" + r.tone, ' data-k="' + r.kind + '" aria-pressed="' + on + '" aria-label="' + say + '" title="' + say + '"'); }).join("");
  return '<div class="tk-c' + (re ? " re" : "") + (done ? " ok" : "") + (isAi(x) ? " ai" : x.mine ? " me" : "") + '" data-id="' + esc(x.id) + '">' + avatar(nameOf(x), true) + '<div class="tk-m"><div class="tk-h"><b>' + esc(nameOf(x)) + "</b><span>" + when(x.at) + (x.edited_at ? " · 수정됨" : "") + "</span>" + (done && !re ? '<span class="tk-ok">해결됨</span>' : "") + '</div>' + (B.text ? '<div class="tk-t">' + rich(B.text) + "</div>" : "") + filesHtml(B.files) + (plan ? planCard(plan, x.id) : "") + (chips ? '<div class="tk-x">' + chips + "</div>" : "") + '<div class="tk-a">' +
    btn("rx", icon("smile", 14), "", ' aria-haspopup="menu" aria-expanded="' + pick + '" aria-label="리액션" title="리액션"') + (pick ? '<span class="tk-pk" role="menu" aria-label="리액션 선택">' + RX.map((r) => btn("pick", icon(r.icon, 18, 2), "tk-pb t-" + r.tone + (mine.includes(r.kind) ? " on" : ""), ' role="menuitem" data-k="' + r.kind + '" aria-label="' + r.kind + '" title="' + r.kind + '"')).join("") + "</span>" : "") +
    (done ? "" : btn("reply", "답글")) + (re ? "" : btn("done", done ? "해결 취소" : "해결", done ? "" : "tk-ok")) + (x.mine && !isAi(x) ? btn("edit", "수정") : "") + (x.can_delete ? btn("drop", "삭제") : "") + "</div></div></div>";
}
export const field = (say) => '<div class="tk-in"><span></span><textarea rows="1" maxlength="2000" aria-label="' + say + '" placeholder="' + say + '" title="Enter 보내기 · Shift+Enter 줄바꿈"></textarea></div>';
export function talk(host, o) {
  style(talkCss); style(planCss); style(filesCss); const m = o.at.m, plans = new Map(); let calling = false, att = [], akey = 0, ed = null;   /* ed = 수정하는 내 글 */   /* att = 붙이려고 올린 것 [{ key, name, pic, id?, kind? }] */   /* plans = @클로드 답글의 수정 제안(부른 사람의 이 화면에만) */ let open = !!o.full, all = !!o.full, re = null, busy = false, dead = false, pick = null;   /* pick = 반응 고르는 줄이 열린 댓글 */
  host.innerHTML = '<div class="tk' + (o.full ? " full" : "") + (o.dock ? " dock" : "") + '" data-part="댓글">' + (o.full ? "" : btn("open", "", "tk-o")) + '<div class="tk-l"></div><div class="tk-w">' + (o.dock ? '<div class="tk-box"><div class="tk-pf"></div>' + field("댓글 쓰기…") + '<div class="tk-bar">' + btn("add", icon("plus", 18, 2), "tk-ib", ' aria-label="이미지 · 파일 첨부"') + '<input type="file" multiple hidden><i></i>' + btn("send", icon("up", 18, 2), "tk-go tk-up", ' aria-label="보내기"') + "</div></div>" : avatar(o.me, true) + field("댓글 달기") + btn("send", "게시", "tk-go")) + "</div></div>";
  const at = atPop(host.querySelector("textarea"), { ask: (q) => (HOOK.ask ? HOOK.ask(q) : []), url: (to) => (HOOK.url ? HOOK.url(to) : "") });
  const box = host.firstChild, tgl = box.querySelector(".tk-o"), list = box.querySelector(".tk-l"), pad = box.querySelector(".tk-w"), inp = pad.querySelector("textarea"), chip = inp.previousElementSibling, go = pad.querySelector('[data-tk="send"]'), pf = pad.querySelector(".tk-pf"), pickFile = pad.querySelector('input[type="file"]'), can = () => !busy && !att.some((x) => !x.id) && (!!inp.value.trim() || att.length > 0); let seen = -1;
  function draw() {
    if (dead) return; const R = m.rows(), ok = m.state() === "ok", n = ok ? R.length : o.count, tops = tree(R), show = all ? tops : tops.slice(-LAST), hid = R.length - show.reduce((a, q) => a + 1 + q.re.length, 0);
    if (tgl) { put(tgl, icon("talk", 18, 1.8) + (n ? "<span>" + n + "</span>" : "") + (R.length ? '<span class="tk-p">' + [...new Set(R.map(nameOf))].slice(0, 3).map((x) => avatar(x, true)).join("") + "</span>" : "")); tgl.setAttribute("aria-label", n ? "댓글 " + n : "댓글 달기"); tgl.setAttribute("aria-expanded", String(open)); }
    put(list, m.state() === "no" ? '<div class="tk-h" role="status">' + esc(m.why() || "댓글을 읽지 못했습니다") + "</div>" : (o.dock && ok && !R.length ? '<div class="tk-h" role="status">아직 대화가 없습니다 · 첫 댓글을 남겨 보세요</div>' : "") + (hid ? btn("all", "이전 댓글 " + hid + "개 더 보기", "tk-more") : "") + show.map((q) => { const done = !!q.x.resolved_at; return one(q.x, false, done, pick === q.x.id, plans.get(q.x.id)) + q.re.map((x) => one(x, true, done, pick === x.id, plans.get(x.id))).join(""); }).join("") + (calling ? '<div class="tk-h" role="status">Claude 가 자료를 읽고 답하는 중입니다…</div>' : ""));
    pad.hidden = !open; put(chip, ed ? '<span class="tk-re">내 글 수정' + btn("noed", icon("x", 12, 2), "", ' aria-label="수정 취소"') + "</span>" : re ? '<span class="tk-re">' + esc(nameOf(re)) + "에게 답글" + btn("nore", icon("x", 12, 2), "", ' aria-label="답글 취소"') + "</span>" : ""); go.disabled = !can(); if (pf) put(pf, pendHtml(att)); fill(list, HOOK.files && HOOK.files.look);
    if (o.dock && ok && seen !== R.length + (calling ? 0.5 : 0)) { seen = R.length + (calling ? 0.5 : 0); const end = list.lastElementChild; if (end) end.scrollIntoView({ block: "end", inline: "nearest" }); }   /* 글이 늘면 맨 아래(쓰는 칸)로 */
  }
  const fit = () => { inp.style.setProperty("--h", "auto"); inp.style.setProperty("--h", inp.scrollHeight + "px"); };
  const tell = (r) => { if (!r.ok && !dead) o.notice(r.why); return r.ok; };
  async function send() {
    const v = inp.value.trim(); if (!can()) return; busy = true; draw(); const X = at.out(v), body = [X.body, tokens(att)].filter(Boolean).join("\n"), was = ed, r = was ? await m.edit(was.id, body) : await m.post(body, re && (re.reply_to || re.id), X.mentions), ok = tell(r); busy = false; if (dead) return;
    if (ok) { inp.value = ""; re = null; ed = null; att = []; at.clear(); fit(); } draw();
    if (ok && !was && X.claude && r.id) { calling = true; draw(); const a = await m.claude(r.id, { where: HOOK.where ? HOOK.where() : "", branch: HOOK.branch ? HOOK.branch() : null }); calling = false; if (dead) return; if (a.ok && a.plan && a.plan.length) plans.set(a.id, { rows: a.plan, st: "", why: "" }); else tell(a); draw(); }   /* @클로드 = 내 글이 올라간 뒤 서버가 그 방에 답글을 닮 */
  }
  /* 첨부: + 단추 · 붙여넣기 → 바로 올리고(글 안의 파일과 같은 창구) 입력 칸 위에 조각으로 · 보낼 때 글 끝에 붙음 */
  async function attach(L) {
    if (!HOOK.files || !L.length) return; const room = MAX - att.length; if (L.length > room) o.notice("댓글 하나에 " + MAX + "개까지 붙일 수 있습니다");
    await Promise.all(L.slice(0, Math.max(0, room)).map(async (f) => { const x = { key: ++akey, name: f.name, pic: /^image\//.test(f.type) }; att.push(x); draw(); const r = await HOOK.files.up(f); if (dead) return;
      if (r.ok && att.includes(x)) Object.assign(x, { id: r.id, kind: r.kind, name: r.name }); else { att = att.filter((y) => y !== x); if (!r.ok) o.notice(r.why); } draw(); }));
  }
  const set = (on) => { open = on; re = null; draw(); if (on) { m.load(); inp.focus(); } };
  const ACT = {
    add: () => pickFile.click(), unfile: (x, b) => { att = att.filter((y) => y.key !== +b.dataset.k); draw(); inp.focus(); }, file: (x, b) => { if (HOOK.files) HOOK.files.open(b.dataset.f).then(tell); },
    go: (x, b) => { if (HOOK.go) HOOK.go(b.dataset.u); }, apply: (x, b) => planDo(m.call, plans.get(b.dataset.i), "apply", draw, HOOK.wrote), undo: (x, b) => planDo(m.call, plans.get(b.dataset.i), "undo", draw, HOOK.wrote), skip: (x, b) => planDo(m.call, plans.get(b.dataset.i), "skip", draw),
    open: () => set(!open), all: () => { all = true; draw(); }, send, nore: () => { re = null; draw(); inp.focus(); }, rx: (x) => { pick = pick === x.id ? null : x.id; draw(); }, pick: (x, b) => { pick = null; draw(); m.react(x.id, b.dataset.k).then(tell); }, done: (x) => m.resolve(x.id, !x.resolved_at).then(tell),
    reply: (x) => { re = x; ed = null; open = true; draw(); inp.focus(); },
    edit: (x) => { const B = split(x.body); ed = x; re = null; open = true; at.clear(); inp.value = at.load(B.text); att = B.files.map((f) => ({ key: ++akey, name: f.name, pic: f.kind === "img", id: f.id, kind: f.kind })); draw(); fit(); inp.focus(); },   /* 내 글 수정: 글과 첨부를 입력 칸으로 불러와 다시 보냄(threadEdit — 수정됨 표시가 남음) */
    noed: () => { ed = null; inp.value = ""; att = []; at.clear(); fit(); draw(); inp.focus(); },
    drop: async (x) => { const n = m.rows().filter((y) => y.reply_to === x.id).length; if (await ask({ title: "댓글 삭제", sub: (n ? "답글 " + n + "개도 같이 지워집니다 · " : "") + "되돌릴 수 없습니다", ok: "삭제" })) tell(await m.drop(x.id)); },
  };
  box.addEventListener("click", (e) => { const b = e.target.closest("[data-tk]"), c = b && b.closest("[data-id]"); if (b) ACT[b.dataset.tk](c && m.rows().find((x) => x.id === c.dataset.id), b); else { if (pick) { pick = null; draw(); } if (e.target.closest(".tk-w")) inp.focus(); } });
  inp.addEventListener("input", () => { fit(); go.disabled = !can(); });
  if (pickFile) { pickFile.addEventListener("change", () => { const L = [...pickFile.files]; pickFile.value = ""; attach(L); }); inp.addEventListener("paste", (e) => { const L = [...((e.clipboardData || {}).files || [])]; if (L.length) { e.preventDefault(); attach(L); } }); }
  box.addEventListener("keydown", (e) => {
    if (e.isComposing) return; if (e.target === inp && e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }   /* @ 목록이 열려 있으면 그쪽이 먼저 받음(talk/at.js) */
    else if (e.key === "Escape" && (ed || re || (open && !o.full))) { e.preventDefault(); e.stopPropagation(); if (ed) ACT.noed(); else if (re) ACT.nore(); else { set(false); tgl.focus(); } }
  });
  const off = m.watch(draw), eye = new IntersectionObserver((L) => { if (L.some((x) => x.isIntersecting) && (o.full || o.count)) { eye.disconnect(); m.load(); } }); eye.observe(host); draw();   /* 보이는 방만 읽음 */
  if (o.dock) { eye.disconnect(); m.load(); }   /* 채팅 칸의 방은 바로 읽음 — 패널이 밀려 나오는 동안은 화면 밖이라 "보임"을 기다리면 다 나온 뒤에야 내용이 참(대표 261230 "아이콘을 클릭해서 열거나") */
  return { editing: () => box.contains(document.activeElement) || !!inp.value.trim() || att.length > 0, destroy() { dead = true; eye.disconnect(); off(); o.at.off(); } };
}
