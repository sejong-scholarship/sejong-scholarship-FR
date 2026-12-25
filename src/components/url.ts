/** http·https 주소만 허용한다. javascript:·data: 등은 링크로 만들지 않는다. */
export function isHttpUrl(url: string): boolean {
  try {
    const { protocol } = new URL(url);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}
