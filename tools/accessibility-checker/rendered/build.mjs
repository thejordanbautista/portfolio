import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { scan } from './scan.mjs';
import { publicUrl } from './policy.mjs';

// Bundle trusted code at build time. Only the JSON argument varies per scan.
const axe = await readFile('node_modules/axe-core/axe.min.js', 'utf8');
const runner = `async ({page}) => (${scan})(page, __INPUT__, ${publicUrl}, ${JSON.stringify(axe)})`;
const handler = await readFile('worker.mjs', 'utf8');
await mkdir('dist', { recursive: true });
const worker = handler.replace(
  "import { publicUrl } from './policy.mjs';",
  () => `const publicUrl = ${publicUrl};`,
);
if (worker === handler) throw new Error('Missing URL policy import');
await writeFile(
  'dist/_worker.js',
  `${worker}
const runner = ${JSON.stringify(runner)};
export default {fetch(request,env){return handle(request,env.BROWSER,runner);}};
`,
);
