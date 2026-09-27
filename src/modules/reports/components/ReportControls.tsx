import { useT } from '@/i18n/useI18nStore';
import { FilterDropdown } from '@/components/FilterDropdown';
import { DateField } from '@/components/DateField';
import { TaskPicker } from '@/components/TaskPicker';
import {
  REPORT_PERIODS,
  REPORT_PERIOD_LABEL_KEY,
  REPORT_SCOPE_LABEL_KEY,
  ReportPeriod,
  ReportScope,
  SCOPES_WITH_TARGET,
} from '../types';
import type { ReportControlsProps } from '../types';

// #region Constants

const TRIGGER_CLASS = 'w-full justify-between';

const MENU_CLASS = 'max-h-80 overflow-y-auto';

// #endregion

// #region Component

export const ReportControls: React.FC<ReportControlsProps> = ({
  selection,
  targets,
  taskOptions,
  scopes,
  onChange,
}) => {
  const t = useT();
  const isTask = selection.scope === ReportScope.Task;
  const needsTarget = SCOPES_WITH_TARGET.includes(selection.scope) && !isTask;
  const target = targets.find((option) => option.id === selection.targetId);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <div className="min-w-0">
        <label className="text-xs text-magy-muted mb-1 block">{t('reports.scopeLabel')}</label>
        <FilterDropdown<ReportScope>
          triggerLabel={t(REPORT_SCOPE_LABEL_KEY[selection.scope])}
          options={scopes.map((scope) => ({ value: scope, label: t(REPORT_SCOPE_LABEL_KEY[scope]) }))}
          value={selection.scope}
          onChange={(scope) => onChange({ ...selection, scope, targetId: '' })}
          triggerClassName={TRIGGER_CLASS}
        />
      </div>

      {needsTarget && (
        <div className="min-w-0">
          <label className="text-xs text-magy-muted mb-1 block">{t('reports.targetLabel')}</label>
          <FilterDropdown<string>
            triggerLabel={target?.label ?? t('reports.targetPlaceholder')}
            options={targets.map((option) => ({ value: option.id, label: option.label }))}
            value={selection.targetId}
            onChange={(targetId) => onChange({ ...selection, targetId })}
            triggerClassName={TRIGGER_CLASS}
            contentClassName={MENU_CLASS}
          />
        </div>
      )}

      <div className="min-w-0">
        <label className="text-xs text-magy-muted mb-1 block">{t('reports.periodLabel')}</label>
        <FilterDropdown<ReportPeriod>
          triggerLabel={t(REPORT_PERIOD_LABEL_KEY[selection.period])}
          options={REPORT_PERIODS.map((period) => ({ value: period, label: t(REPORT_PERIOD_LABEL_KEY[period]) }))}
          value={selection.period}
          onChange={(period) => onChange({ ...selection, period })}
          triggerClassName={TRIGGER_CLASS}
        />
      </div>

      {selection.period === ReportPeriod.Custom && (
        <div className="grid grid-cols-2 gap-2 min-w-0 sm:col-span-2 lg:col-span-1">
          <DateField
            label={t('reports.from')}
            value={selection.custom.from}
            placeholder={t('reports.pickDate')}
            max={selection.custom.to || undefined}
            clearable={false}
            onChange={(from) => onChange({ ...selection, custom: { ...selection.custom, from } })}
          />
          <DateField
            label={t('reports.to')}
            value={selection.custom.to}
            placeholder={t('reports.pickDate')}
            min={selection.custom.from || undefined}
            clearable={false}
            onChange={(to) => onChange({ ...selection, custom: { ...selection.custom, to } })}
          />
        </div>
      )}

      {isTask && (
        <div className="sm:col-span-2 lg:col-span-4">
          <TaskPicker
            tasks={taskOptions}
            selectedId={selection.targetId}
            onSelect={(targetId) => onChange({ ...selection, targetId })}
            hint={t('reports.taskHint')}
            emptyText={t('reports.noTasks')}
            clearLabel={t('reports.clearTask')}
          />
        </div>
      )}
    </div>
  );
};

// #endregion
