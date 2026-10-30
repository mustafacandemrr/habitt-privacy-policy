//! Backend-independent keyboard shortcut model for Calm.
//!
//! This crate deliberately has no Smithay dependency: the compositor
//! translates its xkb state into [`Modifiers`] and raw keysym values and
//! asks a [`KeyBindings`] table which [`Action`] (if any) to run.

/// Raw xkb keysym values used by the default bindings.
///
/// Values come from `xkbcommon-keysyms.h` and are stable across xkb versions.
pub mod keysyms {
    pub const ESCAPE: u32 = 0xff1b;
    pub const RETURN: u32 = 0xff0d;
    pub const SPACE: u32 = 0x0020;
    pub const DIGIT_1: u32 = 0x0031;
    pub const D: u32 = 0x0064;
    pub const F: u32 = 0x0066;
    pub const J: u32 = 0x006a;
    pub const K: u32 = 0x006b;
    pub const Q: u32 = 0x0071;

    /// Keysym of the digit `n` (1–9) on the main keyboard row.
    pub const fn digit(n: u8) -> u32 {
        DIGIT_1 + (n as u32 - 1)
    }
}

/// Something the compositor does in response to a shortcut.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Action {
    /// Shut down the compositor cleanly.
    Quit,
    SpawnTerminal,
    SpawnLauncher,
    CloseFocused,
    FocusNext,
    FocusPrev,
    /// Zero-based workspace index.
    SwitchWorkspace(usize),
    /// Zero-based workspace index.
    MoveToWorkspace(usize),
    ToggleFullscreen,
    ToggleFloating,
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
    pub const SUPER: Self = Self {
        logo: true,
        ..Self::NONE
    };
    pub const SUPER_SHIFT: Self = Self {
        logo: true,
        shift: true,
        ..Self::NONE
    };
}

/// A key combination: exact modifier set plus a keysym.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub struct KeyCombo {
    pub modifiers: Modifiers,
    pub keysym: u32,
}

impl KeyCombo {
    pub const fn new(modifiers: Modifiers, keysym: u32) -> Self {
        Self { modifiers, keysym }
    }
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

    /// Tries each keysym in order and returns the first bound action.
    ///
    /// Pass the shifted keysym first and the unshifted ones after it, so
    /// `Super+Shift+1` matches a binding for keysym `1` even though xkb
    /// reports `!` for that key press.
    pub fn resolve_any(
        &self,
        modifiers: Modifiers,
        keysyms: impl IntoIterator<Item = u32>,
    ) -> Option<Action> {
        keysyms
            .into_iter()
            .find_map(|sym| self.resolve(modifiers, sym))
    }

    pub fn iter(&self) -> impl Iterator<Item = &(KeyCombo, Action)> {
        self.bindings.iter()
    }
}

impl Default for KeyBindings {
    fn default() -> Self {
        use keysyms::*;

        let mut b = Self::empty();
        let sup = Modifiers::SUPER;
        b.bind(KeyCombo::new(Modifiers::NONE, ESCAPE), Action::Quit);
        b.bind(KeyCombo::new(sup, RETURN), Action::SpawnTerminal);
        b.bind(KeyCombo::new(sup, D), Action::SpawnLauncher);
        b.bind(KeyCombo::new(sup, Q), Action::CloseFocused);
        b.bind(KeyCombo::new(sup, J), Action::FocusNext);
        b.bind(KeyCombo::new(sup, K), Action::FocusPrev);
        b.bind(KeyCombo::new(sup, F), Action::ToggleFullscreen);
        b.bind(KeyCombo::new(sup, SPACE), Action::ToggleFloating);
        for n in 1..=9u8 {
            let ws = usize::from(n - 1);
            b.bind(KeyCombo::new(sup, digit(n)), Action::SwitchWorkspace(ws));
            b.bind(
                KeyCombo::new(Modifiers::SUPER_SHIFT, digit(n)),
                Action::MoveToWorkspace(ws),
            );
        }
        b
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const KEY_A: u32 = 0x0061;
    const EXCLAM: u32 = 0x0021;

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
        assert_eq!(bindings.resolve(Modifiers::NONE, keysyms::Q), None);
        assert_eq!(bindings.resolve(Modifiers::SUPER_SHIFT, keysyms::Q), None);
    }

    #[test]
    fn unbound_keys_are_forwarded() {
        let bindings = KeyBindings::default();
        assert_eq!(bindings.resolve(Modifiers::NONE, KEY_A), None);
        assert_eq!(bindings.resolve(Modifiers::SUPER, KEY_A), None);
    }

    #[test]
    fn default_super_bindings() {
        let b = KeyBindings::default();
        let s = Modifiers::SUPER;
        assert_eq!(b.resolve(s, keysyms::RETURN), Some(Action::SpawnTerminal));
        assert_eq!(b.resolve(s, keysyms::Q), Some(Action::CloseFocused));
        assert_eq!(b.resolve(s, keysyms::J), Some(Action::FocusNext));
        assert_eq!(b.resolve(s, keysyms::K), Some(Action::FocusPrev));
        assert_eq!(b.resolve(s, keysyms::F), Some(Action::ToggleFullscreen));
        assert_eq!(b.resolve(s, keysyms::SPACE), Some(Action::ToggleFloating));
        assert_eq!(b.resolve(s, keysyms::D), Some(Action::SpawnLauncher));
    }

    #[test]
    fn workspace_bindings_cover_one_to_nine() {
        let b = KeyBindings::default();
        for n in 1..=9u8 {
            let ws = usize::from(n - 1);
            assert_eq!(
                b.resolve(Modifiers::SUPER, keysyms::digit(n)),
                Some(Action::SwitchWorkspace(ws))
            );
            assert_eq!(
                b.resolve(Modifiers::SUPER_SHIFT, keysyms::digit(n)),
                Some(Action::MoveToWorkspace(ws))
            );
        }
        assert_eq!(keysyms::digit(9), 0x39);
    }

    #[test]
    fn shifted_digit_falls_back_to_unshifted_keysym() {
        let b = KeyBindings::default();
        // xkb reports `!` for Shift+1 on a US layout; the raw keysym is `1`.
        assert_eq!(
            b.resolve_any(Modifiers::SUPER_SHIFT, [EXCLAM, keysyms::digit(1)]),
            Some(Action::MoveToWorkspace(0))
        );
        assert_eq!(b.resolve_any(Modifiers::SUPER_SHIFT, [EXCLAM]), None);
    }

    #[test]
    fn rebinding_replaces_previous_action() {
        let mut bindings = KeyBindings::empty();
        let combo = KeyCombo::new(Modifiers::SUPER, KEY_A);
        bindings.bind(combo, Action::Quit);
        bindings.bind(combo, Action::FocusNext);
        assert_eq!(bindings.iter().count(), 1);
        assert_eq!(
            bindings.resolve(combo.modifiers, KEY_A),
            Some(Action::FocusNext)
        );
    }
}
