import { fileURLToPath } from 'node:url';
import { readReviewFile } from './review-input.mjs';
import { inspectPacket, isolateChanges, makePlan, runExperiment } from './experiment-model.mjs';

const MIB = 1024 * 1024;
const HELP = [
  'node scripts/experiment.mjs inspect PACKET',
  'node scripts/experiment.mjs plan PACKET DESIGN_JSON',
  'node scripts/experiment.mjs run PLAN | book PLAN | isolate PLAN',
  'Write JSON output to a new file to save it. See docs/EXPERIMENTS.md.',
].join('\n');
export async function run(argv) {
  const [command, path, design] = argv;
  if (argv.length === 1 && ['-h','--help'].includes(command)) return HELP;
  if (command === 'inspect' && argv.length === 2) return inspectPacket(await readReviewFile(path,MIB));
  if (command === 'plan' && argv.length === 3) {
    return makePlan(await readReviewFile(path,MIB), await readReviewFile(design,32768));
  }
  if (command === 'isolate' && argv.length === 2) return isolateChanges(await readReviewFile(path,2*MIB));
  if (['run','book'].includes(command) && argv.length === 2) {
    const experiment = runExperiment(await readReviewFile(path,2*MIB));
    return command === 'book' ? experiment.book : experiment.result;
  }
  throw Error(HELP);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const out = await run(process.argv.slice(2));
    console.log(typeof out === 'string' ? out : JSON.stringify(out));
  } catch (err) {
    console.error(err.code ? 'Experiment file operation failed (' + err.code + ').' : err.message);
    process.exitCode = 1;
  }
}
