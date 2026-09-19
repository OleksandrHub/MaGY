import React, { useState } from 'react';
import { useSettingsStore } from '../store/useSettingsStore';
import { useTeamStore } from '@/modules/team/store/useTeamStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useT } from '@/i18n/useI18nStore';
import { LOCAL_RESET_SCOPES, RESET_SCOPE_OPTIONS, ResetScope } from '../types';
import type { ResetScopeOption, ResetSelection } from '../types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Trash2Icon } from 'lucide-react';

// #region Types

interface ResetDataDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// #endregion

// #region Constants

const LOCAL_SCOPES = new Set<ResetScope>(LOCAL_RESET_SCOPES);

const EMPTY_SELECTION: ResetSelection = RESET_SCOPE_OPTIONS.reduce(
  (acc, option) => ({ ...acc, [option.value]: false }),
  {} as ResetSelection
);

// #endregion

// #region Component

export const ResetDataDialog: React.FC<ResetDataDialogProps> = ({ open, onOpenChange }) => {
  const t = useT();
  const resetSelected = useSettingsStore((state) => state.resetSelected);
  const authUser = useAuthStore((state) => state.user);
  const sharedProjects = useTeamStore((state) => state.sharedProjects);

  // Nothing is ticked by default — every group is an explicit choice.
  const [selection, setSelection] = useState<ResetSelection>(EMPTY_SELECTION);

  // Owned shared projects that the cloud scope would delete (plus my snapshots).
  const ownedCount = sharedProjects.filter(
    (project) => project.roles[authUser?.uid ?? ''] === 'OWNER'
  ).length;

  const toggle = (scope: ResetScope) =>
    setSelection((prev) => ({ ...prev, [scope]: !prev[scope] }));

  const renderScope = (scope: ResetScopeOption) => (
    <label
      key={scope.value}
      className="flex items-start gap-2.5 rounded-lg bg-magy-surface-2 px-3 py-2 cursor-pointer"
    >
      <Checkbox
        checked={selection[scope.value]}
        onCheckedChange={() => toggle(scope.value)}
        className="mt-0.5 border-magy-error! data-[state=checked]:bg-magy-error! data-[state=checked]:text-magy-dark-bg! shrink-0"
      />
      <span className="min-w-0">
        <span className="block text-sm font-bold text-magy-text">{t(scope.labelKey)}</span>
        <span className="block text-[11px] text-magy-muted">
          {t(scope.hintKey, { n: ownedCount })}
        </span>
      </span>
    </label>
  );

  const handleReset = () => {
    void resetSelected(selection).finally(() => onOpenChange(false));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-heading text-magy-error-text flex items-center gap-2">
            <Trash2Icon className="size-5" />
            {t('settings.reset.title')}
          </DialogTitle>
        </DialogHeader>

        <p className="text-xs text-magy-muted">{t('settings.reset.description')}</p>

        <div className="flex flex-col gap-1.5 max-h-[55vh] overflow-y-auto pr-1">
          <p className="text-[11px] font-bold uppercase tracking-wide text-magy-muted">
            {t('settings.reset.groupLocal')}
          </p>
          {RESET_SCOPE_OPTIONS.filter((option) => LOCAL_SCOPES.has(option.value)).map(renderScope)}

          <p className="mt-2 text-[11px] font-bold uppercase tracking-wide text-magy-muted">
            {t('settings.reset.groupOther')}
          </p>
          {RESET_SCOPE_OPTIONS.filter((option) => !LOCAL_SCOPES.has(option.value)).map(renderScope)}
        </div>

        <DialogFooter className="mt-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="text-magy-muted hover:text-magy-text"
          >
            {t('delete.cancel')}
          </Button>
          <Button
            type="button"
            onClick={handleReset}
            className="bg-magy-error! text-magy-dark-bg! hover:bg-red-300! font-bold"
          >
            {t('settings.reset.confirmButton')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// #endregion
