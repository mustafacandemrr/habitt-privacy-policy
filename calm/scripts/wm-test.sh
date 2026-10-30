#!/usr/bin/env bash
# Headless end-to-end test for phase 2 window management.
#
# Runs calm inside Xvfb, opens real Wayland clients and drives the Super
# shortcuts with XTEST key presses. Every step is checked against calm's log
# and a screenshot is saved to target/wm/.
#
# Requires: Xvfb, xdotool, xwd, ImageMagick, weston (weston-terminal).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${OUT:-$ROOT/target/wm}"
DISPLAY_NUM="${DISPLAY_NUM:-:98}"
rm -rf "$OUT" && mkdir -p "$OUT"
LOG="$OUT/calm.log"

cargo build --manifest-path "$ROOT/Cargo.toml" --bin calm
CALM="$ROOT/target/debug/calm"

Xvfb "$DISPLAY_NUM" -screen 0 1280x800x24 >"$OUT/xvfb.log" 2>&1 &
XVFB_PID=$!
cleanup() {
    [[ -n "${CALM_PID:-}" ]] && kill "$CALM_PID" 2>/dev/null || true
    kill "$XVFB_PID" 2>/dev/null || true
}
trap cleanup EXIT
sleep 1

export DISPLAY="$DISPLAY_NUM"
unset WAYLAND_DISPLAY
export XDG_RUNTIME_DIR="${XDG_RUNTIME_DIR:-$(mktemp -d)}"
chmod 700 "$XDG_RUNTIME_DIR"
export CALM_TERMINAL="weston-terminal"
unset CALM_LAUNCHER

RUST_LOG="info,calm=debug" "$CALM" >"$LOG" 2>&1 &
CALM_PID=$!
sleep 3
WINDOW="$(xdotool search --pid "$CALM_PID" | head -n1)"
xdotool windowfocus --sync "$WINDOW" 2>/dev/null || true

clean_log() { sed 's/\x1b\[[0-9;]*m//g' "$LOG"; }
count() { clean_log | grep -c -- "$1" || true; }
shot() { xwd -root -silent | convert xwd:- "$OUT/$1.png"; echo "  screenshot: $1.png"; }
press() { xdotool key --delay 50 "$1"; sleep "${2:-1}"; }
expect_count() { # pattern, expected count, description
    local n; n="$(count "$1")"
    if [[ "$n" -ne "$2" ]]; then
        echo "FAIL: $3 (expected $2 x '$1', got $n)"; exit 1
    fi
    echo "ok: $3"
}
# Average color of a region: is something drawn there (not pure black)?
drawn() { # file x y w h
    local mean
    mean="$(convert "$OUT/$1.png" -crop "$4x$5+$2+$3" -format '%[fx:mean]' info:)"
    awk -v m="$mean" 'BEGIN { exit !(m > 0.02) }'
}
expect_drawn() { drawn "$@" && echo "ok: content at $2,$3 in $1" || { echo "FAIL: region $2,$3 ${4}x$5 of $1 is empty"; exit 1; }; }
expect_empty() { drawn "$@" && { echo "FAIL: region $2,$3 ${4}x$5 of $1 is not empty"; exit 1; } || echo "ok: empty at $2,$3 in $1"; }

echo "== Super+Enter opens terminals, tiled horizontally"
press super+Return 3
expect_count "new toplevel" 1 "first terminal created"
expect_count "mapped=true" 1 "first terminal mapped"
shot 01-one-window
# weston-terminal is black inside, so look at its light title bar.
expect_drawn 01-one-window 1000 14 100 8    # one tile spans the screen

press super+Return 3
expect_count "mapped=true" 2 "second terminal mapped"
shot 02-two-tiles
expect_drawn 02-two-tiles 100 14 100 8
expect_drawn 02-two-tiles 1000 14 100 8
expect_empty 02-two-tiles 637 14 6 700      # the gap between the tiles

echo "== Super+J / Super+K move focus"
press super+j
press super+k
expect_count 'running action action=FocusNext' 1 "focus next"
expect_count 'running action action=FocusPrev' 1 "focus prev"
expect_count "keyboard focus changed" 4 "keyboard focus followed (2 new windows + J + K)"

echo "== Super+Space toggles floating"
press super+space
expect_count 'running action action=ToggleFloating' 1 "toggle floating"
shot 03-floating

echo "== Super+F toggles fullscreen"
press super+f
shot 04-fullscreen
expect_drawn 04-fullscreen 0 0 300 20     # prompt at the very top: no gap, no title bar
press super+f
expect_count 'running action action=ToggleFullscreen' 2 "fullscreen on and off"

echo "== Super+Shift+2 moves the focused window, Super+1/2 switch"
press super+shift+2
expect_count 'running action action=MoveToWorkspace(1)' 1 "move to workspace 2"
shot 05-after-move
press super+2
expect_count 'running action action=SwitchWorkspace(1)' 1 "switch to workspace 2"
shot 06-workspace-2
press super+1
expect_count 'running action action=SwitchWorkspace(0)' 1 "switch back to workspace 1"

echo "== Super+D without CALM_LAUNCHER only logs a warning"
press super+d
expect_count "no launcher configured" 1 "launcher not faked"

echo "== Super+Q closes the focused window"
press super+q 2
expect_count "toplevel destroyed" 1 "one terminal closed"
shot 07-after-close
press super+2
press super+q 2
expect_count "toplevel destroyed" 2 "second terminal closed"
shot 08-empty
expect_empty 08-empty 0 0 1280 800

echo "== Esc quits"
press Escape 0
for _ in $(seq 1 50); do kill -0 "$CALM_PID" 2>/dev/null || break; sleep 0.1; done
if kill -0 "$CALM_PID" 2>/dev/null; then echo "FAIL: calm still running"; exit 1; fi
wait "$CALM_PID"; CALM_PID=""
expect_count "calm shut down cleanly" 1 "clean shutdown"
if clean_log | grep -E " (ERROR|WARN) " | grep -v -e "no launcher configured" -e XSETTINGS -e eglQuerySurface -e "0mm in size" >"$OUT/unexpected.log"; then
    echo "note: unexpected warnings:"; cat "$OUT/unexpected.log"
fi
echo "PASS (screenshots and log in $OUT)"
