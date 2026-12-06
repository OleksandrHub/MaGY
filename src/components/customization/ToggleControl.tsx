import { Switch } from '@/components/ui/switch';

interface ToggleControlProps {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export const ToggleControl: React.FC<ToggleControlProps> = ({ id, label, checked, onChange }) => (
  <div className="flex items-center justify-between gap-3">
    <label htmlFor={id} className="text-sm text-magy-text cursor-pointer">
      {label}
    </label>
    <Switch id={id} checked={checked} onCheckedChange={onChange} />
  </div>
);
