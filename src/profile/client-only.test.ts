import { beforeEach, describe, expect, it } from 'vitest';
import { clearClientOnly, loadClientOnly, saveClientOnly } from './client-only';

const A = 'user-a';
const B = 'user-b';

describe('브라우저 전용 값 저장소', () => {
  beforeEach(() => {
    clearClientOnly(A);
    clearClientOnly(B);
  });

  it('사용자별 키 sejong-client-only:<userId>에 저장하고 서로 보이지 않는다', () => {
    saveClientOnly(A, { income_bracket: 4 });
    expect(window.localStorage.getItem(`sejong-client-only:${A}`)).toContain(
      '"income_bracket":4',
    );
    expect(loadClientOnly(A)).toEqual({ income_bracket: 4 });
    expect(loadClientOnly(B)).toEqual({});
  });

  it('이전 형식 키는 읽지 않고 삭제한다', () => {
    window.localStorage.setItem(
      'sejong-client-only',
      JSON.stringify({ income_bracket: 9 }),
    );
    expect(loadClientOnly(A)).toEqual({});
    expect(window.localStorage.getItem('sejong-client-only')).toBeNull();
  });

  it('clearClientOnly는 해당 사용자 키와 메모리 값을 지운다', () => {
    saveClientOnly(A, { income_bracket: 4 });
    saveClientOnly(B, { income_bracket: 7 });
    clearClientOnly(A);
    expect(window.localStorage.getItem(`sejong-client-only:${A}`)).toBeNull();
    expect(loadClientOnly(A)).toEqual({});
    expect(loadClientOnly(B)).toEqual({ income_bracket: 7 });
  });
});
