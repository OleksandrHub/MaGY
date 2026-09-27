import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StickyNoteIcon } from 'lucide-react';
import { ReportNoteList } from './ReportNoteList';
import { CARD_CLASS, CARD_TITLE_CLASS } from '../types';
import type { ReportNotesSectionProps } from '../types';

// #region Component

export const ReportNotesSection: React.FC<ReportNotesSectionProps> = ({ notes }) => {
  const t = useT();
  const empty = notes.created.length + notes.updated.length === 0;

  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <CardTitle className={CARD_TITLE_CLASS}>
          <StickyNoteIcon className="size-4 text-magy-lime-text" />
          {t('reports.notes.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {empty ? (
          <p className="text-sm text-magy-muted">{t('reports.notes.empty')}</p>
        ) : (
          <>
            <ReportNoteList title={t('reports.notes.created')} rows={notes.created} />
            <ReportNoteList title={t('reports.notes.updated')} rows={notes.updated} />
          </>
        )}
      </CardContent>
    </Card>
  );
};

// #endregion
