import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type Opts = {
  onRegisteredSW?: (
    url: string,
    r: ServiceWorkerRegistration | undefined,
  ) => void;
};
const hook = vi.hoisted(() => ({ opts: undefined as unknown }));
vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: (opts: unknown) => {
    hook.opts = opts;
    return {
      needRefresh: [false, vi.fn()],
      offlineReady: [false, vi.fn()],
      updateServiceWorker: vi.fn(),
    };
  },
}));

import { PwaUpdater } from './PwaUpdater';

const HOUR = 60 * 60 * 1000;
const registration = () => {
  const update = vi.fn().mockResolvedValue(undefined);
  return { update, reg: { update } as unknown as ServiceWorkerRegistration };
};
const register = (reg: ServiceWorkerRegistration | undefined) =>
  (hook.opts as Opts).onRegisteredSW?.('/sw.js', reg);

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('PwaUpdater 새 버전 확인', () => {
  it('1시간마다 registration.update()를 부른다', () => {
    const { update, reg } = registration();
    render(<PwaUpdater />);
    register(reg);
    expect(update).not.toHaveBeenCalled();
    vi.advanceTimersByTime(HOUR);
    expect(update).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(HOUR);
    expect(update).toHaveBeenCalledTimes(2);
  });

  it('앱이 다시 보일 때도 확인한다', () => {
    const { update, reg } = registration();
    render(<PwaUpdater />);
    register(reg);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(update).toHaveBeenCalledTimes(1);
  });

  it('언마운트하면 타이머와 리스너를 정리한다', () => {
    const { update, reg } = registration();
    const { unmount } = render(<PwaUpdater />);
    register(reg);
    unmount();
    vi.advanceTimersByTime(3 * HOUR);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(update).not.toHaveBeenCalled();
  });

  it('등록 객체가 없으면 아무것도 하지 않는다', () => {
    render(<PwaUpdater />);
    expect(() => register(undefined)).not.toThrow();
    expect(vi.getTimerCount()).toBe(0);
  });
});
