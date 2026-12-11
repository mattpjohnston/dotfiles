import { execFile } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { type Api, complete, type Model, type UserMessage } from "@earendil-works/pi-ai";
import type {
  ExtensionAPI,
  ExtensionContext,
  ModelRegistry,
} from "@earendil-works/pi-coding-agent";

const STATE_TYPE = "frontier-goal";
const UI_MESSAGE_TYPE = "goal-ui";
const CONTINUATION_MESSAGE_TYPE = "goal-continuation";
const MAX_OBJECTIVE_CHARS = 4_000;
const DEFAULT_MAX_TURNS = 25;
const STALL_LIMIT = 3;
const MAX_TRANSIENT_RETRIES = 3;
const CHECK_TIMEOUT_MS = 120_000;
const CHECK_OUTPUT_CAP = 6_000;
const TRANSCRIPT_CAP = 24_000;

const PREFERRED_EVALUATORS: ReadonlyArray<readonly [string, string]> = [
  ["google-ai-ultra", "gemini-4-neon"],
  ["openai", "gpt-6.2-astra"],
  ["claude-bridge", "claude-haiku-5-5"],
  ["opencode-go", "claude-haiku-5-5"],
  ["openrouter", "google/gemini-4-neon"],
];

const CLEAR_ALIASES = new Set(["clear", "stop", "off", "reset", "none", "cancel"]);

type GoalStatus =
  | "active"
  | "paused"
  | "stalled"
  | "usageLimited"
  | "budgetLimited"
  | "complete"
  | "impossible";
type EvalVerdict = "met" | "not_yet_met" | "impossible";
type AssistantErrorKind = "unrecoverable" | "usage" | "transient" | "other";

interface Goal {
  id: string;
  objective: string;
  checkCmd?: string;
  status: GoalStatus;
  maxTurns: number;
  turns: number;
  tokenBudget?: number;
  tokensUsed: number;
  timeUsedSeconds: number;
  consecutiveNoToolTurns: number;
  consecutiveSameCheckFails: number;
  lastCheckFailHash?: string;
  transientRetries: number;
  lastVerdict?: EvalVerdict;
  lastReason?: string;
  createdAt: number;
  updatedAt: number;
}

interface PersistedGoalEntry {
  version: 1;
  action: "set" | "edit" | "update" | "clear";
  goal: Goal | null;
}

interface CheckResult {
  exitCode: number;
  output: string;
  timedOut: boolean;
}

interface EvalResult {
  verdict: EvalVerdict;
  reason: string;
}

interface AssistantTurnSummary {
  stopReason?: string;
  errorMessage?: string;
}

interface TurnMetrics {
  tokens: number;
  toolCalls: number;
  lastAssistant?: AssistantTurnSummary;
}

interface ParsedGoalFlags {
  checkCmd?: string;
  maxTurns?: number;
  tokenBudget?: number;
  objective: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isGoalStatus(value: unknown): value is GoalStatus {
  return (
    value === "active" ||
    value === "paused" ||
    value === "stalled" ||
    value === "usageLimited" ||
    value === "budgetLimited" ||
    value === "complete" ||
    value === "impossible"
  );
}

function isEvalVerdict(value: unknown): value is EvalVerdict {
  return value === "met" || value === "not_yet_met" || value === "impossible";
}

function parsePersistedGoal(data: unknown): Goal | null {
  if (!isRecord(data)) return null;
  const raw = data.goal;
  if (!isRecord(raw)) return null;
  if (
    typeof raw.id !== "string" ||
    typeof raw.objective !== "string" ||
    !isGoalStatus(raw.status) ||
    typeof raw.maxTurns !== "number" ||
    typeof raw.turns !== "number" ||
    typeof raw.tokensUsed !== "number" ||
    typeof raw.timeUsedSeconds !== "number" ||
    typeof raw.consecutiveNoToolTurns !== "number" ||
    typeof raw.consecutiveSameCheckFails !== "number" ||
    typeof raw.transientRetries !== "number" ||
    typeof raw.createdAt !== "number" ||
    typeof raw.updatedAt !== "number"
  ) {
    return null;
  }
  return {
    id: raw.id,
    objective: raw.objective,
    checkCmd: typeof raw.checkCmd === "string" ? raw.checkCmd : undefined,
    status: raw.status,
    maxTurns: raw.maxTurns,
    turns: raw.turns,
    tokenBudget: typeof raw.tokenBudget === "number" ? raw.tokenBudget : undefined,
    tokensUsed: raw.tokensUsed,
    timeUsedSeconds: raw.timeUsedSeconds,
    consecutiveNoToolTurns: raw.consecutiveNoToolTurns,
    consecutiveSameCheckFails: raw.consecutiveSameCheckFails,
    lastCheckFailHash:
      typeof raw.lastCheckFailHash === "string" ? raw.lastCheckFailHash : undefined,
    transientRetries: raw.transientRetries,
    lastVerdict: isEvalVerdict(raw.lastVerdict) ? raw.lastVerdict : undefined,
    lastReason: typeof raw.lastReason === "string" ? raw.lastReason : undefined,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

function escapeXml(input: string): string {
  return input.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function formatTokensCompact(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${Math.round(value / 1_000)}k`;
  return String(value);
}

function formatElapsed(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${h}h${m}m`;
  if (m > 0) return `${m}m${rem}s`;
  return `${rem}s`;
}

function formatTurnCount(count: number): string {
  return `${count} ${count === 1 ? "turn" : "turns"}`;
}

function shellTokenize(input: string): string[] {
  const tokens: string[] = [];
  let cur = "";
  let quote: "'" | '"' | null = null;
  let escaped = false;
  for (const ch of input) {
    if (escaped) {
      cur += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\" && quote !== "'") {
      escaped = true;
      continue;
    }
    if (quote) {
      if (ch === quote) quote = null;
      else cur += ch;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      continue;
    }
    if (/\s/.test(ch)) {
      if (cur.length > 0) {
        tokens.push(cur);
        cur = "";
      }
      continue;
    }
    cur += ch;
  }
  if (cur.length > 0) tokens.push(cur);
  return tokens;
}

function parsePositiveInt(raw: string, flagName: string): number {
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0) {
    throw new Error(`${flagName} must be a positive integer`);
  }
  return n;
}

function parseGoalFlags(rawArgs: string): ParsedGoalFlags {
  const tokens = shellTokenize(rawArgs);
  let checkCmd: string | undefined;
  let maxTurns: number | undefined;
  let tokenBudget: number | undefined;
  const rest: string[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok === undefined) continue;
    const next = tokens[i + 1];
    if (tok === "--check" && next !== undefined) {
      checkCmd = next;
      i++;
    } else if (tok.startsWith("--check=")) {
      checkCmd = tok.slice("--check=".length);
    } else if ((tok === "--max-turns" || tok === "--turns") && next !== undefined) {
      maxTurns = parsePositiveInt(next, "--max-turns");
      i++;
    } else if (tok.startsWith("--max-turns=")) {
      maxTurns = parsePositiveInt(tok.slice("--max-turns=".length), "--max-turns");
    } else if (tok === "--budget" && next !== undefined) {
      tokenBudget = parsePositiveInt(next, "--budget");
      i++;
    } else if (tok.startsWith("--budget=")) {
      tokenBudget = parsePositiveInt(tok.slice("--budget=".length), "--budget");
    } else {
      rest.push(tok);
    }
  }

  const objective = rest.join(" ").trim();
  if (objective.length > MAX_OBJECTIVE_CHARS) {
    throw new Error(
      `Goal objective exceeds ${MAX_OBJECTIVE_CHARS} chars; reference a file instead.`,
    );
  }
  return { checkCmd, maxTurns, tokenBudget, objective };
}

function classifyAssistantError(errorMessage: string): AssistantErrorKind {
  const msg = errorMessage.toLowerCase();
  if (
    /\b(unauthorized|invalid[_ ]api[_ ]key|authentication|forbidden|model[_ ]not[_ ]found|insufficient[_ ]credit|credit balance|context[_ ]overflow)\b/.test(
      msg,
    )
  ) {
    return "unrecoverable";
  }
  if (/\b(rate[_ ]limit|usage[_ ]limit|quota|too many requests|429)\b/.test(msg)) {
    return "usage";
  }
  if (
    /\b(overloaded|502|503|504|529|timeout|timed out|econnreset|socket hang up|stream disconnected|network)\b/.test(
      msg,
    )
  ) {
    return "transient";
  }
  return "other";
}

function isActiveBackgroundRunForSession(raw: unknown, sessionId: string): boolean {
  if (!isRecord(raw)) return false;
  return (
    raw.parentSessionId === sessionId &&
    raw.background === true &&
    (raw.status === "queued" || raw.status === "running")
  );
}

async function hasActiveBackgroundSubagents(sessionId: string): Promise<boolean> {
  const agentDir = process.env.PI_CODING_AGENT_DIR
    ? resolve(process.env.PI_CODING_AGENT_DIR)
    : join(homedir(), ".pi", "agent");
  const stateDir = process.env.PI_SUBAGENTS_STATE_DIR
    ? resolve(process.env.PI_SUBAGENTS_STATE_DIR)
    : join(agentDir, "subagents");
  const runsDir = join(stateDir, "runs");
  try {
    const entries = await readdir(runsDir, { withFileTypes: true });
    for (const ent of entries) {
      if (!ent.isDirectory()) continue;
      try {
        const parsed: unknown = JSON.parse(
          await readFile(join(runsDir, ent.name, "run.json"), "utf8"),
        );
        if (isActiveBackgroundRunForSession(parsed, sessionId)) return true;
      } catch {
        continue;
      }
    }
  } catch {
    return false;
  }
  return false;
}

function runShellCheck(command: string, cwd: string): Promise<CheckResult> {
  return new Promise((resolvePromise) => {
    const shell = process.env.SHELL || "/bin/bash";
    execFile(
      shell,
      ["-lc", command],
      { cwd, timeout: CHECK_TIMEOUT_MS, maxBuffer: 256 * 1024 },
      (err, stdout, stderr) => {
        const combined = [stdout, stderr].filter(Boolean).join("\n").trim();
        const output =
          combined.length > CHECK_OUTPUT_CAP
            ? `…(truncated)…\n${combined.slice(-CHECK_OUTPUT_CAP)}`
            : combined;
        if (!err) {
          resolvePromise({ exitCode: 0, output, timedOut: false });
          return;
        }
        const errRec: Record<string, unknown> = isRecord(err) ? err : {};
        const timedOut = errRec.killed === true;
        const exitCode = typeof errRec.code === "number" ? errRec.code : 1;
        resolvePromise({ exitCode, output: output || err.message, timedOut });
      },
    );
  });
}

function extractTextContent(content: unknown): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  const texts: string[] = [];
  for (const block of content) {
    if (isRecord(block) && block.type === "text" && typeof block.text === "string") {
      texts.push(block.text);
    }
  }
  return texts.join("\n");
}

function extractTurnMetrics(messages: readonly unknown[]): TurnMetrics {
  let tokens = 0;
  let toolCalls = 0;
  let lastAssistant: AssistantTurnSummary | undefined;

  for (const msg of messages) {
    if (!isRecord(msg) || msg.role !== "assistant") continue;
    lastAssistant = {
      stopReason: typeof msg.stopReason === "string" ? msg.stopReason : undefined,
      errorMessage: typeof msg.errorMessage === "string" ? msg.errorMessage : undefined,
    };
    if (Array.isArray(msg.content)) {
      for (const block of msg.content) {
        if (isRecord(block) && block.type === "toolCall") toolCalls++;
      }
    }
    if (isRecord(msg.usage)) {
      const input = typeof msg.usage.input === "number" ? Math.max(0, msg.usage.input) : 0;
      const cacheWrite =
        typeof msg.usage.cacheWrite === "number" ? Math.max(0, msg.usage.cacheWrite) : 0;
      const output = typeof msg.usage.output === "number" ? Math.max(0, msg.usage.output) : 0;
      tokens += input + cacheWrite + output;
    }
  }

  return { tokens, toolCalls, lastAssistant };
}

function buildRecentTranscriptForEval(ctx: ExtensionContext): string {
  const branch = ctx.sessionManager.getBranch();
  const snippets: string[] = [];
  let totalChars = 0;

  for (
    let i = branch.length - 1;
    i >= 0 && snippets.length < 18 && totalChars < TRANSCRIPT_CAP;
    i--
  ) {
    const entry = branch[i];
    if (!entry) continue;
    if (entry.type === "compaction") {
      snippets.unshift(`[Compaction summary]\n${entry.summary}`.slice(0, 3000));
      break;
    }
    if (entry.type !== "message" || !isRecord(entry.message)) continue;
    const msg = entry.message;

    let clipped: string | undefined;
    if (msg.role === "user") {
      clipped = `USER: ${extractTextContent(msg.content).slice(0, 1200)}`;
    } else if (msg.role === "assistant") {
      const parts: string[] = [];
      if (Array.isArray(msg.content)) {
        for (const block of msg.content) {
          if (!isRecord(block)) continue;
          if (block.type === "text" && typeof block.text === "string" && block.text) {
            parts.push(block.text.slice(0, 2000));
          } else if (block.type === "toolCall" && typeof block.name === "string") {
            parts.push(`[tool:${block.name}]`);
          }
        }
      }
      clipped = `ASSISTANT: ${parts.join("\n").slice(0, 2500)}`;
    } else if (msg.role === "toolResult") {
      const status = msg.isError === true ? "ERROR" : "OK";
      const toolName = typeof msg.toolName === "string" ? msg.toolName : "tool";
      clipped = `TOOL_RESULT(${toolName} ${status}): ${extractTextContent(msg.content).slice(0, 1200)}`;
    }

    if (clipped) {
      snippets.unshift(clipped);
      totalChars += clipped.length;
    }
  }

  return snippets.join("\n\n---\n\n");
}

async function selectEvaluatorModel(
  currentModel: Model<Api> | undefined,
  registry: ModelRegistry,
): Promise<Model<Api> | undefined> {
  const ordered = currentModel
    ? [
        ...PREFERRED_EVALUATORS.filter(([provider]) => provider !== currentModel.provider),
        ...PREFERRED_EVALUATORS.filter(([provider]) => provider === currentModel.provider),
      ]
    : PREFERRED_EVALUATORS;

  for (const [provider, id] of ordered) {
    const candidate = registry.find(provider, id);
    if (!candidate) continue;
    const auth = await registry.getApiKeyAndHeaders(candidate);
    if (auth.ok) return candidate;
  }
  if (currentModel) {
    const auth = await registry.getApiKeyAndHeaders(currentModel);
    if (auth.ok) return currentModel;
  }
  return undefined;
}

const EVALUATOR_SYSTEM_PROMPT = `You are an independent completion evaluator for a coding agent /goal loop.

Judge strictly from verifiable evidence in the transcript and any deterministic check output. Never treat unverified claims or partial fixes as "met".

Return a single JSON object with no markdown fences and no surrounding text:
{"verdict":"met"|"not_yet_met"|"impossible","reason":"1-2 sentence explanation naming the exact missing proof or next step when not_yet_met"}

Verdict rules:
- "met": every requirement and constraint in <condition> is proved satisfied by observed evidence.
- "not_yet_met": work is incomplete or lacks observed proof.
- "impossible": an external blocker, missing credential or permission, or contradiction prevents completion without human intervention.`;

function parseEvalJson(raw: string): EvalResult | null {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    const parsed: unknown = JSON.parse(cleaned.slice(start, end + 1));
    if (!isRecord(parsed) || !isEvalVerdict(parsed.verdict)) return null;
    const reason =
      typeof parsed.reason === "string" && parsed.reason.trim()
        ? parsed.reason.trim()
        : parsed.verdict;
    return { verdict: parsed.verdict, reason };
  } catch {
    return null;
  }
}

async function runIndependentEvaluator(
  ctx: ExtensionContext,
  goal: Goal,
  checkResult?: CheckResult,
): Promise<EvalResult | null> {
  const model = await selectEvaluatorModel(ctx.model, ctx.modelRegistry);
  if (!model) return null;
  const auth = await ctx.modelRegistry.getApiKeyAndHeaders(model);
  if (!auth.ok) return null;

  const transcript = buildRecentTranscriptForEval(ctx);
  const checkBlock = checkResult
    ? `\n\n<deterministic_check cmd="${escapeXml(goal.checkCmd ?? "")}" exit_code="${checkResult.exitCode}" timed_out="${checkResult.timedOut}">\n${escapeXml(checkResult.output)}\n</deterministic_check>`
    : "";

  const userMsg: UserMessage = {
    role: "user",
    content: [
      {
        type: "text",
        text: `<condition>\n${escapeXml(goal.objective)}\n</condition>\n\nProgress: turn ${goal.turns}/${goal.maxTurns}, elapsed ${formatElapsed(goal.timeUsedSeconds)}${checkBlock}\n\n<recent_transcript>\n${transcript}\n</recent_transcript>`,
      },
    ],
    timestamp: Date.now(),
  };

  const response = await complete(
    model,
    { systemPrompt: EVALUATOR_SYSTEM_PROMPT, messages: [userMsg] },
    { apiKey: auth.apiKey, headers: auth.headers },
  );
  if (response.stopReason === "error" || response.stopReason === "aborted") return null;

  return parseEvalJson(extractTextContent(response.content));
}

function formatGoalStatus(goal: Goal): string {
  const budgetText = goal.tokenBudget ? `/${formatTokensCompact(goal.tokenBudget)}` : "";
  const lines = [
    `Goal [${goal.status}]`,
    `Condition: ${goal.objective}`,
    `Turns: ${goal.turns}/${goal.maxTurns}, elapsed: ${formatElapsed(goal.timeUsedSeconds)}, tokens: ${formatTokensCompact(goal.tokensUsed)}${budgetText}`,
  ];
  if (goal.checkCmd) lines.push(`Check: ${goal.checkCmd}`);
  if (goal.lastReason)
    lines.push(`Last evaluation (${goal.lastVerdict ?? "n/a"}): ${goal.lastReason}`);
  lines.push("Commands: /goal pause | /goal resume | /goal edit <...> | /goal clear");
  return lines.join("\n");
}

function formatStatusBadge(goal: Goal, ctx: ExtensionContext): string {
  const t = ctx.ui.theme;
  switch (goal.status) {
    case "active": {
      const budget = goal.tokenBudget
        ? ` ${formatTokensCompact(goal.tokensUsed)}/${formatTokensCompact(goal.tokenBudget)}`
        : "";
      return t.fg(
        "accent",
        `◎ goal ${goal.turns}/${goal.maxTurns} (${formatElapsed(goal.timeUsedSeconds)}${budget})`,
      );
    }
    case "paused":
      return t.fg("warning", "◎ goal paused (/goal resume)");
    case "stalled":
      return t.fg("warning", "◎ goal stalled (/goal resume)");
    case "usageLimited":
      return t.fg("warning", "◎ goal paused: usage limit");
    case "budgetLimited":
      return t.fg("warning", "◎ goal cap reached");
    case "impossible":
      return t.fg("error", "◎ goal impossible");
    case "complete":
      return t.fg("success", "◎ goal met");
    default: {
      const _exhaustive: never = goal.status;
      return _exhaustive;
    }
  }
}

function checkLimitExceededReason(goal: Goal): string | null {
  if (goal.turns >= goal.maxTurns) {
    return `Reached max turns (${goal.maxTurns})`;
  }
  if (goal.tokenBudget !== undefined && goal.tokensUsed >= goal.tokenBudget) {
    return `Reached token budget (${formatTokensCompact(goal.tokensUsed)}/${formatTokensCompact(goal.tokenBudget)})`;
  }
  return null;
}

export default function frontierGoalExtension(pi: ExtensionAPI) {
  let goal: Goal | null = null;
  let turnStartMs: number | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;

  const clearRetryTimer = () => {
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = undefined;
    }
  };

  const persist = (action: PersistedGoalEntry["action"]) => {
    pi.appendEntry(STATE_TYPE, {
      version: 1,
      action,
      goal: goal ? { ...goal } : null,
    } satisfies PersistedGoalEntry);
  };

  const updateStatus = (ctx: ExtensionContext) => {
    if (!ctx.hasUI) return;
    ctx.ui.setStatus("goal", goal ? formatStatusBadge(goal, ctx) : undefined);
  };

  const showMessage = (content: string) => {
    pi.sendMessage({ customType: UI_MESSAGE_TYPE, content, display: true }, { triggerTurn: false });
  };

  const reconstruct = (ctx: ExtensionContext) => {
    clearRetryTimer();
    goal = null;
    for (const entry of ctx.sessionManager.getBranch()) {
      if (entry.type === "custom" && entry.customType === STATE_TYPE) {
        goal = parsePersistedGoal(entry.data);
      }
    }
    updateStatus(ctx);
  };

  const queueContinuation = (reason: string) => {
    if (!goal) return;
    const content = [
      `Continue working toward the active /goal (turn ${goal.turns + 1}/${goal.maxTurns}).`,
      "",
      `<condition>\n${escapeXml(goal.objective)}\n</condition>`,
      goal.checkCmd ? `\nDeterministic check: \`${goal.checkCmd}\`` : "",
      `\nEvaluator feedback from last turn:\n${reason}`,
      "\nAddress the gap directly and surface verifiable evidence.",
    ]
      .filter(Boolean)
      .join("\n");
    pi.sendMessage(
      { customType: CONTINUATION_MESSAGE_TYPE, content, display: false },
      { triggerTurn: true, deliverAs: "followUp" },
    );
  };

  const handleTurnError = (activeGoal: Goal, errMsg: string, ctx: ExtensionContext) => {
    const kind = classifyAssistantError(errMsg);
    if (kind === "unrecoverable") {
      const cond = activeGoal.objective;
      goal = null;
      persist("clear");
      updateStatus(ctx);
      showMessage(`Goal cleared after unrecoverable error: ${errMsg}\nPrevious condition: ${cond}`);
      return;
    }
    if (kind === "usage") {
      activeGoal.status = "usageLimited";
      activeGoal.lastReason = errMsg;
      persist("update");
      updateStatus(ctx);
      showMessage(
        `Goal paused on usage or rate limit: ${errMsg}\nRun /goal resume when quota resets.`,
      );
      return;
    }
    if (kind === "transient" && activeGoal.transientRetries < MAX_TRANSIENT_RETRIES) {
      activeGoal.transientRetries += 1;
      const delaySec = activeGoal.transientRetries * 4;
      activeGoal.lastReason = `Transient error (retry ${activeGoal.transientRetries}/${MAX_TRANSIENT_RETRIES} in ${delaySec}s): ${errMsg}`;
      persist("update");
      updateStatus(ctx);
      if (ctx.hasUI) ctx.ui.notify(activeGoal.lastReason, "warning");
      retryTimer = setTimeout(() => {
        if (goal?.status === "active") {
          queueContinuation(`Previous turn hit a transient error (${errMsg}); retry cleanly.`);
        }
      }, delaySec * 1000);
      return;
    }
    activeGoal.status = "paused";
    activeGoal.lastReason = errMsg;
    persist("update");
    updateStatus(ctx);
    showMessage(`Goal paused after error: ${errMsg}\nRun /goal resume to continue.`);
  };

  pi.on("session_start", (_event, ctx) => reconstruct(ctx));
  pi.on("session_tree", (_event, ctx) => reconstruct(ctx));
  pi.on("session_shutdown", () => clearRetryTimer());

  pi.on("before_agent_start", (event) => {
    if (!goal || goal.status !== "active") return;
    const checkLine = goal.checkCmd
      ? `\nDeterministic verification command: \`${goal.checkCmd}\``
      : "";
    return {
      systemPrompt: `${event.systemPrompt}\n\n<active_goal turns="${goal.turns}/${goal.maxTurns}" elapsed="${formatElapsed(goal.timeUsedSeconds)}">\n${escapeXml(goal.objective)}${checkLine}\nAn independent evaluator checks completion after each turn based on evidence you surface. Keep working toward the full condition without shrinking scope.\n</active_goal>`,
    };
  });

  pi.on("agent_start", () => {
    clearRetryTimer();
    turnStartMs = Date.now();
  });

  pi.on("agent_end", async (event, ctx) => {
    if (!goal || goal.status !== "active") {
      turnStartMs = null;
      return;
    }

    const elapsedDelta = turnStartMs
      ? Math.max(0, Math.round((Date.now() - turnStartMs) / 1000))
      : 0;
    turnStartMs = null;
    const { tokens, toolCalls, lastAssistant } = extractTurnMetrics(event.messages ?? []);
    goal.timeUsedSeconds += elapsedDelta;
    goal.tokensUsed += tokens;
    goal.turns += 1;
    goal.updatedAt = nowSeconds();

    if (lastAssistant?.stopReason === "aborted") {
      goal.status = "paused";
      goal.lastReason = "Interrupted by user";
      persist("update");
      updateStatus(ctx);
      return;
    }

    if (lastAssistant?.stopReason === "error") {
      handleTurnError(goal, lastAssistant.errorMessage ?? "Unknown model error", ctx);
      return;
    }
    goal.transientRetries = 0;

    if (await hasActiveBackgroundSubagents(ctx.sessionManager.getSessionId())) {
      goal.lastReason = "Waiting for active background subagents before evaluating";
      persist("update");
      updateStatus(ctx);
      return;
    }

    const limitReason = checkLimitExceededReason(goal);
    if (limitReason) {
      goal.status = "budgetLimited";
      goal.lastReason = limitReason;
      persist("update");
      updateStatus(ctx);
      showMessage(`Goal stopped: ${limitReason}.\n${formatGoalStatus(goal)}`);
      return;
    }

    goal.consecutiveNoToolTurns = toolCalls === 0 ? goal.consecutiveNoToolTurns + 1 : 0;
    if (goal.consecutiveNoToolTurns >= STALL_LIMIT) {
      goal.status = "stalled";
      goal.lastReason = `Stalled: ${STALL_LIMIT} consecutive turns with no tool calls`;
      persist("update");
      updateStatus(ctx);
      showMessage(
        `Goal paused (${goal.lastReason}).\nInspect progress and run /goal resume or /goal clear.`,
      );
      return;
    }

    let checkResult: CheckResult | undefined;
    if (goal.checkCmd) {
      checkResult = await runShellCheck(goal.checkCmd, ctx.cwd);
      if (checkResult.exitCode !== 0) {
        const failHash = createHash("sha256")
          .update(`${checkResult.exitCode}:${checkResult.output.slice(-1500)}`)
          .digest("hex")
          .slice(0, 12);
        goal.consecutiveSameCheckFails =
          goal.lastCheckFailHash === failHash ? goal.consecutiveSameCheckFails + 1 : 1;
        goal.lastCheckFailHash = failHash;
        goal.lastVerdict = "not_yet_met";
        goal.lastReason = `Check failed (exit ${checkResult.exitCode})`;

        if (goal.consecutiveSameCheckFails >= STALL_LIMIT) {
          goal.status = "stalled";
          goal.lastReason = `Stalled: identical check failure ${STALL_LIMIT} times (exit ${checkResult.exitCode})`;
          persist("update");
          updateStatus(ctx);
          showMessage(`Goal paused (${goal.lastReason}).\n${checkResult.output.slice(-1200)}`);
          return;
        }

        persist("update");
        updateStatus(ctx);
        queueContinuation(
          `Check \`${goal.checkCmd}\` failed (exit ${checkResult.exitCode}${checkResult.timedOut ? ", timed out" : ""}):\n${checkResult.output}`,
        );
        return;
      }
      goal.consecutiveSameCheckFails = 0;
      goal.lastCheckFailHash = undefined;
    }

    const evalResult = await runIndependentEvaluator(ctx, goal, checkResult);
    if (!evalResult) {
      goal.status = "paused";
      goal.lastReason = "Evaluator unavailable or returned invalid response";
      persist("update");
      updateStatus(ctx);
      showMessage(
        "Goal paused because the independent evaluator could not run. Run /goal resume to retry.",
      );
      return;
    }

    goal.lastVerdict = evalResult.verdict;
    goal.lastReason = evalResult.reason;

    if (evalResult.verdict === "met") {
      goal.status = "complete";
      persist("update");
      updateStatus(ctx);
      showMessage(
        `Goal met in ${formatTurnCount(goal.turns)} (${formatElapsed(goal.timeUsedSeconds)}, ${formatTokensCompact(goal.tokensUsed)} tokens).\nEvaluator: ${evalResult.reason}`,
      );
      return;
    }

    if (evalResult.verdict === "impossible") {
      goal.status = "impossible";
      persist("update");
      updateStatus(ctx);
      showMessage(`Goal stopped (impossible): ${evalResult.reason}`);
      return;
    }

    persist("update");
    updateStatus(ctx);
    if (ctx.hasUI)
      ctx.ui.notify(`◎ goal ${goal.turns}/${goal.maxTurns}: ${evalResult.reason}`, "info");
    queueContinuation(evalResult.reason);
  });

  pi.registerCommand("goal", {
    description:
      'Run an autonomous evaluated goal: /goal [--check "<cmd>"] [--max-turns N] [--budget N] <condition> | pause | resume | edit | clear',
    handler: async (args, ctx) => {
      const trimmed = args.trim();
      if (!trimmed) {
        showMessage(
          goal
            ? formatGoalStatus(goal)
            : 'No goal set.\nUsage: /goal [--check "<cmd>"] [--max-turns 25] <condition>',
        );
        return;
      }

      const parts = trimmed.split(/\s+/);
      const sub = parts[0] ?? "";
      const subLower = sub.toLowerCase();
      const hasRest = parts.length > 1;

      if (CLEAR_ALIASES.has(subLower) && !hasRest) {
        clearRetryTimer();
        if (!goal) {
          showMessage("No goal set.");
          return;
        }
        const prev = goal.objective;
        goal = null;
        persist("clear");
        updateStatus(ctx);
        showMessage(`Goal cleared: ${prev}`);
        return;
      }

      if (subLower === "pause" && !hasRest) {
        clearRetryTimer();
        if (!goal) {
          showMessage("No goal set.");
          return;
        }
        goal.status = "paused";
        goal.updatedAt = nowSeconds();
        persist("update");
        updateStatus(ctx);
        showMessage("Goal paused. Run /goal resume to continue.");
        return;
      }

      if (subLower === "resume" && !hasRest) {
        if (!goal) {
          showMessage("No goal set.");
          return;
        }
        goal.status = "active";
        goal.consecutiveNoToolTurns = 0;
        goal.consecutiveSameCheckFails = 0;
        goal.transientRetries = 0;
        if (goal.turns >= goal.maxTurns) goal.maxTurns += 10;
        goal.updatedAt = nowSeconds();
        persist("update");
        updateStatus(ctx);
        queueContinuation(
          goal.lastReason || "Resumed by user; inspect current state and continue.",
        );
        return;
      }

      if (subLower === "edit") {
        if (!goal) {
          showMessage("No goal set. Use /goal <condition> to start one.");
          return;
        }
        try {
          const parsed = parseGoalFlags(trimmed.slice(sub.length).trim());
          if (parsed.objective) goal.objective = parsed.objective;
          if (parsed.checkCmd !== undefined) goal.checkCmd = parsed.checkCmd;
          if (parsed.maxTurns !== undefined) goal.maxTurns = parsed.maxTurns;
          if (parsed.tokenBudget !== undefined) goal.tokenBudget = parsed.tokenBudget;
          if (
            goal.status === "complete" ||
            goal.status === "budgetLimited" ||
            goal.status === "impossible"
          ) {
            goal.status = "active";
          }
          goal.updatedAt = nowSeconds();
          persist("edit");
          updateStatus(ctx);
          showMessage(formatGoalStatus(goal));
        } catch (err) {
          ctx.ui.notify(err instanceof Error ? err.message : String(err), "error");
        }
        return;
      }

      try {
        const parsed = parseGoalFlags(trimmed);
        if (!parsed.objective) {
          throw new Error("Goal condition cannot be empty.");
        }
        clearRetryTimer();
        const ts = nowSeconds();
        goal = {
          id: randomUUID(),
          objective: parsed.objective,
          checkCmd: parsed.checkCmd,
          status: "active",
          maxTurns: parsed.maxTurns ?? DEFAULT_MAX_TURNS,
          turns: 0,
          tokenBudget: parsed.tokenBudget,
          tokensUsed: 0,
          timeUsedSeconds: 0,
          consecutiveNoToolTurns: 0,
          consecutiveSameCheckFails: 0,
          transientRetries: 0,
          createdAt: ts,
          updatedAt: ts,
        };
        persist("set");
        updateStatus(ctx);
        pi.sendUserMessage(
          `Start working toward this /goal:\n${goal.objective}${goal.checkCmd ? `\n\nVerification command: \`${goal.checkCmd}\`` : ""}`,
        );
      } catch (err) {
        ctx.ui.notify(err instanceof Error ? err.message : String(err), "error");
      }
    },
  });
}
