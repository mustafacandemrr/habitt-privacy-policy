# Calm architecture notes

## Crate boundaries

| Crate | Depends on Smithay? | Responsibility |
|---|---|---|
| `calm-compositor` (`calm` binary) | yes | Wayland server, calloop event loop, protocol handlers, backend, rendering |
| `calm-input` | **no** | Key combos → `Action` table. Pure logic, unit tested |

Rule: protocol/backend code stays in `compositor`. Policy (which key does what,
and later window layout, focus order and workspaces) lives in crates that don't
depend on Smithay, so it can be tested without a display. Phase 2 adds
`scene-model` under the same rule.

## Event loop

```
calloop EventLoop<LoopData>
 ├─ ListeningSocketSource  → new client → DisplayHandle::insert_client
 ├─ Generic(Display fd)    → Display::dispatch_clients → protocol handlers
 │                            (commit sets state.needs_redraw)
 ├─ WinitEventLoop         → Input → seat (shortcut filter / forward to client)
 │                          → Resized → output mode, needs_redraw
 │                          → Redraw → render_output + damage tracking
 │                                      → swap only if damaged
 │                                      → frame callbacks, space.refresh
 │                          → CloseRequested → quit
 └─ per-iteration callback → if needs_redraw: window.request_redraw()
                           → flush_clients()
```

The loop blocks in `epoll` when nothing happens (`run(None, …)`). It does not
busy-loop or render on a timer. A client that animates drives the frame rate:
commit → redraw → frame callback → next commit.

Quit: `LoopSignal::stop()`. Once `run` returns, `LoopData` is dropped (clients
disconnect) and then the `EventLoop` is dropped (the display and the
listening socket are removed, including the socket file).

## Error handling

No `unwrap()` or `expect()` in Calm's code. Clippy warns on them workspace-wide.

- Startup failures (socket, EGL, winit) propagate as errors to `main`, which
  logs them and exits with status 1.
- Runtime failures (bind, render, swap, client insert) are logged with
  `warn!`. The frame or the client is skipped and the compositor keeps running.
- If `dispatch_clients` fails, the compositor quits.

One `unsafe` block remains: `Generic::get_mut` on the display. Smithay
requires it, and it is safe because the display is never dropped inside the
callback.

## What came from Smithay's `smallvil` (v0.7.0)

These parts are adapted from `smithay/smallvil` (MIT):

- `state.rs`: setting up the protocol states and seat, registering the
  listening socket and display sources, `surface_under`.
- `handlers.rs`: the handler and `delegate_*` boilerplate, the root-surface
  walk on commit, the initial-configure logic.
- `winit.rs`: output creation (including the `Flipped180` transform), and
  `render_output` with `send_frame`.
- `input.rs`: pointer motion, button and axis forwarding.

Calm-specific differences:

- No continuous rendering. smallvil calls `request_redraw()` after every frame.
  Calm redraws only when `needs_redraw` is set, and skips the swap when there is no damage.
- Uses buffer age for partial redraws, so `submit` receives real damage
  instead of the whole window.
- No `unwrap()`. Errors are logged or propagated.
- Shortcut filter backed by `calm-input`. Keys that trigger a shortcut also
  have their release suppressed.
- `toplevel_destroyed` unmaps the window and focuses the next one.
  Focus/activation handling sits in one place (`focus_window`).
- Clients started with `--command` get `WAYLAND_DISPLAY` through their own
  environment. The compositor's environment is not modified.
- Move/resize grabs and popup unconstraining are left out until phase 2.

## Phase 2 plan (not implemented)

1. Add `crates/scene-model`: `WindowId`, `Workspace`, `Layout { Tiling, Floating }`,
   focus order, horizontal tiling geometry, fullscreen. Pure Rust with unit
   tests first.
2. Extend `calm_input::Action` with `Spawn`, `CloseFocused`, `FocusNext`/`Prev`,
   `SwitchWorkspace(n)`, `MoveToWorkspace(n)`, `ToggleFullscreen`,
   `ToggleFloating`, `Launcher`, plus default Super bindings.
3. Have the compositor apply the scene-model geometry with xdg configure/ack
   instead of the fixed placement at (0, 0).
