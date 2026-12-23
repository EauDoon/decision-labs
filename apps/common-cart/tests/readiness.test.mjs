import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

test("launcher waits for the complete loopback port, including HTTP port 80", (t) => {
  const root = mkdtempSync(join(tmpdir(), "cart-ready-"));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  const scripts = join(root, "scripts");
  mkdirSync(scripts);
  for (const name of ["launch.mjs", "listen-config.mjs"])
    copyFileSync(new URL("../scripts/" + name, import.meta.url), join(scripts, name));
  for (const port of ["80", "4173"]) {
    const stub = 'process.stdout.write("Common Cart is running at http://127.0.0.1:' + port[0] + '");'
      + 'setTimeout(() => console.log("' + port.slice(1) + '"), 50);';
    writeFileSync(join(scripts, "dev-server.mjs"), stub);
    const run = spawnSync(process.execPath, [join(scripts, "launch.mjs"), "--no-open"], {
      encoding: "utf8", env: {...process.env, PORT: port}, timeout: 5000,
    });
    assert.equal(run.status, 0, run.stderr);
    assert.ok(run.stdout.includes("GUI ready at http://127.0.0.1:" + port + "."), run.stdout);
  }
});
