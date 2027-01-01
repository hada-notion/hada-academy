// 줄 아이콘의 색 = 주인의 색(대표 261223) — 어느 메뉴에서 보든 같은 주인은 같은 색. 색 원본은 원본 표 한 곳이고 여기는 따라가는 길만 안다.
//   hues({ all(보기) → 읽어 둔 줄들 [{ row, cells }], at(줄, 칸) → 글, option(목록, 값) → 색 이름, student(칸 → 글) → 학생의 색 이름 }) → { of(보기, 칸 → 글) 그 줄의 색 이름, by(보기, id), art(보기, 칸 → 글) 그 줄의 그림 길, artBy(보기, id) } — 비면 ""
//   ownerOf(m, menu(메뉴 열쇠) → 구성) → { view 주인의 보기, by 주인 id 칸(없으면 이 줄이 주인) } 또는 null(주인 없음) · needsOf(보기들) → 색을 찾느라 같이 읽을 보기까지
// 규칙: 서버 저장소 docs/기준/화면/아이콘-제목-경로.md 3장(학생 = 상태 · 학교 = 학교 구분 · 클래스 = 자기 색(영역 색을 따르지 않음 — 대표 261224) · 교재 = 과목 · 수강에 딸린 것 = 그 클래스 · 직원 · 관 = 파랑 · 주인 없음 = 자기 색, 없으면 회색)
import { glyph } from "../icons/glyphs.mjs?v=8d0b251a";
export const CLASS = "클래스목록"; const ENROLL = "수강목록", STAFF = "직원목록", BOOK = "라이브러리목록";
export const STUDENT = "학생목록";   /* 학생 = 상태 색을 따르는 주인 */
/* 이어진 값의 표지 그림 = 그 자료가 사는 메뉴의 아이콘(대표 261220) — 어느 메뉴인지는 명세의 cover(server/menu-spec.mjs coverOf · coverView) */
const AREA = "영역목록", NEED = { [BOOK]: ["과목목록", AREA], [ENROLL]: [CLASS], [CLASS]: [AREA], "커리큘럼목록": [AREA], "단계줄목록": [AREA] }, deep = (v) => [v].concat((NEED[v] || []).flatMap(deep));
export const needsOf = (views) => [...new Set(views.flatMap(deep))];
export function hues(o) {
  const by = (view, id) => { const x = id && o.all(view).find((y) => y.row === id); return x ? of(view, (k) => o.at(x, k)) : ""; };
  const VIA = {
    [STUDENT]: o.student, [STAFF]: () => "파랑", "관목록": () => "파랑", "전체관": () => "파랑", "학교목록": (at) => o.option("school_level", at("학교구분")), "학년목록": (at) => o.option("school_level", at("학교구분")),
    "과목목록": (at) => at("영역색"), "커리큘럼목록": (at) => by(AREA, at("영역id")), "단계줄목록": (at) => by(AREA, at("영역id")) /* 코스 = 자기 색 → 영역 색 · 단계 = 영역 색(대표 261230) */, [BOOK]: (at) => by("과목목록", at("과목id")) || by(AREA, at("영역id")) /* 과목을 안 고른 교재 = 그 교재의 영역 색(261229) */, [ENROLL]: (at) => by(CLASS, at("클래스id")),
  };
  const of = (view, at) => at("색") || (VIA[view] && VIA[view](at)) || "";
  /* 그림(대표 261224): 클래스 = 자기 아이콘 → 그 영역의 아이콘 · 수강 · 시간표 · 수업 = 그 클래스의 것(여럿이면 없음). 비면 "" — 부르는 쪽이 메뉴 아이콘을 씀 */
  const artBy = (view, id) => { const x = id && o.all(view).find((y) => y.row === id); return x ? art(view, (k) => o.at(x, k)) : ""; };
  /* 학습기록의 그림 = 구분마다 다름, 학부모 보고서와 같은 것(report/pages.js KIN — 대표 261228 "어디서든 학습기록을 볼때 동일한 아이콘"): 학습 = 책 · 과제 = 체크 · 테스트 = 연필 */
  const KIND = { 학습: "book", 과제: "check", 테스트: "edit" }, kind = (k) => () => glyph(KIND[k]), LEARN = { "수업기록모음": (at) => glyph(KIND[at("구분")] || "book"), "묶음기록": kind("학습"), "학습기록": kind("학습"), "학습기록목록": (at) => glyph(KIND[at("구분")] || "book") /* 출결의 학습기록 탭 = 그 학생의 과제 · 테스트 줄도 같이 */, "수업과제": kind("과제"), "과제체크": kind("과제"), "수업테스트": kind("테스트"), "학원테스트": kind("테스트"), "테스트점수": kind("테스트") };
  const ART = { ...LEARN, [BOOK]: (at) => (at("종류") === "프로그램" ? glyph(at("아이콘")) || glyph("star") : glyph("book")) /* 교재 = 책 · 프로그램 = 고른 아이콘, 안 골랐으면 별(대표 261227) */, [AREA]: (at) => glyph(at("아이콘")), "커리큘럼목록": () => glyph("arrow-right"), "단계줄목록": () => glyph("bar-chart") /* 코스 = 화살표 · 단계 = 막대(대표 261230) */, [CLASS]: (at) => glyph(at("아이콘")) || artBy(AREA, at("영역id")) }   /* 수강 · 시간표 · 수업은 클래스 아이콘을 따오지 않음 — 아이콘 = 그 자료 메뉴의 것(대표 261227 타이틀은 네 질문 · 시안 page-titles-v2), 클래스는 경로 · 둘째 줄이 말함 */, art = (view, at) => (ART[view] ? ART[view](at) : "");
  /* 학습기록의 색 = 구분의 색(설정의 기록 구분 목록 — 학습 파랑 · 과제 주황 · 테스트 초록, 학부모 보고서와 같게 — 대표 261229). 클래스 색을 따르지 않음 */
  const KINDOF = { "수업기록모음": (at) => at("구분") || "학습", "묶음기록": () => "학습", "학습기록": () => "학습", "학습기록목록": () => "학습", "수업과제": () => "과제", "과제체크": () => "과제", "수업테스트": () => "테스트", "학원테스트": () => "테스트", "테스트점수": () => "테스트" };
  const learn = (view, at) => (KINDOF[view] ? o.option("record_kind", KINDOF[view](at)) || "" : "");
  return { of, by, art, artBy, learn };
}
const OWN = ["학생목록", STAFF, "학교목록", CLASS, BOOK, ENROLL];
export function ownerOf(m, menu) {
  if (OWN.includes(m.view)) return m.view === ENROLL ? { view: CLASS, by: "클래스id" } : { view: m.view };
  const node = (key, by) => { const x = key && by && menu(key); return x && OWN.includes(x.view) ? { view: x.view, by } : null; }, F = m.fields || [];
  const path = (m.path || []).map((p) => node(p.menu, p.by)).filter(Boolean), title = F.filter((f) => f.key === m.title).map((f) => node(f.link, f.at)).filter(Boolean), way = path.concat(title);
  if (way.some((x) => x.view === ENROLL)) way.unshift(...F.map((f) => node(f.link, f.at)).filter((x) => x && x.view === CLASS));   /* 수강에 딸린 자료: 클래스 id 가 줄에 있으면 바로 */
  return way.find((x) => x.view === CLASS) || way.find((x) => x.view === ENROLL) || way[0] || null;
}
