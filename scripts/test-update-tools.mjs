import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const script = readFileSync(new URL("./update-tools", import.meta.url), "utf8");

function run(command, env) {
  const result = spawnSync("sh", ["-eu", "-c", command], {
    env: { ...process.env, ...env },
    encoding: "utf8",
    timeout: 60_000,
  });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  return result.stdout;
}

function withFixture(check) {
  const directory = mkdtempSync(join(tmpdir(), "update-tools-test-"));
  try {
    check(directory);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

test("Homebrew upgrades installed packages outside the shared Brewfile too", () => {
  const stage = script.split("step 'pnpm Node LTS and global applications'")[0];
  assert.match(stage, /^brew update$/m);
  assert.match(stage, /\bbrew upgrade --greedy-auto-updates$/m);
});

test("global update advances every application but keeps the pinned Node runtime", () => {
  withFixture((directory) => {
    const env = { PNPM_HOME: directory, PATH: `${directory}/bin:${process.env.PATH}` };
    run("pnpm add -g is-number@6.0.0 && pnpm add -g is-odd@2.0.0 && pnpm runtime set node 22 -g", env);
    const command = script.split("pnpm runtime set node lts -g\n")[1]?.split("\nstep ")[0];
    assert.ok(command, "global update stage must exist");
    run(command, env);
    const versions = Object.assign(
      {},
      ...JSON.parse(run("pnpm list -g --json", env)).map((entry) => entry.dependencies ?? {}),
    );
    assert.equal(versions["is-number"].version, "7.0.0");
    assert.equal(versions["is-odd"].version, "3.0.1");
    assert.match(run("node --version", env), /^v22\./);
  });
});

test("editor updates advance tools but keep the Astro SDK within its declared range", () => {
  withFixture((directory) => {
    const commands = script
      .split("\n")
      .filter((line) => line.startsWith('pnpm --dir "$repo/editor-tools" update '))
      .map((line) => line.replace('"$repo/editor-tools"', '"$fixture"'));
    assert.equal(commands.length, 2);
    writeFileSync(
      join(directory, "package.json"),
      JSON.stringify({
        private: true,
        dependencies: { "is-number": "6.0.0", typescript: "~6.0.2" },
      }),
    );
    const dependencies = () =>
      JSON.parse(readFileSync(join(directory, "package.json"), "utf8")).dependencies;
    run(`${commands[0]} --lockfile-only --ignore-scripts`, { fixture: directory });
    assert.equal(dependencies()["is-number"], "7.0.0");
    assert.equal(dependencies().typescript, "~6.0.2");
    run(`${commands[1]} --lockfile-only --ignore-scripts`, { fixture: directory });
    assert.match(dependencies().typescript, /^~6\.0\./);
  });
});

test("Pi only updates extensions; pnpm owns the Pi package", () => {
  const stage = script.split("step 'Pi extensions (Pi itself is a pnpm global above)'\n")[1]?.split("\nstep ")[0];
  assert.ok(stage, "Pi update stage must exist");
  const output = run(`pi() { printf '%s\\n' "$*"; }\n${stage}`);
  assert.equal(output, "update --extensions\n");
});

test("Homebrew owns Antigravity CLI instead of self-updating via agy", () => {
  assert.doesNotMatch(script, /^\s*agy update\b/m);
});
