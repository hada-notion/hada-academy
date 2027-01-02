/* 역할 한 곳 — 모든 부품은 권한을 이 길로만 읽는다. 규칙은 서버가 정하고 여기는 읽기만(대표 270102).
 * 서버 답 me 의 sets = { 관 id: { name 직책, boss 원장인가, vals { lines { 큰 메뉴: 0 숨김 · 1 보기 · 2 수정 }, infos { 정보: 보임 } }, menus { '큰 메뉴/메뉴' 또는 '큰 메뉴': 라인과 다른 단계 }, sends { 보고안내 · 재무: 학부모에게 보낼 수 있나 } } } (서버 저장소 _shared/access-roles.mjs roleSay)
 * sets 가 없으면(권한 꺼짐 · 로그인 전) 모두 수정. 막는 것은 늘 서버.
 */
import { BRANCH } from './branch.js?v=8e4f408a';
var ROLES = ['원장', '실장', '강사', '조교'];
function me() { try { var m = window.hadaMe; return m && m.role ? String(m.role) : ''; } catch (e) { return ''; } }
function role() { var r = me(); return ROLES.indexOf(r) >= 0 ? r : '원장'; }
function fire() { try { window.dispatchEvent(new Event('hada-role')); } catch (e) { /* 알림 못 보내도 됨 */ } }
var LINES = ['운영', '학생', '학교', '라이브러리', '클래스', '수업', '보고안내', '재무', '직원', '설정'];
function sets() { return (window.hadaMe || {}).sets || null; }
function mine() { var S = sets(), B = (window.hadaMe || {}).branches || [], b = B[BRANCH.cur()]; if (!S) return null; if (b) return S[b.id] || null; var L = B.map(function (x) { return S[x.id]; }); return L.length && L.every(function (x) { return x && x.boss; }) ? L[0] : { name: '', boss: false, vals: { lines: {}, infos: {} } }; }   /* 전체 관 = 모든 관에서 원장일 때만 */
function level(g, n) { var S = mine(); if (!S || S.boss) return 2; var M = S.menus || {}, v = M[g + '/' + n]; if (v == null) v = M[g]; if (v != null) return v; return LINES.indexOf(g) < 0 ? (g === '전체 관' ? 0 : 2) : S.vals.lines[g] || 0; }
function hides(g, n) { return level(g, n) === 0; }
function sends(g) { var S = mine(); return !S || S.boss || !!(S.sends || {})[g === '재무' ? '재무' : '보고안내']; }   /* 학부모에게 보내기 = 보고안내(수강료 쪽은 재무) */
function sees(k) { var S = mine(); return !S || S.boss || !!(S.vals.infos || {})[k]; }   /* 수강료 · 손익 · 연락처 · 상담 내용이 보이는 직책인가 */
function owner() { var S = mine(); return !S || S.boss; }   /* 결제 취소 · 수정처럼 원장만 하는 일 */
function sign() { var S = mine(); return S ? JSON.stringify([S.boss, S.vals]) : ''; }   /* 메뉴 구성을 다시 가를 때를 아는 글 */
function take(m) { if (!window.hadaMe) return; window.hadaMe.sets = m.sets || null; window.hadaMe.open = !!m.open && !m.sets; fire(); }
function title() { var S = mine(); return (S && S.name) || (role() === '강사' ? '강사' : '관리자'); }   /* 이름 아래에 놓는 말 = 내 직책 */
export const ROLE = { title: title, LINES: LINES, level: level, sends: sends, owner: owner, sees: sees, sign: sign, take: take, role: role, hides: hides, fire: fire };
