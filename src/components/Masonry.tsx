import React, { Children, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

interface MasonryProps {
  children: React.ReactNode;
  /** Cap on the number of columns used on wide screens (3 by default). */
  maxColumns?: 1 | 2 | 3 | 4;
  /** Viewport width from which 2 columns are used. */
  twoColBreakpoint?: number;
  /** Viewport width from which 3 columns are used. */
  threeColBreakpoint?: number;
  /** Viewport width from which 4 columns are used. */
  fourColBreakpoint?: number;
  /**
   * Parallel to children: `true` makes that item span the full width as its
   * own row (like a banner). Everything else packs into the shortest column.
   */
  wide?: boolean[];
  className?: string;
}

/**
 * Pinterest-style masonry grid. Every card goes into the column that is
 * currently the shortest, so cards of different heights pack without gaps.
 * Items marked `wide` break the columns and take a full-width row instead.
 *
 * Column count follows the viewport (1 → 2 → 3 → 4 columns). Heights are
 * measured with `useLayoutEffect` (before paint, so there is no flicker)
 * and re-measured on any container resize.
 *
 * Use in any module: `<Masonry wide={[...]}>...</Masonry>`.
 */
export const Masonry: React.FC<MasonryProps> = ({
  children,
  maxColumns = 3,
  twoColBreakpoint = 1280,
  threeColBreakpoint = 1760,
  fourColBreakpoint = 2200,
  wide,
  className,
}) => {
  const items = Children.toArray(children).filter(Boolean) as React.ReactElement[];
  const isWide = useCallback((index: number) => wide?.[index] === true, [wide]);
  const [columnCount, setColumnCount] = useState(1);
  /**
   * Effective column count: never leave empty columns on the right when there
   * are fewer cards than the viewport allows (e.g. a form + 1 suggestion on a
   * 3-column screen would otherwise waste a third of the width).
   */
  const nonWideCount = items.filter((_, i) => !isWide(i)).length;
  const effectiveColumnCount = Math.max(1, Math.min(columnCount, nonWideCount));
  const [layout, setLayout] = useState<number[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const layoutRef = useRef<{ count: number; assignment: number[] }>({ count: 1, assignment: [] });

  useEffect(() => {
    const compute = () => {
      const vw = window.innerWidth;
      setColumnCount(
        Math.min(
          maxColumns,
          vw >= fourColBreakpoint ? 4 : vw >= threeColBreakpoint ? 3 : vw >= twoColBreakpoint ? 2 : 1
        )
      );
    };
    compute();
    window.addEventListener('resize', compute);
    return () => window.removeEventListener('resize', compute);
  }, [maxColumns, twoColBreakpoint, threeColBreakpoint, fourColBreakpoint]);

  /**
   * Assigns each normal item to the shortest column, per segment. A segment is
   * a run of normal items between wide items — wide items restart the columns,
   * since they occupy their own row visually.
   */
  const applyMasonry = useCallback(() => {
    const el = containerRef.current;
    if (!el || items.length === 0) return;
    const cards = Array.from(el.querySelectorAll<HTMLElement>('[data-masonry-item]'));
    if (cards.length !== items.length) return;
    /**
     * Cards appear in DOM order, so map each measured height back to its item
     * via the stable data-masonry-index attribute.
     */
    const heights: number[] = [];
    cards.forEach((card) => {
      heights[Number(card.dataset.masonryIndex)] = card.offsetHeight;
    });

    const assignment: number[] = [];
    let colHeights: number[] = [];
    items.forEach((_, index) => {
      if (isWide(index)) {
        assignment[index] = -1;
        colHeights = [];
        return;
      }
      if (colHeights.length === 0) colHeights = Array(effectiveColumnCount).fill(0);
      const col = colHeights.indexOf(Math.min(...colHeights));
      colHeights[col] += heights[index] ?? 0;
      assignment[index] = col;
    });

    const prev = layoutRef.current;
    const changed =
      prev.count !== effectiveColumnCount || assignment.some((col, i) => col !== prev.assignment[i]);
    if (changed) {
      layoutRef.current = { count: effectiveColumnCount, assignment };
      setLayout(assignment);
    }
  }, [effectiveColumnCount, items, isWide]);

  useLayoutEffect(() => {
    applyMasonry();
  }, [applyMasonry, items]);

  /** Re-pack whenever any card's height changes (subtasks, toggles, …). */
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => applyMasonry());
    observer.observe(el);
    return () => observer.disconnect();
  }, [applyMasonry]);

  /**
   * Before the first measurement (or after a column-count/width change),
   * distribute round-robin so every card exists in the DOM for measuring.
   * The stored layout must also match the CURRENT wide marks — a stale `-1`
   * (item used to be wide) would otherwise send a normal item to column -1.
   */
  const layoutValid =
    layout.length === items.length &&
    layout.every((col, index) =>
      isWide(index) ? col === -1 : col >= 0 && col < effectiveColumnCount
    );
  const effective = layoutValid
    ? layout
    : items.map((_, i) => (isWide(i) ? -1 : i % effectiveColumnCount));

  /** Slices children into rows: normal runs split by wide items. */
  const rows: React.ReactNode[] = [];
  let buffer: { item: React.ReactElement; index: number; col: number }[] = [];
  const flush = (keyBase: string) => {
    if (buffer.length === 0) return;
    const cols = Array.from({ length: effectiveColumnCount }, () => [] as React.ReactElement[]);
    buffer.forEach(({ item, col }) => cols[col].push(item));
    rows.push(
      <div key={keyBase} className="flex items-start gap-6 w-full">
        {cols.map((colItems, colIndex) => (
          <div key={colIndex} className="flex-1 min-w-0 flex flex-col gap-6">
            {colItems.map((item) => {
              const originalIndex = buffer.find(
                (b) => b.col === colIndex && b.item === item
              )!.index;
              return (
                <div key={item.key ?? originalIndex} data-masonry-item data-masonry-index={originalIndex}>
                  {item}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    );
    buffer = [];
  };

  items.forEach((item, index) => {
    if (isWide(index)) {
      flush(`row-${index}`);
      rows.push(
        <div
          key={`wide-${index}`}
          data-masonry-item
          data-masonry-index={index}
          className="w-full"
        >
          {item}
        </div>
      );
    } else {
      buffer.push({ item, index, col: effective[index] });
    }
  });
  flush(`row-end`);

  return (
    <div ref={containerRef} className={`flex flex-col gap-6 w-full ${className ?? ''}`}>
      {rows}
    </div>
  );
};
