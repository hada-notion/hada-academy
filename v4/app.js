// 앱 — 입구(로그인 → 관 선택)를 띄우고, 들어오면 공용 틀을 그린다. 틀의 상태는 여기 한 곳, 부품은 값을 받아 그리기만 한다.
// 작동 원본: project/Full.dc.html ▼틀:코드(frSide · frFit · 메뉴 누름 · 프로필 · 학원 칸 · 채팅 여닫기) · tools/build-app.cjs(주소 ↔ 메뉴 · Alt 키 · 관 수정)
import { FACES } from "./icons/faces.js";
import { css, style, put, on } from "./core/dom.js";
import { iconBtnCss } from "./core/iconbtn.js";
import { N } from "./values/values.js";
import { BRANCH } from "./server/branch.js";
import { SRV } from "./server/server.js";
import { idsOf, plainText, say, touched } from "./server/rows.mjs";
import { viewPrefs } from "./server/view-prefs.mjs";
import { menuSpec } from "./server/menu-spec.mjs";
import { found, hallsOf, menusFor } from "./server/search.mjs";
import { online, paced } from "./server/online.mjs";
import { ahead } from "./server/ahead.mjs";
import { spots } from "./server/spots.mjs";
import { rollTo, rolled } from "./core/roll.js";
import { peerHtml } from "./icons/peer.js";
import { ROLE } from "./server/role.js";
import { frozen } from "./menus/fields.mjs";
import { LOGOS } from "./icons/logos.js";
import { startGate, logout, toGate, reBranch, switchBr, inApp, G, ACA } from "./entry/gate.js";
import { routes } from "./route.js";
import { layout, place, layoutCss, fit } from "./frame/layout.js";
import { academy, academyMenu, academyCss } from "./frame/academy.js";
import { topbar, topbarCss } from "./frame/topbar.js";
import { findBtnCss, finder } from "./frame/find.js";
import { onlineCss, onlineMenu } from "./frame/online.js";
import { profileMenu, profileCss } from "./frame/profile.js";
import { popoverCss } from "./frame/popover.js";
import { tipOn } from "./core/tip.js";
import { menuEdit } from "./menus/menu-edit.js";
import { sidebar, sidebarCss } from "./frame/sidebar.js";
import { chat, chatCss, railFit } from "./frame/chat.js";
import { widthGrip } from "./page/aside.js";
import { bottombar, bottombarCss } from "./frame/bottombar.js";
import { askCss } from "./core/ask.js";
import { MODE } from "./info/mode.mjs";
import { finishAdd } from "./view/sub-win.js";
import { BAR } from "./info/bar.mjs";
import { keysAt, watch } from "./frame/keys.mjs";
import { toast } from "./frame/toast.js";
import { setHands } from "./inputs/doc/hands.mjs";
import { docFiles } from "./server/doc-files.js";
import { josa } from "./core/josa.mjs";
import { env } from "./frame/env.js";
import { newsDays } from "./cal/news.mjs";
import { skin } from "./frame/skin.js";
import { ask } from "./core/ask.js";
import { SOON, loadingBox, stateBox, stateCss } from "./page/state.js";
import { upIcons } from "./page/frame.js";
import { viewSet } from "./view/set.js";
import { calView } from "./view/cal.js";
import { cardsView } from "./view/cards.js";
import { docView } from "./view/doc.js";
import { skinView } from "./view/skin.js";
import { soonView } from "./view/soon.js";
import { claudeRoom } from "./talk/claude.js";
import { plain as talkPlain } from "./talk/at.js";
import { HOOK } from "./talk/hooks.mjs";
import { screenOf } from "./menus/index.js";
import { rowRoom } from "./menus/server-list.js";
import { badges } from "./menus/badges.mjs";

// 만드는 동안은 주소 하나로 모든 메뉴가 보임(대표 261224). ?menus=ready = 켠 메뉴만 — 납품 때는 이것이 기본
// 메뉴 구성 = 서버가 주는 것 하나(이름 · 차례 · 탭 · 항목). 기기에 둔 마지막 구성으로 먼저 그리고, 새로 받은 것이 다르면 바꾼다(syncMenus)
const disk = { getItem: (k) => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) };
const BRANCHES = "관목록";   /* 관 자료 — 관 정보로 갈 때는 이 자료의 제 메뉴로 */
upIcons((k) => SPEC.icon(k));
/* 직책대로 메뉴를 가름: 숨김 = 메뉴가 없음 · 보기 = 값만(weak — 이 메뉴에서만 잠기고, 이어진 다른 메뉴의 탭은 그 메뉴의 단계대로) · 전송은 보고안내(수강료 쪽은 재무)가 「수정」일 때만 · 까닭을 묻고 빼는 일(결제 취소)과 그 줄의 수정은 원장만 */
const OWN = "원장만 수정하거나 취소할 수 있습니다", kept = (P) => Object.assign({}, P, { fix: null, drop: null, why: OWN });
const byRole = (g, m) => { const n = ROLE.level(g, m.key.slice(m.key.indexOf("/") + 1)); if (!n) return null; const x = Object.assign({}, m), S = Object.entries(m.subs || {}).filter(([, P]) => P && P.drop && P.drop.ask); if (!ROLE.sends(g)) x.send = null; if (n < 2 || !ROLE.sends(g)) x.notice = null; if (S.length && !ROLE.owner()) x.subs = Object.assign({}, m.subs, Object.fromEntries(S.map(([k, P]) => [k, kept(P)])));
  if (n > 1 || m.cards /* 현황판은 제 화면 구성이라 직책과 상관없음 */) return x; return !Array.isArray(m.fields) || !m.fields.length ? Object.assign(x, { weak: true }) : Object.assign(frozen(x, "보기만 할 수 있는 직책입니다"), { weak: true }); };
const SPEC = menuSpec(SRV.call, disk, new URLSearchParams(location.search).get("menus") !== "ready", { sign: ROLE.sign, shape: byRole }), M = () => (BRANCH.isAll() ? SPEC.across() : SPEC.menus()), R = routes(M);   /* 전체 관 = 여러 관을 한 번에 보는 메뉴만(대표 261223) */
const HOME0 = R.home; R.home = () => { const m = !BRANCH.list().length && SPEC.across().flatMap((g) => g.menus).find((x) => x.table === "branches"); return m ? m.key : HOME0(); };   /* 관이 하나도 없으면 첫 화면은 「관」 — 첫 관을 추가하는 자리 */

const DOCF = docFiles(SRV.call, () => idNow() || ((window.hadaMe || {}).branches || [{}])[0].id, toast); setHands(DOCF);   /* 글 안의 사진 · 파일 · 링크 카드 */
const PREFS = viewPrefs(SRV.call);   /* 보기 설정 저장 자리 — 관에 들어올 때마다 새로 읽음 */

LOGOS.watch(() => { if (S.aca) paint(); });   /* 관마다 올린 로고 — 들어올 때 · 관 전환 메뉴를 열 때 읽음 */
const NUM = badges({ call: SRV.call, menus: () => SPEC.menus(), branch: () => (BRANCH.isAll() ? "" : (((window.hadaMe || {}).branches || [])[BRANCH.cur()] || {}).id), paint: () => paint() });   /* 왼쪽 메뉴의 숫자 배지 */
let later = 0, sure = false; ["hada-srv-wrote", "hada-fresh"].forEach((n) => addEventListener(n, () => { sure = sure || n === "hada-srv-wrote"; clearTimeout(later); later = setTimeout(() => { const f = sure ? true : "soon"; sure = false; NUM.read(f); }, 600); }));   /* 저장했거나 목록이 바깥에서 달라짐 · 잇달아 오면 끝난 뒤 한 번 */

/* 지금 접속한 사람 */
const peers = () => { if (view && view.peers) view.peers(); }, SPOTS = spots(SRV.room, peers, (by) => ONLINE.list().some((p) => p.key === by && !p.me));   /* 같은 표를 보는 직원이 있는 칸 */
/* 미리 읽기 — 메뉴에 손을 올리면(잠깐 머물거나 누르는 순간) 그 메뉴가 지난번에 읽은 목록을 먼저 물어 둠 */
const AHEAD = ahead({ call: SRV.call, store: localStorage }); SRV.seen = AHEAD.note; SRV.ask = ask;
const ONLINE = online(SRV.room, () => { peers(); if (S.on && ONLINE.list().length < 2) S.on = false; paint(); }, () => peerRead());
/* 직원끼리는 바로 공유(대표 270101): 저장하면 같은 관에 알리고, 들은 쪽은 다시 읽음. 적는 중이거나 창이 가려져 있으면 끝난 뒤에 */
const inkNow = () => { const a = document.activeElement; return !!a && (a.isContentEditable || (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !a.classList.contains("idle") /* 표가 글쇠를 받으려고 둔 빈 칸 */)); }, peerRead = paced(3000, () => (document.hidden || inkNow() ? peerRead() : SRV.again()));
addEventListener("hada-srv-wrote", paced(1000, () => ONLINE.wrote()));
/* 전체 검색은 지금 관의 것만(대표 261225) — 거르기는 서버(branch), 전체 관은 모두. 연 것(가장 최근 다섯 · 어느 관에서 = at — 이 탭에서만 기억하고 로그아웃하면 지움) */
const RECENT = { KEY: "hada-v4-found", LABEL: "최근 찾은 것", FEW: 3, list() { try { return JSON.parse(sessionStorage.getItem(this.KEY)) || []; } catch (e) { return []; } }, add(x) { const k = JSON.stringify(x.to); sessionStorage.setItem(this.KEY, JSON.stringify([x].concat(this.list().filter((y) => JSON.stringify(y.to) !== k)).slice(0, 5))); }, clear() { sessionStorage.removeItem(this.KEY); } };
const FIND_O = {
  start: () => { const L = RECENT.list().filter((x) => (BRANCH.isAll() ? x.to.branch || R.see(x.to.key) : R.see(x.to.key) && (!x.to.row || x.at === idNow()))); return (L.length ? [{ label: RECENT.LABEL, rows: L }] : []).concat(menusFor("", seenGroups()).map((g) => ({ label: g.label, rows: g.rows }))); },
  async ask(q, kind, limit) {
    const r = await SRV.call(Object.assign({ op: "search", q, limit }, BRANCH.isAll() ? {} : { branch: idNow() }, kind ? { kinds: [kind] } : {})).catch(() => null), M0 = kind ? [] : menusFor(q, seenGroups()).map((g) => ({ label: g.label, rows: g.rows })); if (!r || !r.ok) return { why: say(r ? r.why : "net"), groups: M0 };
    /* 나오는 차례(대표 261230): 최근 찾은 것(글이 맞는 것 셋까지) → 찾은 자료(그 줄 → 수강 → 교재 → 수강료, 단계가 깊을수록 아래) → 메뉴 */
    const bare = (t) => String(t || "").replace(/\s+/g, "").toLowerCase(), old = kind ? [] : FIND_O.start().filter((g) => g.label === RECENT.LABEL).map((g) => ({ label: g.label, rows: g.rows.filter((x) => bare(x.t).includes(bare(q))).slice(0, RECENT.FEW) })).filter((g) => g.rows.length);
    return { groups: old.concat(found(r, { home: (view) => SPEC.homeOf(view), menuOf: (t) => SPEC.menus().flatMap((g) => g.menus).find((m) => m.table === t && (m.pages || []).length && !ROLE.hides(...m.key.split("/"))), menu: (key) => (ROLE.hides(...key.split("/")) ? null : SPEC.menus().flatMap((g) => g.menus).find((m) => m.key === key)), hall: (id) => (id && id !== idNow() ? (brOf().find((b) => b.id === id) || {}).name || "" : "") })).concat(M0) };
  },
  async go(x) {
    const to = Object.assign({}, x.to), h = BRANCH.isAll() && !to.branch && to.row && hallsOf(to.table, to.id);
    if (h) { const r = await SRV.call(h.op).catch(() => null); to.branch = (r && r.ok && r.rows[0] ? idsOf(plainText(r.rows[0].cells[h.col])) : []).find((id) => numOf(id) >= 0); }   /* 전체 관에는 개별 페이지가 없어 그 자료의 관으로 */
    if (BRANCH.isAll() && to.row && !to.branch) to.branch = brOf()[0].id;
    RECENT.add(Object.assign({}, x, { to, at: to.branch || idNow() })); S.drawer = false; jump(to);
  },
};
const FIND = finder(FIND_O);
/* 채팅 부품이 빌려 쓰는 것(talk/hooks.mjs): @ 목록의 찾기 = 전체 검색과 같은 결과 · 페이지 링크의 주소와 이동 · 지금 방과 관 · 저장 뒤 다시 읽기 */
Object.assign(HOOK, { files: DOCF, ask: (q) => FIND_O.ask(q, "", 5).then((r) => r.groups || []), url: (to) => R.url(to.key, to.row, to.tab), go: (u) => { location.hash = u; }, where: () => (S.room ? [S.room.path, S.room.name].filter(Boolean).join(" › ") : ""), branch: () => (BRANCH.isAll() ? null : idNow()), wrote: (T) => { T.forEach(touched); window.dispatchEvent(new Event("hada-fresh")); } });
watch(document, () => paint());   /* 누른 자리가 바뀌면 하단바의 키도 바뀜 */
/* 편집 단추(하단 바 한 곳): 적던 칸이 먼저 닫히며 값이 모이게 초점을 풀고 나서 */
const modeMark = () => { document.documentElement.dataset.mode = MODE.on() ? "edit" : "read"; };   /* 커서 규칙이 읽는 표시 — 고칠 수 있는 칸 · 못 고치는 칸 · 가는 칸(table/draw.js · info/rows.js) */
modeMark(); MODE.watch(() => { modeMark(); paint(); }); BAR.watch(paint);
const pathNow = () => decodeURIComponent(location.hash).split("?")[0]; let pathWas = pathNow();
window.addEventListener("hashchange", () => { const now = pathNow(); if (now !== pathWas) { pathWas = now; if (MODE.on()) MODE.cancel(); } });
/* 앱 안의 링크 · 이동경로로 다른 자료에 닿았을 때도 읽기 모드로 — 주소를 pushState 로 옮기면 hashchange 가 안 울림. 모아 둔 값이 있으면 그대로 둠(떠나기 물음 · 줄 넘기기가 맡음, 대표 261227 점검) */
const modeOff = () => { const now = pathNow(); if (now !== pathWas) { pathWas = now; if (MODE.on() && !MODE.count()) MODE.cancel(); } };   /* 다른 메뉴로 가면 읽기 모드로(모아 둔 값은 버림 — 떠나기 전 물음은 view.left 가 맡음) */
document.addEventListener("mousedown", (e) => { if (e.target.closest && e.target.closest("[data-bb]")) e.preventDefault(); });
/* 열려 있는 날짜 판의 값을 먼저 넣음 — 틀린 글이면 false(그 칸에 붙잡고 저장하지 않음) */
const shutDate = () => { const a = document.activeElement; return !(a && a.finish) || a.finish(); };
document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-bb]"); if (!b) return; if (b.dataset.bb === "save" && !shutDate()) return; const at = document.activeElement, typing = !!at && at.matches("input,textarea,select,[contenteditable]") && !at.readOnly && !at.classList.contains("idle"); if (typing) at.blur();   /* 적던 칸만 닫음 — 표의 고른 칸은 초점을 그대로 둠 */ setTimeout(() => { const k = b.dataset.bb; if (k === "edit") MODE.set(true); else if (k === "act") BAR.run(+b.dataset.n); else if (k === "cancel") MODE.cancel(); else if (!finishAdd()) MODE.save(); }, 0); });
const seenGroups = () => M().map((g) => ({ name: g.name, menus: R.subs(g) }));
const appEl = document.getElementById("app"), gateEl = document.getElementById("gate");
// 틀 상태: 지금 메뉴 key(m) · 서브 메뉴 펼침(wide, suser = 직접 폄) · 채팅 펼침(chat, cuser) · 채팅 폭 · 창 폭 · 서랍 · 열린 메뉴
/* 채팅 칸 폭 — 왼쪽 끝을 끌어 기본(틀-채팅-펼침) ~ 틀-채팅-최대(본문 쪽 절반을 넘지 않음 — 보조창과 같은 약속). 이 브라우저에 기억(대표 261229 "채팅창도 폭 당길수 있게") */
const CHAT_W = "hada-v4-chat-w", chatFit = (w) => Math.max(N["틀-채팅-펼침"], Math.min(N["틀-채팅-최대"], Math.round(w) || 0)), chatW0 = () => { try { return chatFit(Number(localStorage.getItem(CHAT_W))); } catch (e) { return N["틀-채팅-펼침"]; } };
const S = { m: "", miss: "", row: null, tab: "", wide: true, suser: false, chat: false, cuser: false, rooms: { st: "", why: "", rows: [] }, ctab: 1, cw: chatW0(), vw: window.innerWidth, drawer: false, aca: false, prof: false, on: false, hist: {} };
function vwTag() { const w = window.innerWidth; document.documentElement.dataset.vw = w <= N["폭-폰-끝"] ? "phone" : w <= N["폭-태블릿-끝"] ? "tablet" : "pc"; }
function who() { const m = window.hadaMe || {}, n = G.name || "사용자", rl = ROLE.title(), cur = BRANCH.cur(), b = BRANCH.list().find((x) => x.i === cur);
  return { aca: ACA.name(), name: n, init: n.slice(0, 1), img: FACES.of([].concat(m.staff || [])[0]) || m.avatar || "", mail: G.user || "", role: rl, tone: rl === "강사" ? ["초록-2", "초록-6"] : ["강조-연함", "강조-진함"], where: cur === -1 ? "전체 관" : b ? b.name : "", open: S.prof }; }
function paint() {
  if (!inApp()) return;
  const f = fit(S), wide = S.wide && !f.side, chatOn = S.chat && !f.chat, G0 = R.group(S.m), now = SPEC.at(S.m) || { name: "", icon: "" }, g = G0 ? G0.name : "", me = who(), sideLabel = f.nar ? "메뉴 열기" : wide ? "사이드 메뉴 접기" : "사이드 메뉴 펴기";
  place(appEl, { side: wide, chat: chatOn, nar: f.nar, drawer: S.drawer, chatW: chatOn ? S.cw : N["틀-채팅-접힘"], parts: {
    academy: academy({ aca: ACA.name(), logo: ACA.logo(), none: ACA.none(), name: me.where, open: S.aca }),
    topbar: topbar({ sideOn: f.nar ? S.drawer : wide, sideLabel, prof: me, bell: BELL > 99 ? "99+" : BELL ? String(BELL) : "", on: { list: ONLINE.list(), open: S.on }, hist: S.hist }),
    sidebar: sidebar({ head: g, base: false, prog: null, edit: !BRANCH.isAll() && ROLE.level("설정", "") > 1 /* 메뉴 편집(대표 261230) — 관 하나의 메뉴만 · 설정을 수정하는 직책만 */,
      rail: M().map((x, i) => ({ i, label: x.name, icon: x.icon, cur: x === G0, dot: x.menus.some((m) => NUM.num(m.key)) })),
      subs: R.subs(G0).map((x, j) => ({ j, label: x.name, icon: x.icon, cur: x.key === S.m, grp: "", num: NUM.num(x.key) ? (NUM.num(x.key) > 99 ? "99+" : String(NUM.num(x.key))) : "", markIcon: "", mark: "", tip: NUM.num(x.key) ? "챙길 것 " + NUM.num(x.key) + "건" : "" })) }),
    chat: chat(Object.assign({ rail: railRows().map(roomLine), railMore: railRest() }, S.room ? { open: chatOn || (f.nar && S.chat), nar: f.nar, name: S.room.name, path: S.room.path, icon: S.room.icon || now.icon, room: S.room.key } : { open: chatOn || (f.nar && S.chat), nar: f.nar, list: { st: S.rooms.st, why: S.rooms.why, tab: S.ctab, pin: { icon: CLAUDE.icon, name: CLAUDE.name, body: CLAUDE.path }, tabs: CTABS.map((x) => x[0]), none: CTABS[S.ctab].slice(1), rows: roomsShown().map(roomLine) } })),
    bottombar: bottombar(keysAt(document), { on: MODE.on(), n: MODE.count(), busy: BAR.saving(), acts: BAR.list().map((x) => x.label), post: !!BAR.post() || !!now.weak }),
    over: (S.aca ? academyMenu({ aca: ACA.name(), logo: ACA.logo(), none: ACA.none(), admin: !!(window.hadaMe || {}).admin, total: BRANCH.total(), list: BRANCH.list().map((b) => Object.assign(b, { logo: LOGOS.of(((window.hadaMe || {}).branches || [])[b.i].id) })), cur: BRANCH.cur(), all: BRANCH.isAll(), noInfo: !R.see(SPEC.homeOf(BRANCHES)) }) : "") + (S.prof ? profileMenu(me) : "") + (S.on ? onlineMenu(ONLINE.list()) : ""),
  } });
  railFit(appEl);
  roomPut();
}
/* 채팅 칸에 열어 둔 줄의 방 — 자리가 새로 그려졌을 때만 다시 놓음(같은 글이면 그대로 둠) */
let roomAt = null, roomEl = null;
function roomPut() {
  const el = S.room ? appEl.querySelector(".ch-open:not(.mv-out) .ch-room") : null; if (el === roomEl) return;   /* 접을 때 미끄러져 나가는 사본(.mv-out)의 방 자리는 잡지 않음 — 잡으면 사본에 방을 새로 올려 나가는 동안 내용이 비었다가 다시 참(대표 261230 "채팅방 안에 들어가 있을때 닫을때") */
  if (roomAt) roomAt.destroy(); roomAt = null; roomEl = el;
  if (el) roomAt = S.room.mount(el, { me: who().name, notice: toast });
}
const chatRoom = (room) => { S.room = room; if (!room.menu) room.menu = S.m;   /* 줄의 말풍선으로 연 방 = 지금 메뉴의 줄 — 방 머리의 이름을 누르면 그 줄로(chatgo) */ S.chat = true; S.cuser = true; paint(); setTimeout(bellRead, 2000);   /* 방을 열면 읽음 — 종의 숫자를 다시 셈 */ };
/* 채팅 목록(대표 261229): 글이 달린 줄의 방을 최근 순으로. 서버가 방마다 그 줄의 이름 · 집 메뉴를 붙여 줌 — 이름이 없으면(못 읽는 줄) 메뉴 이름으로. 화면 방(줄이 아닌 방)은 여는 자리가 아직 없어 뺌 */
const two = (n) => String(n).padStart(2, "0"), whenOf = (at) => { const d = new Date(at), n = new Date(); return isNaN(d) ? "" : d.toDateString() === n.toDateString() ? two(d.getHours()) + ":" + two(d.getMinutes()) : two(d.getMonth() + 1) + "." + two(d.getDate()); };
const roomLine = (r) => { const m = (r.menu && SPEC.at(r.menu)) || {}, G1 = r.menu && R.group(r.menu); return { icon: m.icon || "chat", name: r.title || m.name || "대화", path: [G1 && G1.name, m.name].filter(Boolean).join(" › "), type: m.name || "", body: talkPlain(r.last_body).replace(/<[^>]*>/g, " ").trim(), when: whenOf(r.last_at), unread: r.unread > 99 ? "99+" : r.unread ? String(r.unread) : "", un: +r.unread || 0 }; };
/* 목록 탭(원본 채팅 틀): 이 화면 = 지금 메뉴의 줄에 달린 대화 · 전체 · 내 멘션 = 나를 부른 글이 있는 방 */
const CTABS = [["이 화면", "이 화면의 대화가 없습니다", "줄을 열고 말풍선을 누르면 그 줄의 대화가 시작됩니다."], ["전체", "아직 대화가 없습니다", "학생 · 수업 · 일정 항목에서 댓글을 남기면 여기에 모입니다."], ["내 멘션", "나를 부른 글이 없습니다", ""], ["안 읽음", "안 읽은 대화가 없습니다", "새 글이 오면 여기에 모입니다."]];   /* 안 읽음 = 알림 모음(상단 바의 종이 여는 탭 — 대표 261230) */
/* 접힌 채팅 바에 쌓이는 방(대표 261230): 안 읽은 방 먼저 · 그다음 최근 순 · RAIL_MAX 개 — 누르면 그 방 */
const RAIL_MAX = 8, railAll = () => S.rooms.rows.filter((r) => r.unread > 0).concat(S.rooms.rows.filter((r) => !(r.unread > 0))), railRows = () => railAll().slice(0, RAIL_MAX);
const railRest = () => { const L = railAll().slice(RAIL_MAX); return { n: L.length, un: L.reduce((a, r) => a + (+r.unread || 0), 0) }; };   /* 여덟 개 밖의 방 — 접힌 바 맨 아래 「+N」 알약으로(대표 261230) */
const roomsShown = () => S.rooms.rows.filter((r) => S.ctab === 0 ? r.menu === S.m : S.ctab === 2 ? r.mentioned : S.ctab === 3 ? r.unread > 0 : true);
let roomsSeq = 0, BELL = 0;
/* Claude 방(대표 261230): 채팅 목록 맨 위 — 지금 관의 자료를 읽어 답함(읽기만). 키가 없으면 서버가 알려 준 곳(설정 › 연동)으로 */
const CLAUDE = claudeRoom(SRV.call, { branch: () => (BRANCH.isAll() ? null : idNow()), where: () => who().where || "", open: (g) => { const m = g && g.menu && (M().find((x) => x.name === g.menu[0]) || { menus: [] }).menus.find((x) => x.name === g.menu[1]); if (m) go(m.key); else toast("설정 › 연동에서 키를 넣어 주세요"); }, wrote: (T) => { T.forEach(touched); window.dispatchEvent(new Event("hada-fresh")); } });
setInterval(() => { if (!document.hidden && !appEl.hidden) bellRead(); }, 60000);
/* 쉬다가 다시 움직이면 누르기 전에 서버를 깨움: 창구는 켜진 지 75초면 내려가 첫 답이 늦음 — 마우스 · 자판이 STILL 넘게 쉬었을 때만, GAP 에 한 번 */
{ const STILL = 8000, GAP = 15000; let seen = Date.now(), asked = 0;
  const stir = () => { const now = Date.now(), still = now - seen; seen = now; if (still < STILL || now - asked < GAP || document.hidden || appEl.hidden || !SRV.wake) return; asked = now; SRV.wake(); };
  ["pointermove", "pointerdown", "keydown", "focus"].forEach((k) => window.addEventListener(k, stir, { capture: true, passive: true })); }
/* 상단 바 종의 숫자 = 안 읽은 글 수(서버 threadList unread). 처음 · 1분마다(보고 있을 때만) · 목록을 읽을 때 · 방을 연 뒤에 다시 셈 */
const bellSet = (n) => { if (n !== BELL) { BELL = n; paint(); } };
const bellRead = () => Promise.resolve(SRV.call({ op: "threadList", scope: "all" })).then((r) => { if (!r || !r.ok) return; const rows = (r.rooms || []).filter((x) => x.id), same = JSON.stringify(rows) === JSON.stringify(S.rooms.rows); if (!same) S.rooms = { st: "ok", why: "", rows }; BELL = rows.reduce((a, x) => a + (x.unread || 0), 0); if (!same) paint(); }, () => {});   /* 종의 숫자와 접힌 바에 쌓이는 방을 같이 읽음 */
function chatList() { S.room = null; S.chat = true; S.cuser = true; const n = ++roomsSeq; if (S.rooms.st !== "ok") S.rooms = { st: "", why: "", rows: [] }; paint();
  Promise.resolve(SRV.call({ op: "threadList", scope: "all" })).then((r) => r || { ok: false }, () => ({ ok: false })).then((r) => { if (n !== roomsSeq) return; if (r.ok) bellSet((r.rooms || []).reduce((a, x) => a + (x.unread || 0), 0)); S.rooms = r.ok ? { st: "ok", why: "", rows: (r.rooms || []).filter((x) => x.id) } : { st: "no", why: r.why || "인터넷 연결을 확인해 주세요", rows: [] }; paint(); }); }
// 본문 자리의 화면: 메뉴가 바뀌면(또는 다시 들어오면) 새로 놓고, 같은 메뉴 안에서는 자리(줄 · 탭)만 알린다
let view = null, viewKey = "";
/* 틀이 여는 창(학원 정보 · 관 추가) = 지금 화면의 보조창에(대표 261227 "넷 다 옮겨줘") — 보조창이 없는 화면(홈 등)에서만 가운데 창 */
const inPane = (H, open) => { if (!(view && view.pane && view.pane(H, open))) open({}); };
const hist = (h) => { if (!h.undo !== !S.hist.undo || !h.redo !== !S.hist.redo) { S.hist = h; paint(); } };   /* 상단 바의 되돌리기 · 다시 실행 단추 */
/* 화면을 떠나기 전: 저장 안 된 줄 · 칸이 있을 때만 한 번 되물음 → Promise(떠나도 됨) */
const leave = () => { const n = view ? view.left() : 0; return n ? ask({ title: "저장 안 된 것이 " + n + "개 있습니다", sub: "이 화면을 떠나면 사라집니다", ok: "떠나기" }) : Promise.resolve(true); };
/* 주소를 옮김(화면 안의 링크 · 전체 검색). 자리(loc)의 꼴 = view/set.js env.go */
/* 떠나기 전에 보던 자리를 지금 주소에 적음 — 뒤로 · 앞으로 돌아오면 고른 줄 · 보조창 · 굴린 높이까지 그대로(대표 261225) */
const mark = () => { if (view && viewKey) history.replaceState(Object.assign({}, history.state, { spot: view.spot ? view.spot() : null, roll: rolled(appEl.querySelector(".fr-body")) }, view.keep && view.keep()), ""); };
/* 한 단계 뒤로 = 보조창에서 들어가 있으면 그 안에서 먼저, 아니면 앞 주소 */
const goBack = () => { if (view && view.step && !view.editing() && view.step()) return; mark(); history.back(); };
function jump(loc, swap) {
  const u = R.url(loc.key || S.m, loc.row, loc.tab), day = loc.day || (swap && loc.row ? (history.state || {}).day : null), to = { open: loc.open, day, only: loc.only, five: loc.five, spot: loc.spot }, br = loc.branch ? numOf(loc.branch) : BRANCH.cur();
  if (swap) { history.replaceState(to, "", u); return fromHash(); } if (location.hash === u && br === BRANCH.cur()) return;
  mark(); history.pushState(Object.assign(to, { br: loc.branch || idNow() }), "", u); moved();   /* 뒤로 돌아오면 보던 줄 그대로 */
}
/* 고친 것이 있는 화면은 떠날 때 없애지 않고 떼어 둠(가장 최근 셋) — 다른 메뉴에 다녀와도 Ctrl+Z 로 되돌림(대표 261225). 관을 바꾸거나 구성이 달라지면 모두 비움 */
const SHELF = new Map(), KEEP_MAX = 3; let VIEW = null, pressed = "";   /* pressed = 메뉴를 눌러 온 것(처음 모습부터) */
function shelve(k) { VIEW.el.remove(); SHELF.set(k, VIEW); if (SHELF.size > KEEP_MAX) { const [old, x] = SHELF.entries().next().value; SHELF.delete(old); x.v.destroy(); } }
function dropAll() { SHELF.forEach((x) => x.v.destroy()); SHELF.clear(); }
function screen(fresh) {
  const key = S.m, body = appEl.querySelector(".fr-body");
  if (!key) { dropAll(); if (view) view.destroy(); view = null; viewKey = ""; hist({}); body.innerHTML = '<div class="app-wait" role="status">' + (S.miss ? stateBox({ icon: "info", title: "메뉴를 읽지 못했습니다", sub: S.miss, act: { do: "menus", label: "다시 읽기" } }) : loadingBox()) + "</div>"; return; }
  const spec = screenOf(SPEC.at(key), R.group(key).name, SPEC);
  if (picked === key && key !== viewKey && spec && spec.span && spec.span.unit === "day") spec.span.go(0); picked = "";
  const clicked = pressed; pressed = ""; if (fresh) dropAll();
  if (fresh || key !== viewKey) {
    if (view) { if (!fresh && VIEW && VIEW.v === view && (VIEW.h.undo || VIEW.h.redo)) shelve(viewKey); else view.destroy(); } viewKey = key; hist({}); body.innerHTML = ""; VIEW = SHELF.get(key) || null; SHELF.delete(key);
    if (VIEW) { body.appendChild(VIEW.el); view = VIEW.v; hist(VIEW.h); if (clicked === key && view.rest) view.rest(); BAR.again(); window.dispatchEvent(new Event("hada-fresh")); }
    else { const s = VIEW = { el: document.createElement("div"), h: {}, v: null }; s.el.className = "fr-view"; body.appendChild(s.el);
    view = s.v = !spec ? soonView(s.el, SPEC.at(key), R.group(key).name) : (spec.cal ? calView : spec.cards ? cardsView : spec.doc ? docView : spec.skin ? skinView : viewSet)(s.el, spec, { hist: (h) => { s.h = h; if (VIEW === s) hist(h); }, sign: () => ({ place: who().where, name: who().name }), peer: (row, col) => peerHtml(SPOTS.of(row, col)), notice: toast, chat: chatRoom, prefs: PREFS, go: jump }); } }
  const to = history.state || {}; if (view) view.show({ row: S.row, tab: S.tab, open: to.open, day: to.day, spot: to.spot, only: to.only, five: to.five }); rollTo(body, to.roll); if (to.open || to.spot || to.roll) history.replaceState({ day: S.row || to.five ? to.day : null, only: to.only, five: to.five, br: to.br }, ""); paint();   /* 펼 줄 · 고를 줄은 한 번만. 날짜는 새로 고침해도 그 줄을 찾게 남김 */
}
/* 주소마다 그때의 관(id · 전체 관 "all")을 적어 둠 — 뒤로 가서 다른 관의 자리에 닿으면 그 관으로 바꿈. 안 적힌 주소 = 지금 관(전체 관의 메뉴면 전체 관) */
const brOf = () => window.hadaMe.branches, idNow = () => (BRANCH.isAll() ? "all" : (brOf()[BRANCH.cur()] || {}).id), numOf = (id) => (id === "all" ? -1 : brOf().findIndex((b) => b.id === id));
function brWant() {
  const key = SPEC.across().flatMap((g) => g.menus).map((m) => m.key).find((k) => location.hash.startsWith(R.url(k))), n = key ? -1 : numOf((history.state || {}).br || idNow());
  return (n < 0 && brOf().length < 2) || (n < 0 && !key && !BRANCH.isAll()) ? BRANCH.cur() : n;
}
// 주소 → 지금 메뉴. 잘못된 주소 · 못 보는 칸이면 첫 화면(첫 메뉴의 첫 칸). 받은 구성이 아직 없으면 기다리는 자리
function fromHash(fresh) { let to = R.of(location.hash); if (!to || !R.see(to.key)) { to = { key: R.home() }; if (to.key) history.replaceState(null, "", R.url(to.key)); } S.m = to.key; S.row = to.row || null; S.tab = to.tab || ""; AHEAD.enter(S.m, BRANCH.isAll(), BRANCH.isAll() ? "" : idNow()); ONLINE.look({ menu: S.m, where: (SPEC.at(S.m) || {}).name || "" }); SPOTS.enter(!BRANCH.isAll() && (SPEC.at(S.m) || {}).table && idNow() ? "presence:" + idNow() + ":" + SPEC.at(S.m).table : "", who().name); paint(); screen(fresh); NUM.read(); if (S.m) history.replaceState(Object.assign({}, history.state, { br: idNow() }), ""); }
/* 새로 받은 구성으로 바꿈: 지금 화면의 메뉴가 달라졌으면 그 화면도 새로 놓음. 적는 중 · 저장 안 된 것이 있으면 다음에 메뉴를 옮길 때 */
function swapMenus() { if (view && (view.left() || view.editing())) return; const D = SPEC.take(); D.forEach((k) => { const x = SHELF.get(k); if (x) { SHELF.delete(k); x.v.destroy(); } }); if (D.length) fromHash(D.includes(S.m)); }
function syncMenus() { S.miss = ""; SPEC.read().then((r) => { if (!inApp()) return; if (r.fresh) return swapMenus(); if (S.m) return; if (!r.ok) S.miss = say(r.why); else if (!R.home()) S.miss = "볼 수 있는 메뉴가 없습니다"; fromHash(true); }); }
let picked = "";   /* 메뉴를 눌러 온 것 — 하루씩 보는 메뉴(출결)는 오늘부터. 뒤로 · 링크는 보던 날 그대로 */
function go(key, stay) { picked = key; if (!stay) S.drawer = false; S.aca = S.prof = S.on = false; const u = R.url(key); if (location.hash === u) fromHash(); else { pressed = key; mark(); location.hash = u; } }
const sideTog = () => { const f = fit(S); if (f.nar) { S.drawer = !S.drawer; return paint(); } const wide = S.wide && !f.side; S.wide = !wide; S.suser = S.wide; paint(); };
const chatTog = () => { const f = fit(S), onNow = f.nar ? S.chat : S.chat && !f.chat; if (!onNow && !S.room) return chatList();   /* 열어 둔 방이 없으면 목록부터 */ S.chat = !onNow; S.cuser = S.chat; paint(); };

style(css`.app-wait{padding:var(--간격-틀)}`); style(askCss);   /* 하단 바의 「완료 · 저장」이 이 단추 — 묻는 창을 한 번 띄우기 전에는 모양 없이 회색이던 것(270103) */
  style(stateCss); style(iconBtnCss); style(layoutCss); style(popoverCss); style(academyCss); style(topbarCss); style(findBtnCss); style(onlineCss); style(profileCss); style(sidebarCss); style(chatCss); style(bottombarCss);
env.start(); vwTag(); skin.start(); put(appEl, layout());
on(appEl, "click", "data-act", {
  side: sideTog, chat: chatTog, menuedit: () => menuEdit(appEl, { all: SPEC.all, call: (op) => SRV.call(op), notice: (t) => toast(t), done: syncMenus }), chatlist: chatList, chatclaude: () => chatRoom(CLAUDE), bell: () => { S.ctab = 3; S.aca = S.prof = S.on = false; chatList(); }, chattab: (t) => { S.ctab = +t.dataset.i; const here = S.ctab === 0 && [...appEl.querySelectorAll('[data-pg="asidetalk"],[data-pg="talk"]')].find((e) => e.offsetWidth);   /* 이 화면 = 지금 연 줄(보조창 먼저 · 없으면 개별 페이지)의 댓글 방을 바로(대표 261230) — 연 줄이 없으면 이 메뉴의 방 목록 */ if (here) return here.click(); paint(); }, chatroom: (t) => { const r = (t.dataset.rail ? railRows() : roomsShown())[+t.dataset.i], L = r && roomLine(r); if (r) chatRoom(Object.assign(rowRoom(r.table, r.id), { name: L.name, path: L.path, icon: L.icon, menu: r.menu })); },
  /* 방 머리의 이름(대표 261230 "이 링크 제대로 작동 안 해"): 그 방의 줄을 엶 — 개별 페이지가 있는 메뉴는 페이지로, 없으면 그 메뉴에서 보조창으로 */
  chatgo: () => { const r = S.room, m = r && r !== CLAUDE && r.menu && SPEC.at(r.menu), row = m && "srv:" + String(r.key).split("|")[1]; if (m) jump((m.pages || []).length ? { key: r.menu, row } : { key: r.menu, open: row }); }, drawerx: () => { S.drawer = false; paint(); },
  undo: () => { if (S.hist.undo) view.back("was"); }, redo: () => { if (S.hist.redo) view.back("now"); },
  back: goBack, fwd: () => { mark(); history.forward(); },
  rail: (t) => { const i = +t.dataset.i, f = fit(S); if (!S.wide || f.side) { S.wide = true; S.suser = true; } go(R.first(M()[i]), f.nar); },   /* 휴대폰 서랍은 열린 채 — PC처럼 하위 메뉴가 이어서 보임 */
  sub: (t) => go(R.subs(R.group(S.m))[+t.dataset.j].key),
  aca: () => { S.aca = !S.aca; if (S.aca) LOGOS.load(SRV.call); S.prof = S.on = false; paint(); }, acax: () => { S.aca = false; paint(); },
  addbr: () => { const L = SPEC.across().flatMap((g) => g.menus).filter((m) => m.make).map((m) => screenOf(m, "", SPEC)).find((x) => x && x.adder); S.aca = false; paint(); if (L) inPane({ title: L.adder.name || L.noun + " 추가" }, (b) => L.adder.open(Object.assign({ home: document.body, at: appEl.querySelector('[data-act="aca"]'), notice: toast, done: () => toast(L.noun + "을 추가했습니다") }, b))); },
  brinfo: () => go(SPEC.homeOf(BRANCHES)),
  /* 외관 사진 = 관 정보의 「사진」 묶음으로(화면이 그려지면 그 묶음까지 내려감) · 관 순서 · 숨김 = 전체 관의 「관」 메뉴(순서대로 놓인 표 — 줄을 누르면 보조창에서 순서 · 숨김을 고침) */
  brphoto: () => { go(SPEC.homeOf(BRANCHES)); let n = 0; const seek = () => { const h = [...appEl.querySelectorAll('[data-part="페이지 본문"] .if-h')].find((x) => x.textContent.trim() === "사진"); if (h) h.scrollIntoView({ block: "start" }); else if (++n < 30) setTimeout(seek, 150); }; setTimeout(seek, 150); },
  brgate: () => { S.aca = false; S.drawer = false; leave().then((ok) => { if (ok) toGate(); else paint(); }); },
  brorder: () => { S.aca = false; S.drawer = false; leave().then((ok) => { if (!ok) return paint(); BRANCH.set(-1); const m = SPEC.across().flatMap((g) => g.menus).find((x) => x.table === "branches"); if (m) go(m.key); else paint(); }); },
  acainfo: () => { S.aca = false; paint(); inPane({ title: "학원 정보", sub: "모든 관에 똑같이 보입니다" }, (b) => ACA.open(Object.assign({ home: document.body, at: appEl.querySelector('[data-act="aca"]'), notice: toast }, b))); },
  br: (t) => { S.aca = false; S.drawer = false; leave().then((ok) => { if (ok) { S.stay = S.m; switchBr(+t.dataset.v); } else paint(); }); },   /* 관을 옮겨도 보던 메뉴 그대로(대표 261229) — 그 관에 없는 메뉴면 첫 화면 */
  find: () => { S.aca = S.prof = S.on = false; paint(); FIND.open(); }, online: () => { S.on = !S.on; S.aca = S.prof = false; paint(); }, onlinex: () => { S.on = false; paint(); },
  prof: () => { S.prof = !S.prof; S.aca = S.on = false; paint(); }, profx: () => { S.prof = false; paint(); },
  logout: () => { S.prof = false; leave().then((ok) => { if (ok) logout(); else paint(); }); },
});
/* 아직 없는 기능의 단추: 조용히 있지 않고 준비 중이라고 알림(처음 쓰는 눈 검수 261224) */
{ const DWELL = 120, toOf = (t) => (t.dataset.act === "rail" ? R.first(M()[+t.dataset.i]) : (R.subs(R.group(S.m))[+t.dataset.j] || {}).key), warm = (t) => AHEAD.warm(toOf(t), BRANCH.isAll() ? "" : idNow(), BRANCH.isAll()); let wait = 0, last = null;
  const hit = (e) => e.target.closest && e.target.closest('[data-act="rail"],[data-act="sub"]');
  appEl.addEventListener("pointerover", (e) => { const t = hit(e); if (t === last) return; last = t; clearTimeout(wait); if (t) wait = setTimeout(() => warm(t), DWELL); });   /* 지나가기만 하면 읽지 않음 */
  appEl.addEventListener("pointerdown", (e) => { const t = hit(e); if (t) { clearTimeout(wait); warm(t); } });
  appEl.addEventListener("focusin", (e) => { const t = hit(e); if (t) warm(t); }); }
/* 채팅 칸 폭 끌기: 끄는 동안에는 틀의 폭 값만 바꾸고(칸을 다시 그리면 잡은 손잡이가 사라짐) 놓을 때 기억 */
tipOn(appEl);
widthGrip(appEl.querySelector('[data-slot="chat"]'), { wide: (w) => { const half = (Math.min(S.vw, N["틀-최대폭"]) - N[S.wide ? "틀-사이드-펼침" : "틀-사이드-접힘"]) / 2; S.cw = Math.max(N["틀-채팅-펼침"], Math.min(chatFit(w), Math.round(half))); S.cuser = true; appEl.firstElementChild.style.setProperty("--chat-w", S.cw + "px"); }, keep: (w) => { try { if (w) localStorage.setItem(CHAT_W, chatFit(w)); else localStorage.removeItem(CHAT_W); } catch (e) { /* 기억만 못 함 */ } } });
appEl.addEventListener("click", (e) => { const b = e.target.closest("[data-wait]"); if (b) toast(b.dataset.wait + josa(b.dataset.wait, "은", "는") + " " + SOON + "입니다"); });
appEl.addEventListener("click", (e) => { if (e.target.closest("[data-up]")) go(R.first(R.group(S.m))); });   /* 이동경로의 큰 메뉴(대표 261224) */
on(appEl, "click", "data-pg", { menus: () => { syncMenus(); fromHash(true); } });
/* 주소가 바뀜(누른 링크 · 뒤로 · 앞으로) */
function moved() {
  if (!inApp()) return; const br = brWant(); if (br !== BRANCH.cur()) return void leave().then((ok) => { if (ok) switchBr(br, true); else history.pushState(null, "", R.url(S.m, S.row, S.tab)); });
  const to = R.of(location.hash), was = R.url(S.m, S.row, S.tab), move = () => { if (S.m && SPEC.take().length) fromHash(true); else fromHash(); modeOff(); }; if (to && to.key === viewKey) { fromHash(); return modeOff(); } if (!view || !view.left()) return move();
  leave().then((ok) => { if (ok) move(); else history.pushState(null, "", was); });
}
window.addEventListener("hashchange", moved);
["focusin", "focusout", "click", "keyup"].forEach((k) => window.addEventListener(k, () => setTimeout(() => SPOTS.at(view && view.here ? view.here() : null))));   /* 내 칸을 알림 — 같은 칸이면 아무 일 없음 */
window.addEventListener("resize", () => { vwTag(); S.vw = window.innerWidth; if (S.vw > N["폭-폰-끝"]) S.drawer = false; paint(); });
FACES.watch(() => { if (inApp()) paint(); });   /* 직원 사진을 읽음 = 오른쪽 위 내 얼굴도 */
window.addEventListener("hada-branch", paint);
/* 관을 추가함: 관 목록을 다시 읽고 그 관의 관 정보로(나머지를 이어서 채움 — 대표 261223) */
const brInfo = (id) => { const n = numOf(id); if (n < 0) return; history.pushState({ br: id }, "", R.url(SPEC.homeOf(BRANCHES))); switchBr(n, true); };
window.addEventListener("hada-branches", (e) => reBranch().then(() => { if (e.detail) brInfo(e.detail); })); window.addEventListener("hada-role", () => { if (view && inApp()) fromHash(); });   /* 아직 놓은 화면이 없으면 들어오면서 그림(onEnter) */
// Ctrl+K 전체 검색 · Ctrl+S 보기 설정 저장 · Alt+[ 사이드 메뉴 · Alt+\ 채팅 · Esc = 열린 메뉴 · 서랍 닫기
window.addEventListener("keydown", (e) => { if (!inApp()) return;
  if (e.key === "Escape" && (S.aca || S.prof || S.on || S.drawer)) { e.preventDefault(); S.aca = S.prof = S.on = false; S.drawer = false; return paint(); }
  if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && !e.isComposing && !e.defaultPrevented && e.code === "KeyK") { e.preventDefault(); if (FIND.on()) return FIND.close(); return appEl.querySelector('[data-act="find"]').click(); }   /* 글 편집기의 Ctrl+K(링크)는 편집기가 먼저 받음 */
  if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.code === "KeyS") { e.preventDefault(); if (e.repeat || !shutDate()) return; if (MODE.on()) { if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); setTimeout(() => MODE.save(), 0); } else if (view && view.save) view.save(); return; }   /* 편집 모드 = 모아 둔 값 저장(하단 바의 저장 · 완료와 같음, 대표 261227) */
  if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && !e.isComposing && e.code === "KeyE") { e.preventDefault(); if (!e.repeat) { const c = MODE.on() && document.querySelector('[data-bb="cancel"]'); if (c) c.click(); else if (!MODE.on() && document.querySelector('[data-bb="edit"]')) MODE.set(true); else if (!MODE.on() && BAR.post()) BAR.post().fix(); } return; }   /* Ctrl+E = 편집 켜기 · 편집 중에 다시 누르면 [취소]와 같은 길(대표 261227 "다시 Ctrl E로 취소로 빠져나올수 있게") */   /* 브라우저의 저장 창 대신 — 저장 안 한 보기 설정이 있으면 [저장](대표 261224) */
  if (!e.altKey || e.ctrlKey || e.metaKey || e.isComposing || e.defaultPrevented) return;
  if (!e.shiftKey && e.key === "ArrowLeft") { e.preventDefault(); return goBack(); }   /* 브라우저의 뒤로 대신 — 상단 ← 와 같게 */
  const fn = e.code === "BracketLeft" ? sideTog : (e.code === "Backslash" || e.code === "IntlBackslash") ? chatTog : null;
  if (fn) { e.preventDefault(); fn(); } });
startGate(gateEl, {
  onShow: (app) => { appEl.hidden = !app; if (!app) { ONLINE.enter([]); SPOTS.enter(""); FIND.close(); if (!G.user) RECENT.clear(); } },
  // 관을 고르면(fresh) 늘 첫 화면, 같은 탭 새로고침이면 주소 그대로
  onEnter: (v, fresh) => { if (!fresh && brWant() !== v) return switchBr(brWant(), true); bellRead(); PREFS.enter(v < 0 ? "all" : (window.hadaMe.branches[v] || {}).id);   /* 전체 관도 자기 자리(all) */ if (fresh) { const stay = S.stay && R.see(S.stay) ? S.stay : R.home(); S.stay = ""; history.replaceState(null, "", stay ? R.url(stay) : "#"); S.aca = false; S.prof = false; S.drawer = false; } S.miss = ""; ONLINE.enter(v < 0 ? brOf().map((b) => b.id) : brOf()[v] ? [brOf()[v].id] : [], { name: who().name, role: (window.hadaMe || {}).role || "" }); fromHash(true); syncMenus(); FACES.load(SRV.call); LOGOS.load(SRV.call); skin.read(SRV.call); Promise.all([env.read(SRV.call), fresh && newsDays()]).then(([r, days]) => { if ((r.moved || days) && view && !view.left() && !view.editing()) fromHash(true); }); },
});
