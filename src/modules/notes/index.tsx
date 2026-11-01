import React, { useMemo, useState } from 'react';
import type { Note } from '@/types';
import { useNoteStore } from './store/useNoteStore';
import { useProjectStore } from '@/modules/projects/store/useProjectStore';
import { useSettingsStore } from '@/modules/settings/store/useSettingsStore';
import { useT } from '@/i18n/useI18nStore';
import { usePersistedState } from '@/hooks/usePersistedState';
import { isOneOf } from '@/utils/uiState';
import { Masonry } from '@/components/Masonry';
import { GuidedTip } from '@/components/GuidedTip';
import { Button } from '@/components/ui/button';
import { PlusIcon, StickyNoteIcon } from 'lucide-react';
import { ShareEntityDialog } from '@/modules/community/components/ShareEntityDialog';
import { useCommunityEnabled } from '@/hooks/useModuleEnabled';
import { ShareEntityType } from '@/types';
import { NoteCard } from './components/NoteCard';
import { NoteModal } from './components/NoteModal';
import { NoteFilters } from './components/NoteFilters';
import { NoteSection } from './components/NoteSection';
import { DeleteNoteDialog } from './components/DeleteNoteDialog';
import { emptyFilter, filterNotes, groupByPinned, isFilterActive, noteExcerpt, sortNotes } from './utils';
import { ALL_FILTER, NoteSort, SHARE_EXCERPT_LENGTH } from './types';
import type { NoteFilter } from './types';

// #region Internal helpers

const isNoteFilter = (value: unknown): boolean => {
  const filter = value as Partial<NoteFilter> | null;
  return (
    typeof filter?.query === 'string' &&
    typeof filter.projectId === 'string' &&
    typeof filter.color === 'string'
  );
};

// #endregion

// #region Component

export const NotesModule: React.FC = () => {
  const t = useT();
  const notes = useNoteStore((state) => state.notes);
  const deleteNote = useNoteStore((state) => state.deleteNote);
  const togglePin = useNoteStore((state) => state.togglePin);
  const allProjects = useProjectStore((state) => state.projects);
  const projects = allProjects.filter((project) => !project.isArchived);
  const guidedMode = useSettingsStore((state) => state.guidedMode);
  const communityEnabled = useCommunityEnabled();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Note | undefined>(undefined);
  const [focusContent, setFocusContent] = useState(false);
  const [deleting, setDeleting] = useState<Note | undefined>(undefined);
  const [sharing, setSharing] = useState<Note | undefined>(undefined);
  const [storedFilter, setFilter] = usePersistedState<NoteFilter>('notes.filter', emptyFilter, isNoteFilter);
  const [sort, setSort] = usePersistedState<NoteSort>('notes.sort', NoteSort.Updated, isOneOf(NoteSort));
  const [tipDismissed, setTipDismissed] = useState(false);

  const filter = useMemo(
    () =>
      storedFilter.projectId === ALL_FILTER || allProjects.some((p) => p.id === storedFilter.projectId)
        ? storedFilter
        : { ...storedFilter, projectId: ALL_FILTER },
    [storedFilter, allProjects]
  );

  const groups = useMemo(
    () => groupByPinned(sortNotes(filterNotes(notes, filter), sort)),
    [notes, filter, sort]
  );

  const visibleCount = groups.pinned.length + groups.rest.length;

  const openNote = (note: Note | undefined, withContent: boolean) => {
    setEditing(note);
    setFocusContent(withContent);
    setModalOpen(true);
  };

  const confirmDelete = () => {
    if (deleting) deleteNote(deleting.id);
    setDeleting(undefined);
  };

  const renderCard = (note: Note) => (
    <NoteCard
      key={note.id}
      note={note}
      onOpen={openNote}
      onDelete={setDeleting}
      onShare={setSharing}
      onTogglePin={(target) => togglePin(target.id)}
      communityEnabled={communityEnabled}
    />
  );

  return (
    <div className="font-body">
      <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
        <h2 className="text-2xl font-heading text-magy-lime-text">{t('notes.title')}</h2>
        <Button
          onClick={() => openNote(undefined, true)}
          className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-body font-bold"
        >
          <PlusIcon className="size-4" />
          {t('notes.new')}
        </Button>
      </div>

      {guidedMode && !tipDismissed && (
        <GuidedTip messageKey="notes.tip" onDismiss={() => setTipDismissed(true)} />
      )}

      {notes.length > 0 && (
        <NoteFilters
          filter={filter}
          sort={sort}
          projects={projects}
          onFilterChange={setFilter}
          onSortChange={setSort}
          resultCount={visibleCount}
          totalCount={notes.length}
        />
      )}

      {notes.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
          <StickyNoteIcon className="size-10 text-magy-violet-primary" />
          <p className="text-magy-muted">{t('notes.empty')}</p>
        </div>
      ) : visibleCount === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
          <p className="text-magy-muted">{t('notes.emptySearch')}</p>
          {isFilterActive(filter) && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setFilter(emptyFilter())}
              className="border-magy-border text-magy-muted hover:text-magy-text"
            >
              {t('notes.clearFilters')}
            </Button>
          )}
        </div>
      ) : (
        <>
          {groups.pinned.length > 0 && (
            <NoteSection titleKey="notes.section.pinned" count={groups.pinned.length}>
              <Masonry>{groups.pinned.map(renderCard)}</Masonry>
            </NoteSection>
          )}
          {groups.rest.length > 0 && (
            <NoteSection
              titleKey={groups.pinned.length > 0 ? 'notes.section.others' : 'notes.section.all'}
              count={groups.rest.length}
            >
              <Masonry>{groups.rest.map(renderCard)}</Masonry>
            </NoteSection>
          )}
        </>
      )}

      <NoteModal
        key={modalOpen ? (editing?.id ?? 'new') : 'closed'}
        note={editing}
        open={modalOpen}
        onOpenChange={setModalOpen}
        focusContent={focusContent}
      />

      <DeleteNoteDialog
        note={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(undefined)}
      />

      {communityEnabled && sharing && (
        <ShareEntityDialog
          open
          onOpenChange={(open) => !open && setSharing(undefined)}
          entityType={ShareEntityType.Note}
          entityId={sharing.id}
          entityTitle={noteExcerpt(sharing, SHARE_EXCERPT_LENGTH)}
          entityEmoji="📝"
          entityContent={sharing.contentMd}
        />
      )}
    </div>
  );
};

// #endregion
