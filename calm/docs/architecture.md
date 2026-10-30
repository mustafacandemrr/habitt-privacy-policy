# Calm architecture notes

## Crate boundaries

| Crate | Depends on Smithay? | Responsibility |
|---|---|---|
| `calm-compositor` (`calm` binary) | yes | Wayland server, calloop event loop, protocol handlers, backend, rendering |
| `calm-input` | **no** | Key combos → `Action` table. Pure logic, unit tested |
| `calm-scene-model` | **no** | Windows, workspaces, tiling/floating/fullscreen, focus history → `Layout`. Pure logic, unit tested |

Rule: protocol/backend code stays in `compositor`. Policy (which key does
what, window layout, focus order and workspaces) lives in crates that don't
depend on Smithay, so it can be tested without a display.

### Window management data flow

```
xdg_shell / input event
        │
        ▼
compositor/shell.rs ── mutates ──► Scene (scene-model)
        │                              │
        │◄──────── Scene::layout() ────┘   visible: [(id, rect, Tiled|Floating|Fullscreen)] bottom→top
        ▼                                  hidden:  [id]
apply_layout():
  hidden  → Space::unmap_elem
  visible → with_pending_state(size, activated, tiled edges, fullscreen)
            → send_pending_configure (only after the initial configure)
            → Space::map_element(rect.loc) if the window has a buffer
  focused → KeyboardHandle::set_focus (only when it changed)
```

`CalmState.windows: Vec<ManagedWindow>` maps a `WindowId` to its Smithay
`Window` and holds a `mapped` flag. `Space` only contains what is drawn
right now.

Toplevel lifecycle in `shell.rs::toplevel_commit`:

| Event | Scene visibility | Action |
|---|---|---|
| `new_toplevel` | `Pending` (gets a slot and focus) | set the pending size |
| commit, initial configure not sent | `Pending` | `send_configure` with the layout size |
| commit with first buffer | `Mapped` | map into `Space` |
| commit with null buffer | `Unmapped`, then `Pending` once Smithay resets the initial configure | unmap from `Space`, configure again |
| `toplevel_destroyed` | removed | unmap, relayout, focus falls back |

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
  walk on commit, the popup initial-configure logic.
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
- Window placement, focus and activation are not smallvil's. smallvil maps
  everything at (0, 0). Calm's `shell.rs` and `calm-scene-model` are written
  from scratch.
- Spawned clients get `WAYLAND_DISPLAY` through their own environment. The
  compositor's environment is not modified.
- Move/resize grabs and popup unconstraining are not implemented yet.

## Next steps

1. Replace the temporary `Esc` = quit with `Super+Shift+E`. Then `Esc` can
   reach clients again.
2. Move and resize grabs for floating windows. These are the smallvil
   `grabs/`, writing back with `Scene::set_float_rect`.
3. Add a `config` crate: bindings, gap, terminal and launcher in a TOML file.
4. Launcher app (`apps/launcher`) via layer-shell. Then an `ipc` crate for panel state.
5. DRM/KMS + libinput backend for running on a TTY. Multi-monitor support in `output`.
6. Renderer work: rounded corners, shadows, open/close animations, and later a controlled blur.
