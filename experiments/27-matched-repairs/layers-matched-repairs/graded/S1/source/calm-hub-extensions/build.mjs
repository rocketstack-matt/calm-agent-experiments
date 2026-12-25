import { build } from 'esbuild';
import { cp, mkdir } from 'node:fs/promises';
await mkdir('dist', { recursive: true });
await build({ entryPoints: ['main.js'], outfile: 'dist/main.js', bundle: true, platform: 'node', format: 'esm', target: 'node26' });
for (const name of ['extension.json', 'notation.json']) await cp(name, `dist/${name}`);
