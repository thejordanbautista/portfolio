import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';

await build({
  entryPoints: ['extension.mjs'],
  outfile: 'dist/extension.cjs',
  platform: 'node',
  target: 'node18',
  external: ['vscode'],
  bundle: true,
  minify: true,
});

const notices = await Promise.all(['parse5', 'entities'].map(async name =>
  name + '\n' + await readFile('../../../node_modules/' + name + '/LICENSE', 'utf8')
));
await writeFile('dist/THIRD-PARTY.txt', notices.join('\n'));
