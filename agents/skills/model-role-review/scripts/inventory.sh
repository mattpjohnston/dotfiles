#!/usr/bin/env bash
# Initial metadata only: no inference, login, credential export, or quota reset.
set -eu
usage() { printf '%s\n' 'Usage: bash scripts/inventory.sh --harness codex|pi|opencode|grok|claude|agy'; }
if [ "$#" -eq 1 ] && [ "$1" = --help ]; then usage; exit 0; fi
if [ "$#" -ne 2 ] || [ "$1" != --harness ]; then usage >&2; exit 2; fi
harness=$2
case "$harness" in codex|pi|opencode|grok|claude|agy) ;; *) usage >&2; exit 2 ;; esac
command -v jq >/dev/null 2>&1 || { printf '%s\n' 'jq is required; nothing collected.' >&2; exit 127; }
result=$(jq -cn --arg h "$harness" --arg at "$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
  '{harness:$h,collected_at:$at,installed:false,version:null,auth:null,assignments:null,compaction:null,models:null,usage:null,issues:[],notes:["Metadata does not prove entitlement or tested inference access. No inference calls were made."]}')
put() { result=$(jq -c --arg k "$1" --argjson v "$2" '.[$k]=$v' <<<"$result"); }
issue() { result=$(jq -c --arg p "$1" '.issues += [$p]' <<<"$result"); }
collect() {
  local field=$1 filter=$2 raw projected
  shift 2
  if ! raw=$("$@" 2>/dev/null); then issue "$field:command_failed"; return; fi
  if ! projected=$(jq -ce "$filter" <<<"$raw" 2>/dev/null); then issue "$field:unsupported_schema"; return; fi
  case "$projected" in ''|*$'\n'*) issue "$field:unsupported_schema" ;; *) put "$field" "$projected" ;; esac
}
if ! command -v "$harness" >/dev/null 2>&1; then printf '%s\n' "$result"; exit 0; fi
put installed true
if version=$("$harness" --version 2>/dev/null); then
  put version "$(jq -cn --arg v "$version" '$v')"
else issue version; fi
case "$harness" in
  codex)
    if login=$(codex login status 2>&1); then
      case "$login" in
        *'Logged in using ChatGPT'*) put auth '{"route":"chatgpt","source":"native_login_status"}' ;;
        *'Logged in using an API key'*) put auth '{"route":"api_key","source":"native_login_status"}' ;;
        *) issue auth:unrecognized_status ;;
      esac
    else issue auth:login_status_failed; fi
    collect models 'if (.models|type)!="array" then error("schema") else [.models[]|{id:.slug,efforts:[.supported_reasoning_levels[]?.effort],default_effort:.default_reasoning_level,context:.context_window,auto_compact_token_limit:.auto_compact_token_limit,visibility}] end' codex debug models --bundled
    put model_source '"bundled_catalog_not_entitlement"'
    ;;
  pi)
    home=${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}
    if [ -f "$home/auth.json" ]; then
      collect auth 'to_entries|map({provider:.key,type:.value.type})' jq . "$home/auth.json"
    fi
    if [ -f "$home/settings.json" ]; then
      collect assignments '{scope:"user_settings_only",provider:.defaultProvider,model:.defaultModel,effort:.defaultThinkingLevel,model_efforts:.modelThinkingLevels,cache_warming:.cacheWarming,notices:.notices,packages:[.packages[]?|if type=="string" then {source:.} else {source,extensions} end]}' jq . "$home/settings.json"
      collect compaction '{settings:(.compaction // null)}' jq . "$home/settings.json"
    fi
    if [ -f "$home/models.json" ]; then
      if model_overrides=$(jq -ce '(.providers // {}) | to_entries | map({provider:.key,modelOverrides:(.value.modelOverrides // null)}) | map(select(.modelOverrides != null))' "$home/models.json" 2>/dev/null); then
        result=$(jq -c --argjson mo "$model_overrides" '.compaction = ((.compaction // {}) + {model_window_overrides:$mo})' <<<"$result")
      else
        issue compaction:models_json_schema
      fi
    fi
    if catalog=$(pi --offline --no-extensions --list-models 2>/dev/null); then
      put models "$(printf '%s\n' "$catalog" | jq -Rsc 'split("\n")|map(select(length>0))')"
    else issue models:command_failed; fi
    put model_source '"offline_available_catalog_not_entitlement"'
    ;;
  grok)
    cache=${GROK_HOME:-$HOME/.grok}/models_cache.json
    if [ -f "$cache" ]; then
      collect auth '{source:"cached_catalog",method:.auth_method}' jq . "$cache"
      collect model_source '{kind:"cached_catalog",fetched_at,version:.grok_version}' jq . "$cache"
      collect models 'if (.models|type)!="object" then error("schema") else [.models[]|.info|{id,efforts:[.reasoning_efforts[]?.id],default_effort:.reasoning_effort,context:.context_window,context_options:.context_windows,hidden}] end' jq . "$cache"
    else issue models:cache_missing; fi
    ;;
  opencode)
    # V2 metadata calls may start its normal background server; never call run/login/export.
    if connections=$(opencode auth list 2>/dev/null); then
      connected=$(printf '%s\n' "$connections" | awk 'NF {print tolower($1)}' | jq -Rsc 'split("\n")|map(select(length>0))')
      collect auth "if (.data|type)!=\"array\" then error(\"schema\") else [.data[]|select(.id as \$id|($connected|index(\$id))!=null)|{id,source:\"offered_methods_for_connected_integration\",methods:[.methods[]?|{id,type,label}]}] end" opencode api GET /api/integration
    else issue auth:connection_list_failed; fi
    if catalog=$(opencode models 2>/dev/null); then
      put models "$(printf '%s\n' "$catalog" | jq -Rsc 'split("\n")|map(select(test("^[^[:space:]/]+/[^[:space:]]+$")))|map({selector:.})')"
    else issue models:command_failed; fi
    put model_source '"native_catalog_not_entitlement"'
    ;;
  claude)
    claude_settings="$HOME/.claude/settings.json"
    if [ -f "$claude_settings" ]; then
      collect assignments '{scope:"user_settings_only",model:(.model // null),effort:(.effortLevel // null),always_thinking:(.alwaysThinkingEnabled // null)}' jq . "$claude_settings"
      collect compaction '{auto_compact:(.autoCompact // null),env_compact_keys:((.env // {}) | to_entries | map(select(.key | test("COMPACT|CONTEXT|TOKEN"; "i"))) | from_entries)}' jq . "$claude_settings"
    fi
    put model_source '"native_baseline_reference_only"'
    ;;
  agy)
    agy_dir="$HOME/.gemini/antigravity"
    if [ -d "$agy_dir" ]; then
      put assignments '{"scope":"native_baseline","state_dir_present":true}'
    fi
    put model_source '"native_baseline_reference_only"'
    ;;
esac
printf '%s\n' "$result"
