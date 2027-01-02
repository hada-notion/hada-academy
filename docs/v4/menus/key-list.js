// 설정 › 연동 — 바깥 서비스의 키를 넣고 · 시험하고 · 지우는 명세(server-list.js 와 같은 꼴). 줄 하나 = 서비스 하나(서버가 정함), 보조창 = 키 넣는 칸과 받는 법.
//   keyList(m 메뉴 구성, { call 창구, auth 로그인 서버 }) → 명세. 줄 열쇠 = 'key:종류'
//   키 값은 화면 어디에도 남기지 않는다 — 가린 칸에 적고, 저장을 누르면 바로 비운다. 서버도 끝 네 글자만 돌려준다
//   관마다 한 줄 더 = 키오스크(등 · 하원 체크 화면): 켜고 끄기 · 주소 복사 · 열기 · 열쇠 새로 내기(옛 주소는 닫힘). 줄 열쇠 = 'kiosk:관 id' — 주소의 열쇠는 표에 보이지 않고 보조창에서만 다룬다
//   맨 끝 한 줄 = Claude 앱(커넥터): 원장이 자기 Claude 계정을 잇는 주소와 차례 · 연결 끊기. 줄 열쇠 = 'claude:app' — 키가 없고, 허락은 entry/consent.js 가 물음
// 약속 원본: 서버 저장소 docs/화면-창구-연결.md 5-26(연동 키) · kioskGet · kioskSet
import { ask, askCss } from "../core/ask.js?v=4a5f2ed3";
import { css, esc, on, style } from "../core/dom.js?v=4a5f2ed3";
import { docOf, docRead } from "../inputs/doc/read.js?v=4a5f2ed3";
import { textInput } from "../inputs/text/draw.js?v=4a5f2ed3";
import { CODEC, say } from "../server/rows.mjs?v=4a5f2ed3";
import { N } from "../values/values.js?v=4a5f2ed3";

const keyCss = css`
.ky{display:flex;flex-direction:column;gap:var(--간격-칸여백);padding:var(--간격-기본) 0}
.ky-s{color:var(--회색-6);font-size:var(--글자-13)}
.ky-i{position:relative}
.ky-f{display:flex;flex-wrap:wrap;gap:var(--간격-기본)}
.ky-f button{white-space:nowrap}
.ky-d{padding-top:var(--간격-묶음);border-top:var(--선-구분)}
.ky-a{color:var(--강조)}
.ky-o{margin:0;padding:0 0 var(--간격-칸여백) var(--간격-묶음);display:flex;flex-direction:column;gap:var(--간격-붙임);list-style:decimal}
`;
const RO = "키는 보조창에서 넣어 주세요", TONE = ["강조-연함", "강조-진함"], opt = (v, c) => ({ v, t: v, c }), STATE = [opt("입력됨", "초록"), opt("서버 키 사용 중", "파랑"), opt("시험 실패", "빨강"), opt("미입력", "회색"), opt("켜짐", "초록"), opt("꺼짐", "회색"), opt("연결됨", "초록"), opt("연결 안 됨", "회색")];
const APP = "claude:app", ADD = "https://claude.ai/customize/connectors", KIOSK = "kiosk:", kioskUrl = (key) => new URL("kiosk/?k=" + encodeURIComponent(key), document.baseURI).href;
const COLS = [["label", "연동", "글", { lead: true, pinned: true }], ["state", "상태", "고르기", { opts: STATE }], ["tail", "키", "글"], ["test", "마지막 시험", "글", { w: N["크기-280"] }], ["by", "등록", "글", { w: N["크기-240"] }]].map(([key, label, input, x]) => Object.assign({ key, label, input, ro: RO }, x));
export function keyList(m, { call, auth }) {
  const M = new Map(), eyes = new Set(), send = (op) => Promise.resolve(call(op)).catch(() => null).then((r) => (r && r.ok ? r : { ok: false, why: say(r ? r.why : "net") })); let ready = true;
  const take = (x) => M.set("key:" + x.kind, x), day = (t) => (t ? CODEC.stamp.as(t) : "");
  const text = (row, k) => { const x = M.get(row); return !x ? "" : x.app ? ({ label: "Claude 앱", state: x.links.length ? "연결됨" : "연결 안 됨" }[k] || "") : x.kiosk ? ({ label: "키오스크 · " + x.name, state: x.open ? "켜짐" : "꺼짐" }[k] || "") : { label: () => x.label, state: () => (x.set ? (x.test_ok === false ? "시험 실패" : "입력됨") : x.fallback ? "서버 키 사용 중" : "미입력"), tail: () => x.tail || "", test: () => (x.tested_at ? [day(x.tested_at), x.test_note].filter(Boolean).join(" · ") : ""), by: () => [x.set_by, day(x.set_at)].filter(Boolean).join(" · ") }[k](); };
  async function load() { const r = await send({ op: "integrations" }); if (!r.ok) return r; ready = r.ready !== false; M.clear(); r.rows.forEach(take);
    const B = await send({ op: "slice", name: "관목록" }), at = (c) => (c && typeof c === "object" ? c.v : c); for (const b of (B.ok && B.rows) || []) { const id = at(b.cells["관id"]) || b.id, k = id && await send({ op: "kioskGet", branch: id }); if (k && k.ok && k.kiosk) M.set(KIOSK + id, { kiosk: true, branch: id, name: at(b.cells["관이름"]) || "", key: k.kiosk.key, open: !!k.kiosk.open }); }   /* 못 읽는 관(다룰 수 없는 관)은 줄을 두지 않음 */
    const A = await send({ op: "connector" }); if (A.ok) M.set(APP, { app: true, url: A.url, ready: A.ready, links: A.links });   /* 원장만 · 이 길이 없는 서버면 줄도 없음 */
    return { ok: true, rows: [...M.keys()], cols: COLS }; }
  const btn = (k, t, ok) => '<button type="button" class="ak-b' + (ok ? " ok" : "") + '" data-ky="' + k + '">' + t + "</button>";
  const panel = { key: "키", title: "", draw(host, o) {
    style(askCss); style(keyCss); if (o.row.startsWith(KIOSK)) return kioskPanel(host, o); if (o.row === APP) return appPanel(host, o); const kind = o.row.slice(4), told = () => eyes.forEach((f) => f([o.row])); let T = null, busy = false, dead = false, v = "";
    host.innerHTML = '<div class="ky"><div class="ky-s" role="status"></div><div class="ky-i"></div><div class="ky-f"></div><div class="ky-d"></div></div>'; const [note, box, foot, how] = host.firstChild.children;
    function draw() {
      const x = M.get(o.row); if (T) T.destroy(); T = null; v = ""; box.innerHTML = "";
      note.textContent = !ready ? "키를 저장할 준비가 안 되어 있습니다 · 하다에 문의해 주세요" : busy ? "확인하는 중" : x.test_note || (x.set ? "넣은 키 " + x.tail : x.fallback ? "따로 넣지 않아도 서버의 키로 씁니다" : "아직 넣은 키가 없습니다");
      if (ready) T = textInput(box, { v: "", secret: true, frame: true, label: x.label + " 키", ph: x.set ? "새 키로 바꾸려면 붙여 넣어 주세요" : "키를 붙여 넣어 주세요", size: "기본" }, (f) => { if (f.t === "save") v = f.v; if (f.t === "enter") put(); });
      foot.innerHTML = (ready ? btn("put", "저장하고 시험", true) : "") + (x.set || x.fallback ? btn("test", "시험") : "") + (x.set ? btn("drop", "키 지우기") : ""); foot.querySelectorAll("button").forEach((b) => { b.disabled = busy; });
    }
    async function run(op, done) {
      if (busy) return; busy = true; const p = send(Object.assign({ kind }, op)); draw(); const r = await p; busy = false; if (r.ok && r.row) take(r.row); if (r.ok) told();
      const t = r.ok ? done(r) : r.why; if (!dead) draw(); o.notice(t);
    }
    const tested = (r) => (r.test ? r.test.note : r.note) || "저장했습니다", put = () => { const value = (T.el.value || v).trim(); if (!value) return o.notice("키를 붙여 넣어 주세요"); run({ op: "setIntegrationKey", value }, tested); };
    on(foot, "click", "data-ky", { put, test: () => run({ op: "testIntegrationKey" }, tested), drop: async () => { if (await ask({ title: "키 지우기", sub: "서버의 키가 따로 없으면 " + text(o.row, "label") + " 기능이 멈춥니다", ok: "지우기" })) run({ op: "clearIntegrationKey" }, () => "키를 지웠습니다"); } });
    draw();
    const x = M.get(o.row), link = () => { how.innerHTML = x.guide ? '<a class="ky-a" href="' + esc(x.guide) + '" target="_blank" rel="noopener">키 받는 곳 열기</a>' : ""; how.hidden = !x.guide; };
    link(); if (x.guide_doc) docOf(call, x.guide_doc).then((D) => { if (!dead && D && D.blocks) docRead(how, D.blocks); });
    return { editing: () => box.contains(document.activeElement), destroy() { dead = true; if (T) T.destroy(); } };
  } };
  /* 키오스크 줄의 보조창: 상태 글 + 단추. 주소는 단추로만 다룸(복사 · 열기) */
  function kioskPanel(host, o) {
    const told = () => eyes.forEach((f) => f([o.row])); let busy = false, dead = false;
    host.innerHTML = '<div class="ky"><div class="ky-s" role="status"></div><div class="ky-f"></div><div class="ky-s"></div></div>'; const [note, foot, how] = host.firstChild.children;
    how.textContent = "등 · 하원을 체크할 기기에서 주소를 열어 둡니다 · 학생이 전화번호 뒷 4자리를 누르면 그 수업의 출석과 등원 · 하원 시각이 남습니다";
    function draw() { const x = M.get(o.row); note.textContent = busy ? "확인하는 중" : x.open ? "켜져 있습니다 · 주소를 아는 기기에서 열립니다" : "꺼져 있습니다 · 주소를 열어도 체크할 수 없습니다";
      foot.innerHTML = btn("turn", x.open ? "끄기" : "켜기", !x.open) + (x.open ? btn("copy", "주소 복사") + btn("open", "열기") : "") + btn("renew", "열쇠 새로 내기"); foot.querySelectorAll("button").forEach((b) => { b.disabled = busy; }); }
    async function run(op, done) { if (busy) return; busy = true; draw(); const x = M.get(o.row), r = await send(Object.assign({ op: "kioskSet", branch: x.branch }, op)); busy = false; if (r.ok && r.kiosk) { x.key = r.kiosk.key; x.open = !!r.kiosk.open; told(); } if (!dead) draw(); o.notice(r.ok ? done : r.why); }
    on(foot, "click", "data-ky", { turn: () => { const x = M.get(o.row); run({ open: !x.open }, x.open ? "키오스크를 껐습니다" : "키오스크를 켰습니다"); },
      copy: () => navigator.clipboard.writeText(kioskUrl(M.get(o.row).key)).then(() => o.notice("키오스크 주소를 복사했습니다"), () => o.notice("주소를 복사하지 못했습니다")),
      open: () => { const w = window.open(kioskUrl(M.get(o.row).key), "_blank"); if (w) w.opener = null; else o.notice("새 창이 막혀 열지 못했습니다 · 이 사이트의 팝업을 허용해 주세요"); },
      renew: async () => { if (await ask({ title: "열쇠 새로 내기", sub: "지금 주소는 닫히고 새 주소가 생깁니다 · 기기에서 새 주소로 다시 열어야 합니다", ok: "새로 내기" })) run({ renew: true }, "새 주소가 생겼습니다"); } });
    draw(); return { editing: () => false, destroy() { dead = true; } };
  }
  /* Claude 앱 줄의 보조창: 잇는 차례 + 단추. 끊기는 로그인 서버에 바로(내 허락을 거둠) */
  function appPanel(host, o) {
    const told = () => eyes.forEach((f) => f([o.row])); let busy = false, dead = false;
    host.innerHTML = '<div class="ky"><div class="ky-s" role="status"></div><div class="ky-f"></div><div class="ky-d"></div></div>'; const [note, foot, how] = host.firstChild.children;
    const STEPS = ["「주소 복사」를 누릅니다", "「Claude 열기」를 누르고 커넥터 추가에서 커스텀 커넥터를 선택합니다", "이름에 학원 이름을 적고 주소를 붙여 넣은 뒤 추가합니다", "「연결」을 누르면 이 화면으로 돌아옵니다 · 구글로 로그인하고 「연결」을 누릅니다", "Claude 에서 「이번 주 결석한 학생 알려줘」처럼 물어봅니다"];
    how.innerHTML = '<ol class="ky-o">' + STEPS.map((t) => "<li>" + esc(t) + "</li>").join("") + '</ol><div class="ky-s">읽기만 합니다 · 수정 · 삭제 · 알림톡 전송은 할 수 없고 수강료와 손익은 읽지 않습니다 · 물은 내용에 필요한 자료가 내 Claude 계정으로 전해집니다</div>';
    function draw() { const x = M.get(o.row), on1 = x.links.length; note.textContent = busy ? "확인하는 중" : on1 ? "내 Claude 계정과 연결되어 있습니다 · " + day(x.links[0].since) : x.ready ? "아직 연결하지 않았습니다 · 쓰시는 Claude 계정으로 연결합니다" : "서버에서 연결 허용이 꺼져 있습니다 · 하다에 문의해 주세요";
      foot.innerHTML = (x.ready ? btn("copy", "주소 복사", !on1) + btn("open", "Claude 열기") : "") + (on1 ? btn("cut", "연결 끊기") : ""); how.hidden = !x.ready; foot.querySelectorAll("button").forEach((b) => { b.disabled = busy; }); }
    on(foot, "click", "data-ky", { copy: () => navigator.clipboard.writeText(M.get(o.row).url).then(() => o.notice("주소를 복사했습니다"), () => o.notice("주소를 복사하지 못했습니다")),
      open: () => { const w = window.open(ADD, "_blank"); if (w) w.opener = null; else o.notice("새 창이 막혀 열지 못했습니다 · 이 사이트의 팝업을 허용해 주세요"); },
      cut: async () => { if (!(await ask({ title: "연결 끊기", sub: "Claude 앱에서 이 학원의 자료를 더 읽을 수 없습니다 · 다시 연결할 수 있습니다", ok: "끊기" }))) return; busy = true; draw(); const x = M.get(o.row); for (const l of x.links) await auth("user/oauth/grants?client_id=" + encodeURIComponent(l.client), "DELETE");
        const r = await send({ op: "connector" }); busy = false; if (r.ok) x.links = r.links; told(); if (!dead) draw(); o.notice(r.ok && !r.links.length ? "연결을 끊었습니다" : "연결을 끊지 못했습니다 · 잠시 뒤 다시 해 주세요"); } });
    draw(); return { editing: () => false, destroy() { dead = true; } };
  }
  const info = { groups: [{ title: "", cols: [], subs: [panel] }], hide: COLS.map((c) => c.key), acts: {} }, tone = m.tone || TONE;
  return {
    key: m.key, title: m.name, icon: m.icon, tone, noun: "연동", unit: "개", load, text, value: text, save: () => Promise.resolve({ ok: true }), views: ["표"], sort: m.sort, empty: m.empty, help: m.help,
    watch: (f) => { eyes.add(f); return () => eyes.delete(f); }, tabs: [{ key: "list", label: m.name, icon: "table" }], rowTitle: (row) => text(row, "label"), rowSub: (row) => text(row, "state"), rowIcon: () => ({ icon: m.icon, tone }), expand: () => false, aside: info, item: Object.assign({ tabs: [] }, info),
  };
}
