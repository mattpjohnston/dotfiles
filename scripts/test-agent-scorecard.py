"""Run with: python3 scripts/test-agent-scorecard.py"""

import json
import os
import stat
import subprocess
import tempfile
import time
import unittest
from pathlib import Path

SCRIPT = Path(__file__).with_name("agent-scorecard")


def pr(number, title, lines, created=None, merged=None):
    row = {"number": number, "title": title, "url": f"https://example.test/{number}",
           "additions": lines, "deletions": 0, "repository": {"nameWithOwner": "me/app"}}
    if created is not None:
        row["createdAt"] = created
    if merged is not None:
        row["mergedAt"] = merged
    return row


class Scorecard(unittest.TestCase):
    def run_card(self, prs, prompts, *args, gh_fails=False):
        with tempfile.TemporaryDirectory() as tmp:
            home = Path(tmp)
            history = home / ".claude/history.jsonl"
            history.parent.mkdir()
            history.write_text("not json\n" + "".join(
                json.dumps({"timestamp": at * 1000, "display": text}) + "\n" for at, text in prompts))
            page = {"data": {"search": {"pageInfo": {"hasNextPage": False, "endCursor": None}, "nodes": prs}}}
            (home / "reply.json").write_text(json.dumps(page))
            gh = home / "gh"
            gh.write_text("#!/bin/sh\n" + ("echo no login >&2; exit 1\n" if gh_fails else 'cat "$HOME/reply.json"\n'))
            gh.chmod(gh.stat().st_mode | stat.S_IXUSR)
            env = {**os.environ, "HOME": tmp, "PATH": f"{tmp}:{os.environ['PATH']}"}
            env.pop("PI_CODING_AGENT_DIR", None)
            return subprocess.run([SCRIPT, *args], env=env, capture_output=True, text=True, check=False)

    def test_counts_only_recent_typed_messages(self):
        now = time.time()
        prompts = [(now, "approved"), (now, "what's next?"), (now - 3 * 86400, "old message"),
                   (now, "Review the uncommitted changes"), (now, "/model")]
        prs = [
            pr(1, "feat: a", 10, "2026-12-30T10:00:00Z", "2026-12-30T10:20:00Z"),
            pr(2, "fix: b", 2000, "2026-12-30T11:00:00Z", "2026-12-30T12:00:00Z"),
            pr(3, "chore: inverted", 5, "2026-12-30T12:00:00Z", "2026-12-30T11:50:00Z"),
        ]
        out = self.run_card(prs, prompts, "--json")
        card = json.loads(out.stdout)
        self.assertEqual((card["steering_messages"], card["messages_per_merged_pr"]), (2, 0.67))
        self.assertEqual((card["cycle_minutes_median"], card["cycle_minutes_p90"]), (40.0, 60.0))
        self.assertEqual((card["fix_prs"], card["large_prs"]), (1, 1))
        self.assertEqual(card["read_these"][0]["number"], 2)

        text_out = self.run_card(prs, prompts)
        self.assertEqual(text_out.returncode, 0)
        self.assertIn("Cycle time p50/p90  40m / 60m", text_out.stdout)

    def test_no_merged_prs(self):
        out = self.run_card([], [(time.time(), "approved")])
        self.assertEqual(out.returncode, 0)
        self.assertIn("n/a", out.stdout)

    def test_unusable_day_counts_are_rejected(self):
        for days in ("0", "nan", "inf", "10000000"):
            out = self.run_card([], [], "--days", days)
            self.assertEqual(out.returncode, 2, days)
            self.assertIn("--days must be", out.stderr)

    def test_github_failure_is_reported(self):
        out = self.run_card([], [], gh_fails=True)
        self.assertNotEqual(out.returncode, 0)
        self.assertIn("no login", out.stderr)


if __name__ == "__main__":
    unittest.main()
