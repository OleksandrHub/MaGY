import React from 'react';
import { useT } from '@/i18n/useI18nStore';
import { Card, CardContent } from '@/components/ui/card';

interface PlaceholderModuleProps {
  /** Module config key whose name will be shown in the heading. */
  moduleKey: string;
}

/**
 * Generic placeholder for modules that are enabled but not implemented yet.
 * Shows the module name and a short "under development" note.
 */
export const PlaceholderModule: React.FC<PlaceholderModuleProps> = ({ moduleKey }) => {
  const t = useT();

  return (
    <div className="max-w-5xl font-body">
      <h2 className="text-2xl font-heading text-magy-lime-text mb-6">{t(`modules.${moduleKey}`)}</h2>
      <Card className="bg-magy-surface border border-magy-border text-magy-text">
        <CardContent className="p-10 flex flex-col items-center gap-3 text-center">
          <p className="text-4xl">🚧</p>
          <p className="text-sm text-magy-muted">{t('placeholder.underDevelopment')}</p>
        </CardContent>
      </Card>
    </div>
  );
};
