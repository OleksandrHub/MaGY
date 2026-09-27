import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StickyNoteIcon } from 'lucide-react';
import { ReportNoteList } from './ReportNoteList';
import { CARD_CLASS, CARD_TITLE_CLASS, ReportColumn } from '../types';
import { isOn } from '../format';
import type { ReportNotesSectionProps } from '../types';

// #region Component

export const ReportNotesSection: React.FC<ReportNotesSectionProps> = ({ notes, options }) => {
  const t = useT();
  const created = isOn(options, ReportColumn.NoteCreated) ? notes.created : [];
  const updated = isOn(options, ReportColumn.NoteUpdated) ? notes.updated : [];
  const showDate = isOn(options, ReportColumn.NoteDate);
  const empty = created.length + updated.length === 0;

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
            <ReportNoteList title={t('reports.notes.created')} rows={created} showDate={showDate} />
            <ReportNoteList title={t('reports.notes.updated')} rows={updated} showDate={showDate} />
          </>
        )}
      </CardContent>
    </Card>
  );
};

// #endregion
