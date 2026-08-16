import React, { useEffect, useState } from 'react';
import type { TaxEntry } from '@/types';
import { useTaxStore, taxBreakdown } from '../store/useTaxStore';
import { useT } from '@/i18n/useI18nStore';
import { toDateString } from '@/modules/tasks/dateUtils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DraftNumberInput } from '@/components/ui/draft-number-input';
import { FormError } from '@/components/ui/form-error';

type CustomTaxKind = 'PERCENT' | 'FIXED';

interface TaxEntryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Existing entry for editing; undefined when creating a new one. */
  entry?: TaxEntry;
}

/**
 * Tax entry with up to THREE taxes on one income, each visible separately:
 * 1) percentage (e.g. single tax 5%), 2) fixed contribution (e.g. ЄСВ),
 * 3) custom tax — toggled between percent and fixed (e.g. military levy 1.5%).
 */
export const TaxEntryModal: React.FC<TaxEntryModalProps> = ({ open, onOpenChange, entry }) => {
  const t = useT();
  const addEntry = useTaxStore((state) => state.addEntry);
  const updateEntry = useTaxStore((state) => state.updateEntry);
  const config = useTaxStore((state) => state.config);

  const [income, setIncome] = useState<number>(0);
  const [percentage, setPercentage] = useState<number>(config.defaultPercentage);
  const [fixed, setFixed] = useState<number>(config.monthlyFixed);
  const [custom, setCustom] = useState<number>(0);
  const [customKind, setCustomKind] = useState<CustomTaxKind>('PERCENT');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(toDateString(new Date()));
  const [errorIncome, setErrorIncome] = useState(false);
  const [errorTax, setErrorTax] = useState(false);

  /**
   * Prefill every time the modal opens: existing entry values when editing,
   * otherwise the configured tax system defaults.
   */
  useEffect(() => {
    if (!open) return;
    if (entry) {
      setIncome(entry.incomeAmount);
      setPercentage(entry.taxPercentage ?? 0);
      setFixed(entry.fixedTaxAmount ?? 0);
      setCustom(entry.customTaxAmount ?? 0);
      setCustomKind(entry.customTaxType ?? 'PERCENT');
      setNote(entry.note ?? '');
      setDate(String(entry.date).slice(0, 10));
    } else {
      setIncome(0);
      setPercentage(config.defaultPercentage);
      setFixed(config.monthlyFixed);
      setCustom(0);
      setCustomKind('PERCENT');
      setNote('');
      setDate(toDateString(new Date()));
    }
    setErrorIncome(false);
    setErrorTax(false);
  }, [open, entry, config.defaultPercentage, config.monthlyFixed]);

  /** Draft breakdown, mirroring exactly what gets stored. */
  const breakdown = taxBreakdown({
    incomeAmount: income,
    taxPercentage: (percentage || 0) > 0 ? percentage : undefined,
    fixedTaxAmount: (fixed || 0) > 0 ? fixed : undefined,
    customTaxAmount: (custom || 0) > 0 ? custom : undefined,
    customTaxType: (custom || 0) > 0 ? customKind : undefined,
  });
  const calculated = Math.round(breakdown.reduce((sum, part) => sum + part.amount, 0) * 100) / 100;
  const hasAnyTax = breakdown.length > 0;

  /** Label of a breakdown part: «5%» / «ЄСВ» / «1.5%» / «Додатковий». */
  const partLabel = (part: { kind: 'percent' | 'fixed' | 'custom'; raw: number }) => {
    if (part.kind === 'percent') return `${part.raw}%`;
    if (part.kind === 'fixed') return t('finance.tax.breakdown.fixed');
    return customKind === 'PERCENT' ? `${part.raw}%` : t('finance.tax.breakdown.custom');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const incomeInvalid = income <= 0;
    const taxInvalid = !hasAnyTax;
    setErrorIncome(incomeInvalid);
    setErrorTax(taxInvalid);
    if (incomeInvalid || taxInvalid) return;
    const draft = {
      incomeAmount: income,
      taxPercentage: (percentage || 0) > 0 ? percentage : undefined,
      fixedTaxAmount: (fixed || 0) > 0 ? fixed : undefined,
      customTaxAmount: (custom || 0) > 0 ? custom : undefined,
      customTaxType: (custom || 0) > 0 ? customKind : undefined,
      note: note.trim() || undefined,
      date: `${date}T12:00:00`,
      period: entry ? entry.period : config.period,
    };
    if (entry) updateEntry(entry.id, draft);
    else addEntry(draft);
    onOpenChange(false);
  };

  const money = (value: number) => value.toLocaleString('uk-UA', { maximumFractionDigits: 2 });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-heading text-magy-lime-text">
            {entry ? t('finance.tax.editTitle') : t('finance.tax.newTitle')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('finance.tax.income')}</label>
            <DraftNumberInput
              value={income}
              step={0.01}
              min={0}
              onChange={(value) => {
                setIncome(value);
                if (errorIncome && value > 0) setErrorIncome(false);
              }}
              className={`bg-magy-surface-2 text-magy-text ${
                errorIncome ? 'border-magy-error-text/70' : 'border-magy-border'
              }`}
            />
            <FormError message={errorIncome ? t('finance.tax.incomeRequired') : undefined} />
          </div>

          {/* Three tax slots */}
          <div className="rounded-lg border border-magy-border bg-magy-surface-2/50 p-3 flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-magy-muted mb-1 block">
                  {t('finance.tax.percentageValue')}
                </label>
                <DraftNumberInput
                  value={percentage}
                  step={0.1}
                  min={0}
                  max={100}
                  onChange={(value) => {
                    setPercentage(value);
                    if (errorTax && value > 0) setErrorTax(false);
                  }}
                  className="bg-magy-surface-2 border-magy-border text-magy-text"
                />
              </div>
              <div>
                <label className="text-xs text-magy-muted mb-1 block">
                  {t('finance.tax.fixedValue')}
                </label>
                <DraftNumberInput
                  value={fixed}
                  step={0.01}
                  min={0}
                  onChange={(value) => {
                    setFixed(value);
                    if (errorTax && value > 0) setErrorTax(false);
                  }}
                  className="bg-magy-surface-2 border-magy-border text-magy-text"
                />
              </div>
            </div>

            {/* Custom tax: percent OR fixed */}
            <div>
              <label className="text-xs text-magy-muted mb-1 block">
                {t('finance.tax.customValue')}
              </label>
              <div className="flex gap-2">
                <div className="flex gap-1 bg-magy-surface-2 rounded-md p-1 shrink-0">
                  {(['PERCENT', 'FIXED'] as CustomTaxKind[]).map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => setCustomKind(kind)}
                      className={`px-2.5 py-1.5 text-xs rounded-md cursor-pointer transition-colors ${
                        customKind === kind
                          ? 'bg-magy-violet-primary text-magy-dark-bg font-bold'
                          : 'text-magy-muted hover:text-magy-text'
                      }`}
                    >
                      {t(kind === 'PERCENT' ? 'finance.tax.kindPercent' : 'finance.tax.kindFixed')}
                    </button>
                  ))}
                </div>
                <DraftNumberInput
                  value={custom}
                  step={0.01}
                  min={0}
                  max={customKind === 'PERCENT' ? 100 : undefined}
                  onChange={(value) => {
                    setCustom(value);
                    if (errorTax && value > 0) setErrorTax(false);
                  }}
                  className="flex-1 bg-magy-surface-2 border-magy-border text-magy-text"
                />
              </div>
            </div>
            <FormError message={errorTax ? t('finance.tax.taxRequired') : undefined} />
          </div>

          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('finance.tax.date')}</label>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="bg-magy-surface-2 border-magy-border text-magy-text [color-scheme:dark]"
            />
          </div>

          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('finance.transaction.note')}</label>
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t('finance.tax.notePlaceholder')}
              className="bg-magy-surface-2 border-magy-border text-magy-text"
            />
          </div>

          {/* Full breakdown: every tax shown separately */}
          <div className="text-sm bg-magy-surface-2 border border-magy-border rounded-md px-3 py-2">
            <div className="flex flex-col gap-1">
              {breakdown.map((part, index) => (
                <div key={index} className="flex items-center justify-between text-xs">
                  <span className="text-magy-muted">{partLabel(part)}</span>
                  <span className="font-bold text-magy-text">{money(part.amount)} ₴</span>
                </div>
              ))}
              {breakdown.length === 0 && (
                <span className="text-xs text-magy-muted">{t('finance.tax.noTaxes')}</span>
              )}
            </div>
            <div className="flex items-center justify-between border-t border-magy-border mt-1.5 pt-1.5">
              <span className="text-xs text-magy-muted">{t('finance.tax.calculated')}</span>
              <span className="font-bold text-magy-lime-text">{money(calculated)} ₴</span>
            </div>
          </div>

          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="text-magy-muted hover:text-magy-text"
            >
              {t('delete.cancel')}
            </Button>
            <Button
              type="submit"
              className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold"
            >
              {t('finance.tax.add')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
