import { fileURLToPath } from 'node:url';
import { readReviewFile } from './review-input.mjs';
import { makeSweep, runSweep, crossingBook, intersectSweeps, relaxThreshold } from './sweep-model.mjs';

const MIB = 1024*1024;
const HELP = [
  'node scripts/sweep.mjs plan NATIVE_PACKET DESIGN_JSON',
  'node scripts/sweep.mjs run PLAN | book PLAN | crossing PLAN NUMBER',
  'node scripts/sweep.mjs intersect PLAN OTHER_PLAN [MORE_PLANS...]',
  'node scripts/sweep.mjs relax TARGET_ID PLAN OTHER_PLAN [MORE_PLANS...]',
  'Use experiment.mjs inspect PACKET to find native row IDs, metric IDs and numeric input paths.',
  'See docs/SWEEPS.md for a worked example.',
].join('\n');

export async function run(argv) {
  const [command,path,arg] = argv;
  if (argv.length === 1 && ['-h','--help'].includes(command)) return HELP;
  if (command === 'intersect' || command === 'relax') {
    const files=argv.slice(command==='relax' ? 2 : 1);
    if (files.length<2 || files.length>12) throw Error(HELP);
    const joint=intersectSweeps(await Promise.all(files.map(file=>readReviewFile(file,2*MIB))));
    return command==='relax' ? relaxThreshold(joint,path) : joint;
  }
  if (command === 'plan' && argv.length === 3) {
    return makeSweep(await readReviewFile(path,MIB),await readReviewFile(arg,32768));
  }
  if (['run','book'].includes(command) && argv.length === 2 || command === 'crossing' && argv.length === 3) {
    const sweep = runSweep(await readReviewFile(path,2*MIB));
    if (command === 'crossing') {
      if (!/^[1-9]\d*$/.test(arg)) throw Error('Expected a positive crossing number.');
      return crossingBook(sweep,Number(arg));
    }
    return command === 'book' ? sweep.book : sweep.result;
  }
  throw Error(HELP);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const output = await run(process.argv.slice(2));
    console.log(typeof output === 'string' ? output : JSON.stringify(output));
  } catch (error) {
    console.error(error.code ? 'Sweep file operation failed (' + error.code + ').' : error.message);
    process.exitCode = 1;
  }
}
