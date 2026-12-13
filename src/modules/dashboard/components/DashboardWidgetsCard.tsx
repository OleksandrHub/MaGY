import { EyeOffIcon, GripVerticalIcon, PlusIcon, RotateCcwIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { useDragReorder } from '@/hooks/useDragReorder';
import { useCustomization } from '@/hooks/useCustomization';
import { useModuleStore } from '@/store/useModulesStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useDashboardStore } from '../store/useDashboardStore';
import { DASHBOARD_CUSTOMIZATION } from '../customization';
import { shortestColumn, splitIntoColumns } from '../layout';
import { COLUMN_DROP_PREFIX, WIDGET_META, type WidgetKey } from '../types';

export const DashboardWidgetsCard: React.FC = () => {
  const t = useT();
  const { widgets, placement, placeWidget, toggleWidget, resetWidgets } = useDashboardStore();
  const modules = useModuleStore((state) => state.modules);
  const { values } = useCustomization(DASHBOARD_CUSTOMIZATION);
  const columnCount = values.columns as number;

  const isAvailable = (key: WidgetKey) => {
    const dep = WIDGET_META[key].moduleKey;
    return !dep || modules[dep];
  };
  const shown = widgets.filter(isAvailable);
  const columns = splitIntoColumns(shown, placement, columnCount);
  const hidden = (Object.keys(WIDGET_META) as WidgetKey[]).filter((key) => isAvailable(key) && !widgets.includes(key));

  const { draggedId, dropTargetId, getItemProps } = useDragReorder({
    onMove: (sourceId, targetId) => {
      const source = sourceId as WidgetKey;
      if (targetId.startsWith(COLUMN_DROP_PREFIX)) {
        placeWidget(source, Number(targetId.slice(COLUMN_DROP_PREFIX.length)), null);
        return;
      }
      const target = targetId as WidgetKey;
      placeWidget(source, columns.findIndex((column) => column.includes(target)), target);
    },
  });

  return (
    <Card className="bg-magy-surface border border-magy-border text-magy-text">
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="text-lg font-heading text-magy-lime-text">{t('dashboard.settings.widgets')}</CardTitle>
        <Button variant="ghost" size="sm" onClick={resetWidgets} className="text-magy-muted hover:text-magy-lime-text">
          <RotateCcwIcon className="size-4" />
          {t('dashboard.settings.reset')}
        </Button>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className={cn('grid gap-3', columnCount > 1 && 'sm:grid-cols-2', columnCount > 2 && 'xl:grid-cols-3', columnCount > 3 && '2xl:grid-cols-4')}>
          {columns.map((column, columnIndex) => (
            <div key={columnIndex} className="flex flex-col gap-1 rounded-lg border border-magy-border p-2">
              <span className="px-1 pb-1 text-xs text-magy-muted">
                {t('dashboard.settings.column', { n: columnIndex + 1 })}
              </span>
              {column.map((key) => (
                <div
                  key={key}
                  {...getItemProps(key)}
                  className={cn(
                    'flex items-center gap-2 rounded-md bg-magy-surface-2 pl-2 pr-1 py-1 cursor-grab active:cursor-grabbing',
                    draggedId === key && 'opacity-40',
                    dropTargetId === key && 'border-t-2 border-magy-lime-primary'
                  )}
                >
                  <GripVerticalIcon className="size-4 shrink-0 text-magy-muted" />
                  <span className="flex-1 truncate text-sm">{t(WIDGET_META[key].labelKey)}</span>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => toggleWidget(key)}
                    aria-label={t('dashboard.edit.remove')}
                    title={t('dashboard.edit.remove')}
                    className="text-magy-muted hover:text-magy-error-text"
                  >
                    <EyeOffIcon />
                  </Button>
                </div>
              ))}
              <div
                {...getItemProps(`${COLUMN_DROP_PREFIX}${columnIndex}`)}
                draggable={false}
                className={cn(
                  'flex min-h-8 items-center justify-center rounded-md border border-dashed border-magy-border text-xs text-magy-muted',
                  dropTargetId === `${COLUMN_DROP_PREFIX}${columnIndex}` && 'border-magy-lime-primary text-magy-lime-text'
                )}
              >
                {t('dashboard.edit.dropHere')}
              </div>
            </div>
          ))}
        </div>
        {hidden.length > 0 && (
          <div className="flex flex-col gap-2">
            <span className="text-xs text-magy-muted">{t('dashboard.settings.hidden')}</span>
            <div className="flex flex-wrap gap-2">
              {hidden.map((key) => (
                <Button
                  key={key}
                  variant="outline"
                  size="sm"
                  onClick={() => placeWidget(key, shortestColumn(columns), null)}
                  className="border-magy-border text-magy-text font-normal"
                >
                  <PlusIcon className="size-4" />
                  {t(WIDGET_META[key].labelKey)}
                </Button>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
