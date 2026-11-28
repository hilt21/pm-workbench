import { copyFileSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const output = process.env.PMW_REVIEW_PREVIEW === '1' ? 'dist-review' : 'dist';
const lockfile = JSON.parse(readFileSync('package-lock.json', 'utf8'));
const noticePattern = /^(?:licen[cs]e|copying|notice)(?:$|[.-])/i;
const packages = [];
const notices = new Map();

for (const [directory, locked] of Object.entries(lockfile.packages).sort(([a], [b]) => a.localeCompare(b))) {
  if (!directory || locked.dev || !existsSync(join(directory, 'package.json'))) continue;
  const metadata = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8'));
  const label = `${metadata.name}@${metadata.version}`;
  packages.push(`${label} | ${metadata.license ?? locked.license ?? 'See package documentation'}`);
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (!entry.isFile() || !noticePattern.test(entry.name)) continue;
    const body = readFileSync(join(directory, entry.name), 'utf8').trim();
    if (!body) continue;
    let references = notices.get(body);
    if (!references) {
      references = new Set();
      notices.set(body, references);
    }
    references.add(label + '/' + entry.name);
  }
}

for (const filename of ['LICENSE', 'CONTENT-LICENSE.md']) copyFileSync(filename, join(output, filename));
const text = [
  'PM Workbench dependency notices',
  'Based on the installed production dependency graph and packaged license files.',
  'The original code and educational content use the licenses in LICENSE and CONTENT-LICENSE.md.',
  '',
  ...packages,
  ...[...notices].map(([body, references]) => '\n' + [...references].join('\n') + '\n\n' + body),
].join('\n');
writeFileSync(join(output, 'third-party-notices.txt'), text + '\n');
