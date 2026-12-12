import { autoPlan } from './autoPlan';
import { fixedSlotsOf, planCandidates, slotsInWeek } from './candidates';
import type { Task } from '@/modules/tasks/types';
import type { AutoPlanInput, AutoPlanResult, PlanCandidate, Slot } from './types';

const isConstrained = (candidate: PlanCandidate) => !!candidate.allowedWindow || !!candidate.pattern;

export const wizardQueue = (tasks: Task[], weekSlots: Slot[], history: Slot[] = []): PlanCandidate[] =>
  planCandidates(tasks, weekSlots, history)
    .filter((candidate) => !candidate.isFiller)
    .sort(
      (a, b) =>
        b.importance - a.importance ||
        Number(isConstrained(b)) - Number(isConstrained(a)) ||
        b.remainingMinutes - a.remainingMinutes
    );

export const wizardFillers = (tasks: Task[], weekSlots: Slot[], history: Slot[] = []): PlanCandidate[] =>
  planCandidates(tasks, weekSlots, history).filter((candidate) => candidate.isFiller);

export const proposeFor = (
  candidates: PlanCandidate[],
  tasks: Task[],
  slots: Slot[],
  weekDates: string[],
  context: Pick<AutoPlanInput, 'sleep' | 'limits'>
): AutoPlanResult =>
  autoPlan({
    weekStart: weekDates[0],
    candidates,
    fixedSlots: fixedSlotsOf(slotsInWeek(slots, weekDates), tasks),
    ...context,
  });

