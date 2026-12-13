import React, { useState } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { cn } from '@/lib/utils';
import type { WidgetDropTarget, WidgetKey, WidgetPlacement } from '../types';
import { foldColumns, splitIntoColumns, useViewportColumns } from '../layout';

interface WidgetColumnsProps {
  widgets: WidgetKey[];
  placement: WidgetPlacement;
  maxColumns: number;
  editMode: boolean;
  renderWidget: (key: WidgetKey) => React.ReactNode;
  onPlace: (key: WidgetKey, column: number, beforeKey: WidgetKey | null) => void;
}

const DropLine: React.FC = () => <div className="h-1 rounded-full bg-magy-lime-primary" />;

export const WidgetColumns: React.FC<WidgetColumnsProps> = ({
  widgets,
  placement,
  maxColumns,
  editMode,
  renderWidget,
  onPlace,
}) => {
  const t = useT();
  const visibleCount = useViewportColumns(maxColumns);
  const columns = foldColumns(splitIntoColumns(widgets, placement, maxColumns), visibleCount);
  const [dragged, setDragged] = useState<WidgetKey | null>(null);
  const [target, setTarget] = useState<WidgetDropTarget | null>(null);

  const stop = () => {
    setDragged(null);
    setTarget(null);
  };

  const hover = (event: React.DragEvent, next: WidgetDropTarget) => {
    if (!dragged) return;
    event.preventDefault();
    event.stopPropagation();
    if (target?.column !== next.column || target.beforeKey !== next.beforeKey) setTarget(next);
  };

  const drop = (event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (dragged && target && target.beforeKey !== dragged) onPlace(dragged, target.column, target.beforeKey);
    stop();
  };

  const isTarget = (column: number, beforeKey: WidgetKey | null) =>
    !!dragged && target?.column === column && target.beforeKey === beforeKey;

  return (
    <div className="flex items-start gap-6 w-full">
      {columns.map((column, columnIndex) => (
        <div
          key={columnIndex}
          className="flex-1 min-w-0 flex flex-col gap-6"
          onDragOver={(event) => hover(event, { column: columnIndex, beforeKey: null })}
          onDrop={drop}
        >
          {column.map((key) => (
            <div
              key={key}
              draggable={editMode}
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = 'move';
                event.dataTransfer.setData('text/plain', key);
                setDragged(key);
              }}
              onDragEnd={stop}
              onDragOver={(event) => hover(event, { column: columnIndex, beforeKey: key })}
              onDrop={drop}
              className={cn('flex flex-col gap-2', editMode && 'cursor-grab active:cursor-grabbing', dragged === key && 'opacity-40')}
            >
              {isTarget(columnIndex, key) && <DropLine />}
              {renderWidget(key)}
            </div>
          ))}
          {editMode && (
            <div
              className={cn(
                'flex min-h-20 items-center justify-center rounded-xl border-2 border-dashed border-magy-border text-xs text-magy-muted',
                isTarget(columnIndex, null) && 'border-magy-lime-primary text-magy-lime-text'
              )}
            >
              {t('dashboard.edit.dropHere')}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
