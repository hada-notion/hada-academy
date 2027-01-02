# 하다 학원관리 v3 화면

- `v4/` — 화면 원본(순수 자바스크립트 + CSS). 안내는 `v4/README.md`.
- `docs/v4/` — 배포본. `node v4/build.cjs`가 만든다(손으로 고치지 않음). 검사는 `node v4/check.cjs`.
- `tools/parts/values/values.json` — 색 · 글자 · 간격 값의 원본. 빌드가 읽는다.
- `docs/parts/` · `project/` · `tools/parts/` — 예전에 만든 부품 넘겨 보기 페이지 · 부품 시트 · 시안(기록). 더 갱신하지 않는다.
- 옛 화면과 그 화면을 만들던 도구(`tools/menus` · `tools/std` · `docs/app` 등)는 뺐다(270101 · 270102). 필요하면 git 이력에서 꺼낸다.

예시 데이터만 쓴다(실제 학원 · 학생 이름, 실제 연락처 없음).
