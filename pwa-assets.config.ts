import {
  defineConfig,
  minimal2023Preset,
} from '@vite-pwa/assets-generator/config';

// `npm run pwa:icons` — 원본 SVG 하나에서 192·512·maskable·apple-touch PNG와 favicon.ico를 만든다.
// 생성물(public/*.png, favicon.ico)은 커밋한다. 빌드는 이 도구에 의존하지 않는다.
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: minimal2023Preset,
  images: ['public/favicon.svg'],
});
