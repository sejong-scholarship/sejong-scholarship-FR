# sejong-scholarship-FR

세종대 장학 매칭 서비스 웹 프론트엔드 (React + Vite + TypeScript, 이후 PWA)

설계 문서는 [sejong-scholarship-docs](https://github.com/sejong-scholarship/sejong-scholarship-docs)를 참고한다. 화면 목록은 `product/prd/000-overview.md` §6, API 타입은 BE 레포의 `openapi.json`에서 생성한다.

## 스택

React 19 · Vite 8 · TypeScript 6 (strict) · Tailwind CSS 4 · React Router 8 · TanStack Query 5 · react-hook-form 7 · Vitest + React Testing Library · oxlint

## 시작하기 (Windows · PowerShell)

1. Node 24 설치: [nvm-windows](https://github.com/coreybutler/nvm-windows) 또는 [nodejs.org](https://nodejs.org/) 공식 설치본(24.x LTS)
   ```powershell
   nvm install 24
   nvm use 24
   node -v   # v24.x
   ```
2. 레포를 BE 레포 옆에 클론한다 (API 타입 생성이 `..\sejong-scholarship-BE\openapi.json`을 읽음)
   ```powershell
   cd ~\dev\sejong-scholarship
   git clone https://github.com/sejong-scholarship/sejong-scholarship-FR.git
   cd sejong-scholarship-FR
   ```
3. 설치와 실행
   ```powershell
   npm ci
   npm run dev      # http://localhost:5173
   ```
   `/api/*` 요청은 BE(`http://localhost:4000`)로 넘어간다. BE가 안 떠 있으면 화면 하단에 "서버에 연결할 수 없음"이 보인다.
   BE 주소를 바꾸려면 `.env.example`을 `.env`로 복사해 `API_PROXY_TARGET`을 고친다 (`Copy-Item .env.example .env`).

macOS · Linux도 같다 (`nvm use` 후 `npm ci`, `npm run dev`).

### 정답셋 라벨링 도구 (선택, 관리자 → "정답셋 라벨링")

pipeline 레포의 라벨링 도구를 관리자 페이지(`/admin/labeling`)가 iframe으로 띄운다. 도구는 **따로 켠다** (dev 서버가 `/labeling-tool` → `http://127.0.0.1:8765`로 프록시, 주소는 `.env`의 `LABELER_PROXY_TARGET`). 실행 순서: ① BE(`npm run start:dev`, 관리자 키 확인용) ② 도구 ③ FR.
```powershell
# 터미널 A — pipeline 레포 (맥·Linux는 경로 구분자만 /)
cd ~\dev\sejong-scholarship\sejong-scholarship-pipeline
uv run python -m sejong_pipeline.label serve --mode pilot --no-browser   # 시범. 본 라벨링은 --mode 없이
# 터미널 B — 이 레포
npm run dev      # http://localhost:5173/admin/labeling (관리자 키 입력 후)
```
도구가 꺼져 있으면 화면에 켜는 명령과 시범·본 라벨링 차이가 안내된다.

## 명령

| 할 일 | 명령 |
|---|---|
| 개발 서버 | `npm run dev` → http://localhost:5173 (다른 포트: `npm run dev -- --port 5190`) |
| 테스트 | `npm test` (감시 모드: `npm run test:watch`) |
| 린트 · 타입 검사 | `npm run lint` · `npm run typecheck` |
| 빌드 | `npm run build` (타입 검사 포함) → `dist/` |
| 포맷 | `npm run format` |
| API 타입 생성 | `npm run api:types` → `src/api/schema.d.ts` 커밋 (다른 위치: `npm run api:types -- <openapi.json 경로>`) |

## 구조

```
src/
  api/          BE 호출 (client.ts), 생성 타입 schema.d.ts (직접 수정 금지)
  components/   Layout(상단 내비·하단 서버 상태), status/(로딩·빈·에러)
  pages/        라우트별 화면 (admin/ 관리자)
  routes.tsx    라우트 정의 (앱과 테스트가 같이 씀)
scripts/        node 스크립트 (OS 무관)
```

| 경로 | 화면 |
|---|---|
| `/` | 공고 목록 (필터·정렬) |
| `/scholarships/:id` | 공고 상세 |
| `/signup` · `/login` · `/verify-email?token=` | 가입 · 로그인 · 메일 인증 |
| `/profile` | 프로필 (로그인 필요, 성적 엑셀 가져오기 포함) |
| `/calendar` | 마감 캘린더 |
| `/admin` | 관리자 (`/admin/scholarships/new` 공고 수동 등록, `/admin/review` 검수 목록, `/admin/review/:id` 검수 상세, `/admin/labeling` 정답셋 라벨링) |
| 그 외 | 404 |

## 브랜치

- `main`: 배포 기준
- `develop`: 기본 · 통합 브랜치
- 기능 작업은 `develop`에서 `feat/*` `fix/*` `chore/*` 브랜치를 만들어 PR로 머지한다.

## 인증 · 프로필 메모

- access token은 메모리에만 둔다(새로고침하면 `/api/auth/refresh`로 복원, refresh 쿠키 `sjs_refresh`). 401이면 refresh 한 번 뒤 재요청한다.
- 로컬에서는 BE가 메일을 보내지 않고 인증 링크(`{FR_ORIGIN}/verify-email?token=...`)를 서버 로그에 찍는다.
- 소득분위·중위소득·특수자격은 `localStorage`에만 저장하고 서버 요청에 넣지 않는다.
- 성적 엑셀은 브라우저에서 SheetJS(`xlsx`)로 읽고 원본을 올리지 않는다. 테스트용 가짜 xlsx는 `src/test/transcript-fixtures.ts`가 코드로 만든다 (실제 성적 파일 커밋 금지).
- `src/data/departments.json`은 pipeline 레포 `data/departments.json`의 사본이다 (원본이 바뀌면 다시 복사).
