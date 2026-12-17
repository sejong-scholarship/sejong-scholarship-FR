## 무엇을

## 왜
<!-- 관련 PRD·API 문서 링크 (sejong-scholarship-docs/...) -->

## 스크린샷
<!-- 화면을 바꿨으면 전/후 스크린샷. 로딩·빈·에러 상태도 함께 -->

## 어떻게 확인했나
- [ ] `npm run lint` · `npm run typecheck` · `npm test` · `npm run build`
- [ ] `npm run dev`로 직접 띄워 화면 확인

## 체크
- [ ] 화면마다 로딩 · 빈 상태 · 에러(재시도) 상태를 `src/components/status`로 처리
- [ ] BE API를 새로 쓰거나 응답이 바뀌었으면 `npm run api:types` 후 `src/api/schema.d.ts` 커밋 (손으로 타입 복붙 안 함)
- [ ] 소득분위 · 특수자격(장애·보훈·기초수급 등)은 브라우저에만 저장하고 서버로 보내지 않음
- [ ] 성적 엑셀은 브라우저에서만 파싱, 원본 파일을 서버로 보내지 않음
- [ ] 비밀값·외부 서비스 키를 코드나 번들에 넣지 않음 (클라이언트는 BE만 부름)
- [ ] Windows에서도 동작: npm scripts에 셸 전용 문법(`rm -rf`, `FOO=1 cmd` 등)·하드코딩 경로 없음
