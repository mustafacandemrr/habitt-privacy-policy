//! Backend-independent window management model for Calm.
//!
//! [`Scene`] tracks which windows exist, which workspace each one is on,
//! whether it is tiled, floating or fullscreen, and which window has focus.
//! [`Scene::layout`] turns that state into rectangles. The compositor applies
//! them to real surfaces; nothing here knows about Wayland.

mod geometry;

pub use geometry::{Rect, split_columns};

/// Number of virtual workspaces (Super+1 … Super+9).
pub const WORKSPACE_COUNT: usize = 9;

/// Stable handle for a window, assigned by [`Scene::add_window`].
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, PartialOrd, Ord)]
pub struct WindowId(u64);

/// Where a window is in its surface lifecycle.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Visibility {
    /// Created, waiting for its first buffer. It already gets a layout slot so
    /// the initial configure can carry the right size.
    Pending,
    /// Has a buffer and is shown.
    Mapped,
    /// The client unmapped it (null buffer). No layout slot, no focus.
    Unmapped,
}

/// How a visible window is placed.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Placement {
    Tiled,
    Floating,
    Fullscreen,
}

/// One visible window in the computed layout.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Placed {
    pub id: WindowId,
    pub rect: Rect,
    pub placement: Placement,
}

/// Result of [`Scene::layout`].
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct Layout {
    /// Visible windows, bottom to top.
    pub visible: Vec<Placed>,
    /// Windows that exist but must not be shown (other workspaces, below a
    /// fullscreen window, or unmapped).
    pub hidden: Vec<WindowId>,
}

#[derive(Debug, Clone)]
struct Entry {
    id: WindowId,
    workspace: usize,
    visibility: Visibility,
    floating: bool,
    float_rect: Option<Rect>,
}

impl Entry {
    fn takes_space(&self) -> bool {
        self.visibility != Visibility::Unmapped
    }
}

#[derive(Debug, Clone, Default)]
struct Workspace {
    /// Most recently focused last.
    focus_history: Vec<WindowId>,
    fullscreen: Option<WindowId>,
}

#[derive(Debug, Clone)]
pub struct Scene {
    /// Creation order; this is also the tiling order.
    entries: Vec<Entry>,
    workspaces: [Workspace; WORKSPACE_COUNT],
    active: usize,
    area: Rect,
    gap: i32,
    next_id: u64,
}

impl Scene {
    /// `area` is the output region windows may use; `gap` is the spacing
    /// between tiles and around the screen edge.
    pub fn new(area: Rect, gap: i32) -> Self {
        Self {
            entries: Vec::new(),
            workspaces: Default::default(),
            active: 0,
            area,
            gap: gap.max(0),
            next_id: 1,
        }
    }

    pub fn set_area(&mut self, area: Rect) {
        self.area = area;
    }

    pub fn area(&self) -> Rect {
        self.area
    }

    pub fn active_workspace(&self) -> usize {
        self.active
    }

    pub fn contains(&self, id: WindowId) -> bool {
        self.entry(id).is_some()
    }

    pub fn workspace_of(&self, id: WindowId) -> Option<usize> {
        self.entry(id).map(|e| e.workspace)
    }

    pub fn visibility(&self, id: WindowId) -> Option<Visibility> {
        self.entry(id).map(|e| e.visibility)
    }

    pub fn is_floating(&self, id: WindowId) -> bool {
        self.entry(id).is_some_and(|e| e.floating)
    }

    pub fn is_fullscreen(&self, id: WindowId) -> bool {
        self.workspace_of(id)
            .is_some_and(|ws| self.workspaces[ws].fullscreen == Some(id))
    }

    /// Windows on `workspace` in tiling order.
    pub fn windows_on(&self, workspace: usize) -> Vec<WindowId> {
        self.entries
            .iter()
            .filter(|e| e.workspace == workspace)
            .map(|e| e.id)
            .collect()
    }

    // --- lifecycle ------------------------------------------------------------

    /// Adds a new pending window to the active workspace and focuses it.
    pub fn add_window(&mut self) -> WindowId {
        let id = WindowId(self.next_id);
        self.next_id += 1;
        self.entries.push(Entry {
            id,
            workspace: self.active,
            visibility: Visibility::Pending,
            floating: false,
            float_rect: None,
        });
        // A new window replaces a fullscreen one in view, like most tiling WMs.
        self.workspaces[self.active].fullscreen = None;
        self.focus(id);
        id
    }

    /// Removes a window. Returns `false` if it was unknown.
    pub fn remove_window(&mut self, id: WindowId) -> bool {
        let Some(pos) = self.entries.iter().position(|e| e.id == id) else {
            return false;
        };
        let entry = self.entries.remove(pos);
        let ws = &mut self.workspaces[entry.workspace];
        ws.focus_history.retain(|w| *w != id);
        if ws.fullscreen == Some(id) {
            ws.fullscreen = None;
        }
        true
    }

    /// Updates the lifecycle state. An unmapped window loses focus and
    /// fullscreen; a re-shown window is focused again.
    pub fn set_visibility(&mut self, id: WindowId, visibility: Visibility) {
        let Some(entry) = self.entry_mut(id) else {
            return;
        };
        let was = entry.visibility;
        entry.visibility = visibility;
        let workspace = entry.workspace;

        match visibility {
            Visibility::Unmapped => {
                let ws = &mut self.workspaces[workspace];
                if ws.fullscreen == Some(id) {
                    ws.fullscreen = None;
                }
            }
            _ if was == Visibility::Unmapped && workspace == self.active => {
                self.focus(id);
            }
            _ => {}
        }
    }

    // --- focus ----------------------------------------------------------------

    /// The focused window of the active workspace, if any.
    pub fn focused(&self) -> Option<WindowId> {
        let ws = &self.workspaces[self.active];
        ws.focus_history
            .iter()
            .rev()
            .copied()
            .find(|id| self.entry(*id).is_some_and(Entry::takes_space))
    }

    /// Focuses `id` if it is a shown window on the active workspace.
    pub fn focus(&mut self, id: WindowId) -> bool {
        let Some(entry) = self.entry(id) else {
            return false;
        };
        if entry.workspace != self.active || !entry.takes_space() {
            return false;
        }
        let ws = &mut self.workspaces[self.active];
        // Focusing another window leaves fullscreen so it can actually be seen.
        if ws.fullscreen.is_some_and(|f| f != id) {
            ws.fullscreen = None;
        }
        ws.focus_history.retain(|w| *w != id);
        ws.focus_history.push(id);
        true
    }

    /// Focuses the next window in tiling order, wrapping around.
    pub fn focus_next(&mut self) -> Option<WindowId> {
        self.cycle_focus(1)
    }

    /// Focuses the previous window in tiling order, wrapping around.
    pub fn focus_prev(&mut self) -> Option<WindowId> {
        self.cycle_focus(-1)
    }

    fn cycle_focus(&mut self, step: isize) -> Option<WindowId> {
        let order: Vec<WindowId> = self
            .entries
            .iter()
            .filter(|e| e.workspace == self.active && e.takes_space())
            .map(|e| e.id)
            .collect();
        if order.is_empty() {
            return None;
        }
        let len = order.len() as isize;
        let next = match self
            .focused()
            .and_then(|f| order.iter().position(|w| *w == f))
        {
            Some(i) => (i as isize + step).rem_euclid(len),
            None => 0,
        };
        let id = order[next as usize];
        self.focus(id);
        Some(id)
    }

    // --- workspaces -----------------------------------------------------------

    /// Makes `workspace` active. Returns `false` for an out-of-range index.
    pub fn switch_workspace(&mut self, workspace: usize) -> bool {
        if workspace >= WORKSPACE_COUNT {
            return false;
        }
        self.active = workspace;
        true
    }

    /// Moves `id` to `workspace`. The window keeps its floating state but
    /// leaves fullscreen. Focus on the old workspace falls back to the
    /// previously focused window.
    pub fn move_to_workspace(&mut self, id: WindowId, workspace: usize) -> bool {
        if workspace >= WORKSPACE_COUNT {
            return false;
        }
        let Some(entry) = self.entry_mut(id) else {
            return false;
        };
        let from = entry.workspace;
        if from == workspace {
            return true;
        }
        entry.workspace = workspace;

        let old = &mut self.workspaces[from];
        old.focus_history.retain(|w| *w != id);
        if old.fullscreen == Some(id) {
            old.fullscreen = None;
        }

        let new = &mut self.workspaces[workspace];
        new.fullscreen = None;
        new.focus_history.retain(|w| *w != id);
        new.focus_history.push(id);
        true
    }

    // --- window modes ---------------------------------------------------------

    /// Toggles floating for `id`; returns the new floating state.
    pub fn toggle_floating(&mut self, id: WindowId) -> Option<bool> {
        let entry = self.entry_mut(id)?;
        entry.floating = !entry.floating;
        Some(entry.floating)
    }

    /// Remembers the rectangle a floating window should occupy.
    pub fn set_float_rect(&mut self, id: WindowId, rect: Rect) {
        if let Some(entry) = self.entry_mut(id) {
            entry.float_rect = Some(rect);
        }
    }

    pub fn set_fullscreen(&mut self, id: WindowId, fullscreen: bool) -> bool {
        let Some(entry) = self.entry(id) else {
            return false;
        };
        let (workspace, shown) = (entry.workspace, entry.takes_space());
        let ws = &mut self.workspaces[workspace];
        if fullscreen && shown {
            ws.fullscreen = Some(id);
            ws.focus_history.retain(|w| *w != id);
            ws.focus_history.push(id);
        } else if ws.fullscreen == Some(id) {
            ws.fullscreen = None;
        }
        true
    }

    /// Toggles fullscreen for `id`; returns the new state.
    pub fn toggle_fullscreen(&mut self, id: WindowId) -> Option<bool> {
        let next = !self.is_fullscreen(id);
        self.set_fullscreen(id, next).then_some(next)
    }

    // --- layout ---------------------------------------------------------------

    /// Computes where every window on the active workspace goes.
    pub fn layout(&self) -> Layout {
        let mut layout = Layout::default();
        let ws = &self.workspaces[self.active];

        for entry in &self.entries {
            if entry.workspace != self.active || !entry.takes_space() {
                layout.hidden.push(entry.id);
            }
        }

        if let Some(full) = ws.fullscreen {
            layout.visible.push(Placed {
                id: full,
                rect: self.area,
                placement: Placement::Fullscreen,
            });
            layout.hidden.extend(
                self.shown_on_active()
                    .filter(|e| e.id != full)
                    .map(|e| e.id),
            );
            return layout;
        }

        let tiled: Vec<&Entry> = self.shown_on_active().filter(|e| !e.floating).collect();
        let columns = split_columns(self.area.inset(self.gap), tiled.len(), self.gap);
        layout
            .visible
            .extend(tiled.iter().zip(columns).map(|(e, rect)| Placed {
                id: e.id,
                rect,
                placement: Placement::Tiled,
            }));

        // Floating windows stack above tiles, most recently focused on top.
        let mut floating: Vec<&Entry> = self.shown_on_active().filter(|e| e.floating).collect();
        let rank = |id: WindowId| ws.focus_history.iter().position(|w| *w == id);
        floating.sort_by_key(|e| rank(e.id));
        layout
            .visible
            .extend(floating.iter().enumerate().map(|(i, e)| Placed {
                id: e.id,
                rect: e.float_rect.unwrap_or_else(|| self.default_float_rect(i)),
                placement: Placement::Floating,
            }));

        layout
    }

    fn shown_on_active(&self) -> impl Iterator<Item = &Entry> {
        self.entries
            .iter()
            .filter(|e| e.workspace == self.active && e.takes_space())
    }

    /// Two thirds of the area, centered, cascaded so windows don't fully overlap.
    fn default_float_rect(&self, index: usize) -> Rect {
        let offset = 32 * i32::try_from(index % 8).unwrap_or(0);
        let r = self.area.centered(self.area.w * 2 / 3, self.area.h * 2 / 3);
        Rect::new(r.x + offset, r.y + offset, r.w, r.h)
    }

    fn entry(&self, id: WindowId) -> Option<&Entry> {
        self.entries.iter().find(|e| e.id == id)
    }

    fn entry_mut(&mut self, id: WindowId) -> Option<&mut Entry> {
        self.entries.iter_mut().find(|e| e.id == id)
    }
}

#[cfg(test)]
mod tests;
