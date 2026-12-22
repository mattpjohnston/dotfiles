rex.action{
  name = "wake_ws",
  title = "Wake ws",
  description = "Ask rpi to send the wired Wake-on-LAN packet to ws.",
  category = "Host",
  keywords = "atlas sleep wake wol raspberry pi",
  run = function()
    local result, err = rex.exec({
      "/usr/bin/ssh", "-n", "-o", "BatchMode=yes",
      "-o", "StrictHostKeyChecking=yes", "-o", "ConnectTimeout=4",
      "rpi", "/usr/local/bin/wake-ws",
    }, { timeout = 8 })
    if not result then error("Wake ws: " .. tostring(err), 0) end
    if result.timed_out then error("Wake ws: SSH to rpi timed out", 0) end
    if not result.ok then
      local detail = (result.stderr or ""):gsub("%s+$", "")
      if detail == "" then detail = "SSH exited " .. tostring(result.code) end
      error("Wake ws: " .. detail, 0)
    end
    return { message = "Wake packet sent by rpi" }
  end,
}

local rex_agents = os.getenv("HOME") .. "/Code/rex-agents/rex/agents.lua"
local rex_agents_fh = io.open(rex_agents)
if rex_agents_fh then
  rex_agents_fh:close()
  dofile(rex_agents)
  rex.bind("ctrl+shift+d", "rex_agents_toggle_drawer")
  rex.bind("ctrl+shift+a", "rex_agents_picker")
  rex.bind("ctrl+shift+l", "rex_agents_cycle_layout")
  rex.bind("ctrl+shift+t", "rex_agents_takeover")
  rex.bind("ctrl+shift+b", "rex_agents_jump_parent")
  rex.bind("ctrl+shift+n", "rex_agents_next_waiting")

  rex.bind("ctrl+shift+g", "client.mode.enter", { name = "agents", once = true })
  rex.bind("agents/d", "rex_agents_toggle_drawer")
  rex.bind("agents/]", "rex_agents_next_drawer")
  rex.bind("agents/[", "rex_agents_previous_drawer")
  rex.bind("agents/a", "rex_agents_picker")
  rex.bind("agents/p", "rex_agents_picker")
  rex.bind("agents/s", "rex_agents_spawn")
  rex.bind("agents/l", "rex_agents_cycle_layout")
  rex.bind("agents/t", "rex_agents_takeover")
  rex.bind("agents/b", "rex_agents_jump_parent")
  rex.bind("agents/n", "rex_agents_next_waiting")
else
  local subagents = os.getenv("HOME") .. "/Code/pi-rex-subagents/rex/next_waiting.lua"
  local found = io.open(subagents)
  if found then
    found:close()
    dofile(subagents)
    rex.bind("ctrl+shift+n", "subagents_next_waiting")
  end
end

-- Session Resume trust rules require Rex 1.0.2+ (rex.set / rex.match).
if type(rex.set) == "function" then
  local trusted_dirs = { "~/Code", "~/repos" }
  rex.set("resume.trust.claude.dir", trusted_dirs)
  rex.set("resume.trust.codex.dir", trusted_dirs)
  rex.set("resume.trust.pi.dir", trusted_dirs)
  rex.set("resume.trust.opencode.dir", trusted_dirs)
  if rex.match and rex.match.uuid then
    rex.set("resume.trust.antigravity", {
      command = { { "agy", "antigravity" }, { "-r", "--resume", "--conversation" }, rex.match.uuid },
      dir = trusted_dirs,
    })
  end
end

local rex_quota = os.getenv("HOME") .. "/.config/rex/quota.lua"
local rex_quota_fh = io.open(rex_quota)
if rex_quota_fh then
  rex_quota_fh:close()
  dofile(rex_quota)
  rex.bind("ctrl+shift+u", "rex_usage_hud")
end
