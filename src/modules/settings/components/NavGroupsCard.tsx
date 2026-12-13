import { GripVerticalIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { useDragReorder } from '@/hooks/useDragReorder';
import { useNavSections } from '@/hooks/useNavItems';
import { useNavGroupsStore } from '@/store/useNavGroupsStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { DragReorderItemProps } from '@/hooks/types';
import type { NavItem } from '@/components/layout/navItems';
import { NAV_GROUP_DROP_PREFIX } from '@/components/layout/types';
import { CARD_CLASS } from '../types';

interface GroupBoxProps {
  dropId: string;
  groupDragProps?: DragReorderItemProps;
  isGroupTarget?: boolean;
  isGroupDragged?: boolean;
  items: NavItem[];
  header: React.ReactNode;
  drag: ReturnType<typeof useDragReorder>;
}

const GroupBox: React.FC<GroupBoxProps> = ({ dropId, groupDragProps, isGroupTarget, isGroupDragged, items, header, drag }) => {
  const t = useT();
  const { draggedId, dropTargetId, getItemProps } = drag;

  return (
    <div
      {...groupDragProps}
      draggable={false}
      className={cn(
        'flex flex-col gap-1 rounded-lg border border-magy-border p-2',
        isGroupDragged && 'opacity-40',
        isGroupTarget && 'border-l-4 border-l-magy-lime-primary'
      )}
    >
      {header}
      {items.map((item) => (
        <div
          key={item.view}
          {...getItemProps(item.view)}
          className={cn(
            'flex items-center gap-2 rounded-md bg-magy-surface-2 px-2 py-1 text-sm cursor-grab active:cursor-grabbing',
            draggedId === item.view && 'opacity-40',
            dropTargetId === item.view && 'border-t-2 border-magy-lime-primary'
          )}
        >
          <GripVerticalIcon className="size-4 shrink-0 text-magy-muted" />
          {item.icon}
          <span className="truncate">{t(item.labelKey)}</span>
        </div>
      ))}
      <div
        {...getItemProps(dropId)}
        draggable={false}
        className={cn(
          'flex min-h-8 items-center justify-center rounded-md border border-dashed border-magy-border text-xs text-magy-muted',
          dropTargetId === dropId && 'border-magy-lime-primary text-magy-lime-text'
        )}
      >
        {t('dashboard.edit.dropHere')}
      </div>
    </div>
  );
};

export const NavGroupsCard: React.FC = () => {
  const t = useT();
  const { ungrouped, groups } = useNavSections();
  const { addGroup, renameGroup, removeGroup, moveItem, moveGroup } = useNavGroupsStore();
  const groupDrag = useDragReorder({ onMove: moveGroup });
  const groupOfView = (view: string) => groups.find(({ items }) => items.some((item) => item.view === view))?.group.id ?? null;

  const drag = useDragReorder({
    onMove: (sourceId, targetId) => {
      if (targetId.startsWith(NAV_GROUP_DROP_PREFIX)) {
        moveItem(sourceId, targetId.slice(NAV_GROUP_DROP_PREFIX.length) || null, null);
        return;
      }
      const groupId = groupOfView(targetId);
      moveItem(sourceId, groupId, groupId ? targetId : null);
    },
  });

  return (
    <Card className={CARD_CLASS}>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <div>
          <CardTitle className="text-lg font-heading text-magy-lime-text">{t('navigation.groups.title')}</CardTitle>
          <p className="text-xs text-magy-muted mt-1">{t('navigation.groups.hint')}</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => addGroup(t('navigation.groups.newTitle'))}
          className="text-magy-muted hover:text-magy-lime-text"
        >
          <PlusIcon className="size-4" />
          {t('navigation.groups.add')}
        </Button>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <GroupBox
          dropId={NAV_GROUP_DROP_PREFIX}
          items={ungrouped}
          drag={drag}
          header={<span className="px-1 pb-1 text-xs text-magy-muted">{t('navigation.groups.none')}</span>}
        />
        {groups.map(({ group, items }) => (
          <GroupBox
            key={group.id}
            dropId={`${NAV_GROUP_DROP_PREFIX}${group.id}`}
            items={items}
            drag={drag}
            groupDragProps={groupDrag.getItemProps(group.id)}
            isGroupDragged={groupDrag.draggedId === group.id}
            isGroupTarget={groupDrag.dropTargetId === group.id}
            header={
              <div className="flex items-center gap-1 pb-1">
                <span
                  draggable
                  title={t('navigation.groups.drag')}
                  className="cursor-grab active:cursor-grabbing text-magy-muted hover:text-magy-lime-text"
                >
                  <GripVerticalIcon className="size-4" />
                </span>
                <Input
                  value={group.title || (group.titleKey ? t(group.titleKey) : '')}
                  onChange={(event) => renameGroup(group.id, event.target.value)}
                  aria-label={t('navigation.groups.name')}
                  className="h-7 text-sm"
                />
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => removeGroup(group.id)}
                  aria-label={t('navigation.groups.remove')}
                  title={t('navigation.groups.remove')}
                  className="text-magy-muted hover:text-magy-error-text"
                >
                  <Trash2Icon />
                </Button>
              </div>
            }
          />
        ))}
      </CardContent>
    </Card>
  );
};
