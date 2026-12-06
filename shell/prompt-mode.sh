# Switch Starship to its dark palette while the terminal is in dark mode.
# Source after `starship init`. Works in bash and zsh.
#
# The terminal reports its mode on request (CSI ? 996 n answers CSI ? 997 ; 1 n
# for dark, ; 2 n for light). Asking the terminal, rather than the OS, also works
# over SSH, where the remote host can't see the Mac's appearance setting.

_prompt_mode_light="$HOME/.config/starship.toml"
_prompt_mode_dark="${XDG_CACHE_HOME:-$HOME/.cache}/starship/dark.toml"
_prompt_mode_supported=1

# Starship has no override for `palette`, so the dark config is a generated copy.
if [ ! -e "$_prompt_mode_dark" ] || [ "$_prompt_mode_light" -nt "$_prompt_mode_dark" ]; then
  mkdir -p "${_prompt_mode_dark%/*}"
  sed "s/^palette = 'light'$/palette = 'dark'/" "$_prompt_mode_light" >"$_prompt_mode_dark"
fi

_prompt_mode_update() {
  [ "$_prompt_mode_supported" = 1 ] || return 0
  # Keys typed while the last command ran would be swallowed by the read below.
  if [ -n "$ZSH_VERSION" ]; then
    zselect -t 0 -r 0 2>/dev/null && return 0
  else
    read -t 0 && return 0
  fi
  local saved reply
  saved=$(stty -g 2>/dev/null) || return 0
  stty -icanon -echo min 1 time 0
  printf '\033[?996n' >/dev/tty
  IFS= read -r -d n -t 0.3 reply </dev/tty
  stty "$saved"
  case $reply in
    *'[?997;1') export STARSHIP_CONFIG="$_prompt_mode_dark" ;;
    *'[?997;2') export STARSHIP_CONFIG="$_prompt_mode_light" ;;
    # No answer: this terminal can't report its mode, so stop asking.
    *) _prompt_mode_supported=0 ;;
  esac
}

if [ -n "$ZSH_VERSION" ]; then
  zmodload zsh/zselect
  autoload -Uz add-zsh-hook
  add-zsh-hook precmd _prompt_mode_update
else
  starship_precmd_user_func=_prompt_mode_update
fi
