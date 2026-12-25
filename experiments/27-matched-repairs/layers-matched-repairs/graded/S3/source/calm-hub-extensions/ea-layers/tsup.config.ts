import { defineConfig } from 'tsup';

// Everything is bundled, so the built service runs with Node alone.
export default defineConfig({
  entry: { main: 'src/main.ts' },
  format: ['esm'],
  target: 'node22',
  clean: true,
  noExternal: [/.*/],
});
