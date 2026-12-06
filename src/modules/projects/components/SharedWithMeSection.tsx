import { UsersIcon } from 'lucide-react';
import { useT } from '@/i18n/useI18nStore';
import { Masonry } from '@/components/Masonry';
import { Card, CardContent } from '@/components/ui/card';
import type { SharedProject } from '@/modules/team/store/useTeamStore';
import { PROJECT_COLOR_HEX } from '../store/useProjectStore';
import type { ProjectColor } from '../types';

const FALLBACK_ACCENT_HEX = PROJECT_COLOR_HEX.violet;
const VISIBLE_MEMBER_AVATARS = 10;

const accentHexOf = (color: string) => PROJECT_COLOR_HEX[color as ProjectColor] ?? FALLBACK_ACCENT_HEX;

interface SharedWithMeSectionProps {
  projects: SharedProject[];
  onOpen: (projectId: string) => void;
}

export const SharedWithMeSection: React.FC<SharedWithMeSectionProps> = ({ projects, onOpen }) => {
  const t = useT();

  if (projects.length === 0) return null;

  return (
    <div className="mb-6">
      <h3 className="text-lg font-heading text-magy-violet-text mb-3">{t('team.sharedWithMe')}</h3>
      <Masonry>
        {projects.map((project) => (
          <Card
            key={project.id}
            onClick={() => onOpen(project.id)}
            className="bg-magy-surface border-magy-border text-magy-text shadow-md overflow-hidden cursor-pointer hover:border-magy-violet-primary/60 transition-colors"
          >
            <div className="h-1.5" style={{ backgroundColor: accentHexOf(project.color) }} />
            <CardContent className="p-6 flex flex-col gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-2xl shrink-0">{project.emoji}</span>
                <div className="min-w-0">
                  <h3 className="font-heading text-base text-magy-text break-words">{project.name}</h3>
                  <p className="text-xs text-magy-muted">{t('team.membersCount', { n: project.members.length })}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 text-xs text-magy-muted">
                <UsersIcon className="size-3" />
                {project.members
                  .slice(0, VISIBLE_MEMBER_AVATARS)
                  .map((member) => member.avatarEmoji)
                  .join(' ')}
              </div>
            </CardContent>
          </Card>
        ))}
      </Masonry>
    </div>
  );
};
