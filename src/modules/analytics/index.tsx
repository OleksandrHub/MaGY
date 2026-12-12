import { useMemo } from "react";
import { useI18nStore, useT } from "@/i18n/useI18nStore";
import { getTaskProjectIds } from "@/modules/tasks/types";
import { useTaskStore } from "@/store/useTaskStore";
import { useProjectStore } from "@/modules/projects/store/useProjectStore";
import { useGoalStore } from "@/modules/goals/store/useGoalStore";
import { useModuleStore } from "@/store/useModulesStore";
import { useBudgetStore } from "@/modules/budget/store/useBudgetStore";
import { useSettingsStore } from "@/modules/settings/store/useSettingsStore";
import { useSleepStore } from "@/modules/sleep/store/useSleepStore";
import { useSlotStore } from "@/modules/planner/store/useSlotStore";
import { averageLoggedMinutes, recentDates } from "@/modules/sleep/utils";
import { todayDateString } from "@/modules/tasks/dateUtils";
import { goalProgress } from "@/lib/progress";
import { BarChart3Icon } from "lucide-react";
import { PRIORITY_LABEL_KEY, SPHERE_PERIOD_DAYS, SpherePeriod } from "./types";
import { CompletionSection } from "./components/CompletionSection";
import { FocusSection } from "./components/FocusSection";
import { SphereSection } from "./components/SphereSection";
import { EstimateSection } from "./components/EstimateSection";
import { StreakSection } from "./components/StreakSection";
import { MomentumSection } from "./components/MomentumSection";
import { PrioritySection } from "./components/PrioritySection";
import { FinanceSection } from "./components/FinanceSection";
import { CategorySection } from "./components/CategorySection";
import { GoalsSection } from "./components/GoalsSection";
import { InsightsSection } from "./components/InsightsSection";
import { WeekPlanFactSection } from "./components/WeekPlanFactSection";
import { totalSleepMinutes } from "@/modules/sleep/utils";
import {
  completionByWeekday,
  dayLabels,
  estimateSummary,
  financeSummary,
  focusSummary,
  lastDays,
  momentumSummary,
  prioritySummary,
  seriesRepresentatives,
  sphereSummary,
  streakSummary,
  taskPlannedDay,
} from "./utils";
import { usePersistedState } from "@/hooks/usePersistedState";
import { isOneOf } from "@/utils/uiState";
import { categoryLabel } from "@/modules/budget/utils";

// #region Component

export const AnalyticsModule: React.FC = () => {
  const t = useT();
  const language = useI18nStore((state) => state.language);
  const tasks = useTaskStore((state) => state.tasks);
  const projects = useProjectStore((state) => state.projects);
  const goals = useGoalStore((state) => state.goals);
  const modules = useModuleStore((state) => state.modules);
  const transactions = useBudgetStore((state) => state.transactions);
  const wallets = useBudgetStore((state) => state.wallets);
  const rates = useBudgetStore((state) => state.rates);
  const sleepMinutes = useSettingsStore((state) => state.sleepMinutes);
  const setSleepMinutes = useSettingsStore((state) => state.setSleepMinutes);
  const sleepLog = useSleepStore((state) => state.log);
  const slots = useSlotStore((state) => state.slots);

  const [spherePeriod, setSpherePeriod] = usePersistedState<SpherePeriod>(
    "analytics.spherePeriod",
    SpherePeriod.Week,
    isOneOf(SpherePeriod),
  );

  const loggedSleepMinutes = useMemo(() => {
    if (!modules.sleep) return null;
    const periodDays = SPHERE_PERIOD_DAYS[spherePeriod] || SPHERE_PERIOD_DAYS[SpherePeriod.Week];
    return averageLoggedMinutes(sleepLog, recentDates(todayDateString(), periodDays));
  }, [modules.sleep, sleepLog, spherePeriod]);
  const effectiveSleepMinutes = loggedSleepMinutes ?? sleepMinutes;

  const days = useMemo(() => lastDays(), []);
  const labels = useMemo(() => dayLabels(days, language), [days, language]);
  const reps = useMemo(() => seriesRepresentatives(tasks), [tasks]);

  const completion = useMemo(() => completionByWeekday(tasks), [tasks]);
  const focus = useMemo(
    () => focusSummary(tasks, days, labels),
    [tasks, days, labels],
  );
  const spheres = useMemo(
    () =>
      sphereSummary(tasks, projects, spherePeriod, {
        minutes: effectiveSleepMinutes,
        label: t("analytics.wheel.sleep"),
      }),
    [tasks, projects, spherePeriod, effectiveSleepMinutes, t],
  );
  const estimate = useMemo(() => estimateSummary(tasks, reps), [tasks, reps]);
  const streaks = useMemo(() => streakSummary(tasks, reps), [tasks, reps]);
  const momentum = useMemo(() => momentumSummary(tasks), [tasks]);
  const priority = useMemo(
    () => prioritySummary(tasks, (value) => t(PRIORITY_LABEL_KEY[value])),
    [tasks, t],
  );

  const finance = useMemo(
    () =>
      financeSummary(transactions, wallets, rates, days, (key) =>
        categoryLabel(key, t),
      ),
    [transactions, wallets, rates, days, t],
  );

  const goalRows = useMemo(
    () =>
      goals.map((goal) => ({
        goal,
        progress: goalProgress(goal.projectIds, (projectId) =>
          tasks.filter((task) => getTaskProjectIds(task).includes(projectId)),
        ),
      })),
    [goals, tasks],
  );

  const lowestGoal = useMemo(() => {
    if (!modules.goals || goalRows.length === 0) return undefined;
    const row = [...goalRows].sort((a, b) => a.progress - b.progress)[0];
    return { title: row.goal.title, progress: row.progress };
  }, [goalRows, modules.goals]);

  const hasTrackableTime = useMemo(
    () =>
      tasks.some(
        (task) =>
          (task.timeLog ?? []).length > 0 ||
          ((task.estimatedMinutes ?? 0) > 0 &&
            taskPlannedDay(task) !== undefined),
      ),
    [tasks],
  );

  const hasAnyData =
    completion.some((value) => value > 0) ||
    focus.sessions > 0 ||
    hasTrackableTime ||
    estimate.tracked.length > 0 ||
    goalRows.length > 0 ||
    transactions.length > 0;

  return (
    <div className="font-body">
      <div className="mb-6">
        <h2 className="text-2xl font-heading">{t("analytics.title")}</h2>
        <p className="text-xs text-magy-muted mt-1">
          {t("analytics.subtitle")}
        </p>
      </div>

      {!hasAnyData ? (
        <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
          <BarChart3Icon className="size-10 text-magy-violet-primary" />
          <p className="text-magy-muted">{t("analytics.empty")}</p>
          <p className="text-xs text-magy-muted max-w-sm">
            {t("analytics.emptyHint")}
          </p>
        </div>
      ) : (
        <>
          <div className="mb-4">
            <InsightsSection
              completion={completion}
              momentum={momentum}
              estimate={estimate}
              streaks={streaks}
              finance={finance}
              lowestGoal={lowestGoal}
            />
          </div>
          <div className="columns-1 md:columns-2 xl:columns-3 gap-4 [&>*]:mb-4 [&>*]:break-inside-avoid">
            <WeekPlanFactSection
              tasks={tasks}
              projects={projects}
              slots={slots}
              sleepMinutesOf={(date) =>
                modules.sleep && sleepLog[date]?.length ? totalSleepMinutes(sleepLog[date]) : null
              }
            />
            {modules.projects && (
              <SphereSection
                summary={spheres}
                period={spherePeriod}
                onPeriodChange={setSpherePeriod}
                sleepMinutes={sleepMinutes}
                loggedSleepMinutes={loggedSleepMinutes}
                onSleepChange={setSleepMinutes}
              />
            )}
            <CompletionSection byWeekday={completion} />
            <MomentumSection summary={momentum} />
            <PrioritySection summary={priority} />
            {modules.pomodoro && <FocusSection summary={focus} />}
            <StreakSection summary={streaks} />
            <EstimateSection summary={estimate} />
            {modules.budget && transactions.length > 0 && (
              <FinanceSection summary={finance} dayLabels={labels} />
            )}
            {modules.budget && finance.categorySlices.length > 0 && (
              <CategorySection slices={finance.categorySlices} />
            )}
            {modules.goals && <GoalsSection rows={goalRows} />}
          </div>
        </>
      )}
    </div>
  );
};

// #endregion
