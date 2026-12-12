#!/usr/bin/env node
/**
 * Bundles the Animatic web runtime (runtime/src, MIT, upstream @ 7117287 + local.patch) into
 * src/vendor/animatic/animatic-runtime.js with the repo's esbuild.
 *
 *   node tools/guide-pipeline/runtime/build-runtime.mjs          rebuild the vendored bundle
 *   node tools/guide-pipeline/runtime/build-runtime.mjs --check  exit 1 if the bundle is stale
 *
 * The bundle is plain ESM with react / zod external. Types live in animatic-runtime.d.ts (hand
 * written: the app's tsconfig uses erasableSyntaxOnly, which the runtime's sources do not follow).
 */
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../..');
const SRC = path.join(HERE, 'src');
const OUT = path.join(ROOT, 'src/vendor/animatic/animatic-runtime.js');

const BANNER = `/**
 * Animatic web runtime (@animatic/core + @animatic/web-runtime + @animatic/react), bundled.
 * Source: https://github.com/albertshkhyan/animatic-mcp (MIT) @ 7117287, packages/{core,web-runtime,react}/src.
 * Local patch: core/skeleton.ts clamps bone scale to >= 0.02 so stacked additive clips (blink over
 * a wink) cannot mirror a part; core/mixer.ts lets additive clips switch slot attachments (the
 * guide's open waving hand).
 * Rebuild: esbuild entry.ts --bundle --format=esm --target=es2020 --jsx=automatic
 *   --external:react --external:react/jsx-runtime --external:zod
 *   --alias:@animatic/core=./core/index.ts --alias:@animatic/web-runtime=./web-runtime/index.ts
 * Character assets: public/animatic/albert-guide (exported with animatic-mcp export_web_runtime).
 */`;

const result = await build({
  absWorkingDir: SRC,
  entryPoints: ['entry.ts'],
  bundle: true,
  format: 'esm',
  target: 'es2020',
  jsx: 'automatic',
  external: ['react', 'react/jsx-runtime', 'zod'],
  alias: { '@animatic/core': './core/index.ts', '@animatic/web-runtime': './web-runtime/index.ts' },
  banner: { js: BANNER },
  // Same compiler options as upstream (tsconfig.base.json); esbuild is pinned in package.json.
  tsconfigRaw: { compilerOptions: { target: 'ES2022' } },
  write: false,
  logLevel: 'warning',
});
const code = result.outputFiles[0].text;

if (process.argv.includes('--check')) {
  if (readFileSync(OUT, 'utf8') !== code) {
    console.error('[runtime] src/vendor/animatic/animatic-runtime.js is stale: run node tools/guide-pipeline/runtime/build-runtime.mjs');
    process.exit(1);
  }
  console.log('[runtime] OK: vendored bundle matches runtime/src');
} else {
  writeFileSync(OUT, code);
  console.log(`[runtime] wrote ${path.relative(ROOT, OUT)} (${(code.length / 1024).toFixed(1)} KB)`);
}
