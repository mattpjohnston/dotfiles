import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = fileURLToPath(new URL("..", import.meta.url));

function git(args) {
  const result = spawnSync("git", args, { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

function historicalSource(t, revision) {
  const commit = revision.split(":")[0];
  if (spawnSync("git", ["cat-file", "-e", `${commit}^{commit}`], { cwd: root }).status !== 0) {
    t.skip(`${commit} is not in this checkout (shallow clone?); skipping its historical fixture`);
    return null;
  }
  return git(["show", revision]);
}

// Shared files run on the Mac and on Fedora. These are the two shapes that
// shipped and then had to be rewritten: a PATH pinned to /opt/homebrew, and a
// command or sed invocation that only BSD/macOS understands.
function sharedMachineViolations(filename, source) {
  const violations = [];
  for (const line of source.split("\n")) {
    if (/^\s*(#|\/\/|--)/.test(line)) continue;
    if (/(?:^|[\s;])(?:export\s+)?PATH=.*\/opt\/homebrew\b/.test(line)) {
      violations.push(
        `${filename}: PATH is set to /opt/homebrew, which is absent on Fedora. Prepend whichever of /opt/homebrew/bin and /home/linuxbrew/.linuxbrew/bin exists, and keep the existing PATH.`,
      );
    }
    for (const match of line.matchAll(/\/opt\/homebrew\/bin\/([A-Za-z0-9._+-]+)/g)) {
      violations.push(
        `${filename}: ${match[0]} exists only on the Mac. Invoke \`${match[1]}\` by name and let PATH resolve it on both machines.`,
      );
    }
    if (/\bsed\s+-i\s+(?:''|"")/.test(line)) {
      violations.push(
        `${filename}: \`sed -i ''\` is BSD sed and exits on Fedora. Pass an attached backup suffix and delete that copy, as sed_inplace does in scripts/sync-pstack.`,
      );
    }
  }
  return violations;
}

test("a Homebrew PATH entry after another directory is rejected", () => {
  const violations = sharedMachineViolations(
    "scripts/example",
    'export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"',
  );
  assert.ok(
    violations.some((violation) => violation.includes("PATH is set to /opt/homebrew")),
    violations.join("\n"),
  );
});

test("BSD sed is rejected whatever the whitespace", () => {
  const violations = sharedMachineViolations("scripts/example", "sed  -i '' -e s/a/b/ file");
  assert.ok(
    violations.some((violation) => violation.includes("sed -i ''")),
    violations.join("\n"),
  );
});

test("sync-pstack at f85bc60 is Mac-only", (t) => {
  const source = historicalSource(t, "f85bc60:scripts/sync-pstack");
  if (source === null) return;
  const violations = sharedMachineViolations("scripts/sync-pstack", source);
  assert.ok(
    violations.some((violation) => violation.includes("PATH is set to /opt/homebrew")),
    violations.join("\n"),
  );
  assert.ok(
    violations.some((violation) => violation.includes("sed -i ''")),
    violations.join("\n"),
  );
});

test("the portable sync-pstack rewrite (500f11e) passes", (t) => {
  const source = historicalSource(t, "500f11e:scripts/sync-pstack");
  if (source === null) return;
  assert.deepEqual(sharedMachineViolations("scripts/sync-pstack", source), []);
});

test("Zed's opencode command before 6dd2c56 is a Mac Homebrew path", (t) => {
  const source = historicalSource(t, "9e903a5:zed/settings.json");
  if (source === null) return;
  const violations = sharedMachineViolations("zed/settings.json", source);
  assert.ok(
    violations.some((violation) => violation.includes("/opt/homebrew/bin/opencode")),
    violations.join("\n"),
  );
});

test("Zed settings after the PATH lookup fix (6dd2c56) pass", (t) => {
  const source = historicalSource(t, "6dd2c56:zed/settings.json");
  if (source === null) return;
  assert.deepEqual(sharedMachineViolations("zed/settings.json", source), []);
});

test("the working tree has no Mac-only Homebrew path or BSD sed", () => {
  const files = git(["ls-files", "-z"]).split("\0").filter(Boolean);
  const violations = [];
  for (const file of files) {
    if (file === "scripts/test-shared-machines.mjs") continue;
    violations.push(...sharedMachineViolations(file, readFileSync(new URL(`../${file}`, import.meta.url), "utf8")));
  }
  assert.deepEqual(violations, []);
});
