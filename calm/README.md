# Calm OS — Wayland compositor (MVP)

Calm is a minimalist, keyboard-first Linux desktop built on its own Wayland
compositor written in Rust with [Smithay](https://github.com/Smithay/smithay).

Status: **phase 2 — window management**. Calm is a real Wayland server that
runs nested inside an existing desktop session and tiles, floats and
fullscreens xdg-shell windows across 9 workspaces.

## What works today

### Shortcuts

| Shortcut | Action | Status |
|---|---|---|
| `Super+Enter` | Open a terminal (`$CALM_TERMINAL`, else the first of foot / alacritty / kitty / weston-terminal in `$PATH`) | works |
| `Super+Q` | Close the focused window (`xdg_toplevel.close`) | works |
| `Super+J` / `Super+K` | Focus next / previous window | works |
| `Super+1…9` | Switch workspace | works |
| `Super+Shift+1…9` | Move the focused window to a workspace | works |
| `Super+F` | Toggle fullscreen | works |
| `Super+Space` | Toggle floating / tiling | works |
| `Super+D` | Run `$CALM_LAUNCHER` | **Calm's own launcher does not exist yet.** Without `CALM_LAUNCHER`, this only logs a warning |
| `Esc` | Quit Calm | works (temporary, see below) |

Shortcuts are matched on the keysym the layout produces, falling back to the
unshifted keysym, so `Super+Shift+1` works even though xkb reports `!`.

### Window management

- **Horizontal tiling**: windows split the output into equal columns with an
  8 px gap, in the order they were opened.
- **Floating**: a floating window sits above the tiles, centered at ⅔ of the
  output size and cascaded. The most recently focused floating window is on top.
- **Fullscreen** covers the whole output with no gaps and hides the other
  windows of that workspace. Client requests (`set_fullscreen`) also work.
- **9 workspaces**. Windows on hidden workspaces are unmapped from the render
  space, so they cost nothing to render.
- **Focus** follows the newest window, Super+J/K and clicks. Closing a window
  or moving it away focuses the previously focused one.
- **xdg lifecycle**: the initial configure already carries the tile size.
  Size, activated, tiled-edge and fullscreen states are sent with configure,
  and the ack/commit cycle is honored. Smithay applies the acked state on
  commit. Map (first buffer), unmap (null buffer, then a new initial
  configure) and destroy are all handled.

### Compositor basics (phase 1)

- Wayland globals: `wl_compositor`, `wl_subcompositor`, `wl_shm`, `xdg_wm_base`,
  `wl_seat` (keyboard + pointer), `wl_output`, `zxdg_output_manager_v1`,
  `wl_data_device_manager`.
- Nested winit window, rendered by Smithay's GLES renderer on a black
  background with damage tracking. Calm only redraws when something changed,
  and an idle compositor uses ~0 CPU.
- Clients started by Calm are reaped, so they don't linger as zombies.

### Not done yet

- **Launcher, panel, settings apps**: none exist yet.
- **Animations, rounded corners, blur**: none yet.
- **Configuration**: there is no config file. Bindings are compiled in, and
  only `CALM_TERMINAL` and `CALM_LAUNCHER` can be changed.
- **Floating windows**: they cannot be moved or resized with the mouse yet,
  because there are no move/resize grabs.
- **Unmapped windows**: a window that unmaps itself keeps its tile slot
  (shown empty) until it maps again.
- **Clients**: GPU clients (dmabuf/EGL) are not supported yet, only
  `wl_shm`. Also missing: client cursors, popup grabs and popup
  unconstraining, HiDPI, touch, multi-monitor, and a DRM/KMS (TTY) backend.
- **`Esc`**: it quits Calm and is never forwarded to clients. It should move
  to something like `Super+Shift+E`; that is the next small change.

## Layout

```
calm/
├── Cargo.toml            workspace, pinned versions
├── crates/
│   ├── compositor/       `calm` binary: Smithay, event loop, protocols, rendering,
│   │                     shell.rs = glue between Smithay windows and the scene model
│   ├── scene-model/      windows, workspaces, tiling/floating/fullscreen, focus (no Smithay)
│   └── input/            shortcut → action table (no Smithay)
├── scripts/smoke-test.sh phase 1 headless end-to-end test (Xvfb)
├── scripts/wm-test.sh    phase 2 window-management end-to-end test (Xvfb)
└── docs/architecture.md  design notes, what came from smallvil
```

The other crates in the plan (`renderer`, `output`, `config`, `ipc`, `apps/*`) will be created when they get real code, not as empty stubs.

## Dependencies

| Crate | Version | Note |
|---|---|---|
| smithay | `=0.7.0` | Latest release. Features: `backend_winit`, `renderer_gl`, `wayland_frontend`, `desktop` |
| calloop | 0.14 | Comes from `smithay::reexports` |
| wayland-server | 0.31 | Comes from `smithay::reexports` (pure Rust backend) |
| winit | 0.30 | Comes from Smithay |
| tracing / tracing-subscriber | 0.1 / 0.3 | Logging |

Smithay's own dependencies are used through `smithay::reexports`, so their
versions always match Smithay's. `Cargo.lock` is committed.

## Build

You need Rust 1.85 or newer (edition 2024). Development used 1.97.

System packages (Debian/Ubuntu names):

```sh
# build time
sudo apt install build-essential pkg-config libxkbcommon-dev libudev-dev libwayland-dev
# run time (nested mode); winit loads these with dlopen
sudo apt install libegl1 libegl-mesa0 libgles2 libgl1-mesa-dri libxkbcommon-x11-0
```

On Fedora: `libxkbcommon-devel systemd-devel wayland-devel mesa-libEGL mesa-libGLES libxkbcommon-x11`.

```sh
cd calm
cargo build --release
```

## Run

Run it from inside an X11 or Wayland desktop session:

```sh
cargo run --release --bin calm
# or start a client right away:
cargo run --release --bin calm -- --command weston-terminal
```

Calm prints the socket name:

```
INFO calm: Wayland display ready; clients can connect with WAYLAND_DISPLAY=wayland-1
```

From another terminal:

```sh
WAYLAND_DISPLAY=wayland-1 wayland-info        # list the globals
WAYLAND_DISPLAY=wayland-1 weston-simple-shm   # animated SHM client
WAYLAND_DISPLAY=wayland-1 weston-terminal
```

Click the Calm window to give it keyboard focus, then use the shortcuts
above. Pressing `Esc` or closing the window quits Calm.

> Tip: in nested mode the host desktop may grab `Super` combinations itself.
> If that happens, run Calm inside a host session that doesn't, or use
> `Xephyr`/`Xvfb` as shown in the test scripts.

Logging uses `RUST_LOG`, for example `RUST_LOG=calm=debug` to see every key event.

> **Windows users:** use WSL2 with WSLg. The nested winit backend needs an
> X11/Wayland display. Running Calm on DRM/KMS is not supported on native Windows.

## Tests

```sh
cargo fmt --all --check
cargo clippy --all-targets -- -D warnings
cargo test
./scripts/smoke-test.sh     # needs Xvfb, xdotool, xwd, imagemagick, wayland-utils, weston
./scripts/wm-test.sh
```

`cargo test` runs 32 unit tests: 25 in `calm-scene-model` (layout, gaps,
focus cycling, workspaces, floating, fullscreen, map/unmap) and 7 in
`calm-input` (default bindings, exact modifier matching, shifted-digit fallback).

`wm-test.sh` opens two `weston-terminal`s through `Super+Enter`. It then
drives every shortcut with real XTEST key presses and checks each step
against calm's log and the screenshots in `target/wm/`:

- tile gap and placement
- fullscreen without decorations
- moving to and switching workspaces
- `Super+Q` closing windows
- `Super+D` not pretending a launcher exists
- clean exit

`smoke-test.sh` does the following:

1. Starts Xvfb and runs `calm` inside it.
2. Checks the globals with `wayland-info`.
3. Takes a screenshot and checks that the background is fully black.
4. Connects `weston-simple-shm` and checks that it animates. The client only
   animates if it receives frame callbacks.
5. Lets the client disconnect.
6. Measures idle CPU.
7. Sends a real `Esc` key press.
8. Checks that `calm` exits with status 0, removes its socket and logs
   `calm shut down cleanly`.

Logs and screenshots go to `target/smoke/`.
