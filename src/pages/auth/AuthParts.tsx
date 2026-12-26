import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { PageContent, PageHero } from '../../components/Page';

/** 안내 한 가지만 있는 화면. 배너 제목과 본문을 520px 열에 맞춘다. */
export function NoticePage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <>
      <PageHero title={title} width="notice" />
      <PageContent width="narrow">
        <div className="mx-auto flex max-w-[520px] flex-col items-center gap-5 p-6 text-[15px] md:p-10">
          {children}
        </div>
      </PageContent>
    </>
  );
}

/** 안내 문구 위의 32px 아이콘 */
export function NoticeIcon({ src }: { src: string }) {
  return (
    <span className="flex size-10 items-center justify-center">
      <img src={src} alt="" />
    </span>
  );
}

/** 로그인·회원가입 폼의 배너와 520px 열 */
export function AccountPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <>
      <PageHero
        title={title}
        description="세종대 장학 공고를 내 조건에 맞춰 확인하세요."
        width="narrow"
      />
      <PageContent width="narrow">
        <div className="mx-auto max-w-[520px] p-5 md:p-11">{children}</div>
      </PageContent>
    </>
  );
}

/** 폼 아래의 "계정이 있나요?" 안내 */
export function AccountPrompt({
  question,
  to,
  label,
}: {
  question: string;
  to: string;
  label: string;
}) {
  return (
    <p className="flex flex-wrap justify-center gap-2 text-[13px] leading-5 text-muted">
      {question}
      <Link to={to} className="font-medium underline">
        {label}
      </Link>
    </p>
  );
}
