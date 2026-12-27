// Checks the authored exercises by running them, so a wrong answer key can't ship
const test = require('node:test');
const assert = require('node:assert');
const vm = require('node:vm');
const { execFileSync, spawnSync } = require('node:child_process');
const { normalizeOutput } = require('../lib/grading');

const courses = [require('../content/python'), require('../content/javascript')];
const exercises = courses.flatMap(c => c.lectures.flatMap(l => l.exercises.map(e => ({ ...e, runtime: c.runtime }))));
const python = ['python3', 'python'].find(cmd => spawnSync(cmd, ['--version']).status === 0);

const printed = (code) => {
  const lines = [];
  vm.runInNewContext(code, { console: { log: (...a) => lines.push(a.map(String).join(' ')) } });
  return lines.join('\n');
};
const passes = (code, tests) => tests.every(t => {
  try { return JSON.stringify(vm.runInNewContext(`${code}\n;(${t.call})`, {}, { timeout: 500 })) === JSON.stringify(t.expect); }
  catch { return false; }
});

test('exercise ids are unique and choice answers exist', () => {
  assert.strictEqual(new Set(exercises.map(e => e.slug)).size, exercises.length);
  for (const e of exercises.filter(x => x.options)) assert.ok(e.options[e.answer] !== undefined, e.slug);
});

test('JavaScript output answers match a real run', () => {
  for (const e of exercises.filter(x => x.type === 'output' && x.runtime === 'javascript')) {
    assert.strictEqual(normalizeOutput(printed(e.code)), e.answer, e.slug);
  }
});

test('Python output answers match a real run', { skip: !python && 'Python is not installed' }, () => {
  for (const e of exercises.filter(x => x.type === 'output' && x.runtime === 'python')) {
    assert.strictEqual(normalizeOutput(execFileSync(python, ['-c', e.code], { encoding: 'utf8' })), e.answer, e.slug);
  }
});

test('every coding solution passes its tests and every starter fails them', () => {
  for (const e of exercises.filter(x => x.tests)) {
    assert.ok(passes(e.solution, e.tests), `${e.slug}: solution`);
    assert.ok(!passes(e.starter, e.tests), `${e.slug}: starter already passes`);
  }
});
