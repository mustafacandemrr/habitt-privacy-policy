//! Routes backend input events to shortcuts or to the focused client.
//! Pointer handling is adapted from Smithay's `smallvil` example.

use calm_input::{Action, Modifiers};
use smithay::{
    backend::input::{
        AbsolutePositionEvent, Axis, AxisSource, ButtonState, Event, InputBackend, InputEvent,
        KeyState, KeyboardKeyEvent, PointerAxisEvent, PointerButtonEvent,
    },
    input::{
        keyboard::{FilterResult, Keycode, ModifiersState},
        pointer::{AxisFrame, ButtonEvent, MotionEvent},
    },
    utils::SERIAL_COUNTER,
};
use tracing::debug;

use crate::state::CalmState;

impl CalmState {
    pub fn process_input_event<I: InputBackend>(&mut self, event: InputEvent<I>) {
        match event {
            InputEvent::Keyboard { event } => {
                let action = self.handle_key(event.key_code(), event.state(), event.time_msec());
                if let Some(action) = action {
                    self.run_action(action);
                }
            }
            InputEvent::PointerMotionAbsolute { event } => self.handle_pointer_motion(&event),
            InputEvent::PointerButton { event } => self.handle_pointer_button(&event),
            InputEvent::PointerAxis { event } => self.handle_pointer_axis(&event),
            _ => {}
        }
    }

    /// Feeds a key into the seat. Returns the shortcut action if the key was
    /// consumed by the compositor instead of being forwarded to the client.
    fn handle_key(&mut self, keycode: Keycode, key_state: KeyState, time: u32) -> Option<Action> {
        let keyboard = self.seat.get_keyboard()?;
        let serial = SERIAL_COUNTER.next_serial();

        keyboard
            .input(
                self,
                keycode,
                key_state,
                serial,
                time,
                |state, modifiers, keysym| {
                    let sym = keysym.modified_sym();
                    debug!(?keycode, ?key_state, keysym = ?sym, "key event");

                    if key_state == KeyState::Released {
                        // Swallow the release of a key whose press triggered a shortcut.
                        if let Some(idx) = state.suppressed_keys.iter().position(|k| *k == keycode)
                        {
                            state.suppressed_keys.swap_remove(idx);
                            return FilterResult::Intercept(None);
                        }
                        return FilterResult::Forward;
                    }

                    // Shifted keysym first, then the unshifted ones (Super+Shift+1 → `1`).
                    let candidates = std::iter::once(sym.raw())
                        .chain(keysym.raw_syms().into_iter().map(|s| s.raw()));
                    match state
                        .key_bindings
                        .resolve_any(to_modifiers(modifiers), candidates)
                    {
                        Some(action) => {
                            debug!(?action, keysym = ?sym, "shortcut triggered");
                            state.suppressed_keys.push(keycode);
                            FilterResult::Intercept(Some(action))
                        }
                        None => FilterResult::Forward,
                    }
                },
            )
            .flatten()
    }

    fn handle_pointer_motion<I: InputBackend>(&mut self, event: &impl AbsolutePositionEvent<I>) {
        let Some(output_geo) = self
            .space
            .outputs()
            .next()
            .and_then(|o| self.space.output_geometry(o))
        else {
            return;
        };
        let Some(pointer) = self.seat.get_pointer() else {
            return;
        };

        let location = event.position_transformed(output_geo.size) + output_geo.loc.to_f64();
        let under = self.surface_under(location);
        pointer.motion(
            self,
            under,
            &MotionEvent {
                location,
                serial: SERIAL_COUNTER.next_serial(),
                time: event.time_msec(),
            },
        );
        pointer.frame(self);
    }

    fn handle_pointer_button<I: InputBackend>(&mut self, event: &impl PointerButtonEvent<I>) {
        let Some(pointer) = self.seat.get_pointer() else {
            return;
        };
        let button_state = event.state();

        // Click to focus.
        if button_state == ButtonState::Pressed && !pointer.is_grabbed() {
            let clicked = self
                .space
                .element_under(pointer.current_location())
                .map(|(window, _)| window.clone());
            if let Some(window) = clicked {
                self.focus_window(&window);
            }
        }

        pointer.button(
            self,
            &ButtonEvent {
                button: event.button_code(),
                state: button_state,
                serial: SERIAL_COUNTER.next_serial(),
                time: event.time_msec(),
            },
        );
        pointer.frame(self);
    }

    fn handle_pointer_axis<I: InputBackend>(&mut self, event: &impl PointerAxisEvent<I>) {
        let Some(pointer) = self.seat.get_pointer() else {
            return;
        };
        let source = event.source();
        let mut frame = AxisFrame::new(event.time_msec()).source(source);

        for axis in [Axis::Horizontal, Axis::Vertical] {
            let v120 = event.amount_v120(axis);
            let amount = event
                .amount(axis)
                .unwrap_or_else(|| v120.unwrap_or(0.0) * 15.0 / 120.0);
            if amount != 0.0 {
                frame = frame.value(axis, amount);
                if let Some(discrete) = v120 {
                    frame = frame.v120(axis, discrete as i32);
                }
            }
            if source == AxisSource::Finger && event.amount(axis) == Some(0.0) {
                frame = frame.stop(axis);
            }
        }

        pointer.axis(self, frame);
        pointer.frame(self);
    }
}

fn to_modifiers(state: &ModifiersState) -> Modifiers {
    Modifiers {
        ctrl: state.ctrl,
        alt: state.alt,
        shift: state.shift,
        logo: state.logo,
    }
}
