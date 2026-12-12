#!/usr/bin/env node
/**
 * Rebuilds the animated guide's character assets (public/animatic/albert-guide) from the files in
 * this folder, through the animatic MCP server. See README.md.
 *
 *   node tools/guide-pipeline/build.mjs            rebuild and write public/animatic/albert-guide
 *   node tools/guide-pipeline/build.mjs --check    rebuild into a temp dir, compare, exit 1 on drift
 *   node tools/guide-pipeline/build.mjs --recut    also re-cut the layers from the source PNG and
 *                                                  compare them with masters/ (--update-masters to keep)
 *
 * Env: ANIMATIC_MCP_DIR (default ~/animatic-mcp), ANIMATIC_NODE (Node >= 22 binary for the server),
 *      GUIDE_PYTHON (default tools/guide-pipeline/.venv/bin/python).
 */
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const OUT = path.join(ROOT, 'public/animatic/albert-guide');
const SOURCE_PNG = path.join(HERE, 'source/guide-original.png');
const MASTERS = path.join(HERE, 'masters');
const CHARACTER_ID = 'albert-guide';
const STATE_MACHINE_ID = 'guide';
/** Shipped layers are 75% of character resolution (character.json keeps character-unit sizes). */
const WEBP = { scale: '75%', quality: '84', alphaQuality: '92' };
/** Reduced-motion still: shown at 144 CSS px tall, so 2x. */
const STILL_HEIGHT = 'x288';

const args = new Set(process.argv.slice(2));
const CHECK = args.has('--check');
const RECUT = args.has('--recut') || args.has('--update-masters');
const UPDATE_MASTERS = args.has('--update-masters');

const ANIMATIC_DIR = process.env.ANIMATIC_MCP_DIR ?? path.join(homedir(), 'animatic-mcp');
const PYTHON = process.env.GUIDE_PYTHON ?? path.join(HERE, '.venv/bin/python');

const log = (...m) => console.log('[guide]', ...m);
function fail(msg) {
  console.error(`[guide] ${msg}`);
  process.exit(1);
}

/** A Node >= 22 binary for the animatic server (it needs 22; this repo's .nvmrc pins 20). */
function node22() {
  if (process.env.ANIMATIC_NODE) return process.env.ANIMATIC_NODE;
  if (Number(process.versions.node.split('.')[0]) >= 22) return process.execPath;
  const nvm = path.join(homedir(), '.nvm/versions/node');
  const v22 = existsSync(nvm)
    ? readdirSync(nvm)
        .filter((v) => Number(v.slice(1).split('.')[0]) >= 22)
        .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
    : [];
  if (!v22.length) fail('Node >= 22 not found: set ANIMATIC_NODE to its binary.');
  return path.join(nvm, v22[0], 'bin/node');
}

function preflight() {
  if (!existsSync(path.join(ANIMATIC_DIR, 'apps/mcp-server/src/index.ts'))) {
    fail(`animatic-mcp not found at ${ANIMATIC_DIR} (git clone https://github.com/albertshkhyan/animatic-mcp, npm install; or set ANIMATIC_MCP_DIR).`);
  }
  if (RECUT && !existsSync(PYTHON)) {
    fail(`Python env missing: python3 -m venv ${path.relative(ROOT, path.join(HERE, '.venv'))} && .venv/bin/pip install -r requirements.txt`);
  }
  for (const bin of ['magick', 'cwebp']) {
    try {
      execFileSync(bin, ['-version'], { stdio: 'ignore' });
    } catch {
      fail(`${bin} not found (brew install imagemagick webp).`);
    }
  }
}

/** Minimal MCP stdio client for the animatic server. */
class Animatic {
  constructor() {
    const node = node22();
    this.child = spawn(node, [path.join(ANIMATIC_DIR, 'node_modules/tsx/dist/cli.mjs'), path.join(ANIMATIC_DIR, 'apps/mcp-server/src/index.ts')], {
      cwd: ANIMATIC_DIR,
      env: { ...process.env, PATH: `${path.dirname(node)}:${process.env.PATH}` },
      stdio: ['pipe', 'pipe', 'inherit'],
    });
    this.pending = new Map();
    this.id = 0;
    let buf = '';
    this.child.stdout.on('data', (d) => {
      buf += d;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim();
        buf = buf.slice(i + 1);
        if (!line) continue;
        const msg = JSON.parse(line);
        if (msg.id != null && this.pending.has(msg.id)) {
          this.pending.get(msg.id)(msg);
          this.pending.delete(msg.id);
        }
      }
    });
  }
  request(method, params) {
    return new Promise((resolve) => {
      const id = ++this.id;
      this.pending.set(id, resolve);
      this.child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    });
  }
  async init() {
    await this.request('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'guide-pipeline', version: '1' } });
    this.child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
  }
  /** Calls a tool and returns its envelope's data; throws on errors. */
  async call(name, args) {
    const msg = await this.request('tools/call', { name, arguments: args });
    if (msg.error) throw new Error(`${name}: ${msg.error.message}`);
    const env = msg.result?.structuredContent ?? JSON.parse(msg.result?.content?.[0]?.text ?? '{}');
    if (msg.result?.isError || env.ok === false) throw new Error(`${name}: ${JSON.stringify(env.data ?? msg.result)}`);
    for (const w of env.warnings ?? []) log(`  warning (${name}): ${w}`);
    return env.data;
  }
  close() {
    this.child.kill();
  }
}

const run = (cmd, argv) => execFileSync(cmd, argv, { stdio: ['ignore', 'pipe', 'inherit'] }).toString();
const tmp = (name) => mkdtempSync(path.join(tmpdir(), `guide-${name}-`));

/** Re-cut the layers from the source PNG (deterministic) and compare with masters/. */
function recut() {
  const work = tmp('cut');
  const raw = path.join(work, 'raw');
  const layers = path.join(work, 'layers');
  log('cutting layers from', path.relative(ROOT, SOURCE_PNG));
  run(PYTHON, [path.join(HERE, 'scripts/cut.py'), SOURCE_PNG, raw]);
  mkdirSync(layers);
  for (const f of readdirSync(raw)) copyFileSync(path.join(raw, f), path.join(layers, f));
  run(PYTHON, [path.join(HERE, 'scripts/cleanup_layers.py'), raw, layers]);
  run(PYTHON, [path.join(HERE, 'scripts/closed_mouth.py'), layers]);
  run(PYTHON, [path.join(HERE, 'scripts/wave_hand.py'), layers]);
  run(PYTHON, [path.join(HERE, 'scripts/restyle.py'), layers]);
  const diff = run(PYTHON, [path.join(HERE, 'scripts/compare_images.py'), layers, MASTERS]).trim();
  if (diff) {
    log('re-cut differs from masters/:\n' + diff);
    if (!UPDATE_MASTERS) fail('run with --update-masters to accept the new cut.');
    rmSync(MASTERS, { recursive: true, force: true });
    mkdirSync(MASTERS);
    for (const f of readdirSync(layers)) if (/\.(png|json)$/.test(f)) copyFileSync(path.join(layers, f), path.join(MASTERS, f));
    log('masters/ updated');
  } else {
    log('re-cut matches masters/ pixel for pixel');
  }
}

/** import_character_layers input: rig.json bones + slots, layer files and positions from masters/. */
function importSpec() {
  const rig = JSON.parse(readFileSync(path.join(HERE, 'character/rig.json'), 'utf8'));
  const manifest = JSON.parse(readFileSync(path.join(MASTERS, 'layers.json'), 'utf8')).layers;
  const layers = rig.slots.map((s) => {
    const m = manifest[s.layer];
    if (!m) fail(`rig.json slot "${s.slot}" names layer "${s.layer}", which masters/layers.json does not have`);
    const l = { slot: s.slot, file: path.join(MASTERS, m.file), bone: s.bone, z: s.z, x: m.x, y: m.y };
    if (s.attachment) l.attachment = s.attachment;
    if (s.isDefault) l.isDefault = true;
    return l;
  });
  return { characterId: rig.characterId, name: rig.name, width: rig.width, height: rig.height, bones: rig.bones, layers, provenance: rig.provenance };
}

async function buildWorkspace(exportDir) {
  const mcp = new Animatic();
  try {
    await mcp.init();
    log('importing layers + rig');
    await mcp.call('import_character_layers', importSpec());

    const presets = JSON.parse(readFileSync(path.join(HERE, 'character/presets.json'), 'utf8'));
    for (const [preset, params] of Object.entries(presets)) {
      await mcp.call('generate_animation', { characterId: CHARACTER_ID, preset, params });
    }
    const clips = run(pythonOrSystem(), [path.join(HERE, 'scripts/clips.py')])
      .split('\n')
      .filter(Boolean)
      .map((l) => JSON.parse(l));
    for (const c of clips) {
      await mcp.call('create_animation_clip', c);
      const v = await mcp.call('validate_animation', { characterId: CHARACTER_ID, clip: c.clip.name });
      if (v?.passed === false || v?.qa?.passed === false) fail(`clip ${c.clip.name} failed QA: ${JSON.stringify(v)}`);
    }
    log(`clips: ${Object.keys(presets).length} presets + ${clips.length} authored`);

    const sm = JSON.parse(readFileSync(path.join(HERE, 'character/state-machine.json'), 'utf8'));
    await mcp.call('create_state_machine', { characterId: CHARACTER_ID, stateMachine: sm });

    const info = await mcp.call('inspect_character', { characterId: CHARACTER_ID });
    const errors = (info.issues ?? []).filter((i) => i.severity === 'error');
    if (errors.length) fail(`rig errors: ${errors.map((e) => e.message).join('; ')}`);

    await mcp.call('export_web_runtime', { characterId: CHARACTER_ID, stateMachineId: STATE_MACHINE_ID, outDir: exportDir });
    log('exported', Object.keys(sm.states).length, 'states');
  } finally {
    mcp.close();
  }
}

/** clips.py only needs the standard library, so system python works without the venv. */
function pythonOrSystem() {
  return existsSync(PYTHON) ? PYTHON : 'python3';
}

/** 75% WebP layers + compact JSON (what the site ships). */
function optimize(exportDir, stageDir) {
  mkdirSync(path.join(stageDir, 'layers'), { recursive: true });
  const work = tmp('webp');
  for (const f of readdirSync(path.join(exportDir, 'layers'))) {
    const src = path.join(exportDir, 'layers', f);
    if (!f.endsWith('.png')) {
      copyFileSync(src, path.join(stageDir, 'layers', f));
      continue;
    }
    const base = f.slice(0, -4);
    const scaled = path.join(work, f);
    run('magick', [src, '-resize', WEBP.scale, '-define', 'png:color-type=6', scaled]);
    run('cwebp', ['-quiet', '-q', WEBP.quality, '-alpha_q', WEBP.alphaQuality, '-m', '6', scaled, '-o', path.join(stageDir, 'layers', `${base}.webp`)]);
  }
  const character = JSON.parse(readFileSync(path.join(exportDir, 'character.json'), 'utf8'));
  for (const slot of character.slots) {
    for (const a of Object.values(slot.attachments)) a.src = a.src.replace(/\.png$/, '.webp');
  }
  writeFileSync(path.join(stageDir, 'character.json'), JSON.stringify(character));
  const sm = JSON.parse(readFileSync(path.join(exportDir, 'state-machine.json'), 'utf8'));
  writeFileSync(path.join(stageDir, 'state-machine.json'), JSON.stringify(sm));
  still(work, stageDir);
}

/**
 * still.webp: the character at rest (default attachments, layer positions from masters/), for
 * visitors with reduced motion. Same art as the animation; the speech bubble is HTML.
 */
function still(work, stageDir) {
  const rig = JSON.parse(readFileSync(path.join(HERE, 'character/rig.json'), 'utf8'));
  const { layers } = JSON.parse(readFileSync(path.join(MASTERS, 'layers.json'), 'utf8'));
  const argv = ['-size', `${rig.width}x${rig.height}`, 'xc:none'];
  for (const s of [...rig.slots].sort((a, b) => a.z - b.z)) {
    if (s.attachment && !s.isDefault) continue;
    const m = layers[s.layer];
    argv.push(path.join(MASTERS, m.file), '-geometry', `+${m.x}+${m.y}`, '-composite');
  }
  const png = path.join(work, 'still.png');
  run('magick', [...argv, '-trim', '+repage', '-resize', STILL_HEIGHT, '-define', 'png:color-type=6', png]);
  run('cwebp', ['-quiet', '-q', WEBP.quality, '-alpha_q', WEBP.alphaQuality, '-m', '6', png, '-o', path.join(stageDir, 'still.webp')]);
}

const listFiles = (dir) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((d) => d.isFile())
    .map((d) => path.relative(dir, path.join(d.parentPath, d.name)))
    .sort();

/** Volatile fields that change on every import. */
function normalize(file, text) {
  const json = JSON.parse(text);
  if (file === 'character.json' && json.provenance) delete json.provenance.importedAt;
  return JSON.stringify(json);
}

function compare(stageDir, outDir) {
  const a = listFiles(stageDir);
  const b = existsSync(outDir) ? listFiles(outDir) : [];
  const problems = [];
  for (const f of a) if (!b.includes(f)) problems.push(`missing in ${path.relative(ROOT, outDir)}: ${f}`);
  for (const f of b) if (!a.includes(f)) problems.push(`not produced by the build: ${f}`);
  const images = [];
  for (const f of a.filter((x) => b.includes(x))) {
    const x = readFileSync(path.join(stageDir, f));
    const y = readFileSync(path.join(outDir, f));
    if (f.endsWith('.json')) {
      if (normalize(f, x.toString()) !== normalize(f, y.toString())) problems.push(`differs: ${f}`);
    } else if (!x.equals(y)) {
      images.push(f);
    }
  }
  if (images.length) {
    // Encoders can differ by version; compare pixels before calling it drift.
    const diff = run(pythonOrSystem(), [path.join(HERE, 'scripts/compare_images.py'), stageDir, outDir, '--tolerance', '2', ...images]).trim();
    if (diff) problems.push(diff);
  }
  return problems;
}

async function main() {
  preflight();
  if (RECUT) recut();
  const exportDir = tmp('export');
  const stageDir = tmp('stage');
  await buildWorkspace(exportDir);
  optimize(exportDir, stageDir);
  const problems = compare(stageDir, OUT);
  if (CHECK) {
    if (problems.length) fail(`committed assets differ from a fresh build:\n  ${problems.join('\n  ')}`);
    log('OK: public/animatic/albert-guide matches a fresh build');
    return;
  }
  if (!problems.length) {
    log('no changes');
    return;
  }
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  for (const f of listFiles(stageDir)) {
    mkdirSync(path.dirname(path.join(OUT, f)), { recursive: true });
    copyFileSync(path.join(stageDir, f), path.join(OUT, f));
  }
  log(`wrote ${path.relative(ROOT, OUT)} (${problems.length} change(s)):\n  ${problems.join('\n  ')}`);
}

main().catch((e) => fail(e.stack ?? String(e)));
