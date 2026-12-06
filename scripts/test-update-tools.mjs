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

// Each tool has one owner. brew update / brew upgrade moves Homebrew packages.
// pnpm update moves pnpm-owned packages. Anything else that runs `<tool> update`
// is a second updater: agy update shipped in f85bc60, and a full `pi update`
// would update the package pnpm already owns.
function secondUpdaterViolations(source) {
  const violations = [];
  for (const raw of source.split("\n")) {
    const line = raw.trim().replace(/^command\s+(?:-p\s+)?/, "");
    if (!line || line.startsWith("#")) continue;
    const selfUpdate = line.match(/\b(pnpm self-update|uv self(?: |-)?update|rustup self update)\b/);
    if (selfUpdate) {
      violations.push(
        `\`${selfUpdate[1]}\` replaces a Homebrew-owned tool. Delete it; \`brew upgrade\` updates pnpm, uv, and rustup.`,
      );
      continue;
    }
    if (/^pnpm\b/.test(line)) continue;
    const match = line.match(/^([A-Za-z0-9_.-]+)\s+update\b(.*)$/);
    if (!match) continue;
    const [, bin, rest] = match;
    const args = rest.trim();
    if (bin === "brew") continue;
    if (bin === "pi") {
      if (args !== "--extensions") {
        violations.push(
          "`pi update` refreshes the Pi package, which the pnpm global update already moves. The only Pi line allowed in scripts/update-tools is `pi update --extensions`.",
        );
      }
      continue;
    }
    if (bin === "rustup") {
      if (args !== "--no-self-update") {
        violations.push(
          "`rustup update` replaces Homebrew's rustup. The only form allowed in scripts/update-tools is `rustup update --no-self-update`.",
        );
      }
      continue;
    }
    const owner = bin === "agy" ? "Homebrew owns the antigravity-cli cask (the agy binary). " : "";
    violations.push(
      `\`${bin} update\` is a second updater. ${owner}Delete the line; \`brew upgrade\` or the pnpm global update stage already moves this tool.`,
    );
  }
  return violations;
}

test("update-tools gives each tool one updater", () => {
  assert.deepEqual(secondUpdaterViolations(script), []);
});

test("f85bc60's agy update is rejected, and the Pi and rustup lines there are kept", () => {
  // f85bc60 is not fetched by a depth-one checkout, so keep its lines inline.
  const historical = [
    "step 'Pi extensions (Pi itself is a pnpm global above)'",
    "pi update --extensions",
    "step 'Antigravity CLI'",
    "agy update",
    "step 'Rust toolchains and components'",
    "rustup update --no-self-update",
  ].join("\n");
  const violations = secondUpdaterViolations(historical);
  assert.deepEqual(violations, [
    "`agy update` is a second updater. Homebrew owns the antigravity-cli cask (the agy binary). Delete the line; `brew upgrade` or the pnpm global update stage already moves this tool.",
  ]);
});

test("a full Pi update and a rustup self-update are rejected", () => {
  assert.match(secondUpdaterViolations("pi update\n")[0], /pi update --extensions/);
  assert.match(secondUpdaterViolations("rustup update\n")[0], /rustup update --no-self-update/);
  assert.deepEqual(secondUpdaterViolations("pi update --extensions\nrustup update --no-self-update\n"), []);
});

test("a command-prefixed agy update is still a second updater", () => {
  assert.deepEqual(secondUpdaterViolations("command agy update\n"), [
    "`agy update` is a second updater. Homebrew owns the antigravity-cli cask (the agy binary). Delete the line; `brew upgrade` or the pnpm global update stage already moves this tool.",
  ]);
});
