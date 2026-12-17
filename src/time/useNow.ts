import { useEffect, useState } from 'react';

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** 다음 KST 자정까지 남은 ms (자정 정각이면 하루). */
function msUntilNextKstMidnight(now: number): number {
  return DAY_MS - ((now + KST_OFFSET_MS) % DAY_MS);
}

/**
 * 현재 시각. 마운트 때 고정하지 않고 다음 KST 자정에 갱신하며,
 * 앱이 다시 보일 때(visibilitychange)도 갱신한다. 켜 둔 채 날짜가 넘어가도 마감 표시가 맞는다.
 */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  const midnightKey = Math.floor((now.getTime() + KST_OFFSET_MS) / DAY_MS);

  useEffect(() => {
    const timer = setTimeout(
      () => setNow(new Date()),
      msUntilNextKstMidnight(Date.now()) + 50,
    );
    return () => clearTimeout(timer);
  }, [midnightKey]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'hidden') setNow(new Date());
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  return now;
}
