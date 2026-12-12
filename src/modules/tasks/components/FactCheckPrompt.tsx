import { useEffect, useState } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { useTaskStore } from '@/store/useTaskStore';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { formatDuration } from '@/utils/duration';
import { BlockFactStatus } from '../types';
import type { BlockFact, FactCheckRow } from '../types';
import {
  factAsPlanned,
  factFromRow,
  factWithoutTime,
  justCompletedTaskIds,
  nowInMinutes,
  pendingBlockChecks,
  rowFromBlock,
  rowMinutes,
} from '../factCheck';
import { FactCheckRowEditor } from './FactCheckRowEditor';
import { useSlotStore } from '@/modules/planner/store/useSlotStore';
import { pendingSlotChecks } from '@/modules/planner/slotFactCheck';
import { scheduledKeysOn, taskKeyOf } from '@/modules/planner/slotQueries';
import { todayDateString } from '../dateUtils';

const TICK_MS = 60_000;

export const FactCheckPrompt: React.FC = () => {
  const t = useT();
  const tasks = useTaskStore((state) => state.tasks);
  const recordBlockFact = useTaskStore((state) => state.recordBlockFact);
  const slots = useSlotStore((state) => state.slots);
  const setSlotFact = useSlotStore((state) => state.setSlotFact);
  const [now, setNow] = useState(nowInMinutes);
  const [forcedTaskIds, setForcedTaskIds] = useState<ReadonlySet<string>>(new Set());
  const [editedRow, setEditedRow] = useState<FactCheckRow | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(nowInMinutes()), TICK_MS);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(
    () =>
      useTaskStore.subscribe((state, previous) => {
        const completedIds = justCompletedTaskIds(previous.tasks, state.tasks);
        if (completedIds.length > 0) setForcedTaskIds((current) => new Set([...current, ...completedIds]));
      }),
    []
  );

  const today = todayDateString();
  const tasksById = new Map(tasks.map((task) => [task.id, task]));
  const forcedKeys = new Set([...forcedTaskIds].flatMap((id) => { const task = tasksById.get(id); return task ? [taskKeyOf(task)] : []; }));
  const scheduledToday = scheduledKeysOn(slots, tasks, today);
  const queue = [
    ...pendingSlotChecks(tasks, slots, now, forcedKeys, today),
    ...pendingBlockChecks(
      tasks.filter((task) => !scheduledToday.has(taskKeyOf(task))),
      now,
      forcedTaskIds
    ),
  ].sort((a, b) => a.block.start.localeCompare(b.block.start));
  const current = queue[0];

  if (!current) return null;

  const { task, block } = current;
  const planned = rowFromBlock(block);

  const answer = (fact: BlockFact) => {
    if (current.slotId) setSlotFact(current.slotId, fact);
    else recordBlockFact(task.id, block.id, fact);
    setEditedRow(null);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && answer(factWithoutTime(block, BlockFactStatus.Skipped))}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-heading text-magy-lime-text">{task.title}</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-magy-muted">
          {t('factCheck.question', { time: `${planned.start}–${planned.end}` })}
        </p>
        {editedRow && (
          <div className="flex flex-col gap-2">
            <FactCheckRowEditor row={editedRow} onChange={setEditedRow} />
            <p className="text-xs text-magy-muted">
              {t('factCheck.total', {
                actual: formatDuration(rowMinutes(editedRow)),
                planned: formatDuration(block.minutes),
              })}
            </p>
          </div>
        )}
        {queue.length > 1 && <p className="text-xs text-magy-muted">{t('factCheck.more', { n: queue.length - 1 })}</p>}
        <DialogFooter className="mt-2 flex-wrap gap-2">
          <Button
            variant="ghost"
            onClick={() => answer(factWithoutTime(block, BlockFactStatus.Skipped))}
            className="text-magy-muted hover:text-magy-text"
          >
            {t('factCheck.skip')}
          </Button>
          <Button
            variant="ghost"
            onClick={() => answer(factWithoutTime(block, BlockFactStatus.Missed))}
            className="text-magy-muted hover:text-magy-text"
          >
            {t('factCheck.notDone')}
          </Button>
          {editedRow ? (
            <Button onClick={() => answer(factFromRow(editedRow, block))}>{t('factCheck.save')}</Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => setEditedRow(planned)}>
                {t('factCheck.edit')}
              </Button>
              <Button onClick={() => answer({ ...factAsPlanned(block), minutes: current.plannedWorkMinutes ?? block.minutes })}>{t('factCheck.asPlanned')}</Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
