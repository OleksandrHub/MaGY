import React, { Children, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

interface MasonryProps {
  children: React.ReactNode;
  /** Cap on the number of columns used on wide screens (3 by default). */
  maxColumns?: 2 | 3;
  /** Viewport width from which 2 columns are used. */
  twoColBreakpoint?: number;
  /** Viewport width from which 3 columns are used. */
  threeColBreakpoint?: number;
  className?: string;
}

/**
 * Pinterest-style masonry grid. Every card goes into the column that is
 * currently the shortest, so cards of different heights pack without gaps.
 *
 * Column count follows the viewport (1 → 2 → 3 columns). Heights are
 * measured with `useLayoutEffect` (before paint, so there is no flicker)
 * and re-measured on any container resize.
 *
 * Use in any module: `<Masonry maxColumns={2}>...</Masonry>`.
 */
export const Masonry: React.FC<MasonryProps> = ({
  children,
  maxColumns = 3,
  twoColBreakpoint = 1280,
  threeColBreakpoint = 1760,
  className,
}) => {
  const items = Children.toArray(children).filter(Boolean) as React.ReactElement[];
  const [columnCount, setColumnCount] = useState(1);
  const [layout, setLayout] = useState<number[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const layoutRef = useRef<{ count: number; assignment: number[] }>({ count: 1, assignment: [] });

  useEffect(() => {
    const compute = () => {
      const vw = window.innerWidth;
      setColumnCount(
        Math.min(maxColumns, vw >= threeColBreakpoint ? 3 : vw >= twoColBreakpoint ? 2 : 1)
      );
    };
    compute();
    window.addEventListener('resize', compute);
    return () => window.removeEventListener('resize', compute);
  }, [maxColumns, twoColBreakpoint, threeColBreakpoint]);

  /** Send each card to the currently shortest column. */
  const applyMasonry = useCallback(() => {
    const el = containerRef.current;
    if (!el || items.length === 0) return;
    const cards = Array.from(el.querySelectorAll<HTMLElement>('[data-masonry-item]'));
    if (cards.length !== items.length) return;
    /**
     * Cards appear in column order in the DOM, so map each measured height
     * back to its item via the stable data-masonry-index attribute.
     */
    const heights: number[] = [];
    cards.forEach((card) => {
      heights[Number(card.dataset.masonryIndex)] = card.offsetHeight;
    });
    const colHeights = Array(columnCount).fill(0);
    const assignment = heights.map((height) => {
      const col = colHeights.indexOf(Math.min(...colHeights));
      colHeights[col] += height;
      return col;
    });
    const prev = layoutRef.current;
    const changed =
      prev.count !== columnCount ||
      assignment.some((col, i) => col !== prev.assignment[i]);
    if (changed) {
      layoutRef.current = { count: columnCount, assignment };
      setLayout(assignment);
    }
  }, [columnCount, items.length]);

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
   * Before the first measurement (or after a column-count change), distribute
   * round-robin so every card exists in the DOM for measuring.
   */
  const layoutValid =
    layout.length === items.length && layout.every((col) => col < columnCount);
  const effective = layoutValid ? layout : items.map((_, i) => i % columnCount);

  return (
    <div ref={containerRef} className={`flex items-start gap-6 ${className ?? ''}`}>
      {Array.from({ length: columnCount }).map((_, col) => (
        <div key={col} className="flex-1 min-w-0 flex flex-col gap-6">
          {items.map((item, i) =>
            effective[i] === col ? (
              <div key={item.key ?? i} data-masonry-item data-masonry-index={i}>
                {item}
              </div>
            ) : null
          )}
        </div>
      ))}
    </div>
  );
};
