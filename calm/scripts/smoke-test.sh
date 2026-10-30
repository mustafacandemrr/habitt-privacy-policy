#!/usr/bin/env bash
# Headless smoke test for the nested compositor.
#
# Starts Xvfb, runs `calm` inside it, connects real Wayland clients,
# takes a screenshot, presses Esc and checks that calm exits cleanly.
#
# Requires: Xvfb, xdotool, xwd, ImageMagick `convert`, wayland-utils
# (`wayland-info`) and weston's demo clients (`weston-simple-shm`).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${OUT:-$ROOT/target/smoke}"
DISPLAY_NUM="${DISPLAY_NUM:-:99}"
mkdir -p "$OUT"

cargo build --manifest-path "$ROOT/Cargo.toml" --bin calm
CALM="$ROOT/target/debug/calm"

Xvfb "$DISPLAY_NUM" -screen 0 1280x800x24 >"$OUT/xvfb.log" 2>&1 &
XVFB_PID=$!
cleanup() {
    kill "$XVFB_PID" 2>/dev/null || true
    [[ -n "${CALM_PID:-}" ]] && kill "$CALM_PID" 2>/dev/null || true
}
trap cleanup EXIT
sleep 1

export DISPLAY="$DISPLAY_NUM"
unset WAYLAND_DISPLAY
export XDG_RUNTIME_DIR="${XDG_RUNTIME_DIR:-$(mktemp -d)}"
chmod 700 "$XDG_RUNTIME_DIR"

RUST_LOG="${RUST_LOG:-info,calm=debug}" "$CALM" >"$OUT/calm.log" 2>&1 &
CALM_PID=$!
sleep 3

SOCKET="$(grep -o 'WAYLAND_DISPLAY=wayland-[0-9]*' "$OUT/calm.log" | head -n1 | cut -d= -f2)"
if [[ -z "$SOCKET" ]]; then
    echo "FAIL: calm did not announce a Wayland socket"; cat "$OUT/calm.log"; exit 1
fi
echo "calm is listening on $SOCKET"

WAYLAND_DISPLAY="$SOCKET" wayland-info >"$OUT/wayland-info.txt" 2>&1
echo "wayland-info: $(grep -c 'interface:' "$OUT/wayland-info.txt") globals advertised"

xwd -root -silent | convert xwd:- "$OUT/black.png"

WAYLAND_DISPLAY="$SOCKET" timeout 4 weston-simple-shm >"$OUT/simple-shm.log" 2>&1 &
SHM_PID=$!
sleep 2
xwd -root -silent | convert xwd:- "$OUT/with-client.png"
sleep 0.5
xwd -root -silent | convert xwd:- "$OUT/with-client-2.png"
# weston-simple-shm animates only while it receives frame callbacks.
if compare -metric AE "$OUT/with-client.png" "$OUT/with-client-2.png" null: 2>/dev/null; then
    echo "FAIL: client content did not change, frame callbacks missing?"; exit 1
fi
echo "client is animating (frame callbacks delivered)"
wait "$SHM_PID" || true   # timeout kills the client -> exercises disconnect path
sleep 1

# Idle check: with no clients, calm should not render continuously.
TICKS_BEFORE="$(awk '{print $14+$15}' "/proc/$CALM_PID/stat")"
sleep 2
TICKS_AFTER="$(awk '{print $14+$15}' "/proc/$CALM_PID/stat")"
echo "idle CPU over 2s: $((TICKS_AFTER - TICKS_BEFORE)) clock ticks"

# Xvfb has no window manager, so focus the window explicitly and send a
# real (XTEST) key press rather than a synthetic XSendEvent.
WINDOW="$(xdotool search --pid "$CALM_PID" | head -n1 || true)"
[[ -n "$WINDOW" ]] && xdotool windowfocus --sync "$WINDOW" 2>/dev/null || true
xdotool key a Escape

for _ in $(seq 1 50); do
    kill -0 "$CALM_PID" 2>/dev/null || break
    sleep 0.1
done
if kill -0 "$CALM_PID" 2>/dev/null; then
    echo "FAIL: calm still running after Esc"; exit 1
fi
wait "$CALM_PID"; STATUS=$?
CALM_PID=""
echo "calm exited with status $STATUS"
[[ -S "$XDG_RUNTIME_DIR/$SOCKET" ]] && { echo "FAIL: socket not removed"; exit 1; }
grep -q "calm shut down cleanly" "$OUT/calm.log" || { echo "FAIL: no clean shutdown log"; exit 1; }
echo "PASS (logs and screenshots in $OUT)"
