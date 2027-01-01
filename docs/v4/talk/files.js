// 댓글의 첨부 — 채팅 입력 칸의 + 단추로 이미지 · 파일을 붙인다(대표 261230). 올리기 · 보기는 글 안의 파일과 같은 창구(addDocFile · readDocFiles — server/doc-files.js)를 그대로 쓴다.
//   댓글 글 끝에 {img:파일 id|이름} · {file:파일 id|이름} 꼴로 저장된다(표를 늘리지 않음). 이미지는 말풍선 아래에 그림으로, 파일은 이름 단추로 — 누르면 새 창에서 열림
//   split(글) → { text 첨부를 뺀 글, files [{ kind, id, name }] } · tokens(files) → 글 끝에 붙일 꼴 · filePlain(글) → 목록 한 줄에 보일 글
//   filesHtml(files) → 댓글 아래 첨부(단추 data-tk="file" data-f) · pendHtml(올리는 것들) → 입력 칸 위의 조각(× = data-tk="unfile" data-k)
//   fill(root, look(id) → Promise<{ url }>) → 그림 주소를 채움(주소는 5분짜리라 4분만 기억)
import { css, esc } from "../core/dom.js?v=dbd033a1";
import { icon } from "../icons/icon.js?v=dbd033a1";
export const MAX = 5;   /* 댓글 하나에 붙이는 수 */
const TOK = /\{(img|file):([0-9a-f-]{36})\|([^}|\n]{1,80})\}/g, KEEP = 240000, URLS = new Map();
export const filesCss = css`
.tk-fs{display:flex;flex-wrap:wrap;gap:var(--간격-기본);margin-top:var(--간격-붙임)}
.tk .tk-fi{padding:0;border-radius:var(--모서리-8);overflow:hidden;max-width:var(--크기-240);min-width:var(--크기-44);min-height:var(--크기-44);background:var(--회색-2);cursor:pointer}
.tk-fi img{display:block;max-width:100%;max-height:var(--크기-200)}
.tk .tk-ff{display:inline-flex;align-items:center;gap:var(--간격-6);max-width:100%;height:var(--크기-32);padding:0 var(--간격-칸여백);border:var(--선-테두리);border-radius:var(--모서리-4);font-size:var(--글자-13);color:var(--회색-9);cursor:pointer}
.tk .tk-ff:hover{background:var(--회색-2)}
.tk-ff>span{overflow:hidden;white-space:nowrap}
.tk-pf{display:flex;flex-wrap:wrap;gap:var(--간격-6);padding:var(--간격-기본) var(--간격-칸여백) 0}
.tk-pf:empty{display:none}
.tk-pf>span{display:inline-flex;align-items:center;gap:var(--간격-6);max-width:100%;height:var(--크기-28);padding:0 var(--간격-6) 0 var(--간격-기본);border-radius:var(--모서리-4);background:var(--회색-2);font-size:var(--글자-12);color:var(--회색-9)}
.tk-pf>span.up{color:var(--회색-6)}
.tk-pf>span>b{font-weight:var(--굵기-500);overflow:hidden;white-space:nowrap;max-width:var(--크기-200)}
.tk .tk-pf button{display:flex;color:var(--회색-6)}
`;
const clean = (n) => String(n || "파일").replace(/[{}|\n]/g, " ").trim().slice(0, 60) || "파일";
export const tokens = (F) => F.map((x) => "{" + x.kind + ":" + x.id + "|" + clean(x.name) + "}").join("");
export function split(body) { const files = []; const text = String(body == null ? "" : body).replace(TOK, (all, kind, id, name) => { files.push({ kind, id, name }); return ""; }).trim(); return { text, files }; }
export const filePlain = (s) => String(s == null ? "" : s).replace(TOK, (all, kind, id, name) => (kind === "img" ? " [사진] " : " [파일] " + name + " ")).trim();
export const filesHtml = (F) => (F.length ? '<div class="tk-fs">' + F.map((x) => (x.kind === "img" ? '<button type="button" class="tk-fi" data-tk="file" data-f="' + esc(x.id) + '" aria-label="' + esc(x.name) + ' 크게 보기"><img data-f="' + esc(x.id) + '" alt="' + esc(x.name) + '"></button>' : '<button type="button" class="tk-ff" data-tk="file" data-f="' + esc(x.id) + '">' + icon("file", 16) + "<span>" + esc(x.name) + "</span></button>")).join("") + "</div>" : "");
export const pendHtml = (A) => A.map((x) => '<span class="' + (x.id ? "" : "up") + '">' + icon(x.pic ? "image" : "file", 14) + "<b>" + esc(x.name) + "</b>" + (x.id ? "" : "올리는 중…") + '<button type="button" data-tk="unfile" data-k="' + x.key + '" aria-label="' + esc(x.name) + ' 빼기">' + icon("x", 12, 2) + "</button></span>").join("");
export function fill(root, look) {
  root.querySelectorAll("img[data-f]:not([src])").forEach((img) => { const id = img.dataset.f, had = URLS.get(id); if (had && had.till > Date.now()) { img.src = had.url; return; }
    if (look) Promise.resolve(look(id)).then((x) => { if (x && x.url) { URLS.set(id, { url: x.url, till: Date.now() + KEEP }); if (img.isConnected) img.src = x.url; } }, () => {}); });
}
