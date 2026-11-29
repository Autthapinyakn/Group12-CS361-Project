// Build lambda.zip for both functions (handlers functions/api.handler and functions/dbAdmin.handler).
//
//   npm run package               V5 baseline: tsc output + production node_modules
//   npm run package -- --bundle   V6: one minified esbuild bundle per function, no node_modules
//
// Both layouts contain certs/ (RDS CA), migrations/ and sample/ next to functions/, so the same
// CloudFormation template and environment (DB_CA_PATH=/var/task/certs/...) work with either.
import { cpSync, rmSync, mkdirSync, statSync, readdirSync } from 'fs';
import { execSync } from 'child_process';
import path from 'path';

const bundle = process.argv.includes('--bundle');
const stage = '.package';
rmSync(stage, { recursive: true, force: true });
rmSync('lambda.zip', { force: true });
mkdirSync(stage);

if (bundle) {
  const esbuild = await import('esbuild');
  await esbuild.build({
    entryPoints: ['src/functions/api.ts', 'src/functions/dbAdmin.ts'],
    outdir: `${stage}/functions`,
    bundle: true,
    platform: 'node',
    target: 'node22',
    format: 'cjs',
    minify: true,
    sourcemap: false,
    legalComments: 'none',
    external: ['pg-native'], // optional native driver that pg only tries to load on request
    logLevel: 'warning',
  });
  for (const dir of ['certs', 'migrations', 'sample']) cpSync(path.join('dist', dir), path.join(stage, dir), { recursive: true });
} else {
  cpSync('dist', stage, { recursive: true });
  cpSync('package.json', `${stage}/package.json`);
  cpSync('package-lock.json', `${stage}/package-lock.json`);
  execSync('npm ci --omit=dev --ignore-scripts --no-audit --no-fund', { cwd: stage, stdio: 'inherit' });
}

// Windows 10+ ships bsdtar, which writes zip archives with -a; Linux/CloudShell has zip.
const cmd = process.platform === 'win32' ? 'tar -a -c -f ../lambda.zip *' : 'zip -qr ../lambda.zip .';
execSync(cmd, { cwd: stage, stdio: 'inherit', shell: true });
const files = readdirSync(stage, { recursive: true }).length;
rmSync(stage, { recursive: true, force: true });
console.log(`lambda.zip ${(statSync('lambda.zip').size / 1024).toFixed(0)} KB, ${files} entries (${bundle ? 'esbuild bundle' : 'tsc + node_modules'})`);
