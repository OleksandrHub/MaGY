import React, { useState } from 'react';
import { useNoteStore } from './store/useNoteStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import { useT } from '@/i18n/useI18nStore';
import { Masonry } from '@/components/Masonry';
import { NoteCard } from './components/NoteCard';
import { NoteModal } from './components/NoteModal';
import { Button } from '@/components/ui/button';
import { PlusIcon, XIcon } from 'lucide-react';

export const NotesModule: React.FC = () => {
  const { notes } = useNoteStore();
  // Select the stable array reference, filter outside the selector (a new array
  // per render would trigger an infinite re-render loop in Zustand).
  const allProjects = useProjectStore((state) => state.projects);
  const projects = allProjects.filter((p) => !p.isArchived);
  const guidedMode = useSettingsStore((state) => state.guidedMode);
  const t = useT();

  const [createOpen, setCreateOpen] = useState(false);
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [tipDismissed, setTipDismissed] = useState(false);

  const sortedNotes = [...notes].sort((a, b) => {
    if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
    return b.updatedAt.localeCompare(a.updatedAt);
  });

  const visibleNotes =
    projectFilter === 'all' ? sortedNotes : sortedNotes.filter((n) => n.projectId === projectFilter);

  return (
    <div>
      <h2 className="text-2xl font-heading text-magy-lime-text mb-6">{t('notes.title')}</h2>

      {guidedMode && !tipDismissed && (
        <div className="mb-4 p-3 bg-magy-surface-2 border border-magy-border rounded-lg text-xs text-magy-muted flex items-center justify-between gap-2">
          <span>💡 {t('notes.tip')}</span>
          <button
            type="button"
            onClick={() => setTipDismissed(true)}
            aria-label={t('tasks.tip.dismiss')}
            className="shrink-0 cursor-pointer text-magy-muted hover:text-magy-text"
          >
            <XIcon size={14} />
          </button>
        </div>
      )}

      {/* Toolbar: create button + project filter, above the grid */}
      <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
        <Button
          onClick={() => setCreateOpen(true)}
          className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-body font-bold"
        >
          <PlusIcon className="size-4" /> {t('notes.new')}
        </Button>

        {projects.length > 0 && (
          <div className="flex items-center gap-2">
            <label className="text-xs text-magy-muted">{t('tasks.filter.project')}</label>
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="bg-magy-surface border border-magy-border rounded-md p-1.5 text-sm text-magy-text"
            >
              <option value="all">{t('tasks.filter.projectAll')}</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.emoji} {project.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <Masonry>
        {visibleNotes.map((note) => (
          <NoteCard key={note.id} note={note} />
        ))}
      </Masonry>

      {visibleNotes.length === 0 && <p className="text-magy-muted mt-4">{t('notes.empty')}</p>}

      {/* Create mode: opens the editor modal directly */}
      <NoteModal open={createOpen} onOpenChange={setCreateOpen} focusContent />
    </div>
  );
};
