import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <section>
      <h1 className="mb-4 text-xl font-bold">페이지를 찾을 수 없습니다</h1>
      <Link to="/" className="underline">
        맞춤 공고 목록으로
      </Link>
    </section>
  );
}
