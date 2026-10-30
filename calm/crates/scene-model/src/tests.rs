use super::*;

const AREA: Rect = Rect::new(0, 0, 1000, 600);

fn scene() -> Scene {
    Scene::new(AREA, 0)
}

fn visible_ids(scene: &Scene) -> Vec<WindowId> {
    scene.layout().visible.iter().map(|p| p.id).collect()
}

#[test]
fn new_window_is_pending_focused_and_tiled() {
    let mut s = scene();
    let a = s.add_window();
    assert_eq!(s.visibility(a), Some(Visibility::Pending));
    assert_eq!(s.focused(), Some(a));
    let layout = s.layout();
    assert_eq!(
        layout.visible,
        vec![Placed {
            id: a,
            rect: AREA,
            placement: Placement::Tiled
        }]
    );
    assert!(layout.hidden.is_empty());
}

#[test]
fn windows_tile_horizontally_in_creation_order() {
    let mut s = scene();
    let a = s.add_window();
    let b = s.add_window();
    let rects: Vec<_> = s.layout().visible.iter().map(|p| (p.id, p.rect)).collect();
    assert_eq!(
        rects,
        vec![
            (a, Rect::new(0, 0, 500, 600)),
            (b, Rect::new(500, 0, 500, 600))
        ]
    );
}

#[test]
fn gaps_are_applied_around_and_between_tiles() {
    let mut s = Scene::new(AREA, 10);
    s.add_window();
    s.add_window();
    let rects: Vec<_> = s.layout().visible.iter().map(|p| p.rect).collect();
    assert_eq!(
        rects,
        vec![Rect::new(10, 10, 485, 580), Rect::new(505, 10, 485, 580)]
    );
}

#[test]
fn removing_focused_window_falls_back_to_previous_focus() {
    let mut s = scene();
    let a = s.add_window();
    let b = s.add_window();
    let c = s.add_window();
    s.focus(a);
    s.focus(c);
    assert!(s.remove_window(c));
    assert_eq!(s.focused(), Some(a));
    assert_eq!(visible_ids(&s), vec![a, b]);
    assert!(!s.remove_window(c));
}

#[test]
fn focus_next_and_prev_wrap_around() {
    let mut s = scene();
    let a = s.add_window();
    let b = s.add_window();
    let c = s.add_window();
    assert_eq!(s.focused(), Some(c));
    assert_eq!(s.focus_next(), Some(a));
    assert_eq!(s.focus_next(), Some(b));
    assert_eq!(s.focus_prev(), Some(a));
    assert_eq!(s.focus_prev(), Some(c));
}

#[test]
fn focus_cycling_on_empty_workspace() {
    let mut s = scene();
    assert_eq!(s.focus_next(), None);
    assert_eq!(s.focused(), None);
}

#[test]
fn unmapped_windows_lose_slot_and_focus() {
    let mut s = scene();
    let a = s.add_window();
    let b = s.add_window();
    s.set_visibility(a, Visibility::Mapped);
    s.set_visibility(b, Visibility::Unmapped);
    assert_eq!(s.focused(), Some(a));
    let layout = s.layout();
    assert_eq!(visible_ids(&s), vec![a]);
    assert_eq!(layout.hidden, vec![b]);
    assert_eq!(layout.visible[0].rect, AREA);

    // Mapping it again brings it back and focuses it.
    s.set_visibility(b, Visibility::Mapped);
    assert_eq!(s.focused(), Some(b));
    assert_eq!(visible_ids(&s), vec![a, b]);
}

#[test]
fn switching_workspace_hides_windows() {
    let mut s = scene();
    let a = s.add_window();
    assert!(s.switch_workspace(1));
    assert_eq!(s.focused(), None);
    assert_eq!(s.layout().hidden, vec![a]);
    let b = s.add_window();
    assert_eq!(s.workspace_of(b), Some(1));
    assert_eq!(visible_ids(&s), vec![b]);

    assert!(s.switch_workspace(0));
    assert_eq!(s.focused(), Some(a));
    assert_eq!(visible_ids(&s), vec![a]);
}

#[test]
fn invalid_workspace_index_is_rejected() {
    let mut s = scene();
    let a = s.add_window();
    assert!(!s.switch_workspace(WORKSPACE_COUNT));
    assert!(!s.move_to_workspace(a, WORKSPACE_COUNT));
    assert_eq!(s.active_workspace(), 0);
    assert_eq!(s.workspace_of(a), Some(0));
}

#[test]
fn move_to_workspace_updates_focus_on_both_sides() {
    let mut s = scene();
    let a = s.add_window();
    let b = s.add_window();
    assert!(s.move_to_workspace(b, 2));
    assert_eq!(s.active_workspace(), 0);
    assert_eq!(s.focused(), Some(a));
    assert_eq!(visible_ids(&s), vec![a]);
    assert_eq!(s.windows_on(2), vec![b]);

    s.switch_workspace(2);
    assert_eq!(s.focused(), Some(b));
    assert_eq!(s.layout().visible[0].rect, AREA);
}

#[test]
fn floating_windows_stack_above_tiles_in_focus_order() {
    let mut s = scene();
    let a = s.add_window();
    let b = s.add_window();
    let c = s.add_window();
    assert_eq!(s.toggle_floating(b), Some(true));
    assert_eq!(s.toggle_floating(c), Some(true));
    s.focus(b);

    let layout = s.layout();
    let order: Vec<_> = layout.visible.iter().map(|p| (p.id, p.placement)).collect();
    assert_eq!(
        order,
        vec![
            (a, Placement::Tiled),
            (c, Placement::Floating),
            (b, Placement::Floating),
        ]
    );
    // The only tiled window takes the whole area.
    assert_eq!(layout.visible[0].rect, AREA);
}

#[test]
fn floating_rect_default_and_override() {
    let mut s = scene();
    let a = s.add_window();
    s.toggle_floating(a);
    assert_eq!(s.layout().visible[0].rect, Rect::new(167, 100, 666, 400));

    let custom = Rect::new(10, 20, 300, 200);
    s.set_float_rect(a, custom);
    assert_eq!(s.layout().visible[0].rect, custom);

    assert_eq!(s.toggle_floating(a), Some(false));
    assert_eq!(s.layout().visible[0].placement, Placement::Tiled);
}

#[test]
fn fullscreen_covers_area_and_hides_others() {
    let mut s = scene();
    let a = s.add_window();
    let b = s.add_window();
    assert_eq!(s.toggle_fullscreen(a), Some(true));
    assert!(s.is_fullscreen(a));
    assert_eq!(s.focused(), Some(a));

    let layout = s.layout();
    assert_eq!(
        layout.visible,
        vec![Placed {
            id: a,
            rect: AREA,
            placement: Placement::Fullscreen
        }]
    );
    assert_eq!(layout.hidden, vec![b]);

    assert_eq!(s.toggle_fullscreen(a), Some(false));
    assert_eq!(visible_ids(&s), vec![a, b]);
}

#[test]
fn fullscreen_ignores_gaps() {
    let mut s = Scene::new(AREA, 10);
    let a = s.add_window();
    s.set_fullscreen(a, true);
    assert_eq!(s.layout().visible[0].rect, AREA);
}

#[test]
fn focusing_another_window_leaves_fullscreen() {
    let mut s = scene();
    let a = s.add_window();
    let b = s.add_window();
    s.set_fullscreen(b, true);
    assert_eq!(s.focus_next(), Some(a));
    assert!(!s.is_fullscreen(b));
}

#[test]
fn new_window_replaces_fullscreen_view() {
    let mut s = scene();
    let a = s.add_window();
    s.set_fullscreen(a, true);
    let b = s.add_window();
    assert!(!s.is_fullscreen(a));
    assert_eq!(s.focused(), Some(b));
}

#[test]
fn moving_fullscreen_window_clears_fullscreen() {
    let mut s = scene();
    let a = s.add_window();
    s.set_fullscreen(a, true);
    s.move_to_workspace(a, 1);
    assert!(!s.is_fullscreen(a));
}

#[test]
fn unmapping_fullscreen_window_clears_fullscreen() {
    let mut s = scene();
    let a = s.add_window();
    s.set_fullscreen(a, true);
    s.set_visibility(a, Visibility::Unmapped);
    assert!(!s.is_fullscreen(a));
    assert!(!s.set_fullscreen(WindowId(999), true));
}

#[test]
fn cannot_focus_window_on_other_workspace() {
    let mut s = scene();
    let a = s.add_window();
    s.switch_workspace(1);
    assert!(!s.focus(a));
    assert_eq!(s.focused(), None);
}

#[test]
fn resizing_area_relayouts() {
    let mut s = scene();
    s.add_window();
    let area = Rect::new(0, 0, 1920, 1080);
    s.set_area(area);
    assert_eq!(s.area(), area);
    assert_eq!(s.layout().visible[0].rect, area);
}
