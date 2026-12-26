import { useEffect, type ReactNode } from 'react';
import { PageContent, PageHero } from '../../components/Page';
import { CONTACT_EMAIL, EFFECTIVE_DATE } from './contact';

/** 약관·처리방침 화면의 틀 */
export function LegalPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  // 푸터 링크로 들어오면 스크롤이 맨 아래에 남아 있다.
  // 최신 브라우저의 scrollTo는 Promise를 돌려주므로 effect에서 반환하지 않는다.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  return (
    <>
      <PageHero
        title={title}
        description={`시행일 ${EFFECTIVE_DATE}`}
        width="narrow"
      />
      <PageContent
        width="narrow"
        className="flex flex-col gap-8 text-[15px] leading-7"
      >
        {children}
      </PageContent>
    </>
  );
}

export function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[18px] font-bold">{title}</h2>
      {children}
    </section>
  );
}

export function List({ items }: { items: ReactNode[] }) {
  return (
    <ul className="flex list-disc flex-col gap-1.5 pl-5">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

/** 좁은 화면에서는 표만 옆으로 밀린다 */
export function Table({
  label,
  head,
  rows,
}: {
  label: string;
  head: string[];
  rows: ReactNode[][];
}) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className="overflow-x-auto"
    >
      <table className="w-full min-w-[600px] border-collapse text-[14px] leading-6">
        <thead>
          <tr>
            {head.map((h) => (
              <th
                key={h}
                scope="col"
                className="border border-line bg-surface px-3 py-2 text-left font-bold"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j} className="border border-line px-3 py-2 align-top">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ContactEmail() {
  if (!CONTACT_EMAIL) return <>준비 중</>;
  return (
    <a href={`mailto:${CONTACT_EMAIL}`} className="font-num underline">
      {CONTACT_EMAIL}
    </a>
  );
}
