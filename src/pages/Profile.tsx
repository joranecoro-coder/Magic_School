import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, Flame, Gift, Info, Sparkles, Trophy, User } from 'lucide-react';
import { api } from '../lib/api';
import { formatPoints, withCount } from '../lib/format';
import { queryKeys, useMe } from '../lib/queries';
import { isTelegramEnvironment, setDemoUser } from '../lib/telegram';
import { GameCrest } from '../components/Art';
import { CharacterVisual } from '../components/Character';
import { Button, Card, SectionTitle, vars } from '../components/Ui';

export function ProfilePage() {
  const { data: me } = useMe();
  const storyQuery = useQuery({ queryKey: queryKeys.story, queryFn: api.getStory });
  const cupQuery = useQuery({ queryKey: queryKeys.houseCup, queryFn: api.getHouseCup });
  const [demoName, setDemoName] = useState('');

  if (!me) return null;
  const { player, house, starterWand, config, character, equipped } = me;
  const inTelegram = isTelegramEnvironment();
  const dustWord = player.dust === 1 ? 'пылинка' : player.dust > 1 && player.dust < 5 ? 'пылинки' : 'пыли';

  return (
    <div
      className="profile-page"
      style={vars({
        '--house': house?.colors.primary ?? '#e8b86a',
        '--house-soft': house?.colors.soft ?? '#f6d9a4',
        '--house-deep': house?.colors.deep ?? '#2a2036',
      })}
    >
      <Card className="profile-hero">
        <div className="profile-hero__stage" style={vars({ '--stage-glow': `${house?.colors.primary ?? '#e8b86a'}66` })}>
          {house && <GameCrest house={house} size={160} className="profile-hero__crest" />}
          {character ? (
            <CharacterVisual
              character={character}
              house={house}
              equipped={equipped}
              wandColor={starterWand?.color}
              size={186}
              ariaLabel={`${character.name} из дома ${house?.name ?? 'академии'}`}
            />
          ) : house ? (
            <GameCrest house={house} size={96} />
          ) : (
            <User size={44} />
          )}
        </div>
        <h1 className="display">{player.displayName}</h1>
        {player.username && <span className="profile-hero__username">@{player.username}</span>}
        <div className="profile-hero__chips">
          {house && (
            <span className="pill pill--accent">
              Факультет {house.name} · {house.element}
            </span>
          )}
          {starterWand && <span className="pill">Палочка «{starterWand.name}»</span>}
          <span className="pill">Сезон «{config.seasonName}»</span>
        </div>
        {house && (
          <p className="profile-hero__motto">
            «{house.motto}» <em>{house.latinMotto}</em>
          </p>
        )}
      </Card>

      <div className="stat-grid">
        <div className="stat-card">
          <BookOpen size={17} />
          <strong>{player.practiceCount}</strong>
          <span>практик пройдено</span>
        </div>
        <div className="stat-card">
          <Flame size={17} />
          <strong>{withCount(player.streakCurrent, 'день', 'дня', 'дней')}</strong>
          <span>серия сейчас</span>
        </div>
        <div className="stat-card">
          <Sparkles size={17} />
          <strong>
            {player.dust} {dustWord}
          </strong>
          <span>в копилке</span>
        </div>
        <div className="stat-card">
          <Trophy size={17} />
          <strong>{cupQuery.data ? `${formatPoints(cupQuery.data.player.weeklyPoints)} очков` : '…'}</strong>
          <span>вклад дому за неделю</span>
        </div>
        <div className="stat-card">
          <Sparkles size={17} />
          <strong>{formatPoints(player.personalPoints)}</strong>
          <span>личных очков всего</span>
        </div>
        <div className="stat-card">
          <User size={17} />
          <strong>{withCount(player.streakBest, 'день', 'дня', 'дней')}</strong>
          <span>лучшая серия</span>
        </div>
        <div className="stat-card">
          <Gift size={17} />
          <strong>
            {storyQuery.data ? `${storyQuery.data.completedCount} / ${storyQuery.data.chapters.length}` : '…'}
          </strong>
          <span>глав прочитано</span>
        </div>
      </div>

      <SectionTitle title="Как всё устроено" hint="Правила — под спойлером" />
      <Card className="rules-card">
        <details>
          <summary>
            <Info size={17} /> Правила академии
          </summary>
          <ul>
            <li>
              <b>Поступление.</b> Письмо → палочка → распределение → персонаж. Персонаж, палочка и факультет выбираются один раз и остаются на весь сезон.
            </li>
            <li>
              <b>Ежедневные задания.</b> Два задания: зельеварение и астрология. После прохождения задание снова доступно через {config.studyCooldownHours} часов. За выполнение — {config.studyRewardPoints} × множитель очков факультету и +{config.dailyTaskDustReward} Магической пыли.
            </li>
            <li>
              <b>Множитель.</b> База ×1.00; надетые предметы дают +0.05 (обычный), +0.10 (элитный) и +0.15 (мифический), максимум ×1.45. Палочка множитель не меняет.
            </li>
            <li>
              <b>Кубок школы.</b> Недельная гонка по среднему вкладу активного ученика: ежедневные задания приносят очки с учётом множителя. При равенстве решает сумма очков.
            </li>
            <li>
              <b>Сюжет.</b> Главы открываются после 0, 3, 6 и 9 практик; за выбор в главе — {config.chapterRewardDust} пыли.
            </li>
            <li>
              <b>Сундуки и вечная коллекция.</b> Все 36 предметов открываются из сундуков и остаются в коллекции навсегда. Дубликаты распыляются в пыль: обычный +50, элитный +120, мифический +300. «Дорожный» — 300 пыли, «Кованый» — 1000 пыли раз в 24 часа, 75 ⭐ или бесплатно за каждых {config.referral.activePerChest} активных друзей, «Звёздный» — 250 ⭐ с гарантией мифического предмета на 5-м открытии.
            </li>
            <li>
              <b>Друзья.</b> Активный друг — тот, кто набрал {config.referral.thresholdPoints} очков факультету. Каждые {config.referral.activePerChest} активных друга дают бесплатный «Кованый сундук».
            </li>
          </ul>
        </details>
      </Card>

      {!inTelegram && (
        <>
          <SectionTitle title="Демо-режим" hint="Приложение открыто вне Telegram — можно переключить ученика" />
          <Card>
            <p className="card-text">
              Каждый демо-ученик — отдельный игрок со своим прогрессом. Попробуй <b>tester</b> или <b>tester2</b>, чтобы проверить, как считается Кубок школы для нескольких учеников.
            </p>
            <div className="demo-form">
              <input
                className="input"
                value={demoName}
                onChange={(event) => setDemoName(event.target.value)}
                placeholder="Имя ученика: demo, tester…"
                maxLength={24}
                aria-label="Имя демо-ученика"
              />
              <Button variant="secondary" onClick={() => setDemoUser(demoName || 'demo')}>
                Войти
              </Button>
            </div>
          </Card>
        </>
      )}

      <p className="home__note">
        {config.academyName} · сезон «{config.seasonName}» · игровой день по Москве ({config.timezone}). Все очки, сундуки и находки хранятся на сервере.
      </p>
    </div>
  );
}
