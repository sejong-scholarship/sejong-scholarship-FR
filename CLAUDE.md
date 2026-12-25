# sejong-scholarship-FR

@../sejong-scholarship-docs/guides/agent-rules.md

## 이 레포 규칙

- 스택: React 19 · Vite 8 · TypeScript 6 (strict) · Tailwind CSS 4 · React Router 8 (`react-router`) · TanStack Query 5 · react-hook-form · Vitest + RTL · oxlint.
- TypeScript는 6.x. 7로 올리지 않는다 (7은 JS API가 없어 openapi-typescript가 동작하지 않음).
- **담당자 PC가 Windows.** npm scripts에 `rm -rf`, `cp`, `&&`로 잇는 셸 체인, `FOO=1 cmd` 같은 인라인 환경변수를 쓰지 않는다. 필요하면 `scripts/*.mjs` node 스크립트로. 경로는 `path.join`/`path.resolve`로, 하드코딩·`/` 구분자 가정 금지. 줄바꿈은 LF(`.gitattributes`). CI가 ubuntu·windows 둘 다 돈다.
- 개발 서버 포트 5173. 에이전트가 따로 띄울 때는 다른 포트(`npm run dev -- --port 5190`)로 띄우고 PID로 끈다.
- `/api/*`는 Vite 프록시가 `/api`를 떼고 BE(기본 `http://localhost:4000`, `.env`의 `API_PROXY_TARGET`)로 넘긴다. 클라이언트는 BE만 부른다.
- API 타입: BE `openapi.json`이 바뀌면 `npm run api:types` → `src/api/schema.d.ts` 커밋. 손으로 고치지 않는다. worktree처럼 BE가 옆에 없으면 `npm run api:types -- <BE openapi.json 경로>`.
- 데이터를 불러오는 화면은 로딩·빈·에러(재시도) 상태를 `src/components/status`의 `LoadingState`·`EmptyState`·`ErrorState`로 처리한다.
- 소득분위 · 특수자격은 브라우저에만 저장하고 API 요청에 넣지 않는다. 성적 엑셀은 브라우저에서 파싱하고 원본을 보내지 않는다.
- `/labeling-tool/*`는 Vite 프록시(`src/dev/proxy.ts`, `.env`의 `LABELER_PROXY_TARGET`, 기본 `http://127.0.0.1:8765`)가 접두사를 떼고 pipeline 라벨링 도구로 넘긴다. 관리자 `/admin/labeling`이 iframe으로 띄운다. 도구는 사람이 따로 켠다 (새 BE API·DB 없음).
- 라우트는 `src/routes.tsx` 한 곳. 새 화면은 라우팅 테스트(`src/routes.test.tsx`)에 행을 추가한다.

## 명령

| 할 일 | 명령 |
|---|---|
| 설치 | `npm ci` |
| 개발 서버 | `npm run dev` → http://localhost:5173 |
| 테스트 | `npm test` |
| 린트 · 타입 | `npm run lint` · `npm run typecheck` |
| 빌드 | `npm run build` |
| API 타입 | `npm run api:types` |
