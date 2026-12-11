import { execFile } from "node:child_process";
import { isAbsolute, relative, resolve, sep } from "node:path";
import type {
  ExtensionAPI,
  ExtensionContext,
  ReadonlyFooterDataProvider,
  Theme,
} from "@earendil-works/pi-coding-agent";
import { truncateToWidth, visibleWidth } from "@earendil-works/pi-tui";

const DEFAULT_RESERVE_TOKENS = 16384;
const CACHE_WARN_MIN_PROMPT_TOKENS = 20_000;
const CACHE_WARN_THRESHOLD_PCT = 80;
const CACHE_ERROR_THRESHOLD_PCT = 50;
const NATIVE_PROVIDERS = new Set(["anthropic", "openai", "google-ai-ultra", "xai"]);

interface CachedStats {
  sessionId: string;
  leafId: string | null;
  modelKey: string;
  latestCacheHitPct?: number;
  latestPromptTokens: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function formatTokens(count: number): string {
  if (count < 1000) return `${count}`;
  if (count < 10_000) return `${(count / 1000).toFixed(1)}k`;
  if (count < 1_000_000) return `${Math.round(count / 1000)}k`;
  return `${(count / 1_000_000).toFixed(1)}M`;
}

function formatCwd(cwd: string, maxLen: number): string {
  const home = process.env.HOME || process.env.USERPROFILE || "";
  let display = cwd;
  if (home) {
    const resolvedCwd = resolve(cwd);
    const resolvedHome = resolve(home);
    const rel = relative(resolvedHome, resolvedCwd);
    const insideHome =
      rel === "" || (rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel));
    if (insideHome) display = rel === "" ? "~" : `~${sep}${rel}`;
  }
  if (display.length <= maxLen) return display;
  const parts = display.split(sep).filter(Boolean);
  if (parts.length <= 2) return display;
  const prefix = display.startsWith("~") ? "~" : "";
  const tail = parts.slice(-2).join(sep);
  const shortened = prefix ? `${prefix}${sep}…${sep}${tail}` : `…${sep}${tail}`;
  return shortened.length <= maxLen ? shortened : tail;
}

function sanitizeStatus(text: string): string {
  return text
    .replace(/[\r\n\t]+/g, " ")
    .replace(/ +/g, " ")
    .trim();
}

function joinRow(left: string, right: string, width: number): string {
  const lw = visibleWidth(left);
  const rw = visibleWidth(right);
  if (lw + rw + 2 <= width) {
    return `${left}${" ".repeat(width - lw - rw)}${right}`;
  }
  const maxLeft = Math.max(8, width - rw - 2);
  if (maxLeft + rw + 2 <= width) {
    const trimmedLeft = truncateToWidth(left, maxLeft, "…");
    const pad = Math.max(1, width - visibleWidth(trimmedLeft) - rw);
    return `${trimmedLeft}${" ".repeat(pad)}${right}`;
  }
  return truncateToWidth(`${left}  ${right}`, width, "…");
}

function resolveCompaction(
  rawSettings: unknown,
  provider: string | undefined,
  modelId: string | undefined,
): { enabled: boolean; reserveTokens: number } {
  const comp =
    isRecord(rawSettings) && isRecord(rawSettings.compaction) ? rawSettings.compaction : undefined;
  const enabled = comp?.enabled !== false;
  const overrides = comp && isRecord(comp.modelOverrides) ? comp.modelOverrides : undefined;
  const key = provider && modelId ? `${provider}/${modelId}` : undefined;
  const override = key && overrides && isRecord(overrides[key]) ? overrides[key] : undefined;
  const overrideReserve =
    override && typeof override.reserveTokens === "number" ? override.reserveTokens : undefined;
  const globalReserve =
    comp && typeof comp.reserveTokens === "number" ? comp.reserveTokens : undefined;
  return { enabled, reserveTokens: overrideReserve ?? globalReserve ?? DEFAULT_RESERVE_TOKENS };
}

function readAssistantCacheMetrics(
  message: unknown,
): { promptTokens: number; cacheHitPct: number } | undefined {
  if (!isRecord(message) || message.role !== "assistant") return undefined;
  if (message.stopReason === "aborted" || message.stopReason === "error") return undefined;
  if (!isRecord(message.usage)) return undefined;
  const input = typeof message.usage.input === "number" ? message.usage.input : 0;
  const cacheRead = typeof message.usage.cacheRead === "number" ? message.usage.cacheRead : 0;
  const cacheWrite = typeof message.usage.cacheWrite === "number" ? message.usage.cacheWrite : 0;
  const promptTokens = input + cacheRead + cacheWrite;
  if (promptTokens <= 0) return undefined;
  return { promptTokens, cacheHitPct: (cacheRead / promptTokens) * 100 };
}

export default function calmFooterExtension(pi: ExtensionAPI) {
  let enabled = true;
  let dirty = false;
  let dirtyCheckInFlight = false;
  let dirtyGeneration = 0;
  let activeFooterData: ReadonlyFooterDataProvider | undefined;
  let requestRenderFn: (() => void) | undefined;
  let cachedStats: CachedStats | undefined;

  const refreshDirty = (cwd: string | undefined) => {
    if (!cwd) return;
    if (activeFooterData && !activeFooterData.getGitBranch()) {
      if (dirty) {
        dirty = false;
        requestRenderFn?.();
      }
      return;
    }
    if (dirtyCheckInFlight) return;
    dirtyCheckInFlight = true;
    const gen = ++dirtyGeneration;
    execFile(
      "git",
      ["status", "--porcelain", "--ignore-submodules=dirty"],
      { cwd, timeout: 1500, maxBuffer: 64 * 1024 },
      (err, stdout) => {
        dirtyCheckInFlight = false;
        if (gen !== dirtyGeneration) return;
        const nextDirty = !err && stdout.trim().length > 0;
        if (nextDirty !== dirty) {
          dirty = nextDirty;
          requestRenderFn?.();
        }
      },
    );
  };

  const computeCacheStats = (ctx: ExtensionContext): CachedStats => {
    const sm = ctx.sessionManager;
    const sessionId = sm.getSessionId();
    const leafId = sm.getLeafId();
    const modelKey = ctx.model ? `${ctx.model.provider}/${ctx.model.id}` : "";
    if (
      cachedStats &&
      cachedStats.sessionId === sessionId &&
      cachedStats.leafId === leafId &&
      cachedStats.modelKey === modelKey
    ) {
      return cachedStats;
    }

    const branch = sm.getBranch();
    let latestCacheHitPct: number | undefined;
    let latestPromptTokens = 0;
    for (let i = branch.length - 1; i >= 0; i--) {
      const entry = branch[i];
      if (!entry) continue;
      if (entry.type === "compaction") break;
      if (entry.type !== "message") continue;
      const metrics = readAssistantCacheMetrics(entry.message);
      if (metrics) {
        latestPromptTokens = metrics.promptTokens;
        latestCacheHitPct = metrics.cacheHitPct;
        break;
      }
    }

    cachedStats = {
      sessionId,
      leafId,
      modelKey,
      latestCacheHitPct,
      latestPromptTokens,
    };
    return cachedStats;
  };

  const installFooter = (ctx: ExtensionContext) => {
    if (!ctx.hasUI) return;
    ctx.ui.setFooter((tui, theme: Theme, footerData: ReadonlyFooterDataProvider) => {
      activeFooterData = footerData;
      requestRenderFn = () => tui.requestRender();
      refreshDirty(ctx.cwd);
      const unsubBranch = footerData.onBranchChange(() => {
        refreshDirty(ctx.cwd);
        tui.requestRender();
      });

      return {
        dispose() {
          unsubBranch();
          dirtyGeneration++;
          activeFooterData = undefined;
          requestRenderFn = undefined;
        },
        invalidate() {},
        render(width: number): string[] {
          const branch = footerData.getGitBranch();
          const sessionName = ctx.sessionManager.getSessionName();
          const cwdMax = width >= 110 ? 34 : 24;
          const locParts: string[] = [theme.fg("dim", formatCwd(ctx.cwd, cwdMax))];
          if (branch) {
            locParts.push(theme.fg("muted", `(${dirty ? `${branch}*` : branch})`));
          }
          if (sessionName && width >= 90) {
            locParts.push(theme.fg("dim", `• ${sessionName}`));
          }
          const leftLoc = locParts.join(" ");

          const usage = ctx.getContextUsage();
          const model = ctx.model;
          const fullWindow = usage?.contextWindow ?? model?.contextWindow ?? 0;
          const { enabled: autoCompact, reserveTokens } = resolveCompaction(
            pi.getSettings(),
            model?.provider,
            model?.id,
          );
          const effectiveLimit =
            autoCompact && fullWindow > reserveTokens ? fullWindow - reserveTokens : fullWindow;

          let contextSeg = "";
          if (effectiveLimit > 0) {
            if (usage?.tokens === null || usage?.tokens === undefined) {
              contextSeg = theme.fg("dim", `?/${formatTokens(effectiveLimit)}`);
            } else {
              const pct = (usage.tokens / effectiveLimit) * 100;
              const text = `${formatTokens(usage.tokens)}/${formatTokens(effectiveLimit)} ${Math.round(pct)}%`;
              if (pct >= 90) contextSeg = theme.fg("error", text);
              else if (pct >= 75) contextSeg = theme.fg("warning", text);
              else contextSeg = theme.fg("dim", text);
            }
          }

          const badges: string[] = [];
          if (!autoCompact) {
            badges.push(theme.fg("warning", "compact:OFF"));
          }
          const { latestCacheHitPct, latestPromptTokens } = computeCacheStats(ctx);
          if (
            latestCacheHitPct !== undefined &&
            latestPromptTokens >= CACHE_WARN_MIN_PROMPT_TOKENS &&
            latestCacheHitPct < CACHE_WARN_THRESHOLD_PCT
          ) {
            const label = `cache ${Math.round(latestCacheHitPct)}%`;
            badges.push(
              latestCacheHitPct < CACHE_ERROR_THRESHOLD_PCT
                ? theme.fg("error", label)
                : theme.fg("warning", label),
            );
          }

          for (const [, rawText] of footerData.getExtensionStatuses()) {
            const cleaned = sanitizeStatus(rawText);
            if (cleaned) badges.push(cleaned);
          }

          const health = [contextSeg, ...badges].filter(Boolean).join("  ");

          const modelId = model?.id || "no-model";
          const provider = model?.provider;
          const modelLabel =
            provider && !NATIVE_PROVIDERS.has(provider) ? `${provider}/${modelId}` : modelId;
          const thinking = model?.reasoning ? pi.getThinkingLevel() : undefined;
          const rightRaw =
            thinking && thinking !== "off"
              ? `${modelLabel} · ${thinking}`
              : model?.reasoning
                ? `${modelLabel} · off`
                : modelLabel;
          const right = theme.fg("dim", rightRaw);

          const singleLeft = health ? `${leftLoc}   ${health}` : leftLoc;
          if (width >= 100 && visibleWidth(singleLeft) + visibleWidth(right) + 2 <= width) {
            return [joinRow(singleLeft, right, width)];
          }

          const row1 = joinRow(leftLoc, right, width);
          if (!health) return [row1];
          return [row1, truncateToWidth(health, width, "…")];
        },
      };
    });
  };

  const resetAndRefresh = (ctx: ExtensionContext) => {
    cachedStats = undefined;
    refreshDirty(ctx.cwd);
  };

  pi.on("session_start", (_event, ctx) => {
    dirty = false;
    dirtyGeneration++;
    cachedStats = undefined;
    if (enabled) installFooter(ctx);
  });

  pi.on("session_tree", (_event, ctx) => resetAndRefresh(ctx));
  pi.on("session_compact", (_event, ctx) => resetAndRefresh(ctx));
  pi.on("model_select", () => {
    cachedStats = undefined;
    requestRenderFn?.();
  });
  pi.on("turn_end", (_event, ctx) => resetAndRefresh(ctx));
  pi.on("agent_end", (_event, ctx) => resetAndRefresh(ctx));
  pi.on("user_bash", (_event, ctx) => {
    // Pi emits user_bash before the shell command finishes and has no post-run hook.
    setTimeout(() => refreshDirty(ctx.cwd), 250);
  });

  pi.registerCommand("footer", {
    description: "Toggle between calm compaction-relative footer and default Pi footer",
    handler: async (_args, ctx) => {
      enabled = !enabled;
      if (enabled) {
        installFooter(ctx);
        ctx.ui.notify("Calm footer enabled", "info");
      } else {
        ctx.ui.setFooter(undefined);
        ctx.ui.notify("Default Pi footer restored", "info");
      }
    },
  });
}
