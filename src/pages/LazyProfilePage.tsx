import { lazy, Suspense } from 'react';
import { AccountInfo } from '../components/AccountInfo';
import { PageContent } from '../components/Page';
import { LoadingState } from '../components/status';

// 프로필 화면은 엑셀 파서(xlsx)까지 이어지므로 처음 들어갈 때 내려받는다.
const ProfilePage = lazy(() =>
  import('./ProfilePage').then((m) => ({ default: m.ProfilePage })),
);

export function LazyProfilePage() {
  return (
    <>
      <Suspense fallback={<LoadingState />}>
        <ProfilePage />
      </Suspense>
      <PageContent>
        <AccountInfo />
      </PageContent>
    </>
  );
}
