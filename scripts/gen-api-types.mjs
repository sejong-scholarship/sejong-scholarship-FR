// BE의 openapi.json에서 src/api/schema.d.ts를 만든다.
// 셸 문법 없이 node로만 돌려 Windows · macOS · Linux에서 똑같이 동작한다.
//
// 사용법:
//   npm run api:types                       # ../sejong-scholarship-BE/openapi.json
//   npm run api:types -- <openapi.json 경로>  # 다른 위치 (예: worktree에서 작업할 때)
//   또는 환경변수 BE_OPENAPI_PATH
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import openapiTS, { astToString } from 'openapi-typescript';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const defaultInput = path.join('..', 'sejong-scholarship-BE', 'openapi.json');
const input = path.resolve(
  root,
  process.argv[2] ?? process.env.BE_OPENAPI_PATH ?? defaultInput,
);
const output = path.join(root, 'src', 'api', 'schema.d.ts');

let spec;
try {
  spec = await readFile(input, 'utf8');
} catch {
  console.error(`openapi.json을 찾을 수 없습니다: ${input}`);
  console.error(
    'BE 레포를 FR 레포 옆에 두거나, 경로를 인자로 넘기세요: npm run api:types -- <경로>',
  );
  process.exit(1);
}

const ast = await openapiTS(JSON.parse(spec), { cwd: pathToFileURL(input) });
const banner = [
  '// 자동 생성 파일입니다. 직접 고치지 마세요.',
  '// BE openapi.json이 바뀌면 `npm run api:types`로 다시 만듭니다.',
  '',
].join('\n');
const body = astToString(ast).replace(/\r\n/g, '\n');

await mkdir(path.dirname(output), { recursive: true });
await writeFile(output, banner + body, 'utf8');
console.log(`생성: ${path.relative(root, output)} (입력: ${input})`);
