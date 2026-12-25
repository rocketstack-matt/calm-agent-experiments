import { defineConfig } from 'tsup';

// Bundles everything, so that dist runs without node_modules.
export default defineConfig({ entry: ['src/main.ts'], format: ['esm'], target: 'node26', clean: true, noExternal: [/.*/] });
