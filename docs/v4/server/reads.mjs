// 읽기 모아 보내기 — 같은 때 부른 읽기를 몇 묶음으로 보내고, 똑같은 물음은 한 번만 물음. 저장은 여기를 거치지 않고 바로 감.
//   reads(send) → { read(op) → 답(Promise), is(op) 모을 수 있는 읽기인지 · quiet(op) 읽기만 하는 다른 물음인지, saves(op) 사람이 한 저장인지, stir(op) 저장을 보낼 때 · 끝날 때 부름(그 앞에 보낸 읽기의 답을 뒤의 물음과 나누지 않게) }
//   목록 한 벌(조건이 없는 slice — 기간을 물은 것도)은 답을 기억함: 다시 물으면 기억한 답을 바로 주고 뒤에서 다시 읽어, 줄이 달라졌으면 changed() 를 부름. 저장하면 모두 잊음(옵션 목록은 그 표를 고친 저장일 때만)
//   서버가 묶음(op reads)을 모르면 하나씩 LANES 개까지만 나란히 보냄
// 기준: 서버 저장소 docs/결정/화면/읽기는-모아서-한-번에.md
const LANES = 3, PACK = 8, ONE = ["profitView", "personBoard"] /* 서버의 묶음에는 못 들어가 혼자 가지만 목록처럼 기억함(현황이 부름) */, READ = ["slice", "menuSpec", "academyInfo", "env", "viewPrefs", "tables", ...ONE];   /* 나란히 보내는 묶음 수 · 한 묶음의 물음 수(서버는 12까지) */
const QUIET = ["imageUrl", "imageUrls", "readDocFiles", "addDocFile", "linkCard", "thread", "search", "searchSchools", "searchBooks", "progressCells", "lessonRoutines", "trashPreview", "trashList", "findSame", "schoolExams", "examTakers", "integrations", "connector", "roleList", "reportView", "letterView", "noticeLook", "billNoticeCheck", "claudeAsk", "claudeReady", "customValues", "dailyReports", "fetchBookDetail", "kioskGet", "legalDoc", "letterList", "me", "receiptPrint", "reportList", "threadList", "ready", "locate", "receiptBook", "otherSchedule", "noticeOn", "invites", "staff", "find", "formGet", "formList", "accessHistory", "bundleMix", "comments", "permissionTable", "myAccess", "recordChoices", "testStats", "testTrend", "cellStudents", "homeworkDueDays", "homeworkDays", "planWeeks", "todoViews", "readMaterialFile", "cashFiles", "readCashFile", "workMonth", "leaveBalance", "readScoreFile", "parseToc", "coverCheck", "testIntegrationKey", "noticeVersionVars", "noticeVersions", "feeMonth", "feeMonths", "unpaidList"];   /* 모으지는 않지만 바꾸는 것도 없는 물음 — 기억한 목록을 잊지 않음 */
const NOT_SAVE = /^(setViewPref|clearViewPref|markRead|threadRead|claudeReply|imageUpload|homeworkFill|guardianLink|makeWorkDay|openMock|reportFill|letterFill)$/;   /* 바꾸기는 하지만 사람이 한 저장으로 치지 않는 것(저절로 나가는 마련 · 읽음 · 보기 설정). 그 밖에 읽기가 아닌 일은 모두 저장 — 새 일이 생겨도 「저장 중」과 다른 직원 화면의 다시 읽기에서 빠지지 않게(270101, 청구서 결제가 빠져 있었음) */
const ALONE = (x) => x.op.op === "menuSpec" || ONE.includes(x.op.op);   /* 메뉴 구성은 혼자 감 — 화면은 기기에 둔 구성으로 먼저 그리는데, 같은 묶음의 표가 이것을 기다리지 않게 */
/* 기억: SURE 안에 읽은 것은 다시 묻지 않음(옵션 목록은 어느 화면이나 쓰고 드물게 바뀌어 STEADY) · OLD 가 지난 것은 보이지 않고 새로 읽음 */
/* 읽는 데 오래 걸리는 보기 — 서버는 묶음을 차례로 읽고 한꺼번에 답하므로, 빠른 물음이 이것을 기다리지 않게 따로 보냄(빠른 물음의 자리 하나는 늘 남김) */
export const SLOW = ["통합캘린더", "시간표목록", "수강목록", "수강료", "전체관", "출석목록"] /* 이 차례로 나눔 — 가장 오래 걸리는 둘(통합캘린더 · 수강료)이 한 묶음에 들지 않게 */, slowly = (x) => x.op.op === "slice" && SLOW.includes(x.op.name);
const SURE = 5000, STEADY = 60000, OLD = 600000, MANY = 150, OPTION = "옵션항목", keeps = (op) => (op.op === "slice" && !op.eq) || ONE.includes(op.op);   /* 한 번 연 페이지는 뒤로 와도 기다리지 않음: 기간을 물은 목록도 OLD 까지 기억한 것을 먼저 보이고 뒤에서 다시 읽음(대표 270101) */
export function reads(send, changed, now = Date.now) {
  let Q = [], busy = 0, slow = 0, soon = false, single = false, turn = 0;
  const LIVE = new Map();   /* 물음 글 → 아직 답이 안 온 물음 */
  const copy = (x) => (x && typeof x === "object" ? structuredClone(x) : x);
  const MEM = new Map();   /* 물음 글 → { v 답, at 읽은 때, name 보기 } */
  const said = (op, v) => (op.op === "slice" ? [v.rows, v.sum] : v); let told = false; const tell = () => { if (told || !changed) return; told = true; setTimeout(() => { told = false; changed(); }, 30); };
  function learn(x, v) {
    if (!keeps(x.op) || x.sent !== turn) return; const was = MEM.get(x.key); MEM.delete(x.key); if (!v || !v.ok) return;
    MEM.set(x.key, { v: copy(v), at: now(), name: x.op.name }); if (MEM.size > MANY) MEM.delete(MEM.keys().next().value);
    if (x.back && was && JSON.stringify(said(x.op, was.v)) !== JSON.stringify(said(x.op, v))) tell();
  }
  const done = (A, f) => A.forEach((x) => { if (LIVE.get(x.key) === x) LIVE.delete(x.key); f(x); });
  const give = (x, v) => { learn(x, v); x.eyes.forEach(([res], i) => res(i ? copy(v) : v)); };
  async function go(A) {
    const late = slowly(A[0]) ? 1 : 0; busy++; slow += late;
    try {
      if (A.length === 1) { const v = await send(A[0].op); done(A, (x) => give(x, v)); return; }
      const r = await send({ op: "reads", asks: A.map((x) => x.op) });
      if (r && r.ok && Array.isArray(r.answers)) { let i = 0; done(A, (x) => give(x, r.answers[i++])); return; }
      if (r && /없는 요청/.test(r.why || "")) { single = true; Q = A.concat(Q); return; }
      done(A, (x) => give(x, copy(r)));
    } catch (e) { done(A, (x) => x.eyes.forEach(([, rej]) => rej(e))); }
    finally { busy--; slow -= late; run(); }
  }
  /* 다음에 보낼 묶음: 빠른 물음 먼저 · 오래 걸리는 것은 그것끼리 */
  const some = (L, lanes) => L.slice(0, single ? 1 : Math.min(PACK, Math.ceil(L.length / lanes)));
  function next() {
    const L = Q.filter((x) => !slowly(x)), H = Q.filter(slowly).sort((a, b) => SLOW.indexOf(a.op.name) - SLOW.indexOf(b.op.name)), free = Math.min(LANES - busy, LANES - 1 - slow), i = L.findIndex(ALONE);
    if (L.length) return i === 0 ? [L[0]] : some(L, Math.max(1, LANES - busy - Math.min(H.length, free))).slice(0, i < 0 ? PACK : i); return free > 0 ? some(H, LANES - 1 - slow) /* 자리가 하나만 비어도 다 몰아 보내지 않고 나머지는 다음 자리로 */ : [];
  }
  function run() { for (let A; busy < LANES && (A = next()).length;) { Q = Q.filter((x) => !A.includes(x)); A.forEach((x) => { x.sent = turn; }); go(A); } }
  return {
    is: (op) => !!op && READ.includes(op.op),
    quiet: (op) => QUIET.includes(op.op) || /Preview$/.test(op.op),
    saves(op) { return !this.is(op) && !this.quiet(op) && !NOT_SAVE.test(op.op); },
    stir: (op) => { turn++; const own = !op || !["edits", "create"].includes(op.op) || JSON.stringify(op).includes("option_items"); MEM.forEach((m, k) => { if (own || m.name !== OPTION) MEM.delete(k); }); },
    read: (op) => new Promise((res, rej) => {
      const key = JSON.stringify(op), had = MEM.get(key), age = had ? now() - had.at : OLD, back = age < OLD; if (back) { res(copy(had.v)); if (age < (op.name === OPTION ? STEADY : SURE)) return; res = rej = () => {}; }
      const was = LIVE.get(key); if (was && (was.sent === undefined || was.sent === turn)) { was.eyes.push([res, rej]); return; }
      const x = { op: JSON.parse(key), key, eyes: [[res, rej]], back }; LIVE.set(key, x); Q.push(x);
      if (!soon) { soon = true; setTimeout(() => { soon = false; run(); }, 0); }
    }),
  };
}
