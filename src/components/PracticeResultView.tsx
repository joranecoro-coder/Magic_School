import { Link } from 'react-router-dom';
import { Check, Flame, Gift, X } from 'lucide-react';
import type { PracticeResult } from '@shared/types';
import { daysWord, formatPoints, plural } from '../lib/format';
import { useMe } from '../lib/queries';
import { CharacterVisual } from './Character';
import { ShareCardButton } from './ShareCard';
import { Button, Card, RarityChip, cx, vars } from './Ui';

interface PracticeResultViewProps {
  result: PracticeResult;
  accent?: string;
  houseName?: string | null;
  onHome?: () => void;
}

export function PracticeResultView({ result, accent, houseName, onHome }: PracticeResultViewProps) {
  const { data: me } = useMe();
  const isDaily = result.kind === 'daily';
  const perfect = result.score === result.maxScore && result.maxScore > 0;
  const house = me?.house;
  const stageGlow = `${accent ?? house?.colors.primary ?? '#e8b86a'}66`;

  return (
    <div className="result" style={accent ? vars({ '--accent': accent }) : undefined}>
      <Card className="result-hero">
        <div className="result-hero__stage" style={vars({ '--stage-glow': stageGlow })}>
          {me?.character && (
            <CharacterVisual
              character={me.character}
              house={house}
              equipped={me.equipped}
              wandColor={me.equipped.wand?.color ?? me.starterWand?.color}
              size={196}
              ariaLabel={`${me.character.name} после практики`}
            />
          )}
          <div className="result-hero__ring result-hero__ring--badge">
            <svg viewBox="0 0 120 120" aria-hidden="true">
              <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" />
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke="var(--accent, #e8b86a)"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={`${(result.score / Math.max(1, result.maxScore)) * 326.7} 326.7`}
                transform="rotate(-90 60 60)"
              />
            </svg>
            <div className="result-hero__score">
              <strong>{result.score}</strong>
              <span>из {result.maxScore}</span>
            </div>
          </div>
        </div>
        <div className="result-hero__body">
          <span className="eyebrow">{isDaily ? 'Практика дня пройдена' : 'Большой практикум пройден'}</span>
          <h2>{result.title}</h2>
          <div className="result-hero__chips">
            {result.pointsAwarded > 0 ? (
              <span className="pill pill--accent">
                +{result.pointsAwarded} {plural(result.pointsAwarded, 'очко', 'очка', 'очков')}
                {houseName ? ` дому ${houseName}` : ' дому'}
              </span>
            ) : (
              <span className="pill">Без очков сегодня — разбор поможет завтра</span>
            )}
            {result.personalPointsAwarded !== undefined && result.personalPointsAwarded > 0 && (
              <span className="pill pill--gold">
                +{formatPoints(result.personalPointsAwarded)} тебе
                {result.coefficient ? ` · ×${formatPoints(result.coefficient)}` : ''}
              </span>
            )}
            <span className="pill">
              {result.correctCount} из {result.totalCount} верно
            </span>
            {isDaily && result.streakAfter !== undefined && result.streakAfter > 0 && (
              <span className="pill pill--flame">
                <Flame size={14} /> Серия {result.streakAfter} {daysWord(result.streakAfter)}
              </span>
            )}
            {perfect && <span className="pill pill--gold">Идеально</span>}
          </div>
        </div>
      </Card>

      {me?.character && (
        <ShareCardButton
          full
          variant="secondary"
          label="Поделиться результатом"
          data={{
            kind: 'practice',
            result,
            playerName: me.player.displayName,
            academyName: me.config.academyName,
            seasonName: me.config.seasonName,
            character: me.character,
            house,
            equipped: me.equipped,
            wandColor: me.equipped.wand?.color ?? me.starterWand?.color,
          }}
        />
      )}

      {result.chestsGranted.length > 0 && (
        <Card className="result-chests">
          <div className="result-chests__title">
            <Gift size={18} /> Награда за старания
          </div>
          {result.chestsGranted.map((chest) => (
            <div key={chest.chestId} className="result-chests__row">
              <div>
                <strong>{chest.name}</strong>
                <span>{chest.sourceLabel}</span>
              </div>
              <Link to="/wardrobe" className="link-btn">
                Открыть
              </Link>
            </div>
          ))}
        </Card>
      )}

      <div className="feedback">
        <h3 className="feedback__heading">Разбор ответов</h3>
        {result.feedback.map((item, index) => (
          <Card key={item.questionId} className={cx('feedback-item', item.isCorrect ? 'is-correct' : 'is-wrong')}>
            <div className="feedback-item__head">
              <span className="feedback-item__num">{index + 1}</span>
              <span className="chip chip--topic">{item.topic}</span>
              <span className={cx('feedback-item__mark', item.isCorrect ? 'is-correct' : 'is-wrong')}>
                {item.isCorrect ? <Check size={15} /> : <X size={15} />}
                {item.isCorrect ? 'Верно' : 'Ошибка'}
              </span>
            </div>
            <p className="feedback-item__prompt">{item.prompt}</p>
            <ul className="feedback-item__options">
              {item.options.map((option, optionIndex) => {
                const isCorrect = optionIndex === item.correctIndex;
                const isSelectedWrong = optionIndex === item.selectedIndex && !isCorrect;
                return (
                  <li
                    key={optionIndex}
                    className={cx('feedback-option', isCorrect && 'is-correct', isSelectedWrong && 'is-wrong')}
                  >
                    <span className="feedback-option__mark">
                      {isCorrect ? <Check size={13} /> : isSelectedWrong ? <X size={13} /> : null}
                    </span>
                    <span>{option}</span>
                    {isSelectedWrong && <em>твой ответ</em>}
                    {isCorrect && item.selectedIndex !== item.correctIndex && <em>правильный ответ</em>}
                  </li>
                );
              })}
            </ul>
            <p className="feedback-item__explanation">{item.explanation}</p>
          </Card>
        ))}
      </div>

      {onHome && (
        <Button variant="secondary" full onClick={onHome}>
          На главную
        </Button>
      )}
    </div>
  );
}

export { RarityChip };
