import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const tools = new URL('../icons/mineral-clear/tools/', import.meta.url);
const check = fileURLToPath(new URL('check.py', tools));

test('owned Mineral Clear gallery matches its source and preserves profile routing', () => {
  execFileSync('python3', ['-B', check], { stdio: 'inherit' });
});
