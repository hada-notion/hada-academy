/* 역할 한 곳 — 원본 tools/role.js 를 그대로 옮김. 모든 부품은 역할을 이 길로만 읽는다: ROLE.role() / boss() / scope() / perm(큰 메뉴, 칸) / hides(큰 메뉴, 칸).
 * 역할 = 서버 권한(로그인 답 me 의 role — window.hadaMe.role). 없거나 모르는 값이면 원장.
 * 갈래 값은 이 값에서 계산: 범위 scope() = 강사 · 조교만 'mine', 나머지 'all' · 메뉴 보임 = perm()(설정 › 권한 표가 쓴 'hada-v3-perm'이 있으면 그 값, 없으면 기본 P0) · 원장 · 실장은 모두 수정.
 * 권한 구분 없음(me 의 open — window.hadaMe.open, 서버 저장소 docs/결정/권한/지금은-권한-구분-없음.md)이면 역할과 상관없이 모두 수정 · 범위 'all'. role() 은 진짜 역할 그대로.
 * 걷은 것: 기기 저장 'hada-v3-role' 읽기 · set()(예시 길의 '강사로 보기' 임시 역할) · 끼운 화면이 위 창을 찾아 올라가던 고리.
 */
import { BRANCH } from './branch.js?v=30a3596f';
var PERM = 'hada-v3-perm', ROLES = ['원장', '실장', '강사', '조교'];
function me() { try { var m = window.hadaMe; return m && m.role ? String(m.role) : ''; } catch (e) { return ''; } }
var rMemo = null;   /* 역할 = 한 작업 안에서 한 번(칸마다 불림, 작업이 끝나면 다시 읽음) */
function role() { if (rMemo != null) return rMemo; rMemo = role0(); Promise.resolve().then(function () { rMemo = null; }); return rMemo; }
function role0() { var r = me(); return ROLES.indexOf(r) >= 0 ? r : '원장'; }
function open() { return !!(window.hadaMe && window.hadaMe.open); }
function boss() { var r = role(); return open() || r === '원장' || r === '실장'; }
function scope() { return boss() ? 'all' : 'mine'; }
function P0(g, n) { if (g === '매뉴얼') return n === '직원 초대' || n === '설정' || n === '배포 · 업데이트' ? 0 : 1; return g === '재무' || g === '설정' ? 0 : g === '직원' ? 1 : 2; }   /* 매뉴얼 = 상위 메뉴 — 강사에게도 보이고 원장 전용 글 3편(직원 초대 · 설정 · 배포)만 숨김 */   /* 설정 › 권한 표의 기본(강사 열) */
var pRaw = null, pObj = null;
function perm(g, n) {   /* 0 안 보임 · 1 보기 · 2 수정 */
  if (sets()) return level(g, n);
  if (boss()) return 2;
  try { var raw = localStorage.getItem(PERM) || 'null'; if (raw !== pRaw) { pRaw = raw; pObj = JSON.parse(raw); } var o = pObj, v = o && o[g + '|' + n]; if (v != null) return Number(v); } catch (e) { pRaw = null; pObj = null; }   /* 권한 표 해석은 글이 바뀔 때만 */
  return P0(g, n);
}
function hides(g, n) { return perm(g, n) === 0; }
function fire() { rMemo = null; try { window.dispatchEvent(new Event('hada-role')); } catch (e) { /* 알림 못 보내도 됨 */ } }
function setPerm(o) { try { localStorage.setItem(PERM, JSON.stringify(o || {})); } catch (e) { /* 그대로 */ } fire(); }   /* 설정 › 권한 표가 부름 */
window.addEventListener('storage', function (e) { if (e.key === PERM) fire(); });
/* ── 직책 틀(대표 261231): 서버가 준 내 직책의 값(me 의 sets = { 관 id: { name, boss, vals } })이 있으면 그 값으로. 없으면(권한 꺼짐) 모두 수정 ── */
var LINES = ['운영', '학생', '학교', '라이브러리', '클래스', '수업', '보고안내', '재무', '직원', '설정'], MINE = ['근무일정', '휴가'], BOSS = ['연동'] /* 연동 키는 원장만 */;   /* 직원 메뉴가 숨김이어도 내 근무 · 내 휴가는 늘 열림(서버는 내 줄만 줌) */
function sets() { return (window.hadaMe || {}).sets || null; }
function mine() { var S = sets(), B = (window.hadaMe || {}).branches || [], b = B[BRANCH.cur()]; if (!S) return null; if (b) return S[b.id] || null; var L = B.map(function (x) { return S[x.id]; }); return L.length && L.every(function (x) { return x && x.boss; }) ? L[0] : { name: '', boss: false, vals: { lines: {}, infos: {} } }; }   /* 전체 관 = 모든 관에서 원장일 때만 */
function level(g, n) { var S = mine(); if (!S || S.boss) return 2; if (g === '전체 관' || BOSS.indexOf(n) >= 0) return 0; if (LINES.indexOf(g) < 0) return 2; if (g === '직원' && MINE.indexOf(n) >= 0) return Math.max(2, S.vals.lines[g] || 0); if (g === '학생' && n === '상담' && S.vals.lines[g] && (S.vals.infos || {})['상담']) return 2; /* 상담 = 학생과 상담 내용이 보이면 적음(남의 상담은 서버가 줄마다 막음, 대표 261231) */ return S.vals.lines[g] || 0; }
function sends(g) { return level(g === '재무' ? '재무' : '보고안내', '') > 1; }   /* 학부모에게 보내기 = 보고안내(수강료 쪽은 재무)가 「수정」 */
function sees(k) { var S = mine(); return !S || S.boss || !!(S.vals.infos || {})[k]; }   /* 수강료 · 손익 · 연락처 · 상담 내용이 보이는 직책인가 */
function owner() { var S = mine(); return !S || S.boss; }   /* 결제 취소 · 수정처럼 원장만 하는 일 */
function sign() { var S = mine(); return S ? JSON.stringify([S.boss, S.vals]) : ''; }   /* 메뉴 구성을 다시 가를 때를 아는 글 */
function take(m) { if (!window.hadaMe) return; window.hadaMe.sets = m.sets || null; window.hadaMe.open = !!m.open && !m.sets; fire(); }
function title() { var S = mine(); return (S && S.name) || (role() === '강사' ? '강사' : '관리자'); }   /* 이름 아래에 놓는 말 = 내 직책 */
export const ROLE = { title: title, LINES: LINES, level: level, sends: sends, owner: owner, sees: sees, sign: sign, take: take, ROLES: ROLES, role: role, boss: boss, scope: scope, perm: perm, hides: hides, setPerm: setPerm, fire: fire };
