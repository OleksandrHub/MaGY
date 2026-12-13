import { useEffect, useState } from 'react';
import type { WidgetKey, WidgetPlacement } from './types';
import { ViewportColumns } from './types';

// #region Layout

export const columnOfWidget = (placement: WidgetPlacement, key: WidgetKey, index: number, count: number) =>
  Math.min(placement[key] ?? index % count, count - 1);

export const splitIntoColumns = (widgets: WidgetKey[], placement: WidgetPlacement, count: number) => {
  const columns: WidgetKey[][] = Array.from({ length: count }, () => []);
  widgets.forEach((key, index) => columns[columnOfWidget(placement, key, index, count)].push(key));
  return columns;
};

export const shortestColumn = (columns: WidgetKey[][]) =>
  columns.reduce((best, column, index) => (column.length < columns[best].length ? index : best), 0);

const viewportColumns = (max: number) => {
  const width = window.innerWidth;
  if (width < ViewportColumns.OneBelow) return 1;
  if (width < ViewportColumns.TwoBelow) return Math.min(2, max);
  return max;
};

export const useViewportColumns = (max: number) => {
  const [count, setCount] = useState(() => viewportColumns(max));
  useEffect(() => {
    const update = () => setCount(viewportColumns(max));
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [max]);
  return count;
};

// #endregion

// #region Viewport

export const foldColumns = (columns: WidgetKey[][], visibleCount: number) => {
  const folded: WidgetKey[][] = Array.from({ length: visibleCount }, () => []);
  columns.forEach((column, index) => folded[index % visibleCount].push(...column));
  return folded;
};

// #endregion
