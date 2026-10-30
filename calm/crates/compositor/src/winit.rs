//! Nested backend: Calm runs as a window inside an existing X11/Wayland session.
//!
//! Output setup is taken from Smithay's `smallvil` example. Unlike smallvil,
//! which requests a new redraw after every frame (rendering continuously),
//! Calm only redraws when state changed and only swaps buffers when the
//! damage tracker reports damage.

use std::{error::Error, time::Duration};

use smithay::{
    backend::{
        renderer::{
            damage::OutputDamageTracker, element::surface::WaylandSurfaceRenderElement,
            gles::GlesRenderer,
        },
        winit::{self, WinitEvent, WinitGraphicsBackend},
    },
    desktop::space::render_output,
    output::{Mode, Output, PhysicalProperties, Subpixel},
    reexports::calloop::EventLoop,
    utils::{Physical, Size, Transform},
};
use tracing::{debug, info, warn};

use calm_scene_model::Rect;

use crate::{LoopData, state::CalmState};

const BACKGROUND: [f32; 4] = [0.0, 0.0, 0.0, 1.0];
const REFRESH_MHZ: i32 = 60_000;

pub struct WinitBackend {
    graphics: WinitGraphicsBackend<GlesRenderer>,
    output: Output,
    damage_tracker: OutputDamageTracker,
    redraw_requested: bool,
}

pub fn init(
    event_loop: &mut EventLoop<LoopData>,
    state: &mut CalmState,
) -> Result<WinitBackend, Box<dyn Error>> {
    let (graphics, winit_loop) = winit::init::<GlesRenderer>()
        .map_err(|err| format!("failed to open nested winit window: {err}"))?;

    let mode = output_mode(graphics.window_size());
    let output = Output::new(
        "winit".to_string(),
        PhysicalProperties {
            size: (0, 0).into(),
            subpixel: Subpixel::Unknown,
            make: "Calm".into(),
            model: "Nested".into(),
        },
    );
    // The global lives as long as the display; we never remove the output.
    let _global = output.create_global::<CalmState>(&state.display_handle);
    // GL's origin is bottom-left, hence the flip (same as smallvil).
    output.change_current_state(
        Some(mode),
        Some(Transform::Flipped180),
        None,
        Some((0, 0).into()),
    );
    output.set_preferred(mode);
    state.space.map_output(&output, (0, 0));
    state.set_output_area(output_area(mode.size));
    info!(size = ?mode.size, "nested output created");

    let damage_tracker = OutputDamageTracker::from_output(&output);

    event_loop
        .handle()
        .insert_source(winit_loop, |event, _, data| {
            data.backend.handle_event(event, &mut data.state);
        })
        .map_err(|err| format!("failed to add winit to event loop: {err}"))?;

    Ok(WinitBackend {
        graphics,
        output,
        damage_tracker,
        redraw_requested: false,
    })
}

/// Logical area of the nested output (scale is fixed at 1 for now).
fn output_area(size: Size<i32, Physical>) -> Rect {
    Rect::new(0, 0, size.w, size.h)
}

fn output_mode(size: Size<i32, Physical>) -> Mode {
    Mode {
        size,
        refresh: REFRESH_MHZ,
    }
}

impl WinitBackend {
    /// Called once per event-loop iteration: asks winit for a redraw if
    /// something changed. Winit then delivers `WinitEvent::Redraw`.
    pub fn schedule_redraw(&mut self, state: &mut CalmState) {
        if state.needs_redraw && !self.redraw_requested {
            self.graphics.window().request_redraw();
            self.redraw_requested = true;
        }
    }

    fn handle_event(&mut self, event: WinitEvent, state: &mut CalmState) {
        match event {
            WinitEvent::Resized { size, .. } => {
                debug!(?size, "nested window resized");
                self.output
                    .change_current_state(Some(output_mode(size)), None, None, None);
                state.set_output_area(output_area(size));
            }
            WinitEvent::Input(event) => state.process_input_event(event),
            WinitEvent::Redraw => self.render(state),
            WinitEvent::CloseRequested => {
                info!("nested window closed by the host");
                state.quit();
            }
            WinitEvent::Focus(_) => {}
        }
    }

    fn render(&mut self, state: &mut CalmState) {
        self.redraw_requested = false;
        state.needs_redraw = false;

        let age = self.graphics.buffer_age().unwrap_or(0);
        let damage = {
            let (renderer, mut framebuffer) = match self.graphics.bind() {
                Ok(bound) => bound,
                Err(err) => {
                    warn!("failed to bind renderer: {err}");
                    return;
                }
            };
            render_output::<_, WaylandSurfaceRenderElement<GlesRenderer>, _, _>(
                &self.output,
                renderer,
                &mut framebuffer,
                1.0,
                age,
                [&state.space],
                &[],
                &mut self.damage_tracker,
                BACKGROUND,
            )
            .map(|result| result.damage.cloned())
        };

        match damage {
            Ok(Some(damage)) => {
                if let Err(err) = self.graphics.submit(Some(&damage)) {
                    warn!("failed to present frame: {err}");
                }
            }
            // Nothing changed on screen: skip the buffer swap entirely.
            Ok(None) => {}
            Err(err) => warn!("rendering failed: {err}"),
        }

        self.send_frame_callbacks(state);
        state.space.refresh();
        state.popups.cleanup();
    }

    /// Tells clients they may draw their next frame.
    fn send_frame_callbacks(&self, state: &CalmState) {
        let now = state.start_time.elapsed();
        for window in state.space.elements() {
            window.send_frame(&self.output, now, Some(Duration::ZERO), |_, _| {
                Some(self.output.clone())
            });
        }
    }
}
