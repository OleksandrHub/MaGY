import React, { useState } from 'react';
import { useSupportStore } from '../store/useSupportStore';
import { SUGGESTION_TYPES } from '../constants';
import type { SuggestionType } from '../types';
import { useModuleStore } from '@/store/useModulesStore';
import { useT } from '@/i18n/useI18nStore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LightbulbIcon, SendIcon } from 'lucide-react';

/** Suggestion form: title, description, target module, type. Full-width tool above the grid. */
export const SuggestionForm: React.FC = () => {
  const t = useT();
  const submitting = useSupportStore((state) => state.submitting);
  const submitSuggestion = useSupportStore((state) => state.submitSuggestion);
  const modules = useModuleStore((state) => state.modules);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [module, setModule] = useState('tasks');
  const [type, setType] = useState<SuggestionType>('IDEA');
  const [error, setError] = useState('');

  /** Modules the user can target (labelKey resolved via translations), plus «no module». */
  const moduleOptions = [
    { key: '', label: t('support.noModule') },
    ...(Object.keys(modules) as Array<keyof typeof modules>)
      .filter((key) => modules[key] && key !== 'support')
      .map((key) => ({ key, label: t(`modules.${key}`) })),
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!title.trim()) {
      setError(t('support.errorTitle'));
      return;
    }
    const ok = await submitSuggestion({ module, type, title, description });
    if (ok) {
      setTitle('');
      setDescription('');
      setType('IDEA');
    }
  };

  return (
    <Card className="bg-magy-surface border-magy-border text-magy-text">
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-lime-text flex items-center gap-2">
          <LightbulbIcon className="size-4 text-magy-lime-primary" />
          {t('support.form.title')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('support.form.titleLabel')}</label>
            <Input
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError('');
              }}
              placeholder={t('support.form.titlePlaceholder')}
              className="bg-magy-surface-2 border-magy-border text-magy-text"
            />
          </div>
          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('support.form.descriptionLabel')}</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('support.form.descriptionPlaceholder')}
              rows={4}
              className="w-full bg-magy-surface-2 border border-magy-border rounded-md p-2 text-sm text-magy-text resize-y focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-magy-muted mb-1 block">{t('support.form.moduleLabel')}</label>
              <select
                value={module}
                onChange={(e) => setModule(e.target.value)}
                className="w-full bg-magy-surface-2 border border-magy-border rounded-md p-2 text-sm text-magy-text"
              >
                {moduleOptions.map((option) => (
                  <option key={option.key} value={option.key}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-magy-muted mb-1 block">{t('support.form.typeLabel')}</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as SuggestionType)}
                className="w-full bg-magy-surface-2 border border-magy-border rounded-md p-2 text-sm text-magy-text"
              >
                {SUGGESTION_TYPES.map((option) => (
                  <option key={option} value={option}>
                    {t(`support.type.${option}`)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {error && <p className="text-xs text-magy-error-text">{error}</p>}
          <Button
            type="submit"
            disabled={submitting}
            className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold"
          >
            <SendIcon className="size-4" />
            {submitting ? '…' : t('support.form.submit')}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};
