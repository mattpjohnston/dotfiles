import { randomUUID } from "node:crypto";
import { existsSync, promises as fs } from "node:fs";
import * as path from "node:path";
import type { ExtensionAPI, ExtensionCommandContext } from "@earendil-works/pi-coding-agent";

const GHOSTTY_SPLIT_SCRIPT = `on run argv
	set targetCwd to item 1 of argv
	set startupInput to item 2 of argv
	tell application "Ghostty"
		set cfg to new surface configuration
		set initial working directory of cfg to targetCwd
		set initial input of cfg to startupInput
		if (count of windows) > 0 then
			try
				set frontWindow to front window
				set targetTerminal to focused terminal of selected tab of frontWindow
				split targetTerminal direction right with configuration cfg
			on error
				new window with configuration cfg
			end try
		else
			new window with configuration cfg
		end if
		activate
	end tell
end run`;

function shellQuote(value: string): string {
  if (value.length === 0) return "''";
  return `'${value.replace(/'/g, `'"'"'`)}'`;
}

function getPiCommandParts(sessionFile: string | undefined, prompt: string): string[] {
  const currentScript = process.argv[1];
  let base: string[];
  if (currentScript && existsSync(currentScript)) {
    base = [process.execPath, currentScript];
  } else {
    const execName = path.basename(process.execPath).toLowerCase();
    base = /^(node|bun)(\.exe)?$/.test(execName) ? ["pi"] : [process.execPath];
  }

  const parts = [...base];
  if (sessionFile) parts.push("--session", sessionFile);
  if (prompt.length > 0) parts.push("--", prompt);
  return parts;
}

async function createForkedSession(ctx: ExtensionCommandContext): Promise<string | undefined> {
  const sessionFile = ctx.sessionManager.getSessionFile();
  if (!sessionFile) return undefined;

  const sessionDir = path.dirname(sessionFile);
  const branchEntries = ctx.sessionManager.getBranch();
  const currentHeader = ctx.sessionManager.getHeader();
  const timestamp = new Date().toISOString();
  const fileTimestamp = timestamp.replace(/[:.]/g, "-");
  const newSessionId = randomUUID();
  const newSessionFile = path.join(sessionDir, `${fileTimestamp}_${newSessionId}.jsonl`);

  const newHeader = {
    type: "session",
    version: currentHeader?.version ?? 3,
    id: newSessionId,
    timestamp,
    cwd: currentHeader?.cwd ?? ctx.cwd,
    parentSession: sessionFile,
  };

  const lines = `${[JSON.stringify(newHeader), ...branchEntries.map((entry) => JSON.stringify(entry))].join("\n")}\n`;
  await fs.mkdir(sessionDir, { recursive: true });
  await fs.writeFile(newSessionFile, lines, "utf8");
  return newSessionFile;
}

async function openSplit(
  pi: ExtensionAPI,
  cwd: string,
  commandParts: readonly string[],
): Promise<{ target: "Rex" | "Ghostty"; error?: string }> {
  if (process.env.REX_BLOCK || process.env.REX_SERVER) {
    const args = ["split", "--split=right", "--cwd", cwd];
    if (process.env.REX_BLOCK) args.push("--block", process.env.REX_BLOCK);
    args.push("--", ...commandParts);
    const result = await pi.exec("rex", args);
    if (result.code === 0) return { target: "Rex" };
    return {
      target: "Rex",
      error: result.stderr?.trim() || result.stdout?.trim() || `rex exited ${result.code}`,
    };
  }

  if (process.platform === "darwin") {
    const startupInput = `${commandParts.map(shellQuote).join(" ")}\n`;
    const result = await pi.exec("osascript", [
      "-e",
      GHOSTTY_SPLIT_SCRIPT,
      "--",
      cwd,
      startupInput,
    ]);
    if (result.code === 0) return { target: "Ghostty" };
    return {
      target: "Ghostty",
      error: result.stderr?.trim() || result.stdout?.trim() || `osascript exited ${result.code}`,
    };
  }

  return { target: "Rex", error: "/split-fork requires Rex (or Ghostty on macOS)." };
}

export default function splitForkExtension(pi: ExtensionAPI): void {
  pi.registerCommand("split-fork", {
    description:
      "Fork this session into a right-hand Rex split (or Ghostty on macOS). Usage: /split-fork [prompt]",
    handler: async (args, ctx) => {
      const wasBusy = !ctx.isIdle();
      const prompt = args.trim();
      const forkedSessionFile = await createForkedSession(ctx);
      const commandParts = getPiCommandParts(forkedSessionFile, prompt);
      const launched = await openSplit(pi, ctx.cwd, commandParts);

      if (launched.error) {
        ctx.ui.notify(`Failed to launch ${launched.target} split: ${launched.error}`, "error");
        if (forkedSessionFile) {
          ctx.ui.notify(`Forked session created: ${forkedSessionFile}`, "info");
        }
        return;
      }

      if (forkedSessionFile) {
        const fileName = path.basename(forkedSessionFile);
        const suffix = prompt ? " and sent prompt" : "";
        ctx.ui.notify(`Forked to ${fileName} in a ${launched.target} split${suffix}.`, "info");
        if (wasBusy) {
          ctx.ui.notify(
            "Forked from current committed state while in-flight turn continues.",
            "info",
          );
        }
      } else {
        ctx.ui.notify(
          `Opened a new ${launched.target} split (no persisted session to fork).`,
          "warning",
        );
      }
    },
  });
}
