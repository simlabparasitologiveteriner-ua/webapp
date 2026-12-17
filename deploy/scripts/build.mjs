import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checkOnly = process.argv.includes('--check');

function assertFile(rel) {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) throw new Error(`Missing required file: ${rel}`);
  return full;
}

const indexPath = assertFile('index.html');
const cssPath = assertFile('assets/css/simlab.css');
const jsPath = assertFile('assets/js/simlab-app.js');
const swPath = assertFile('sw.js');
const manifestPath = assertFile('manifest.webmanifest');

execFileSync(process.execPath, ['--check', jsPath], { stdio: 'inherit' });
execFileSync(process.execPath, ['--check', swPath], { stdio: 'inherit' });

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
if (!manifest.name || !manifest.start_url) {
  throw new Error('manifest.webmanifest missing name or start_url');
}

const jsSrc = fs.readFileSync(jsPath, 'utf8');
if (!/anonKey:\s*''/.test(jsSrc)) {
  throw new Error('SUPABASE_CONFIG.anonKey must remain empty in source.');
}

console.log('SIMLAB build checks passed (JS syntax, SW syntax, PWA manifest, security).');

if (!checkOnly) {
  const distDir = path.join(root, 'dist');
  fs.mkdirSync(distDir, { recursive: true });
  const html = fs.readFileSync(indexPath, 'utf8');
  const css = fs.readFileSync(cssPath, 'utf8');
  const bundled = html
    .replace('<link rel="stylesheet" href="./assets/css/simlab.css" />', `<style>
${css}
</style>`)
    .replace('<script src="./assets/js/simlab-app.js" defer></script>', `<script>
${jsSrc}
</script>`);
  fs.writeFileSync(path.join(distDir, 'simlab_parasitologi.html'), bundled, 'utf8');
  console.log('Single-file bundle written to dist/simlab_parasitologi.html');
}
