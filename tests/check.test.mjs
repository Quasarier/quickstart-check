import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';

function check(project, ...args) {
  const result = spawnSync(process.execPath, ['scripts/check.mjs', project, ...args], {encoding:'utf8'});
  assert.ok(result.stdout, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(result.status, {review:0, passed:0, failed:1, unsupported:2}[report.status]);
  return report;
}

const cases = {
  working: null, nested: null, 'missing-build':'npm start', 'wrong-folder':'npm test',
  'wrong-script':'npm run demos', 'wrong-entry':'node main.js',
  'missing-lock':'npm ci', 'wrong-order':'npm run build'
};
for (const [name, expected] of Object.entries(cases)) {
  test(name, () => {
    const path = 'examples/' + name;
    let report = check(path, '--run-trusted');
    if (expected) {
      assert.equal(report.status, 'failed', JSON.stringify(report));
      const [first, ...later] = report.steps;
      assert.equal(first.command, expected);
      assert.equal(first.line, 6);
      assert.ok(first.exit > 0);
      assert.ok(later.every(step => step.exit === undefined));
      report = check(path, '--run-trusted', '--readme', path + '/fixed.md');
    }
    assert.equal(report.status, 'passed', JSON.stringify(report));
    assert.match(report.steps.at(-1).stdout, /Demo ready/);
    for (const file of ['dist.js','source.js','package-lock.json']) assert.ok(!existsSync(path+'/'+file));
  });
}
test('default is review only', () => {
  const report = check('examples/missing-build');
  assert.equal(report.status, 'review');
  assert.equal(report.steps[0].exit, undefined);
});
