/**
 * encoding-check
 *
 * Guards against a failure that is silent, easy to cause and expensive to
 * notice: a text file getting double-encoded or picking up a byte-order mark.
 *
 * How it happened here: PowerShell's `Get-Content` reads a BOM-less UTF-8 file
 * using the system ANSI codepage, and `Set-Content -Encoding utf8` writes it
 * back as UTF-8 with a BOM. Round-trip a Russian document through that and
 * every Cyrillic character turns into mojibake — the file still opens, still
 * renders as Markdown, and is completely unreadable.
 *
 * The rule that prevents it: edit files with Node or the editor, never with a
 * PowerShell Get-Content/Set-Content round trip. This script is the net under
 * that rule.
 *
 * Patterns below are written as escape sequences on purpose. Spelling them out
 * as literal characters would put mojibake-looking text into this file, which
 * would then trip its own detector — and would smuggle a non-breaking space
 * past the linter.
 *
 * Runs in CI. Exits non-zero on any violation.
 */

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const EXTENSIONS = ['.md', '.ts', '.tsx', '.css', '.json', '.yml', '.yaml', '.html', '.glsl'];

/**
 * Signatures of UTF-8 Cyrillic that was read as a single-byte codepage and
 * re-encoded. Each is a character pair that correct Russian never produces.
 */
const MOJIBAKE: Array<{ pattern: RegExp; note: string }> = [
  // CYRILLIC CAPITAL ER followed by a Latin-1 supplement character.
  { pattern: /\u0420[\u00A0-\u00FF]/, note: 'Cyrillic ER before a Latin-1 character' },
  // CYRILLIC CAPITAL ES followed by a General Punctuation mark.
  { pattern: /\u0421[\u2013-\u201E]/, note: 'Cyrillic ES before a punctuation mark' },
  // LATIN CAPITAL LETTER ETH before a high character: UTF-8 read as Latin-1.
  { pattern: /\u00D0[\u0080-\u04FF]/, note: 'Latin eth before a high character' },
  // An em dash or curly quote, mangled. Distinctive enough to stand on its own.
  { pattern: /\u0432\u0402/, note: 'mangled em dash or quotation mark' },
];

const problems: string[] = [];

const files = execFileSync('git', ['ls-files'], { encoding: 'utf8' })
  .split('\n')
  .map((line) => line.trim())
  .filter((line) => line.length > 0)
  .filter((file) => EXTENSIONS.some((extension) => file.endsWith(extension)));

for (const file of files) {
  let buffer: Buffer;
  try {
    buffer = readFileSync(file);
  } catch {
    continue; // deleted between listing and reading
  }

  if (buffer.length >= 3 && buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf) {
    problems.push(`${file}: starts with a UTF-8 byte-order mark`);
  }

  const text = buffer.toString('utf8');

  if (text.includes('\uFFFD')) {
    problems.push(`${file}: contains a replacement character, so some bytes were not valid UTF-8`);
  }

  for (const { pattern, note } of MOJIBAKE) {
    const match = pattern.exec(text);
    if (!match) continue;

    const excerpt = text.slice(Math.max(0, match.index - 20), match.index + 40).replace(/\s+/g, ' ');
    problems.push(`${file}: looks double-encoded (${note}) near "${excerpt}"`);
    break;
  }
}

console.log(`encoding-check: ${files.length} text file(s)`);

if (problems.length > 0) {
  console.error('');
  for (const problem of problems) {
    console.error(`  FAIL  ${problem}`);
  }
  console.error(
    '\nRecover the file from git rather than repairing it by hand:\n' +
      '  git show <last-good-commit>:<path> > <path>\n' +
      'Then redo the edit with Node or the editor. See docs/DEV-SETUP.md.',
  );
  process.exit(1);
}

console.log('  OK    no byte-order marks and no double-encoded text');
