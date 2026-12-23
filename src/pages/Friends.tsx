import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Copy, Gift, Send, Users } from 'lucide-react';
import type { ReferralInvited } from '@shared/types';
import { api, errorMessage } from '../lib/api';
import { formatPoints, initials, withCount } from '../lib/format';
import { queryKeys, useMe } from '../lib/queries';
import { haptic, openTelegramLink } from '../lib/telegram';
import { useToast } from '../components/Toast';
import { Button, Card, EmptyState, ErrorState, ProgressBar, ScreenLoader, SectionTitle, vars } from '../components/Ui';

export function FriendsPage() {
  const { data: me } = useMe();
  const toast = useToast();
  const referralsQuery = useQuery({ queryKey: queryKeys.referrals, queryFn: api.getReferrals });
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  if (referralsQuery.isPending) return <ScreenLoader label="Собираем друзей…" />;
  if (referralsQuery.error || !referralsQuery.data) {
    return (
      <ErrorState
        message={referralsQuery.error ? errorMessage(referralsQuery.error) : 'Не удалось загрузить приглашения'}
        onRetry={() => void referralsQuery.refetch()}
      />
    );
  }
  if (!me) return null;

  const data = referralsQuery.data;
  const house = me.house;
  const accent = house?.colors.primary ?? '#e8b86a';
  const link = data.link || `${window.location.origin}/?ref=${data.code}`;
  const shareText = `Присоединяйся в «${me.config.academyName}»! Когда ты наберёшь ${data.thresholdPoints} очков факультету, ты станешь активным другом, а я получу +${data.activeFriendPoints} очков факультету и +${data.activeFriendPoints} личных очков, а за каждых ${data.activePerChest} друзей — бесплатный сундук.`;
  const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(shareText)}`;

  const copyLink = async () => {
    haptic('light');
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      haptic('success');
      toast.show('Ссылка скопирована', 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      inputRef.current?.focus();
      inputRef.current?.select();
      toast.show('Выдели ссылку и скопируй вручную', 'info');
    }
  };

  const houseColor = (entry: ReferralInvited): string => {
    const houseEntry = entry.houseSlug ? me.houses.find((item) => item.slug === entry.houseSlug) : undefined;
    return houseEntry?.colors.primary ?? accent;
  };

  return (
    <div
      className="friends-page"
      style={vars({ '--accent': accent, '--house': accent, '--house-soft': house?.colors.soft ?? '#f6d9a4' })}
    >
      <div className="page-head friends-head">
        <span className="eyebrow">
          <Users size={14} /> Друзья
        </span>
        <h1 className="display">Пригласи друга</h1>
        <p className="lead">
          За каждого активного друга (набрал {data.thresholdPoints} очков факультету) ты получаешь +{data.activeFriendPoints} очков факультету и +{data.activeFriendPoints} личных очков. Каждые {data.activePerChest} активных друга дают бесплатный «{data.rewardChestName}».
        </p>
      </div>

      <Card className="referral-card" style={vars({ '--chest': data.rewardChestAccent })}>
        <div className="referral-card__head">
          <span className="referral-card__icon">
            <Gift size={20} />
          </span>
          <div>
            <strong>Твоя ссылка-приглашение</strong>
            <span>Друг должен открыть её до того, как начнёт зарабатывать очки</span>
          </div>
        </div>
        <input
          ref={inputRef}
          className="input referral-link"
          readOnly
          value={link}
          aria-label="Ссылка-приглашение"
          onFocus={(event) => event.currentTarget.select()}
        />
        <div className="referral-actions">
          <Button full icon={copied ? <CheckCircle2 size={17} /> : <Copy size={17} />} onClick={() => void copyLink()}>
            {copied ? 'Скопировано' : 'Скопировать'}
          </Button>
          <Button variant="secondary" full icon={<Send size={17} />} onClick={() => openTelegramLink(shareUrl)}>
            Поделиться
          </Button>
        </div>
      </Card>

      <div className="referral-stats">
        <div className="stat-card">
          <Users size={17} />
          <strong>{data.totalInvited}</strong>
          <span>приглашено друзей</span>
        </div>
        <div className="stat-card">
          <Gift size={17} />
          <strong>{data.activeInvitedCount}</strong>
          <span>активных друзей · награда +{data.activeFriendPoints} очков · доступно сундуков: {data.freeChestsAvailable}</span>
        </div>
      </div>

      <SectionTitle title="Приглашённые" hint={`Активный друг — ${data.thresholdPoints}+ очков факультету`} />
      {data.invited.length === 0 ? (
        <EmptyState
          icon={<Users size={24} />}
          title="Пока никого нет"
          text={`Поделись ссылкой с другом. Как только он наберёт ${data.thresholdPoints} очков факультету, ты получишь +${data.activeFriendPoints} очков факультету и +${data.activeFriendPoints} личных очков.`}
        />
      ) : (
        <div className="referral-list">
          {data.invited.map((entry) => {
            const color = houseColor(entry);
            const remaining = Math.max(0, data.thresholdPoints - entry.points);
            const active = entry.rewardGranted || entry.points >= data.thresholdPoints;
            return (
              <Card key={entry.id} className="referral-row" style={vars({ '--entry-color': color })}>
                <div className="referral-row__top">
                  <span className="referral-row__avatar">{initials(entry.displayName)}</span>
                  <div className="referral-row__info">
                    <strong>{entry.displayName}</strong>
                    <span>{entry.houseName ? `Факультет ${entry.houseName}` : 'Факультет пока не выбран'}</span>
                  </div>
                  <span className="referral-row__points">{formatPoints(entry.points)}</span>
                </div>
                <ProgressBar
                  value={Math.min(entry.points, data.thresholdPoints)}
                  max={data.thresholdPoints}
                  color={color}
                  label={`Очки ${entry.displayName}: ${entry.points} из ${data.thresholdPoints}`}
                />
                <div className={active ? 'referral-row__status is-done' : 'referral-row__status'}>
                  {active ? (
                    <>
                      <CheckCircle2 size={14} /> Активный друг
                    </>
                  ) : (
                    <>Осталось {withCount(remaining, 'очко', 'очка', 'очков')} до активности</>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
