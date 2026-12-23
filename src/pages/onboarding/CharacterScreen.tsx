import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ArrowRight, Sparkles, UserRound } from 'lucide-react';
import { api, errorMessage } from '../../lib/api';
import { queryKeys, useInvalidate, useMe } from '../../lib/queries';
import { haptic } from '../../lib/telegram';
import { CharacterVisual as CharacterArt } from '../../components/Character';
import { CompassArt } from '../../components/Art';
import { useToast } from '../../components/Toast';
import { Button, Card, ScreenLoader, cx, vars } from '../../components/Ui';
import { ShareCardButton } from '../../components/ShareCard';
import { OnboardingHeader } from './Steps';

/** Выбор одного из двух портретов своего факультета после распределения. */
export function CharacterScreen() {
  const { data: me } = useMe();
  const toast = useToast();
  const invalidate = useInvalidate();
  const [casting, setCasting] = useState(false);
  const characters = (me?.characters ?? []).filter(
    (character) => character.portrait && character.houseSlug === me?.house?.slug,
  );
  const [selectedId, setSelectedId] = useState(me?.player.characterId ?? characters[0]?.id ?? '');

  const selected = characters.find((character) => character.id === selectedId) ?? characters[0];
  useEffect(() => {
    if (!casting) return;
    const timer = window.setTimeout(() => setCasting(false), 2300);
    return () => window.clearTimeout(timer);
  }, [casting]);

  const choose = useMutation({
    mutationFn: api.chooseCharacter,
    onSuccess: async () => {
      haptic('success');
      await invalidate(queryKeys.me);
    },
    onError: (error) => {
      haptic('error');
      toast.show(errorMessage(error), 'error');
    },
  });

  if (!me?.house || !selected) return <ScreenLoader label="Собираем учеников…" />;

  return (
    <div
      className="onboarding onboarding--character"
      style={vars({ '--stage-glow': selected.accent, '--pick': selected.accent })}
    >
      <OnboardingHeader step={4} />

      <div className="onboarding__head onboarding__head--center">
        <span className="eyebrow">Шаг 4 из 4 · {me.house?.name}</span>
        <h1 className="display display--center">Выбери свой образ</h1>
        <p className="lead lead--center">
          Ты — {me.player.displayName}, ученик факультета {me.house.name}. Выбери портрет, который станет тобой в академии.
        </p>
      </div>

      <div className="char-stage char-stage--picker" style={vars({ '--stage-glow': `${selected.accent}55` })}>
        <CompassArt size={190} className="char-stage__crest" />
        <CharacterArt
          character={selected}
          house={me.house}
          wandColor={me?.starterWand?.color}
          wandId={me?.starterWand?.id}
          casting={casting}
          size={248}
          className="char-stage__char"
          ariaLabel={`Твой образ — ${me.player.displayName}`}
        />
        <div className="char-stage__caption">
          <span className="char-stage__name">
            <strong>{me.player.displayName}</strong>
            <span>{selected.title}</span>
          </span>
          <span className="pill pill--accent">
            <UserRound size={13} /> твой образ
          </span>
        </div>
      </div>
      <Button
        variant="ghost"
        full
        icon={<Sparkles size={16} />}
        onClick={() => setCasting(true)}
      >
        Взмахнуть палочкой
      </Button>

      <div className="char-pick" role="listbox" aria-label="Выбор персонажа">
        {characters.map((character) => (
          <button
            key={character.id}
            type="button"
            role="option"
            aria-selected={character.id === selected.id}
            className={cx('char-pick__item', character.id === selected.id && 'is-active')}
            style={vars({ '--pick': character.accent })}
            onClick={() => {
              haptic('select');
              setSelectedId(character.id);
            }}
          >
            <CharacterArt
              character={character}
              house={me.house}
              size={70}
              animated={false}
              ariaLabel={`${me.player.displayName} — ${character.gender === 'male' ? 'юноша' : 'девушка'}`}
            />
            <span className="char-pick__name">{character.gender === 'male' ? 'Юноша' : 'Девушка'}</span>
          </button>
        ))}
      </div>

      <Card className="char-about">
        <p className="char-about__title">Твой образ · {selected.title}</p>
        <p className="card-text">{selected.description}</p>
      </Card>

      <div className="onboarding__actions">
        <ShareCardButton
          full
          variant="secondary"
          label="Поделиться образом"
          data={{
            kind: 'sorting',
            house: me.house,
            playerName: me.player.displayName,
            academyName: me.config.academyName,
            seasonName: me.config.seasonName,
            character: selected,
            equipped: me.equipped,
            wandColor: me.starterWand?.color,
          }}
        />
        <Button
          size="lg"
          full
          loading={choose.isPending}
          onClick={() => choose.mutate(selected.id)}
          icon={<ArrowRight size={18} />}
        >
          Это я
        </Button>
      </div>
      <p className="onboarding__foot">Персонажа выбирают один раз — на весь сезон.</p>
    </div>
  );
}
