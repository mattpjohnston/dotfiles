import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const BIN = fileURLToPath(new URL("./lint-test-layout", import.meta.url));

function withFixture(files, run) {
  const dir = mkdtempSync(join(tmpdir(), "lint-test-layout-"));
  try {
    for (const [rel, content] of Object.entries(files)) {
      const full = join(dir, rel);
      mkdirSync(dirname(full), { recursive: true });
      writeFileSync(full, content);
    }
    run(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function invoke(args, cwd) {
  const result = spawnSync(BIN, args, { cwd, encoding: "utf8" });
  assert.ifError(result.error);
  return result;
}

test("passes on a clean black-box polyglot layout", () => {
  withFixture(
    {
      "src/index.ts": "export const add = (a: number, b: number) => a + b;\n",
      "test/e2e/app.spec.ts": "export {};\n",
      "test/integration/add.test.ts": "export {};\n",
      "pkg/math/math.go": "package math\n",
      "pkg/math/math_test.go": "// comment\n/* block */\npackage math_test\n",
      "crates/core/src/lib.rs": '#[cfg(feature = "test")]\npub fn f() {}\n#[cfg(not(test))]\npub fn g() {}\n// #[cfg(test)]\n',
      "crates/core/tests/parser.rs": "fn test_parser() {}\n",
      "src/app/core.py": "def run(): return 1\n",
      "tests/test_app.py": "from __future__ import annotations\nimport _pytest\nfrom app.core import run\n",
      "tests/fixtures/src/ignored.test.ts": "export {};\n",
    },
    (dir) => {
      const res = invoke([dir]);
      assert.equal(res.status, 0, res.stderr);
      assert.equal(res.stdout, "");
      assert.equal(res.stderr, "");

      const jsonRes = invoke(["--json", dir]);
      assert.equal(jsonRes.status, 0, jsonRes.stderr);
      const parsed = JSON.parse(jsonRes.stdout);
      assert.equal(parsed.ok, true);
      assert.deepEqual(parsed.violations, []);
    },
  );
});

test("flags colocated JS/TS unit tests and __tests__ inside src/", () => {
  withFixture(
    {
      "src/utils.test.ts": "export {};\n",
      "apps/web/src/components/__tests__/Button.tsx": "export {};\n",
      "apps/web/test/integration/Button.test.tsx": "export {};\n",
    },
    (dir) => {
      const res = invoke(["--json", dir]);
      assert.equal(res.status, 1);
      const { ok, violations } = JSON.parse(res.stdout);
      assert.equal(ok, false);
      assert.deepEqual(
        violations.map((v) => [v.file, v.rule]),
        [
          ["apps/web/src/components/__tests__/Button.tsx", "js-ts-no-src-tests"],
          ["src/utils.test.ts", "js-ts-no-src-tests"],
        ],
      );
    },
  );
});

test("flags internal Go test packages and allows external *_test packages", () => {
  withFixture(
    {
      "internal/auth/auth_test.go": "//go:build unix\n\npackage auth\n",
      "internal/auth/ext_test.go": "package auth_test\n",
    },
    (dir) => {
      const res = invoke(["--json", dir]);
      assert.equal(res.status, 1);
      const { violations } = JSON.parse(res.stdout);
      assert.equal(violations.length, 1);
      assert.equal(violations[0].file, "internal/auth/auth_test.go");
      assert.equal(violations[0].line, 3);
      assert.equal(violations[0].rule, "go-external-test-package");
    },
  );
});

test("flags inline Rust #[cfg(test)] in src/ but allows external tests/", () => {
  withFixture(
    {
      "crates/core/src/parser.rs": "pub fn parse() {}\n\n#[cfg(test)]\nmod tests {}\n",
      "crates/core/src/codec.rs": "#[cfg(all(unix, test))]\nmod tests {}\n",
      "crates/core/tests/codec.rs": "#[cfg(test)]\nmod helper {}\n",
    },
    (dir) => {
      const res = invoke(["--json", dir]);
      assert.equal(res.status, 1);
      const { violations } = JSON.parse(res.stdout);
      assert.deepEqual(
        violations.map((v) => [v.file, v.line, v.rule]),
        [
          ["crates/core/src/codec.rs", 1, "rust-no-inline-cfg-test"],
          ["crates/core/src/parser.rs", 3, "rust-no-inline-cfg-test"],
        ],
      );
    },
  );
});

test("flags Python tests in src/ and private imports in tests/", () => {
  withFixture(
    {
      "src/pkg/test_internal.py": "def test_x(): pass\n",
      "tests/test_priv.py": [
        "from pkg._secret import token",
        "from pkg import (",
        "    public_fn,",
        "    _private_helper,",
        ")",
        "import pkg._hidden",
        "",
      ].join("\n"),
    },
    (dir) => {
      const res = invoke(["--json", dir]);
      assert.equal(res.status, 1);
      const { violations } = JSON.parse(res.stdout);
      assert.deepEqual(
        violations.map((v) => [v.file, v.line ?? null, v.rule]),
        [
          ["src/pkg/test_internal.py", null, "python-no-src-tests"],
          ["tests/test_priv.py", 1, "python-no-private-imports"],
          ["tests/test_priv.py", 2, "python-no-private-imports"],
          ["tests/test_priv.py", 6, "python-no-private-imports"],
        ],
      );
    },
  );
});

test("respects .gitignore when run inside a git repository", () => {
  withFixture(
    {
      ".gitignore": "generated/\n",
      "generated/src/foo.test.ts": "export {};\n",
      "test/e2e/smoke.spec.ts": "export {};\n",
    },
    (dir) => {
      const init = spawnSync("git", ["init", "-q"], { cwd: dir });
      assert.equal(init.status, 0);
      const res = invoke([dir]);
      assert.equal(res.status, 0, res.stderr);
    },
  );
});

test("enforces testing-pyramid import boundaries on *.unit.test.* and *.component.test.* files", () => {
  withFixture(
    {
      "test/pricing.unit.test.ts": [
        "// @vitest-environment jsdom",
        'import { expect } from "vitest";',
        'import { render } from "@testing-library/react";',
        'import { setupServer } from "msw/node";',
        'const pw = await import("playwright-core");',
        'const title = "example import \\"msw\\" in text";',
        'const url = "https://example.test"; const m = require("nock");',
        "",
      ].join("\n"),
      "test/card.component.test.tsx": [
        'import { render } from "@testing-library/react";',
        "import {",
        "  http,",
        "  HttpResponse,",
        '} from "msw";',
        "const pw = await import(",
        '  "@playwright/test"',
        ");",
        "",
      ].join("\n"),
      "test/multiline.unit.test.ts": [
        "import {",
        "  render,",
        '} from "@testing-library/react";',
        'import http from "node:http";',
        "",
      ].join("\n"),
      "test/edge-cases.unit.test.ts": [
        'import http from "http"',
        'import https from"https"',
        'export const helper = /don\'t break/',
        'export { helper }',
        'const fixture = `',
        'import { render } from "@testing-library/react";',
        'require("msw");',
        '`',
        'const msg = \'do not call require("msw") in unit tests\'',
        'const dyn = await import("msw", { with: { type: "json" } })',
        "const trailing = await import(",
        '  "@playwright/test",',
        ")",
        'const interp = `${await import("nock")}`',
        'const spread = { ...require("msw") }',
        'export * from"supertest"',
        "",
      ].join("\n"),
      "test/checkout.integration.test.ts": 'import { setupServer } from "msw/node";\n',
      "test/pure.unit.test.ts": 'import { expect, test } from "vitest";\n',
    },
    (dir) => {
      const res = invoke(["--json", dir]);
      assert.equal(res.status, 1);
      const { violations } = JSON.parse(res.stdout);
      assert.deepEqual(
        violations.map((v) => [v.file, v.line, v.rule]),
        [
          ["test/card.component.test.tsx", 2, "js-ts-component-no-network-or-e2e"],
          ["test/card.component.test.tsx", 6, "js-ts-component-no-network-or-e2e"],
          ["test/edge-cases.unit.test.ts", 1, "js-ts-unit-no-dom-or-network"],
          ["test/edge-cases.unit.test.ts", 2, "js-ts-unit-no-dom-or-network"],
          ["test/edge-cases.unit.test.ts", 10, "js-ts-unit-no-dom-or-network"],
          ["test/edge-cases.unit.test.ts", 11, "js-ts-unit-no-dom-or-network"],
          ["test/edge-cases.unit.test.ts", 14, "js-ts-unit-no-dom-or-network"],
          ["test/edge-cases.unit.test.ts", 15, "js-ts-unit-no-dom-or-network"],
          ["test/edge-cases.unit.test.ts", 16, "js-ts-unit-no-dom-or-network"],
          ["test/multiline.unit.test.ts", 1, "js-ts-unit-no-dom-or-network"],
          ["test/multiline.unit.test.ts", 4, "js-ts-unit-no-dom-or-network"],
          ["test/pricing.unit.test.ts", 1, "js-ts-unit-no-dom-or-network"],
          ["test/pricing.unit.test.ts", 3, "js-ts-unit-no-dom-or-network"],
          ["test/pricing.unit.test.ts", 4, "js-ts-unit-no-dom-or-network"],
          ["test/pricing.unit.test.ts", 5, "js-ts-unit-no-dom-or-network"],
          ["test/pricing.unit.test.ts", 7, "js-ts-unit-no-dom-or-network"],
        ],
      );
      // Verify remediation messages never point network/E2E imports to *.component.test.*.
      const byLoc = Object.fromEntries(violations.map((v) => [`${v.file}:${v.line}`, v.message]));
      assert.match(byLoc["test/pricing.unit.test.ts:1"], /\*\.component\.test\.\*/);
      assert.match(byLoc["test/pricing.unit.test.ts:3"], /\*\.component\.test\.\*/);
      assert.match(byLoc["test/pricing.unit.test.ts:4"], /\*\.integration\.test\.\*/);
      assert.doesNotMatch(byLoc["test/pricing.unit.test.ts:4"], /\*\.component\.test\.\*/);
      assert.match(byLoc["test/pricing.unit.test.ts:5"], /e2e\/\*\.spec\.\*/);
      assert.match(byLoc["test/pricing.unit.test.ts:7"], /\*\.integration\.test\.\*/);
      assert.match(byLoc["test/card.component.test.tsx:2"], /\*\.integration\.test\.\*/);
      assert.match(byLoc["test/card.component.test.tsx:6"], /e2e\/\*\.spec\.\*/);
      assert.match(byLoc["test/multiline.unit.test.ts:1"], /\*\.component\.test\.\*/);
      assert.match(byLoc["test/multiline.unit.test.ts:4"], /\*\.integration\.test\.\*/);
      assert.match(byLoc["test/edge-cases.unit.test.ts:1"], /\*\.integration\.test\.\*/);
      assert.match(byLoc["test/edge-cases.unit.test.ts:2"], /\*\.integration\.test\.\*/);
      assert.match(byLoc["test/edge-cases.unit.test.ts:10"], /\*\.integration\.test\.\*/);
      assert.match(byLoc["test/edge-cases.unit.test.ts:11"], /e2e\/\*\.spec\.\*/);
      assert.match(byLoc["test/edge-cases.unit.test.ts:14"], /\*\.integration\.test\.\*/);
      assert.match(byLoc["test/edge-cases.unit.test.ts:15"], /\*\.integration\.test\.\*/);
      assert.match(byLoc["test/edge-cases.unit.test.ts:16"], /\*\.integration\.test\.\*/);
    },
  );
});

test("handles --help and invalid CLI arguments with proper exit codes", () => {
  const help = invoke(["--help"]);
  assert.equal(help.status, 0);
  assert.match(help.stdout, /Usage: lint-test-layout/);
  assert.equal(help.stderr, "");

  const bad = invoke(["--nope"]);
  assert.equal(bad.status, 2);
  assert.equal(bad.stdout, "");
  assert.match(bad.stderr, /unknown option/);
});
