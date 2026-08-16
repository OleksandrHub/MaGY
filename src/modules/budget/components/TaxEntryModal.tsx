import React, { useEffect, useState } from 'react';
import { useTaxStore } from '../store/useTaxStore';
import { useT } from '@/i18n/useI18nStore';
import { toDateString } from '@/modules/tasks/dateUtils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DraftNumberInput } from '@/components/ui/draft-number-input';

type TaxKind = 'percentage' | 'fixed';

interface TaxEntryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const TaxEntryModal: React.FC<TaxEntryModalProps> = ({ open, onOpenChange }) => {
  const t = useT();
  const addEntry = useTaxStore((state) => state.addEntry);
  const config = useTaxStore((state) => state.config);

  const [income, setIncome] = useState<number>(0);
  const [kind, setKind] = useState<TaxKind>('percentage');
  const [percentage, setPercentage] = useState<number>(config.defaultPercentage);
  const [fixed, setFixed] = useState<number>(config.monthlyFixed);
  const [note, setNote] = useState('');
  const [date, setDate] = useState(toDateString(new Date()));

  /** Prefill from the configured tax system every time the modal opens. */
  useEffect(() => {
    if (open) {
      setIncome(0);
      setKind('percentage');
      setPercentage(config.defaultPercentage);
      setFixed(config.monthlyFixed);
      setNote('');
      setDate(toDateString(new Date()));
    }
  }, [open, config.defaultPercentage, config.monthlyFixed]);

  const calculated =
    kind === 'percentage'
      ? Math.round((income * percentage) / 100 * 100) / 100
      : Math.round(fixed * 100) / 100;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (income <= 0 || calculated <= 0) return;
    addEntry({
      incomeAmount: income,
      taxPercentage: kind === 'percentage' ? percentage : undefined,
      fixedTaxAmount: kind === 'fixed' ? fixed : undefined,
      note: note.trim() || undefined,
      date: `${date}T12:00:00`,
      period: config.period,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-magy-surface border border-magy-border text-magy-text font-body sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-heading text-magy-lime-text">
            {t('finance.tax.newTitle')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('finance.tax.income')}</label>
            <DraftNumberInput
              value={income}
              step={0.01}
              min={0}
              onChange={setIncome}
              className="bg-magy-surface-2 border-magy-border text-magy-text"
            />
          </div>

          <div>
            <label className="text-xs text-magy-muted mb-1 block">{t('finance.tax.type')}</label>
            <div className="flex gap-1 bg-magy-surface-2 rounded-md p-1">
              {(['percentage', 'fixed'] as TaxKind[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKind(k)}
                  className={`flex-1 py-2 text-sm rounded-md cursor-pointer transition-colors ${
                    kind === k
                      ? 'bg-magy-violet-primary text-magy-dark-bg font-bold'
                      : 'text-magy-muted hover:text-magy-text'
                  }`}
                >
                  {t(k === 'percentage' ? 'finance.tax.percentage' : 'finance.tax.fixed')}
                </button>
              ))}
            </div>
          </div>

          {kind === 'percentage' ? (
            <div>
              <label className="text-xs text-magy-muted mb-1 block">{t('finance.tax.percentageValue')}</label>
              <DraftNumberInput
                value={percentage}
                step={0.1}
                min={0}
                max={100}
                onChange={setPercentage}
                className="bg-magy-surface-2 border-magy-border text-magy-text"
              />
            </div>
          ) : (
            <div>
              <label className="text-xs text-magy-muted mb-1 block">{t('finance.tax.fixedValue')}</label>
              <DraftNumberInput
                value={fixed}
                step={0.01}
                min={0}
                onChange={setFixed}
                className="bg-magy-surface-2 border-magy-border text-magy-text"
              />
            </div>
          )}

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

          <p className="text-sm text-magy-text bg-magy-surface-2 border border-magy-border rounded-md px-3 py-2">
            {t('finance.tax.calculated')}:{' '}
            <span className="font-bold text-magy-lime-text">{calculated} ₴</span>
          </p>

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
