import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearAdminKey, loadAdminKey, saveAdminKey } from './admin-key';

describe('관리자 키 저장', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sessionStorage에 저장하고 다시 읽는다', () => {
    saveAdminKey('abc');
    expect(loadAdminKey()).toBe('abc');
    clearAdminKey();
    expect(loadAdminKey()).toBeNull();
  });

  it('sessionStorage가 막혀 있으면 메모리에만 둔다', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    expect(() => saveAdminKey('mem-only')).not.toThrow();
    expect(loadAdminKey()).toBe('mem-only');
  });
});
