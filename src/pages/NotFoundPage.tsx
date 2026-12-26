import { Link } from 'react-router';
import { linkButtonClass } from '../components/Field';

export function NotFoundPage() {
  return (
    <section className="flex flex-col items-start gap-5 py-5">
      <h1 className="text-[23px] font-bold md:text-[30px]">
        페이지를 찾을 수 없습니다
      </h1>
      <Link to="/" className={linkButtonClass}>
        맞춤 공고 목록으로
      </Link>
    </section>
  );
}
