import { useState } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { Button } from '@/components/ui/button';
import { DangerZone } from './DangerZone';
import { ResetDataDialog } from './ResetDataDialog';

export const DataResetCard: React.FC = () => {
  const t = useT();
  const [isResetOpen, setIsResetOpen] = useState(false);

  return (
    <>
      <DangerZone>
        <p className="text-xs text-magy-muted">{t('settings.danger.resetHint')}</p>
        <Button variant="destructive" onClick={() => setIsResetOpen(true)} className="self-start font-bold">
          {t('settings.backup.reset')}
        </Button>
      </DangerZone>
      {isResetOpen && <ResetDataDialog open onOpenChange={(open) => !open && setIsResetOpen(false)} />}
    </>
  );
};
