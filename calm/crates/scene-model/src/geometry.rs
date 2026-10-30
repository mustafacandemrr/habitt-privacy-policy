//! Integer rectangles in logical (scale-independent) pixels.

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default)]
pub struct Rect {
    pub x: i32,
    pub y: i32,
    pub w: i32,
    pub h: i32,
}

impl Rect {
    pub const fn new(x: i32, y: i32, w: i32, h: i32) -> Self {
        Self { x, y, w, h }
    }

    /// Shrinks the rectangle by `amount` on every side, never below zero size.
    pub fn inset(self, amount: i32) -> Self {
        let w = (self.w - 2 * amount).max(0);
        let h = (self.h - 2 * amount).max(0);
        Self::new(self.x + amount, self.y + amount, w, h)
    }

    /// A `w`×`h` rectangle centered inside `self`.
    pub fn centered(self, w: i32, h: i32) -> Self {
        Self::new(self.x + (self.w - w) / 2, self.y + (self.h - h) / 2, w, h)
    }
}

/// Splits `area` into `count` side-by-side columns separated by `gap`.
///
/// Columns have equal width; the last one absorbs the rounding remainder so
/// the columns always cover the whole area.
pub fn split_columns(area: Rect, count: usize, gap: i32) -> Vec<Rect> {
    if count == 0 {
        return Vec::new();
    }
    let n = i32::try_from(count).unwrap_or(i32::MAX);
    let total_gap = gap.saturating_mul(n - 1);
    let width = ((area.w - total_gap) / n).max(1);

    (0..n)
        .map(|i| {
            let x = area.x + i * (width + gap);
            let w = if i == n - 1 {
                area.x + area.w - x
            } else {
                width
            };
            Rect::new(x, area.y, w.max(1), area.h)
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn inset_shrinks_all_sides() {
        assert_eq!(
            Rect::new(0, 0, 100, 50).inset(10),
            Rect::new(10, 10, 80, 30)
        );
        assert_eq!(Rect::new(0, 0, 10, 10).inset(10), Rect::new(10, 10, 0, 0));
    }

    #[test]
    fn centered_rect() {
        assert_eq!(
            Rect::new(0, 0, 100, 100).centered(50, 20),
            Rect::new(25, 40, 50, 20)
        );
    }

    #[test]
    fn single_column_fills_area() {
        let area = Rect::new(8, 8, 1264, 784);
        assert_eq!(split_columns(area, 1, 8), vec![area]);
    }

    #[test]
    fn columns_cover_area_with_gaps() {
        let area = Rect::new(0, 0, 1001, 500);
        let cols = split_columns(area, 3, 10);
        assert_eq!(cols.len(), 3);
        assert_eq!(cols[0], Rect::new(0, 0, 327, 500));
        assert_eq!(cols[1], Rect::new(337, 0, 327, 500));
        // Last column takes the remainder and ends exactly at the area's edge.
        assert_eq!(cols[2], Rect::new(674, 0, 327, 500));
        assert_eq!(cols[2].x + cols[2].w, area.x + area.w);
    }

    #[test]
    fn zero_columns() {
        assert!(split_columns(Rect::new(0, 0, 10, 10), 0, 4).is_empty());
    }
}
