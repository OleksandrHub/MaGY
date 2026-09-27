import React from 'react';
import { useT } from '@/i18n/useI18nStore';
import { NAV_ITEMS } from '@/components/layout/navItems';
import { Masonry } from '@/components/Masonry';
import { Card, CardContent } from '@/components/ui/card';

interface PlaceholderModuleProps {
  // Module config key whose name will be shown in the heading.
  moduleKey: string;
}

const MODULE_EMOJI: Record<string, string> = {
  dashboard: '📊',
  calendar: '📅',
  pomodoro: '🍅',
  notes: '📝',
  goals: '🎯',
  budget: '💰',
  analytics: '📈',
  reports: '📑',
  blog: '📖',
};

// Placeholder for enabled-but-unimplemented modules. Fills the full width so
// wide screens do not show a large empty area: a status hero card plus a
// masonry grid of the planned features (from docs/specs).
export const PlaceholderModule: React.FC<PlaceholderModuleProps> = ({ moduleKey }) => {
  const t = useT();
  const navItem = NAV_ITEMS.find((item) => item.view === moduleKey);
  const emoji = MODULE_EMOJI[moduleKey] ?? '🚧';
  const features = t(`placeholder.features.${moduleKey}`).split('\n');

  return (
    <div className="font-body">
      {/* Hero: module name + under-development status */}
      <div className="flex items-center gap-3 mb-6">
        <span className="text-3xl">{emoji}</span>
        <h2 className="text-2xl font-heading text-magy-lime-text">
          {navItem ? t(navItem.labelKey) : t(`modules.${moduleKey}`)}
        </h2>
      </div>

      <Card className="bg-magy-surface border border-magy-border text-magy-text mb-6">
        <CardContent className="p-8 flex flex-col items-center gap-3 text-center">
          <p className="text-5xl">🚧</p>
          <p className="text-base font-bold text-magy-text">{t('placeholder.underDevelopment')}</p>
          <p className="text-xs text-magy-muted max-w-xl">{t('placeholder.notice')}</p>
        </CardContent>
      </Card>

      {/* Planned features — masonry grid fills the horizontal space */}
      <h3 className="text-sm font-heading text-magy-violet-text mb-4">{t('placeholder.planned')}</h3>
      <Masonry>
        {features.map((feature) => (
          <Card
            key={feature}
            className="bg-magy-surface border border-magy-border text-magy-text shadow-sm"
          >
            <CardContent className="p-4 flex items-start gap-2">
              <span className="text-magy-teal-primary shrink-0 mt-0.5">▸</span>
              <p className="text-sm text-magy-text">{feature}</p>
            </CardContent>
          </Card>
        ))}
      </Masonry>
    </div>
  );
};
