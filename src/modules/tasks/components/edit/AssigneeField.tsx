import { useT } from '@/i18n/useI18nStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useCommunityStore } from '@/modules/community/store/useCommunityStore';
import { userDisplayName } from '@/utils/avatar';
import { ANONYMOUS_AVATAR_EMOJI } from '@/utils/ui';
import { FilterDropdown } from '@/components/FilterDropdown';

interface AssigneeFieldProps {
  value?: string;
  onChange: (uid?: string) => void;
}

const NOBODY = '';

export const AssigneeField: React.FC<AssigneeFieldProps> = ({ value, onChange }) => {
  const t = useT();
  const authUser = useAuthStore((state) => state.user);
  const friends = useCommunityStore((state) => state.friends);
  const options = [
    { value: NOBODY, label: t('edit.assigneeNone') },
    ...(authUser
      ? [{ value: authUser.uid, label: `${ANONYMOUS_AVATAR_EMOJI} ${authUser.email.split('@')[0]} (${t('team.you')})` }]
      : []),
    ...friends.map((friend) => ({
      value: friend.uid,
      label: `${friend.avatarEmoji ?? ANONYMOUS_AVATAR_EMOJI} ${userDisplayName(friend)}`,
    })),
  ];

  return (
    <div>
      <label className="text-xs text-magy-muted mb-1 block">{t('edit.assigneeLabel')}</label>
      <FilterDropdown
        triggerLabel={options.find((option) => option.value === (value ?? NOBODY))?.label ?? t('edit.assigneeNone')}
        options={options}
        value={value ?? NOBODY}
        onChange={(uid: string) => onChange(uid || undefined)}
        triggerClassName="w-full justify-between"
      />
    </div>
  );
};
