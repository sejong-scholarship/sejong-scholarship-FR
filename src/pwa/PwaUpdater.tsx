import { useCallback, useEffect, useRef } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { UpdateBanner } from './UpdateBanner';

const CHECK_INTERVAL_MS = 60 * 60 * 1000;

/** 서비스 워커 등록 + 새 버전 안내. 개발 서버에서는 워커가 없어 아무것도 보이지 않는다. */
export function PwaUpdater() {
  const stopChecking = useRef<(() => void) | null>(null);

  // 켜 둔 채로도 새 버전을 알 수 있게 1시간마다, 그리고 앱이 다시 보일 때 확인한다.
  const onRegisteredSW = useCallback(
    (_url: string, registration: ServiceWorkerRegistration | undefined) => {
      stopChecking.current?.();
      stopChecking.current = null;
      if (!registration) return;
      const check = () => void registration.update().catch(() => undefined);
      const onVisible = () => {
        if (document.visibilityState !== 'hidden') check();
      };
      const timer = setInterval(check, CHECK_INTERVAL_MS);
      document.addEventListener('visibilitychange', onVisible);
      stopChecking.current = () => {
        clearInterval(timer);
        document.removeEventListener('visibilitychange', onVisible);
      };
    },
    [],
  );
  useEffect(() => () => stopChecking.current?.(), []);

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({ onRegisteredSW });
  if (!needRefresh) return null;
  return (
    <UpdateBanner
      onRefresh={() => void updateServiceWorker(true)}
      onClose={() => setNeedRefresh(false)}
    />
  );
}
