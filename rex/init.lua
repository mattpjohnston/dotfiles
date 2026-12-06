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

-- pi-rex-subagents is a separate checkout; skip its binding on machines without it.
local subagents = os.getenv("HOME") .. "/Code/pi-rex-subagents/rex/next_waiting.lua"
local found = io.open(subagents)
if found then
  found:close()
  dofile(subagents)
  rex.bind("ctrl+shift+n", "subagents_next_waiting")
end

