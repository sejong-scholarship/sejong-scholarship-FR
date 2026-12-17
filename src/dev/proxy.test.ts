import { describe, expect, it } from 'vitest';
import { buildProxy } from './proxy';

function labeler(env: Record<string, string>) {
  const proxy = buildProxy(env);
  const key = Object.keys(proxy).find((k) => k.includes('labeling-tool'));
  expect(key).toBeDefined();
  return { key: key as string, opts: proxy[key as string] };
}

describe('vite 프록시 설정', () => {
  it('/labeling-tool은 기본 127.0.0.1:8765로 넘기고 changeOrigin을 켠다', () => {
    const { opts } = labeler({});
    expect(opts?.target).toBe('http://127.0.0.1:8765');
    expect(opts?.changeOrigin).toBe(true);
  });

  it('LABELER_PROXY_TARGET으로 대상을 바꾼다', () => {
    expect(
      labeler({ LABELER_PROXY_TARGET: 'http://127.0.0.1:9999' }).opts?.target,
    ).toBe('http://127.0.0.1:9999');
  });

  it('프리픽스를 떼고 넘기며 키는 /labeling-tool 경로에만 맞는다', () => {
    const { key, opts } = labeler({});
    const rewrite = opts?.rewrite as (p: string) => string;
    expect(rewrite('/labeling-tool/')).toBe('/');
    expect(rewrite('/labeling-tool')).toBe('/');
    expect(rewrite('/labeling-tool/api/notices?labeler=A')).toBe(
      '/api/notices?labeler=A',
    );
    expect(rewrite('/labeling-tool/app.js')).toBe('/app.js');
    const re = new RegExp(key);
    expect(re.test('/labeling-tool/')).toBe(true);
    expect(re.test('/labeling-tool')).toBe(true);
    expect(re.test('/labeling-toolbox')).toBe(false);
  });

  it('기존 /api 프록시는 그대로다', () => {
    const api = buildProxy({ API_PROXY_TARGET: 'http://localhost:4100' })[
      '/api'
    ];
    expect(api?.target).toBe('http://localhost:4100');
    const rewrite = api?.rewrite as (p: string) => string;
    expect(rewrite('/api/health')).toBe('/health');
  });
});
