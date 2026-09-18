import { useState } from 'react';
import { useT } from '@/i18n/useI18nStore';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { ShieldCheckIcon, SaveIcon, MailIcon, PlusIcon, LockIcon, XIcon } from 'lucide-react';
import { AVATAR_COLOR_MAP, AVATAR_SIZE } from '@/utils/avatar';
import { useCommunityStore } from '../store/useCommunityStore';
import { Avatar } from './UserBits';
import { AVATAR_EMOJIS, CARD_CLASS, INPUT_CLASS } from '../types';
import type { ProfileCardProps, ProfileShellProps } from '../types';

// #region Internal components

const ProfileShell: React.FC<ProfileShellProps> = ({ children }) => {
  const t = useT();
  return (
    <Card className={CARD_CLASS}>
      <CardHeader>
        <CardTitle className="text-lg font-heading text-magy-lime-text flex items-center gap-2">
          <ShieldCheckIcon className="size-4 text-magy-lime-primary" />
          {t('community.profile.title')}
        </CardTitle>
      </CardHeader>
      {children}
    </Card>
  );
};

// #endregion

// #region Component

export const ProfileCard: React.FC<ProfileCardProps> = ({ profile }) => {
  const t = useT();
  const updateProfile = useCommunityStore((state) => state.updateProfile);
  const addEmail = useCommunityStore((state) => state.addEmail);
  const removeEmail = useCommunityStore((state) => state.removeEmail);

  const profileUsername = profile?.username ?? '';
  const [draft, setDraft] = useState<{ value: string; base: string }>({
    value: profileUsername,
    base: profileUsername,
  });
  const [nameError, setNameError] = useState('');
  const [saving, setSaving] = useState(false);
  const [emailDraft, setEmailDraft] = useState('');
  const [emailError, setEmailError] = useState('');

  const username = draft.base === profileUsername ? draft.value : profileUsername;
  const setUsername = (value: string) => setDraft({ value, base: profileUsername });

  const saveName = async () => {
    if (!profile) return;
    setSaving(true);
    setNameError('');
    const result = await updateProfile({ username });
    if (!result.ok && result.error) setNameError(t(result.error));
    setSaving(false);
  };

  const handleAddEmail = async () => {
    if (!emailDraft.trim()) return;
    setEmailError('');
    const ok = await addEmail(emailDraft);
    if (!ok) {
      setEmailError(t('community.emailInvalid'));
      return;
    }
    setEmailDraft('');
  };

  const setAvatar = (field: 'avatarEmoji' | 'avatarColor', value: string) => {
    void updateProfile({ [field]: value });
  };

  if (!profile) {
    return (
      <ProfileShell>
        <CardContent>
          <p className="text-sm text-magy-muted">{t('community.loading')}</p>
        </CardContent>
      </ProfileShell>
    );
  }

  const emails = profile.emails ?? [];

  return (
    <ProfileShell>
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <Avatar user={profile} size={AVATAR_SIZE.Large} />
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap gap-1">
              {AVATAR_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setAvatar('avatarEmoji', emoji)}
                  className={`size-7 rounded-md text-base flex items-center justify-center transition-colors ${
                    profile.avatarEmoji === emoji
                      ? 'bg-magy-lime-primary/25 ring-1 ring-magy-lime-primary'
                      : 'bg-magy-surface-2 hover:bg-magy-surface-2/70'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
            <div className="flex gap-1.5">
              {Object.entries(AVATAR_COLOR_MAP).map(([key, hex]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setAvatar('avatarColor', key)}
                  className={`size-5 rounded-full transition-transform ${
                    profile.avatarColor === key
                      ? 'ring-2 ring-offset-1 ring-offset-magy-surface scale-110'
                      : 'hover:scale-110'
                  }`}
                  style={{ backgroundColor: hex, ['--tw-ring-color' as string]: hex }}
                  aria-label={key}
                />
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="text-xs text-magy-muted mb-1 block">
            {t('community.usernameLabel')}
          </label>
          <div className="flex gap-2">
            <Input
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setNameError('');
              }}
              placeholder={t('community.usernamePlaceholder')}
              className={INPUT_CLASS}
            />
            <Button
              onClick={() => void saveName()}
              disabled={saving || !username.trim() || username === profile.username}
              className="bg-magy-lime-primary! text-magy-dark-bg! hover:bg-magy-lime-secondary! font-bold shrink-0"
            >
              <SaveIcon className="size-4" />
              {t('community.save')}
            </Button>
          </div>
          {nameError && <p className="text-xs text-magy-error-text mt-1">{nameError}</p>}
          <p className="text-[11px] text-magy-muted mt-1">{t('community.usernameHint')}</p>
        </div>

        <div>
          <label className="text-xs text-magy-muted mb-1 block">{t('community.emailsLabel')}</label>
          <div className="flex flex-col gap-1.5">
            {emails.map((email) => (
              <div
                key={email}
                className="flex items-center gap-2 rounded-lg bg-magy-surface-2 px-2.5 py-1.5"
              >
                <MailIcon className="size-3.5 text-magy-muted shrink-0" />
                <span className="text-sm text-magy-text flex-1 truncate">{email}</span>
                {emails.length > 1 && (
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    onClick={() => void removeEmail(email)}
                    aria-label={t('community.emailRemove')}
                    className="text-magy-muted hover:text-magy-error-text! shrink-0"
                  >
                    <XIcon className="size-3.5" />
                  </Button>
                )}
              </div>
            ))}
          </div>
          <div className="flex gap-2 mt-1.5">
            <Input
              type="email"
              value={emailDraft}
              onChange={(e) => {
                setEmailDraft(e.target.value);
                setEmailError('');
              }}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return;
                e.preventDefault();
                void handleAddEmail();
              }}
              placeholder={t('community.emailPlaceholder')}
              className={INPUT_CLASS}
            />
            <Button
              onClick={() => void handleAddEmail()}
              disabled={!emailDraft.trim()}
              variant="outline"
              className="border-magy-border text-magy-text hover:bg-magy-surface-2 shrink-0"
            >
              <PlusIcon className="size-4" />
            </Button>
          </div>
          {emailError && <p className="text-xs text-magy-error-text mt-1">{emailError}</p>}
        </div>

        <div className="flex items-center justify-between rounded-lg bg-magy-surface-2 px-3 py-2.5">
          <div>
            <p className="text-sm text-magy-text font-bold flex items-center gap-1.5">
              <LockIcon className="size-3.5 text-magy-warning-text" />
              {t('community.privateLabel')}
            </p>
            <p className="text-[11px] text-magy-muted mt-0.5">{t('community.privateHint')}</p>
          </div>
          <Switch
            checked={!!profile.private}
            onCheckedChange={(value) => void updateProfile({ private: value })}
          />
        </div>
      </CardContent>
    </ProfileShell>
  );
};

// #endregion
