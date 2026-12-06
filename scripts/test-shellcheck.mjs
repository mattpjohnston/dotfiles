import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const scriptsDir = fileURLToPath(new URL(".", import.meta.url));
const root = fileURLToPath(new URL("..", import.meta.url));

function gitShow(spec) {
  const result = spawnSync("git", ["show", spec], { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

function hasCommit(rev) {
  return spawnSync("git", ["cat-file", "-e", `${rev}^{commit}`], { cwd: root }).status === 0;
}

function shellcheck(files) {
  const result = spawnSync("shellcheck", files, { encoding: "utf8" });
  assert.notEqual(
    result.error?.code,
    "ENOENT",
    "shellcheck is in the Brewfile. Install it, then re-run this test.",
  );
  assert.ifError(result.error);
  return result;
}

function shellScripts() {
  return readdirSync(scriptsDir)
    .filter((name) => /^#!/.test(readFileSync(join(scriptsDir, name), "utf8")))
    .map((name) => join(scriptsDir, name));
}

test("shellcheck reports the empty CDPATH assignment that a219764 left in both scripts", (t) => {
  const missing = ["a219764", "f85bc60"].filter((rev) => !hasCommit(rev));
  if (missing.length > 0) {
    t.skip(`shallow checkout lacks ${missing.join(", ")}; fetch full history to run this check`);
    return;
  }
  const directory = mkdtempSync(join(tmpdir(), "shellcheck-history-"));
  try {
    for (const spec of ["a219764:scripts/setup-editor-tools", "a219764:scripts/update-tools"]) {
      const file = join(directory, spec.replaceAll(/[:/]/g, "_"));
      writeFileSync(file, gitShow(spec));
      const result = shellcheck([file]);
      assert.notEqual(result.status, 0, spec);
      assert.match(result.stdout, /SC1007/, `${spec}\n${result.stdout}`);
    }
    const fixed = join(directory, "update-tools-f85bc60");
    writeFileSync(fixed, gitShow("f85bc60:scripts/update-tools"));
    const result = shellcheck([fixed]);
    assert.equal(result.status, 0, result.stdout + result.stderr);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("every script under scripts/ passes shellcheck", () => {
  const files = shellScripts();
  assert.ok(files.some((file) => file.endsWith("setup-editor-tools")));
  const result = shellcheck(files);
  assert.equal(result.status, 0, result.stdout + result.stderr);
});
