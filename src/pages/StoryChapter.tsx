import { useMutation, useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Clock, Lock, Sparkles } from 'lucide-react';
import type { StoryChapterResponse, StoryChooseResponse } from '@shared/types';
import { api, errorMessage } from '../lib/api';
import { practicesAfter } from '../lib/format';
import { queryKeys, useInvalidate, useMe } from '../lib/queries';
import { haptic } from '../lib/telegram';
import { useToast } from '../components/Toast';
import { Card, ErrorState, ProgressBar, ScreenLoader, cx } from '../components/Ui';

export function StoryChapterPage() {
  const { chapterId = '' } = useParams();
  const { data: me } = useMe();
  const toast = useToast();
  const invalidate = useInvalidate();

  const chapterQuery = useQuery({
    queryKey: queryKeys.chapter(chapterId),
    queryFn: () => api.getChapter(chapterId),
    enabled: Boolean(chapterId),
  });
  const storyQuery = useQuery({ queryKey: queryKeys.story, queryFn: api.getStory, enabled: Boolean(chapterId) });

  const choose = useMutation({
    mutationFn: (choiceId: string) => api.chooseStory(chapterId, choiceId),
    onSuccess: async (response: StoryChooseResponse) => {
      haptic('success');
      await invalidate(queryKeys.chapter(chapterId), queryKeys.story, queryKeys.home, queryKeys.me);
      toast.show(`Выбор сделан · +${response.dustAwarded} пыли`, 'success');
    },
    onError: async (error) => {
      haptic('error');
      toast.show(errorMessage(error), 'error');
      await invalidate(queryKeys.chapter(chapterId), queryKeys.story);
    },
  });

  if (chapterQuery.isPending) return <ScreenLoader label="Открываем главу…" />;
  if (chapterQuery.error || !chapterQuery.data) {
    return (
      <ErrorState
        message={chapterQuery.error ? errorMessage(chapterQuery.error) : 'Глава не найдена'}
        onRetry={() => void chapterQuery.refetch()}
      />
    );
  }

  const chapter: StoryChapterResponse = chapterQuery.data;
  const nextChapter = storyQuery.data?.chapters.find((c) => c.number === chapter.number + 1) ?? null;

  const heading = (
    <div className="page-head page-head--chapter">
      <span className="eyebrow">
        Глава {chapter.number} · {chapter.subtitle}
      </span>
      <h1 className="display">{chapter.title}</h1>
      <div className="chapter-meta">
        <span>
          <Clock size={14} /> {chapter.readingMinutes} мин чтения
        </span>
        <span>
          <Sparkles size={14} /> +{chapter.rewardDust} пыли за выбор
        </span>
        {chapter.completed && <span className="pill pill--gold">Прочитано</span>}
      </div>
    </div>
  );

  if (!chapter.unlocked) {
    const practiceCount = me?.player.practiceCount ?? 0;
    const remaining = Math.max(0, chapter.unlockPracticeCount - practiceCount);
    return (
      <div className="chapter-page">
        {heading}
        <Card className="locked-card">
          <div className="locked-card__icon">
            <Lock size={22} />
          </div>
          <h3>Глава ещё не открыта</h3>
          <p className="card-text">
            Она появится после {practicesAfter(chapter.unlockPracticeCount)}. Сейчас у тебя{' '}
            {practiceCount}, осталось {remaining}.
          </p>
          <ProgressBar
            value={Math.min(practiceCount, chapter.unlockPracticeCount)}
            max={chapter.unlockPracticeCount}
            label="Прогресс открытия главы"
          />
          <Link to="/practice" className="btn btn--primary btn--md btn--full">
            <span>К практике дня</span>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="chapter-page">
      {heading}

      <article className="prose">
        {chapter.blocks.map((block, index) => {
          if (block.type === 'quote') {
            return (
              <blockquote key={index} className="prose__quote">
                {block.text}
              </blockquote>
            );
          }
          if (block.type === 'dialogue') {
            return (
              <div key={index} className="prose__dialogue">
                {block.speaker && <span className="prose__speaker">{block.speaker}</span>}
                <p>{block.text}</p>
              </div>
            );
          }
          return (
            <p key={index} className="prose__p">
              {block.text}
            </p>
          );
        })}
      </article>

      <Card className="choice-card">
        <span className="eyebrow">Твой ход</span>
        <h3 className="choice-card__prompt">{chapter.choice.prompt}</h3>

        {chapter.completed && chapter.selectedChoiceId && chapter.selectedOutcome ? (
          <>
            <div className="choice-selected">
              <span className="choice-selected__mark">Ты выбрал</span>
              <p>{chapter.choice.options.find((option) => option.id === chapter.selectedChoiceId)?.label}</p>
            </div>
            <p className="choice-outcome">{chapter.selectedOutcome}</p>
            <p className="card-note">Выбор окончательный — и оба пути ведут историю дальше. Пыль уже в твоей копилке.</p>
          </>
        ) : (
          <>
            <div className="choice-options">
              {chapter.choice.options.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={cx('choice-option', choose.isPending && 'is-loading')}
                  disabled={choose.isPending}
                  onClick={() => {
                    haptic('medium');
                    choose.mutate(option.id);
                  }}
                >
                  <span>{option.label}</span>
                  <ArrowRight size={17} />
                </button>
              ))}
            </div>
            <p className="card-note">Здесь нет неправильного выбора: оба варианта продолжают историю, а последствия просто будут разными.</p>
          </>
        )}
      </Card>

      <div className="chapter-page__nav">
        {nextChapter ? (
          nextChapter.unlocked ? (
            <Link to={`/story/${nextChapter.id}`} className="btn btn--primary btn--md btn--full">
              <span>Следующая глава</span>
              <ArrowRight size={17} />
            </Link>
          ) : (
            <div className="next-hint">
              Следующая глава «{nextChapter.title}» откроется после {practicesAfter(nextChapter.unlockPracticeCount)}.
              <Link to="/practice" className="link-btn">
                К практике дня
              </Link>
            </div>
          )
        ) : (
          <div className="next-hint">Это последняя глава сезона «Первый звон». Продолжение следует…</div>
        )}
        <Link to="/" className="btn btn--ghost btn--md btn--full">
          <span>На главную</span>
        </Link>
      </div>
    </div>
  );
}
