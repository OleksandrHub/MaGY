import { useSettingsStore } from '../store/useSettingsStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useT } from '@/i18n/useI18nStore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { CARD_CLASS, INPUT_CLASS } from '../constants';

/** 👤 User profile name (+ current account email, read-only). */
export const ProfileCard: React.FC = () => {
  const t = useT();
  const userName = useSettingsStore((state) => state.userName);
  const setUserName = useSettingsStore((state) => state.setUserName);
  const authUser = useAuthStore((state) => state.user);

  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-violet-text">
          {t('settings.profile.title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div>
          <label className="text-xs text-magy-muted mb-1 block">
            {t('settings.profile.nameLabel')}
          </label>
          <Input
            value={userName}
            onChange={(e) => setUserName(e.target.value)}
            className={`${INPUT_CLASS} max-w-sm`}
          />
        </div>
        {authUser && (
          <span className="text-xs text-magy-muted truncate">{authUser.email}</span>
        )}
      </CardContent>
    </Card>
  );
};
