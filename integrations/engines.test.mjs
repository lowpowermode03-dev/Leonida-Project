import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const registry = JSON.parse(readFileSync(new URL('./engines.json', import.meta.url), 'utf8'));
function run(...args) {
  return spawnSync(process.execPath, ['integrations/engines.mjs', ...args], {
    cwd: root, encoding: 'utf8'
  });
}

test('list includes the host and every upstream', () => {
  const result = run('list');
  assert.equal(result.status, 0);
  assert.deepEqual(result.stdout.trim().split(/\r?\n/), ['leonida', ...Object.keys(registry)]);
});

test('plans include the appropriate build tools', () => {
  const result = run('plan', 'all', '--release');
  assert.equal(result.status, 0);
  assert.match(result.stdout, /cmake/);
  assert.match(result.stdout, /cargo/);
  for (const id of Object.keys(registry)) assert.ok(result.stdout.includes('[' + id + ']'));
});

test('rejects unknown engines and missing arguments', () => {
  assert.notEqual(run('build', 'unknown').status, 0);
  assert.notEqual(run('build').status, 0);
});

test('registry matches the committed submodule entries', () => {
  for (const [id, entry] of Object.entries(registry)) {
    const result = spawnSync('git', ['ls-files', '--stage', '--', 'integrations/upstreams/' + id], {
      cwd: root, encoding: 'utf8'
    });
    assert.equal(result.status, 0);
    assert.ok(result.stdout.startsWith('160000 ' + entry.commit + ' 0\t'), id);
  }
});
