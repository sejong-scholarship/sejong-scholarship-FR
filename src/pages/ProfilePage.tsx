// PRD-004 프로필 입력 (자리표시)
// 소득분위·특수자격은 브라우저에만 저장하고 서버로 보내지 않는다.
export function ProfilePage() {
  return (
    <section>
      <h1 className="mb-4 text-xl font-bold">프로필</h1>
      <p className="text-gray-500">
        학년·학과·성적·거주지·수혜 이력 입력 화면이 들어갈 자리입니다.
      </p>
    </section>
  );
}
