import type React from 'react';
import { useState } from 'react';
import type { DragReorderItemProps, DragReorderOptions } from './types';

const isPointerLeavingElement = (event: React.DragEvent<HTMLElement>) =>
  !event.currentTarget.contains(event.relatedTarget as Node | null);

export const useDragReorder = ({ onMove, canDrop = () => true }: DragReorderOptions) => {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);

  const stopDragging = () => {
    setDraggedId(null);
    setDropTargetId(null);
  };

  const canDropOn = (targetId: string) =>
    draggedId !== null && draggedId !== targetId && canDrop(draggedId, targetId);

  const getItemProps = (id: string): DragReorderItemProps => ({
    draggable: true,

    onDragStart: (event) => {
      event.stopPropagation();
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', id);
      setDraggedId(id);
    },

    onDragOver: (event) => {
      if (!canDropOn(id)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      setDropTargetId(id);
    },

    onDragLeave: (event) => {
      if (dropTargetId === id && isPointerLeavingElement(event)) {
        setDropTargetId(null);
      }
    },

    onDrop: (event) => {
      if (draggedId === null) return;
      event.preventDefault();
      event.stopPropagation();
      if (canDropOn(id)) onMove(draggedId, id);
      stopDragging();
    },

    onDragEnd: stopDragging,
  });

  return { draggedId, dropTargetId, getItemProps };
};
