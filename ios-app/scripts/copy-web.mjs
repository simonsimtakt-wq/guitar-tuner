// Copies the web app (repo root) into ios-app/www, the folder Capacitor packs into the iOS app.
// The web app itself stays untouched. Run via `npm run sync` (copies, then `cap sync ios`).
// Source of truth for the file list is the service worker's SHELL in sw.js, plus the whole
// icons/ and sounds/ folders (licences included). Missing files stop the script.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..', '..');
const www = resolve(here, '..', 'www');

const sw = readFileSync(join(root, 'sw.js'), 'utf8');
const shell = /const (?:APP_SHELL|SHELL) = \[([\s\S]*?)\];/.exec(sw);
if (!shell) throw new Error('APP_SHELL/SHELL-Liste in sw.js nicht gefunden');
const files = [...shell[1].matchAll(/'\.\/([^']*)'/g)].map((m) => m[1]).filter(Boolean);

rmSync(www, { recursive: true, force: true });
mkdirSync(www, { recursive: true });
// The electric guitar recordings (sounds/egit-*.mp3) are GPL v3, which does not fit the App Store terms.
// Without them the app plays its modelled guitar string instead. `MIT_GPL=1 npm run sync` keeps them.
const withGpl = process.argv.includes('--mit-gpl') || process.env.MIT_GPL === '1';
const gpl = (src) => /[\\/](egit-[^\\/]*\.mp3|LIZENZ-GPL\.txt)$/.test(src);
for (const dir of ['icons', 'sounds']) cpSync(join(root, dir), join(www, dir), { recursive: true, filter: (src) => withGpl || !gpl(src) });
let missing = 0;
for (const f of files) {
  const src = join(root, f);
  if (!existsSync(src)) { console.error('Fehlt: ' + f); missing++; continue; }
  mkdirSync(dirname(join(www, f)), { recursive: true });
  cpSync(src, join(www, f));
}
if (missing) process.exit(1);

let n = 0, bytes = 0;
(function walk(d) { for (const e of readdirSync(d)) { const p = join(d, e); const s = statSync(p); if (s.isDirectory()) walk(p); else { n++; bytes += s.size; } } })(www);
const version = (/const VERSION = '([^']+)'/.exec(sw) || [])[1] || '?';
// The app has no service worker here, so „Fehler melden“ reads its version from this file.
writeFileSync(join(www, 'version.txt'), version + '\n');
console.log(`Web-App ${version} nach ios-app/www kopiert: ${n} Dateien, ${(bytes / 1048576).toFixed(1)} MB` + (withGpl ? ' (mit GPL-Klängen)' : ', ohne GPL-Klänge der E-Gitarre'));
