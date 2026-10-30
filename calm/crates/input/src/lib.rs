//! Backend-independent keyboard shortcut model for Calm.
//!
//! This crate deliberately has no Smithay dependency: the compositor
//! translates its xkb state into [`Modifiers`] and a raw keysym value and
//! asks a [`KeyBindings`] table which [`Action`] (if any) to run.

/// Raw xkb keysym values used by the default bindings.
///
/// Values come from `xkbcommon-keysyms.h` and are stable across xkb versions.
pub mod keysyms {
    pub const ESCAPE: u32 = 0xff1b;
}

/// Something the compositor does in response to a shortcut.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Action {
    /// Shut down the compositor cleanly.
    Quit,
}

/// Modifier keys that are held down while a key is pressed.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Hash)]
pub struct Modifiers {
    pub ctrl: bool,
    pub alt: bool,
    pub shift: bool,
    /// The "Super"/Windows key.
    pub logo: bool,
}

impl Modifiers {
    pub const NONE: Self = Self {
        ctrl: false,
        alt: false,
        shift: false,
        logo: false,
    };
}

/// A key combination: exact modifier set plus a keysym.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub struct KeyCombo {
    pub modifiers: Modifiers,
    pub keysym: u32,
}

/// Lookup table from key combinations to actions.
#[derive(Debug, Clone)]
pub struct KeyBindings {
    bindings: Vec<(KeyCombo, Action)>,
}

impl KeyBindings {
    pub fn empty() -> Self {
        Self {
            bindings: Vec::new(),
        }
    }

    /// Adds a binding, replacing any existing binding for the same combo.
    pub fn bind(&mut self, combo: KeyCombo, action: Action) {
        self.bindings.retain(|(existing, _)| *existing != combo);
        self.bindings.push((combo, action));
    }

    /// Returns the action bound to exactly this modifier set and keysym.
    pub fn resolve(&self, modifiers: Modifiers, keysym: u32) -> Option<Action> {
        let combo = KeyCombo { modifiers, keysym };
        self.bindings
            .iter()
            .find(|(bound, _)| *bound == combo)
            .map(|(_, action)| *action)
    }
}

impl Default for KeyBindings {
    /// MVP bindings: a bare `Esc` quits the compositor.
    fn default() -> Self {
        let mut bindings = Self::empty();
        bindings.bind(
            KeyCombo {
                modifiers: Modifiers::NONE,
                keysym: keysyms::ESCAPE,
            },
            Action::Quit,
        );
        bindings
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const KEY_A: u32 = 0x0061;

    #[test]
    fn escape_quits_by_default() {
        let bindings = KeyBindings::default();
        assert_eq!(
            bindings.resolve(Modifiers::NONE, keysyms::ESCAPE),
            Some(Action::Quit)
        );
    }

    #[test]
    fn modifiers_must_match_exactly() {
        let bindings = KeyBindings::default();
        let ctrl = Modifiers {
            ctrl: true,
            ..Modifiers::NONE
        };
        assert_eq!(bindings.resolve(ctrl, keysyms::ESCAPE), None);
    }

    #[test]
    fn unbound_keys_are_forwarded() {
        let bindings = KeyBindings::default();
        assert_eq!(bindings.resolve(Modifiers::NONE, KEY_A), None);
    }

    #[test]
    fn rebinding_replaces_previous_action() {
        let mut bindings = KeyBindings::empty();
        let combo = KeyCombo {
            modifiers: Modifiers {
                logo: true,
                ..Modifiers::NONE
            },
            keysym: KEY_A,
        };
        bindings.bind(combo, Action::Quit);
        bindings.bind(combo, Action::Quit);
        assert_eq!(bindings.bindings.len(), 1);
        assert_eq!(bindings.resolve(combo.modifiers, KEY_A), Some(Action::Quit));
    }
}
