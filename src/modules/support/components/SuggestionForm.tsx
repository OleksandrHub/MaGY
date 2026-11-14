import React, { useState } from 'react';
import { useSupportStore } from '../store/useSupportStore';
import { SUGGESTION_TYPES, SuggestionType, CARD_CLASS, INPUT_CLASS, NO_MODULE_KEY, DEFAULT_MODULE_KEY } from '../types';
import type { ModuleOption } from '../types';
import { useModuleStore } from '@/store/useModulesStore';
import { useT } from '@/i18n/useI18nStore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LightbulbIcon, PlusIcon, SendIcon } from 'lucide-react';
import { BUSY_LABEL } from '@/utils/ui';


// #region Component

export const SuggestionForm: React.FC<{ collapsible?: boolean }> = ({ collapsible = false }) => {
  const t = useT();
  const submitting = useSupportStore((state) => state.submitting);
  const submitSuggestion = useSupportStore((state) => state.submitSuggestion);
  const modules = useModuleStore((state) => state.modules);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [module, setModule] = useState(DEFAULT_MODULE_KEY);
  const [type, setType] = useState<SuggestionType>(SuggestionType.Idea);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(false);

  const moduleOptions: ModuleOption[] = [
    { key: NO_MODULE_KEY, label: t('support.noModule') },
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
      setType(SuggestionType.Idea);
      setExpanded(false);
    }
  };

  if (collapsible && !expanded) {
    return (
      <div>
        <Button onClick={() => setExpanded(true)}>
          <PlusIcon className="size-4" />
          {t('support.form.title')}
        </Button>
      </div>
    );
  }

  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <CardTitle className="text-lg font-heading flex items-center gap-2">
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
              className={INPUT_CLASS}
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
          >
            <SendIcon className="size-4" />
            {submitting ? BUSY_LABEL : t('support.form.submit')}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

// #endregion
