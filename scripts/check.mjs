import { spawnSync } from 'node:child_process';
import { cpSync, lstatSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({ allowPositionals: true, options: {
  section: {type: 'string'}, readme: {type: 'string'}, 'run-trusted': {type: 'boolean'}
}});

function extract(markdown) {
  const steps = [];
  let depth = 0;
  let fence;
  let shell = false;
  for (const [index, raw] of markdown.split(/\r?\n/).entries()) {
    const line = raw.trim();
    if (fence) {
      if (line.startsWith(fence) && !line.slice(fence.length).replaceAll(fence[0], '')) {
        fence = undefined;
      } else if (depth && shell && line && !line.startsWith('#')) {
        steps.push({line: index + 1, command: line.replace(/^\$\s+/, '')});
      }
      continue;
    }
    const opening = line.match(/^(`{3,}|~{3,})(.*)$/);
    if (opening) {
      fence = opening[1];
      shell = /^(sh|bash|shell|console|powershell|pwsh|cmd)?$/i.test(opening[2].trim());
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (!heading) continue;
    if (depth && heading[1].length <= depth) break;
    const title = heading[2].replace(/\s+#+$/, '').toLowerCase();
    const selected = values.section ? title === values.section.toLowerCase()
      : /^(quick[ -]?start|getting started|installation)$/.test(title);
    if (!depth && selected) depth = heading[1].length;
  }
  if (fence || !steps.length) throw Error('Unclosed fence or no shell steps found. Check --section and README syntax.');
  return steps;
}

function inside(root, path) {
  const part = relative(root, path);
  return !isAbsolute(part) && part !== '..' && !part.startsWith('..' + sep);
}

function supported(command) {
  return /^(npm (ci|install|start|test|run [\w:.-]+|--version)|node (--version|[\w./-]+\.[cm]?js)|cd [\w./-]+)$/.test(command);
}

function run(command, cwd, env) {
  const windows = process.platform === 'win32';
  const child = spawnSync(windows ? process.env.ComSpec : '/bin/sh',
    windows ? ['/d', '/s', '/c', command] : ['-c', command],
    {cwd, env, encoding: 'utf8', timeout: 30000, maxBuffer: 256 * 1024, windowsHide: true});
  return {exit: child.status, stdout: child.stdout?.slice(-3000), stderr: child.stderr?.slice(-3000),
          error: child.error?.message || child.signal || undefined};
}

function replay(root, markdown, report) {
  const scratch = mkdtempSync(join(tmpdir(), 'quickstart-'));
  try {
    const copy = join(scratch, 'project');
    cpSync(root, copy, {recursive: true, filter(path) {
      if (path === root) return true;
      const name = basename(path).toLowerCase();
      if (['.git', 'node_modules', '.npmrc'].includes(name) ||
          (name.startsWith('.env') && name !== '.env.example')) return false;
      if (lstatSync(path).isSymbolicLink()) throw Error('Review symbolic links before replay');
      return true;
    }, dereference: true});
    writeFileSync(join(copy, 'README.md'), markdown);
    let cwd = copy;
    const env = {npm_config_offline: 'true', npm_config_audit: 'false', npm_config_fund: 'false',
                 npm_config_cache: join(scratch, 'cache'), HOME: scratch, USERPROFILE: scratch, CI: 'true'};
    for (const key of ['PATH','SystemRoot','ComSpec','PATHEXT','TEMP','TMP','WINDIR']) {
      if (process.env[key]) env[key] = process.env[key];
    }
    report.npm = run('npm --version', cwd, env).stdout?.trim();
    for (const step of report.steps) {
      if (!step.supported) return 'unsupported';
      if (step.command.startsWith('cd ')) {
        try {
          cwd = realpathSync(resolve(cwd, step.command.slice(3)));
          if (!inside(copy, cwd) || !lstatSync(cwd).isDirectory()) throw Error('Directory outside copy');
          step.exit = 0;
        } catch (error) {
          step.error = error.message;
          return 'failed';
        }
      } else {
        Object.assign(step, run(step.command, cwd, env));
        if (step.exit !== 0 || step.error) return 'failed';
      }
    }
    return 'passed';
  } finally {
    rmSync(scratch, {recursive:true, force:true, maxRetries:3});
  }
}

try {
  if (positionals.length !== 1) throw Error('Expected one project directory');
  const root = realpathSync(positionals[0]);
  const markdown = readFileSync(values.readme || join(root, 'README.md'), 'utf8');
  const steps = extract(markdown).map(step => ({...step, supported: supported(step.command)}));
  const report = {node: process.version, steps};
  report.status = values['run-trusted'] ? replay(root, markdown, report) : 'review';
  console.log(JSON.stringify(report, null, 2));
  if (report.status === 'failed') process.exitCode = 1;
  if (report.status === 'unsupported') process.exitCode = 2;
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}

