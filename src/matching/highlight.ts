// 근거 문장(quote)을 공고 본문에서 찾는다. 공백은 정규화해서 비교한다 (스키마 §4 Evidence).

export type Range = { start: number; end: number };

const WS = /\s/;

/** 연속 공백을 한 칸으로 줄인 문자열과, 줄인 문자열 위치 → 원문 위치 대응표 */
function normalize(text: string): { norm: string; map: number[] } {
  let norm = '';
  const map: number[] = [];
  let prevSpace = true; // 앞쪽 공백은 버린다
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i] ?? '';
    if (WS.test(ch)) {
      if (!prevSpace) {
        norm += ' ';
        map.push(i);
        prevSpace = true;
      }
    } else {
      norm += ch;
      map.push(i);
      prevSpace = false;
    }
  }
  return { norm, map };
}

/** 본문에서 quote가 있는 구간(원문 기준 [start, end))을 돌려준다. 없으면 null. */
export function findQuote(body: string, quote: string): Range | null {
  const q = normalize(quote).norm.trim();
  if (!q) return null;
  const { norm, map } = normalize(body);
  const at = norm.indexOf(q);
  if (at < 0) return null;
  const start = map[at];
  const last = map[at + q.length - 1];
  if (start === undefined || last === undefined) return null;
  return { start, end: last + 1 };
}

export type Segment = { text: string; ids: string[] };

/**
 * 본문을 하이라이트 구간 기준으로 나눈다. 구간이 겹치면 겹친 부분은 먼저 온 근거에 붙이고,
 * 완전히 포함된 근거는 포함한 구간에 함께 붙인다.
 */
export function splitBody(
  body: string,
  marks: readonly { id: string; range: Range }[],
): Segment[] {
  const sorted = [...marks].sort(
    (a, b) => a.range.start - b.range.start || b.range.end - a.range.end,
  );
  const out: Segment[] = [];
  let cursor = 0;
  for (const m of sorted) {
    const start = Math.max(m.range.start, cursor);
    if (m.range.end <= start) {
      // 앞 구간에 완전히 포함됨: 그 구간에 함께 붙여 스크롤 대상이 되게 한다
      out.at(-1)?.ids.push(m.id);
      continue;
    }
    if (start > cursor) out.push({ text: body.slice(cursor, start), ids: [] });
    out.push({ text: body.slice(start, m.range.end), ids: [m.id] });
    cursor = m.range.end;
  }
  if (cursor < body.length) out.push({ text: body.slice(cursor), ids: [] });
  return out;
}
