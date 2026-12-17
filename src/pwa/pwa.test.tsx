import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { pwaOptions } from './options';
import { UpdateBanner } from './UpdateBanner';

const manifest = pwaOptions.manifest as Exclude<
  NonNullable<typeof pwaOptions.manifest>,
  false
>;

describe('PWA 설정', () => {
  it('manifest 필수 필드', () => {
    expect(manifest).toMatchObject({
      name: '세종 장학 매칭',
      short_name: '세종장학',
      lang: 'ko',
      display: 'standalone',
      start_url: '/',
    });
    expect(manifest.theme_color).toMatch(/^#[0-9a-f]{6}$/i);
    expect(manifest.background_color).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it('아이콘 192·512·maskable을 갖는다', () => {
    const icons = manifest.icons ?? [];
    expect(icons.some((i) => i.sizes === '192x192')).toBe(true);
    expect(icons.some((i) => i.sizes === '512x512' && !i.purpose)).toBe(true);
    expect(icons.some((i) => i.purpose === 'maskable')).toBe(true);
  });

  it('새 버전 안내 방식(prompt)이고 개발 서버에서는 서비스 워커가 꺼져 있다', () => {
    expect(pwaOptions.registerType).toBe('prompt');
    expect(pwaOptions.devOptions?.enabled).toBe(false);
  });

  it('서비스 워커가 /api를 캐시하지 않는다 (runtimeCaching 없음, navigateFallback 제외)', () => {
    const wb = pwaOptions.workbox!;
    expect(wb.runtimeCaching ?? []).toEqual([]);
    const deny = wb.navigateFallbackDenylist ?? [];
    expect(deny.some((re) => re.test('/api/me/judgments'))).toBe(true);
    expect(deny.some((re) => re.test('/api'))).toBe(true);
    expect(deny.some((re) => re.test('/calendar'))).toBe(false);
    // precache는 정적 자산 확장자만
    expect(wb.globPatterns?.join(',')).not.toMatch(/json|api/);
  });
});

describe('새 버전 안내', () => {
  it('문구와 새로고침·나중에 버튼', async () => {
    const onRefresh = vi.fn();
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<UpdateBanner onRefresh={onRefresh} onClose={onClose} />);
    expect(screen.getByRole('status')).toHaveTextContent(
      '새 버전이 있습니다 — 새로고침',
    );
    await user.click(screen.getByRole('button', { name: '새로고침' }));
    await user.click(screen.getByRole('button', { name: '나중에' }));
    expect(onRefresh).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
  });
});
