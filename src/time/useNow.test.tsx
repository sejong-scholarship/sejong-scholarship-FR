import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useNow } from './useNow';

// 2026-12-17 23:59:00 KST (= 14:59:00Z). 다음 KST 자정까지 1분.
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-17T14:59:00Z'));
});
afterEach(() => vi.useRealTimers());

describe('useNow', () => {
  it('다음 KST 자정에 현재 시각을 갱신한다', () => {
    const { result } = renderHook(() => useNow());
    expect(result.current.toISOString()).toBe('2026-12-17T14:59:00.000Z');
    act(() => {
      vi.advanceTimersByTime(30_000);
    });
    expect(result.current.toISOString()).toBe('2026-12-17T14:59:00.000Z');
    act(() => {
      vi.advanceTimersByTime(31_000);
    });
    expect(result.current.getTime()).toBeGreaterThanOrEqual(
      new Date('2026-12-17T15:00:00Z').getTime(),
    );
  });

  it('자정을 넘긴 뒤에도 그다음 자정에 다시 갱신한다', () => {
    const { result } = renderHook(() => useNow());
    act(() => {
      vi.advanceTimersByTime(60_000 + 1000);
    });
    const first = result.current.getTime();
    act(() => {
      vi.advanceTimersByTime(24 * 60 * 60 * 1000);
    });
    expect(result.current.getTime()).toBeGreaterThanOrEqual(
      first + 23 * 60 * 60 * 1000,
    );
  });

  it('앱이 다시 보일 때(visibilitychange) 갱신한다', () => {
    const { result } = renderHook(() => useNow());
    vi.setSystemTime(new Date('2026-12-18T03:00:00Z'));
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(result.current.toISOString()).toBe('2026-12-18T03:00:00.000Z');
  });

  it('언마운트하면 타이머와 리스너를 정리한다', () => {
    const { unmount } = renderHook(() => useNow());
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
