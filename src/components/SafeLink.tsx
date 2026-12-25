import type { ReactNode } from 'react';
import { isHttpUrl } from './url';

/** 외부 주소 링크. 허용되지 않는 주소는 클릭할 수 없는 텍스트로만 보여준다. */
export function SafeLink({
  url,
  className,
  children,
}: {
  url: string;
  className?: string;
  children: ReactNode;
}) {
  if (isHttpUrl(url))
    return (
      <a
        href={url}
        target="_blank"
        rel="noreferrer noopener"
        className={className}
      >
        {children}
      </a>
    );
  return (
    <span className={className}>
      {children} (링크 아님: {url})
    </span>
  );
}
