import { readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const engines = JSON.parse(readFileSync(path.join(root, 'integrations/engines.json'), 'utf8'));
const ids = ['leonida', ...Object.keys(engines)];

function usage() {
  return 'Usage: node integrations/engines.mjs <list|status|plan|build|test> [engine|all] [--release]\nEngines: ' + ids.join(', ');
}

function checkout(id) {
  return path.join(root, 'integrations', 'upstreams', id);
}

function verify(id) {
  if (id === 'leonida') return { ok: true, detail: 'host checkout' };
  const dir = checkout(id);
  // Checking for a .git file prevents git from accidentally resolving the parent repository.
  if (!existsSync(path.join(dir, '.git'))) return { ok: false, detail: 'not initialized' };
  const result = spawnSync('git', ['-C', dir, 'rev-parse', 'HEAD'], { encoding: 'utf8' });
  const head = result.stdout?.trim();
  if (result.status !== 0 || head !== engines[id].commit)
    return { ok: false, detail: 'expected ' + engines[id].commit + ', found ' + (head || 'unknown') };
  if (!existsSync(path.join(dir, engines[id].workspace, 'Cargo.toml')))
    return { ok: false, detail: 'missing Cargo workspace' };
  return { ok: true, detail: head };
}

function steps(id, operation, release) {
  const buildRoot = path.join(root, '.integration-build', id);
  if (id === 'leonida') {
    const config = release ? 'Release' : 'Debug';
    const configure = ['cmake', ['-S', path.join(root, 'runtime'), '-B', buildRoot, '-DCMAKE_BUILD_TYPE=' + config]];
    const build = ['cmake', ['--build', buildRoot, '--config', config]];
    return operation === 'test'
      ? [configure, build, ['ctest', ['--test-dir', buildRoot, '-C', config, '--output-on-failure']]]
      : [configure, build];
  }
  const workspace = path.resolve(checkout(id), engines[id].workspace);
  const args = [operation === 'test' ? 'test' : 'build', '--locked', '--manifest-path', path.join(workspace, 'Cargo.toml')];
  if (release) args.push('--release');
  return [['cargo', args, { CARGO_TARGET_DIR: path.join(buildRoot, 'cargo') }, workspace]];
}

function main(argv) {
  const release = argv.includes('--release');
  const positional = argv.filter(a => a !== '--release');
  const [command, id] = positional;
  if (positional.length > 2 || !['list', 'status', 'plan', 'build', 'test'].includes(command) ||
      (id && id !== 'all' && !ids.includes(id)) || (['plan', 'build', 'test'].includes(command) && !id) ||
      (command === 'list' && id)) throw new Error(usage());
  if (command === 'list') {
    for (const name of ids) console.log(name);
    return;
  }
  if (command === 'status') {
    let failed = false;
    for (const name of id && id !== 'all' ? [id] : ids) {
      const result = verify(name);
      console.log(name + '  ' + (result.ok ? 'OK' : 'ERROR') + '  ' + result.detail);
      failed ||= !result.ok;
    }
    if (failed) process.exitCode = 1;
    return;
  }
  const operation = command === 'test' ? 'test' : 'build';
  for (const name of id === 'all' ? ids : [id]) {
    if (command !== 'plan') {
      const result = verify(name);
      if (!result.ok) throw new Error(name + ': ' + result.detail + '. Initialize the pinned submodule first.');
    }
    console.log('[' + name + ']');
    for (const [program, args, env, cwd] of steps(name, operation, release)) {
      console.log([program, ...args].map(a => JSON.stringify(a)).join(' '));
      if (command === 'plan') continue;
      const result = spawnSync(program, args, {
        cwd: cwd || root, env: { ...process.env, ...env }, stdio: 'inherit', shell: false
      });
      if (result.error) throw result.error;
      if (result.status !== 0) throw new Error(program + ' failed (' + (result.status ?? result.signal) + ')');
    }
  }
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
