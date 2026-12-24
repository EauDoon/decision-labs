// Bounded, strict JSON for offline reviewer inputs. File paths come only from argv.
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';

export function parseStrict(bytes) {
  // PowerShell 5.1 can also damage names while it writes UTF-16, so say how to
  // make the file again instead of decoding it.
  if (/^(?:fffe|feff)/.test(Buffer.from(bytes.subarray(0, 2)).toString('hex'))) throw Error('Input is UTF-16, which is how Windows PowerShell 5.1 saves output sent to a file with >. Run the command that made the file again in Command Prompt or PowerShell 7.4 or later, or save the file as UTF-8.');
  const source = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  let value;
  try { value = JSON.parse(source); } catch { throw Error('Invalid JSON input.'); }
  const stack = []; let previous;
  // After JSON.parse validates grammar, a colon always follows an object key.
  for (const [token] of source.matchAll(/"(?:\\.|[^"\\])*"|[{}\[\]:]/gs)) {
    if (token === '{' || token === '[') {
      if (stack.length >= 64) throw Error('JSON input is nested too deeply.');
      stack.push(token === '{' ? new Set() : null);
    } else if (token === '}' || token === ']') stack.pop();
    else if (token === ':') {
      const key = JSON.parse(previous), seen = stack.at(-1);
      if (seen.has(key)) throw Error('Duplicate JSON member.');
      seen.add(key);
    } else previous = token;
  }
  return value;
}

export async function readReviewFile(path, limit) {
  if (!path || /^[\\/]{2}/.test(path) || /:/.test(path.replace(/^[a-z]:[\\/]/i, '')) ||
      path.split(/[\\/]/).some(s => /^(?:con|conin\$|conout\$|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])$/i.test(s.split('.')[0].trimEnd()))) {
    throw Error('Expected an ordinary local path.');
  }
  const file = await open(path, constants.O_RDONLY | (constants.O_NONBLOCK ?? 0));
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.size > limit) throw Error('Expected a regular file within the input limit.');
    const bytes = Buffer.alloc(Math.min(stat.size + 1, limit + 1));
    let n = 0;
    while (n < bytes.length) {
      const { bytesRead } = await file.read(bytes, n, bytes.length - n, null);
      if (!bytesRead) break;
      n += bytesRead;
    }
    if (n > stat.size || n > limit) throw Error('Input exceeded its original size.');
    return parseStrict(bytes.subarray(0, n));
  } finally { await file.close(); }
}
