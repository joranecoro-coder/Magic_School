import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen, Gift, Info, Sparkles, Star } from 'lucide-react';
import type {
  BuyChestResponse,
  CollectionItemView,
  CollectionResponse,
  EquipmentSlot,
  Item,
  ItemType,
  OpenChestResponse,
  PaymentStatusResponse,
  Rarity,
  UnopenedChest,
  WardrobeItem,
} from '@shared/types';
import { ITEM_TYPE_LABELS, RARITY_META, RARITY_ORDER, SLOT_LABELS, SLOT_ORDER } from '@shared/constants';
import { api, ApiError, errorMessage } from '../lib/api';
import { formatDateTime, formatPercent, formatPoints } from '../lib/format';
import { queryKeys, useInvalidate, useMe } from '../lib/queries';
import { haptic, isTelegramEnvironment, openInvoice } from '../lib/telegram';
import { ArtifactArt, broomAssetPath, ChestArt, chestAssetPath, GameCrest, GrimoireArt, HouseCrest, ItemTile, PetItemArt, WandArt } from '../components/Art';
import { CharacterVisual } from '../components/Character';
import { ShareCardButton } from '../components/ShareCard';
import { ResetCountdown } from '../components/Countdown';
import { useToast } from '../components/Toast';
import { Button, Card, EmptyState, ErrorState, Modal, RarityChip, ScreenLoader, SectionTitle, cx, vars } from '../components/Ui';

const LEFT_SLOTS: EquipmentSlot[] = ['broom', 'artifact'];
const RIGHT_SLOTS: EquipmentSlot[] = ['pet', 'grimoire'];
const RARITY_SECTION_LABELS: Record<Rarity, string> = {
  common: 'Обычные',
  elite: 'Элитные',
  mythic: 'Мифические',
};

const COLLECTION_TYPES = ['broom', 'artifact', 'pet', 'grimoire'] as const;

const COLLECTION_TYPE_TITLES: Record<(typeof COLLECTION_TYPES)[number], string> = {
  broom: 'Мётлы',
  artifact: 'Артефакты',
  pet: 'Питомцы',
  grimoire: 'Гримуары',
};

function isEquippableType(type: ItemType): type is EquipmentSlot {
  return type === 'broom' || type === 'artifact' || type === 'pet' || type === 'grimoire';
}

function bonusLabel(rarity: Rarity): string {
  return `+${RARITY_META[rarity].bonus.toFixed(2)}`;
}

function chestKey(payload: { chestId?: string; chestRowId?: number; method?: string }): string {
  return payload.chestRowId !== undefined ? `row:${payload.chestRowId}` : `${payload.method ?? 'dust'}:${payload.chestId}`;
}

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

const CHEST_ACCENTS: Record<string, string> = {
  travel: '#8FD3C0',
  forged: '#E8B45A',
  star: '#8EA4F2',
};

const LOOT_SPARKS = [
  ['-78px', '-128px', '0.02s', '7px'],
  ['-108px', '-74px', '0.08s', '5px'],
  ['-46px', '-154px', '0.00s', '6px'],
  ['52px', '-148px', '0.06s', '8px'],
  ['96px', '-112px', '0.03s', '5px'],
  ['118px', '-62px', '0.10s', '6px'],
  ['-124px', '-36px', '0.12s', '5px'],
  ['72px', '-176px', '0.14s', '5px'],
  ['-16px', '-184px', '0.09s', '4px'],
  ['132px', '-134px', '0.16s', '4px'],
] as const;

async function waitForPaidPayment(paymentId: number): Promise<PaymentStatusResponse | null> {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const payment = await api.getPayment(paymentId);
    if (payment.status === 'paid') return payment;
    if (payment.status === 'failed') throw new Error('Оплата не прошла. Попробуй ещё раз.');
    await sleep(900);
  }
  return null;
}

export function WardrobePage() {
  const { data: me } = useMe();
  const toast = useToast();
  const invalidate = useInvalidate();
  const wardrobeQuery = useQuery({ queryKey: queryKeys.wardrobe, queryFn: api.getWardrobe });
  const collectionQuery = useQuery({ queryKey: queryKeys.collection, queryFn: api.getCollection });

  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const section: 'overview' | 'chests' | 'collection' =
    tabParam === 'chests' ? 'chests' : tabParam === 'collection' ? 'collection' : 'overview';
  const selectSection = (next: 'overview' | 'chests' | 'collection') => {
    const nextParams = new URLSearchParams(searchParams);
    if (next === 'overview') nextParams.delete('tab');
    else nextParams.set('tab', next);
    setSearchParams(nextParams, { replace: true });
  };
  const [pickerSlot, setPickerSlot] = useState<EquipmentSlot | null>(null);
  const [wandOpen, setWandOpen] = useState(false);
  const [detailItem, setDetailItem] = useState<CollectionItemView | null>(null);
  const [reveal, setReveal] = useState<OpenChestResponse | null>(null);
  const [revealNonce, setRevealNonce] = useState(0);
  const [equipBusy, setEquipBusy] = useState<string | null>(null);

  const showReveal = (response: OpenChestResponse) => {
    setReveal(response);
    setRevealNonce((value) => value + 1);
  };

  const refreshAll = () => invalidate(queryKeys.wardrobe, queryKeys.collection, queryKeys.me, queryKeys.home, queryKeys.houseCup);

  const openChest = useMutation({
    mutationFn: (payload: { chestId?: string; chestRowId?: number; method?: 'dust' | 'stars' | 'free' }) => api.openChest(payload),
    onMutate: () => haptic('medium'),
    onSuccess: async (response) => {
      haptic(response.rarity === 'mythic' ? 'success' : 'medium');
      showReveal(response);
      await refreshAll();
    },
    onError: async (error) => {
      haptic('error');
      if (error instanceof ApiError && error.code === 'CHEST_COOLDOWN' && error.details) {
        const details = error.details as { retryAfterSeconds?: number };
        toast.show(`Сундук ещё недоступен: осталось ${Math.ceil((details.retryAfterSeconds ?? 0) / 60)} мин.`, 'error');
      } else {
        toast.show(errorMessage(error), 'error');
      }
      await refreshAll();
    },
  });

  const openStarsChest = useMutation({
    mutationFn: async (chestId: string) => {
      if (!isTelegramEnvironment()) {
        return api.openChest({ chestId, method: 'stars' });
      }
      const response: BuyChestResponse = await api.buyStarsChest(chestId);
      if (response.mode === 'demo') {
        const wardrobe = await api.getWardrobe();
        const row = wardrobe.unopened.find((entry) => entry.chestId === chestId);
        if (row) return api.openChest({ chestRowId: row.id });
        return api.openChest({ chestId, method: 'stars' });
      }
      if (!response.invoiceUrl) throw new Error('Не удалось получить ссылку на оплату');
      const paid = await new Promise<boolean>((resolve, reject) => {
        const opened = openInvoice(response.invoiceUrl!, (status) => {
          if (status === 'paid' || status === 'pending') {
            waitForPaidPayment(response.paymentId)
              .then((payment) => resolve(Boolean(payment)))
              .catch((error: unknown) => reject(error));
          } else if (status === 'cancelled') reject(new Error('Оплата отменена'));
          else reject(new Error('Оплата не завершена. Попробуй ещё раз.'));
        });
        if (!opened) reject(new Error('Открой приложение в Telegram, чтобы оплатить звёздами'));
      });
      if (!paid) throw new Error('Платёж обрабатывается — сундук появится после подтверждения');
      let row = null;
      for (let attempt = 0; attempt < 8 && !row; attempt += 1) {
        const wardrobe = await api.getWardrobe();
        row = wardrobe.unopened.find((entry) => entry.chestId === chestId) ?? null;
        if (!row) await sleep(800);
      }
      if (!row) throw new Error('Сундук оплачен, но ещё не пришёл — загляни в гардероб через минуту');
      return api.openChest({ chestRowId: row.id });
    },
    onSuccess: async (response) => {
      haptic(response.rarity === 'mythic' ? 'success' : 'medium');
      showReveal(response);
      await refreshAll();
    },
    onError: async (error) => {
      haptic('error');
      toast.show(errorMessage(error), 'error');
      await refreshAll();
    },
  });

  const equipItem = useMutation({
    mutationFn: (payload: { slot: EquipmentSlot; itemId: string | null }) => api.equip(payload.slot, payload.itemId),
    onMutate: (payload) => setEquipBusy(`${payload.slot}:${payload.itemId ?? 'none'}`),
    onSuccess: async () => {
      haptic('success');
      await refreshAll();
    },
    onError: (error) => {
      haptic('error');
      toast.show(errorMessage(error), 'error');
    },
    onSettled: () => setEquipBusy(null),
  });

  const catalogById = useMemo(
    () => new Map((wardrobeQuery.data?.catalog ?? []).map((item) => [item.id, item])),
    [wardrobeQuery.data?.catalog],
  );

  if (wardrobeQuery.isPending || collectionQuery.isPending) return <ScreenLoader label="Распахиваем шкаф…" />;
  if (wardrobeQuery.error || !wardrobeQuery.data) {
    return <ErrorState message={wardrobeQuery.error ? errorMessage(wardrobeQuery.error) : 'Не удалось загрузить гардероб'} onRetry={() => void wardrobeQuery.refetch()} />;
  }
  if (collectionQuery.error || !collectionQuery.data) {
    return <ErrorState message={collectionQuery.error ? errorMessage(collectionQuery.error) : 'Не удалось загрузить коллекцию'} onRetry={() => void collectionQuery.refetch()} />;
  }
  if (!me) return null;

  const data = wardrobeQuery.data;
  const collection: CollectionResponse = collectionQuery.data;
  const house = me.house;
  const accent = house?.colors.primary ?? '#e8b86a';
  const character = me.character;
  const wandId = data.starterWand.id;
  const wandColor = data.starterWand.color;
  const equipped = data.equipped;

  const pickerItems = pickerSlot
    ? [...data.inventory]
        .filter((entry) => entry.item.type === pickerSlot)
        .sort((a: WardrobeItem, b: WardrobeItem) => RARITY_META[b.item.rarity].order - RARITY_META[a.item.rarity].order)
    : [];
  const pickerEquippedId = pickerSlot ? (equipped[pickerSlot]?.id ?? null) : null;

  const renderSlot = (slot: EquipmentSlot) => {
    const item = equipped[slot];
    return (
      <button
        key={slot}
        type="button"
        className={cx('wardrobe-slot', item && 'has-item', pickerSlot === slot && 'is-open')}
        onClick={() => {
          haptic('select');
          setPickerSlot(slot);
        }}
        aria-label={`${SLOT_LABELS[slot]}: ${item?.name ?? 'пусто'}. Открыть выбор`}
      >
        <span className="wardrobe-slot__icon">
          {item ? <ItemTile item={item} size="sm" /> : <span className="wardrobe-slot__plus" aria-hidden="true">+</span>}
        </span>
        <span className="wardrobe-slot__label">{SLOT_LABELS[slot]}</span>
        <span className="wardrobe-slot__name">{item?.name ?? 'пусто'}</span>
      </button>
    );
  };

  const chestsOrdered = ['travel', 'forged', 'star']
    .map((id) => data.chests.find((chest) => chest.id === id))
    .filter((chest): chest is (typeof data.chests)[number] => Boolean(chest));

  // Одинаковые закрытые сундуки складываются в одну строку: «Дорожный ×2».
  const unopenedGroups = Array.from(
    data.unopened
      .reduce((groups, entry) => {
        const group = groups.get(entry.chestId);
        if (group) {
          group.entries.push(entry);
          group.quantity += 1;
        } else {
          groups.set(entry.chestId, { chestId: entry.chestId, chest: entry.chest, entries: [entry], quantity: 1 });
        }
        return groups;
      }, new Map<string, { chestId: string; chest: UnopenedChest['chest']; entries: UnopenedChest[]; quantity: number }>())
      .values(),
  );

  return (
    <div
      className={cx('wardrobe-page', section === 'overview' && 'wardrobe-page--fit')}
      style={vars({ '--accent': accent, '--house': accent, '--house-soft': house?.colors.soft ?? '#f6d9a4' })}
    >
      <div className="page-head wardrobe-head">
        <span className="eyebrow">
          <Sparkles size={14} /> Гардероб
        </span>
        <h1 className="display">
          {section === 'chests' ? 'Сундуки' : section === 'collection' ? 'Коллекция' : 'Твои вещи'}
        </h1>
        <p className="lead">
          {section === 'chests'
            ? 'Три сундука: открывай за Магическую пыль, Telegram Stars или бесплатно за друзей.'
            : section === 'collection'
              ? 'Все 36 предметов: 4 типа — мётлы, артефакты, питомцы и гримуары. В каждом по 4 обычных, 3 элитных и 2 мифических. Нажми на предмет, чтобы открыть карточку.'
              : 'Используй открытые метлу, артефакт, питомца и книгу. Множитель очков растёт от каждого предмета в образе.'}
        </p>
      </div>

      <div className="wardrobe-tabs" role="tablist" aria-label="Разделы гардероба">
        <button
          type="button"
          role="tab"
          aria-selected={section === 'overview'}
          className={cx('wardrobe-tab', section === 'overview' && 'is-active')}
          onClick={() => {
            haptic('select');
            selectSection('overview');
          }}
        >
          <Sparkles size={15} /> Обзор
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={section === 'chests'}
          className={cx('wardrobe-tab', section === 'chests' && 'is-active')}
          onClick={() => {
            haptic('select');
            selectSection('chests');
          }}
        >
          <Gift size={15} /> Сундуки
          {data.unopened.length > 0 && <span className="wardrobe-tab__badge">{data.unopened.length}</span>}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={section === 'collection'}
          className={cx('wardrobe-tab', section === 'collection' && 'is-active')}
          onClick={() => {
            haptic('select');
            selectSection('collection');
          }}
        >
          <BookOpen size={15} /> Коллекция
        </button>
      </div>

      {section === 'overview' && (
        <div className="wardrobe-look">
          <div className="wardrobe-dressing">
            <div className="wardrobe-slots wardrobe-slots--left" aria-label="Слоты слева">
              {LEFT_SLOTS.map(renderSlot)}
            </div>

            <div className="char-stage wardrobe-stage" style={vars({ '--stage-glow': `${accent}66` })}>
              {house ? <GameCrest house={house} size={124} className="char-stage__crest" /> : <HouseCrest size={118} className="char-stage__crest" />}
              {character ? (
                <CharacterVisual
                  character={character}
                  house={house}
                  equipped={equipped}
                  wandColor={wandColor}
                  wandId={wandId}
                  showWand
                  showEquipment={false}
                  size={360}
                  className="char-stage__char wardrobe-stage__char"
                  ariaLabel={`${me.player.displayName} в своём образе`}
                />
              ) : house ? (
                <GameCrest house={house} size={150} className="char-stage__char" />
              ) : (
                <HouseCrest size={150} className="char-stage__char" />
              )}
              {equipped.broom && (
                <div
                  className={cx(
                    'wardrobe-prop wardrobe-prop--broom',
                    broomAssetPath(equipped.broom.id) && 'wardrobe-prop--broom-art',
                  )}
                  aria-hidden="true"
                >
                  <SceneBroom broom={equipped.broom} />
                </div>
              )}
              {equipped.artifact && (
                <div
                  className="wardrobe-prop wardrobe-prop--artifact"
                  style={vars({ '--prop-color': equipped.artifact.color ?? accent })}
                  aria-hidden="true"
                >
                  <ArtifactArt item={equipped.artifact} />
                </div>
              )}
              {equipped.pet && (
                <div
                  className="wardrobe-prop wardrobe-prop--pet"
                  style={vars({ '--prop-color': equipped.pet.color ?? accent })}
                  aria-hidden="true"
                >
                  <span className="wardrobe-prop__cushion" />
                  <PetItemArt item={equipped.pet} />
                </div>
              )}
              {equipped.grimoire && (
                <div
                  className="wardrobe-prop wardrobe-prop--grimoire"
                  style={vars({ '--prop-color': equipped.grimoire.color ?? accent })}
                  aria-hidden="true"
                >
                  <GrimoireArt item={equipped.grimoire} />
                </div>
              )}
              <div className="char-stage__caption">
                <span className="char-stage__name">
                  <strong>{me.player.displayName}</strong>
                  <span>{house ? `Дом ${house.name}` : 'Академия'}</span>
                </span>
                <span className="pill pill--gold wardrobe-coef" title="Итоговый множитель очков">
                  <Sparkles size={13} /> ×{formatPoints(data.multiplier)}
                </span>
              </div>
            </div>

            <div className="wardrobe-slots wardrobe-slots--right" aria-label="Слоты справа">
              {RIGHT_SLOTS.map(renderSlot)}
              <button
                type="button"
                className="wardrobe-slot wardrobe-slot--wand has-item"
                onClick={() => {
                  haptic('select');
                  setWandOpen(true);
                }}
                aria-label={`Палочка: ${data.starterWand.name}. Открыть описание`}
              >
                <span className="wardrobe-slot__icon">
                  <WandArt wand={{ id: wandId, color: wandColor }} size={42} />
                </span>
                <span className="wardrobe-slot__label">Палочка</span>
                <span className="wardrobe-slot__name">{data.starterWand.name}</span>
              </button>
            </div>
          </div>
          <p className="wardrobe-look__hint">
            База ×1.00. Обычный предмет +0.05, элитный +0.10, мифический +0.15. Палочка не меняет множитель.
          </p>
        </div>
      )}

      {section === 'collection' && (
        <div className="collection-sections">
          <div className="collection-summary" aria-label="Прогресс по редкости">
            {RARITY_ORDER.map((rarity) => {
              const progress = collection.progress[rarity];
              return (
                <span
                  key={rarity}
                  className="pill collection-summary__pill"
                  style={vars({ '--rarity': RARITY_META[rarity].color })}
                >
                  {RARITY_SECTION_LABELS[rarity]} · {progress.unlocked}/{progress.total}
                </span>
              );
            })}
          </div>
          {RARITY_ORDER.map((rarity) => {
            const rarityItems = collection.items.filter((item) => item.rarity === rarity);
            const progress = collection.progress[rarity];
            return (
              <section key={rarity} className="collection-section" aria-label={RARITY_SECTION_LABELS[rarity]}>
                <div className="collection-section__head">
                  <h2>{RARITY_SECTION_LABELS[rarity]}</h2>
                  <span className="pill">
                    {progress.unlocked} / {progress.total}
                  </span>
                </div>
                <div className="collection-columns">
                  {COLLECTION_TYPES.map((type) => {
                    const items = rarityItems.filter((item) => item.type === type);
                    return (
                      <div key={type} className="collection-column" aria-label={COLLECTION_TYPE_TITLES[type]}>
                        <div className="collection-column__title">{COLLECTION_TYPE_TITLES[type]}</div>
                        <div className="collection-column__items">
                          {items.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              className={cx('collection-item', !item.is_unlocked && 'is-locked')}
                              onClick={() => {
                                haptic('select');
                                setDetailItem(item);
                              }}
                              aria-label={`${item.name} — ${RARITY_META[item.rarity].label.toLowerCase()}, ${ITEM_TYPE_LABELS[item.type].toLowerCase()}, ${item.is_unlocked ? 'открыт' : 'закрыт'}. Открыть карточку`}
                            >
                              <ItemTile item={item} size="md" />
                              <span className="collection-item__name">{item.name}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {section === 'chests' && (
        <>
          {unopenedGroups.length > 0 && (
            <>
              <SectionTitle title="Закрытые сундуки" hint="Подарки и купленные сундуки — открой их бесплатно" />
              <div className="chest-list">
                {unopenedGroups.map((group) => {
                  const entry = group.entries[0]!;
                  const payload = { chestRowId: entry.id };
                  const busy = openChest.isPending && openChest.variables && chestKey(openChest.variables) === chestKey(payload);
                  const sourceLabel = group.entries.map((item) => item.sourceLabel).join(' · ');
                  return (
                    <div key={group.chestId} className="chest-row" style={vars({ '--chest': group.chest.accent })}>
                      <ChestArt chest={group.chest} size={78} />
                      <div className="chest-row__info">
                        <strong className="chest-row__title">
                          {group.chest.name}
                          {group.quantity > 1 && <span className="chest-row__count">×{group.quantity}</span>}
                        </strong>
                        <span>{sourceLabel}</span>
                        <span className="chest-row__sub">{group.chest.subtitle}</span>
                      </div>
                      <Button
                        size="sm"
                        loading={Boolean(busy)}
                        disabled={openChest.isPending && !busy}
                        onClick={() => openChest.mutate(payload)}
                      >
                        Открыть
                      </Button>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          <SectionTitle
            title="Сундуки"
            action={
              <span className="pill pill--gold">
                <Sparkles size={13} /> {data.dust} пыли
              </span>
            }
          />
          <div className="dust-shop-list">
            {chestsOrdered.map((chest) => {
              const dustOffer = me.config.dustChests.find((offer) => offer.chestId === chest.id);
              const starsOffer = me.config.starsChests.find((offer) => offer.chestId === chest.id);
              const cooldown = data.chestCooldowns[chest.id];
              const dustPayload = { chestId: chest.id, method: 'dust' as const };
              const starsPayload = { chestId: chest.id, method: 'stars' as const };
              const freePayload = { chestId: chest.id, method: 'free' as const };
              const dustBusy = openChest.isPending && openChest.variables && chestKey(openChest.variables) === chestKey(dustPayload);
              const freeBusy = openChest.isPending && openChest.variables && chestKey(openChest.variables) === chestKey(freePayload);
              const starsBusy = openStarsChest.isPending && openStarsChest.variables === chest.id;
              const cooldownActive = Boolean(cooldown?.nextAvailableAt);
              return (
                <div key={chest.id} className="dust-shop" style={vars({ '--chest': chest.accent })}>
                  <ChestArt chest={chest} size={68} />
                  <div className="dust-shop__body">
                    <div className="dust-shop__head">
                      <div className="dust-shop__title">
                        <strong>{chest.name}</strong>
                        <span>{chest.subtitle}</span>
                      </div>
                    </div>
                    <p className="card-text">{chest.description}</p>
                    <div className="odds-rarity-list odds-rarity-list--compact" aria-label={`Шансы редкостей в «${chest.name}»`}>
                      {chest.rarityOdds.map((row) => (
                        <span key={row.rarity} className="odds-rarity" style={vars({ '--rarity': RARITY_META[row.rarity].color })}>
                          <span>{RARITY_META[row.rarity].label}</span>
                          <b>{formatPercent(row.percent)}</b>
                        </span>
                      ))}
                    </div>
                    {chest.pity && (
                      <p className="card-note">
                        <Info size={14} /> Гарантия: каждый {chest.pity.every}-й сундук даёт {RARITY_META[chest.pity.rarity].label.toLowerCase()} предмет.
                      </p>
                    )}

                    {dustOffer && (
                      <>
                        <Button
                          size="md"
                          full
                          loading={Boolean(dustBusy)}
                          disabled={cooldownActive || data.dust < dustOffer.price || (openChest.isPending && !dustBusy)}
                          onClick={() => openChest.mutate(dustPayload)}
                        >
                          {cooldownActive
                            ? 'Покупка за пыль на перерыве'
                            : data.dust < dustOffer.price
                              ? `Нужно ещё ${dustOffer.price - data.dust} пыли`
                              : `Открыть за ${dustOffer.price} пыли`}
                        </Button>
                        {cooldownActive && cooldown?.nextAvailableAt && (
                          <ResetCountdown resetAt={cooldown.nextAvailableAt} prefix="Снова через" className="card-note" />
                        )}
                      </>
                    )}

                    {starsOffer && (
                      <Button
                        size="md"
                        full
                        variant={dustOffer ? 'secondary' : 'primary'}
                        loading={starsBusy}
                        icon={<Star size={16} />}
                        disabled={starsBusy || (openStarsChest.isPending && !starsBusy)}
                        onClick={() => openStarsChest.mutate(chest.id)}
                      >
                        {`Открыть за ${starsOffer.price} ⭐`}
                      </Button>
                    )}

                    {chest.id === 'forged' && (
                      <>
                        <Button
                          size="md"
                          full
                          variant="secondary"
                          loading={Boolean(freeBusy)}
                          disabled={data.referralFree.freeAvailable <= 0 || (openChest.isPending && !freeBusy)}
                          onClick={() => openChest.mutate(freePayload)}
                        >
                          {data.referralFree.freeAvailable > 0
                            ? `Бесплатно за друзей · доступно ${data.referralFree.freeAvailable}`
                            : `Бесплатно за ${data.referralFree.activePerChest} активных друзей`}
                        </Button>
                        <p className="card-note">
                          Активных друзей: {data.referralFree.activeReferrals}. Один бесплатный сундук за каждых {data.referralFree.activePerChest}.
                        </p>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {data.recentOpened.length > 0 && (
            <>
              <SectionTitle title="Последние находки" />
              <Card className="history-list">
                {data.recentOpened.map((record) => (
                  <div key={record.id} className="history-row">
                    <span className={`history-row__dot history-row__dot--${record.rarity}`} aria-hidden="true" />
                    <div className="history-row__info">
                      <strong>{record.itemName}</strong>
                      <span>{record.chestName} · {formatDateTime(record.openedAt)}</span>
                    </div>
                    <RarityChip rarity={record.rarity} />
                  </div>
                ))}
              </Card>
            </>
          )}
        </>
      )}

      {/* Выбор вещи из слота (только в «Обзоре») */}
      <Modal open={pickerSlot !== null} onClose={() => setPickerSlot(null)} labelledBy="slot-picker-title" className="slot-modal">
        {pickerSlot && (
          <>
            <div className="slot-modal__head">
              <span className="eyebrow">Коллекция · {SLOT_LABELS[pickerSlot]}</span>
              <h2 id="slot-picker-title" className="display">{SLOT_LABELS[pickerSlot]}</h2>
              <p className="card-note">
                {pickerItems.length > 0
                  ? 'Выбери открытый предмет — он сразу появится рядом с учеником.'
                  : 'Открой предмет этой категории из сундука, чтобы использовать его.'}
              </p>
            </div>
            <div className="slot-picker">
              {pickerItems.map((entry) => {
                const item = entry.item;
                const active = pickerEquippedId === item.id;
                return (
                  <SlotPickerRow
                    key={item.id}
                    title={item.name}
                    meta={`${RARITY_META[item.rarity].label} · ${bonusLabel(item.rarity)} к множителю`}
                    active={active}
                    busy={equipBusy === `${item.type}:${item.id}`}
                    tile={<ItemTile item={item} size="md" />}
                    onSelect={() => {
                      equipItem.mutate({ slot: item.type as EquipmentSlot, itemId: item.id });
                      setPickerSlot(null);
                    }}
                  />
                );
              })}
            </div>
            {pickerEquippedId && (
              <Button
                variant="secondary"
                full
                loading={equipBusy === `${pickerSlot}:none`}
                onClick={() => {
                  equipItem.mutate({ slot: pickerSlot, itemId: null });
                  setPickerSlot(null);
                }}
              >
                Снять
              </Button>
            )}
          </>
        )}
      </Modal>

      {/* Попап палочки: только изображение, название и описание */}
      <Modal open={wandOpen} onClose={() => setWandOpen(false)} labelledBy="wand-popup-title" className="wand-modal">
        <div className="wand-popup">
          <span className="eyebrow">Твоя палочка</span>
          <div className="wand-popup__art">
            <WandArt wand={{ id: wandId, color: wandColor }} size={196} />
          </div>
          <h2 id="wand-popup-title" className="display">{data.starterWand.name}</h2>
          <p className="wand-popup__desc">{data.starterWand.description}</p>
          <Button full onClick={() => setWandOpen(false)}>Закрыть</Button>
        </div>
      </Modal>

      {/* Карточка предмета коллекции: крупный арт, тип, редкость, цитата и статус */}
      <Modal
        open={detailItem !== null}
        onClose={() => setDetailItem(null)}
        labelledBy="collection-popup-title"
        className="collection-modal"
      >
        {detailItem && (
          <div
            className={cx('collection-popup', !detailItem.is_unlocked && 'is-locked')}
            style={vars({ '--loot-accent': detailItem.color ?? accent })}
          >
            <span className="eyebrow">
              {detailItem.is_unlocked ? 'Открытый предмет' : 'Пока не открыт'}
            </span>
            <div className="collection-popup__art">
              <ItemTile item={detailItem} size="xl" />
            </div>
            <h2 id="collection-popup-title" className="display">{detailItem.name}</h2>
            <div className="collection-popup__chips">
              <RarityChip rarity={detailItem.rarity} />
              <span className="pill">{ITEM_TYPE_LABELS[detailItem.type]}</span>
              {isEquippableType(detailItem.type) && (
                <span className="pill">{bonusLabel(detailItem.rarity)} к множителю</span>
              )}
              <span className={cx('pill', detailItem.is_unlocked && 'pill--accent')}>
                {detailItem.is_unlocked ? 'В коллекции' : 'Закрыт'}
              </span>
            </div>
            <p className="collection-popup__flavor">«{detailItem.flavor}»</p>
            <p className="card-note collection-popup__hint">
              {detailItem.type === 'grimoire'
                ? detailItem.is_unlocked
                  ? 'Открытую книгу можно применить в гардеробе — она останется в коллекции навсегда.'
                  : 'Гримуар можно открыть из сундука — он останется в коллекции навсегда, и его можно будет применить в гардеробе.'
                : detailItem.is_unlocked
                  ? 'Открытый предмет можно надеть в гардеробе — он останется в коллекции навсегда.'
                  : 'Открой предмет из сундука — он останется в коллекции навсегда.'}
            </p>
            <Button full onClick={() => setDetailItem(null)}>Закрыть</Button>
          </div>
        )}
      </Modal>

      {/* Карточка находки: только предмет, без персонажа */}
      <Modal open={Boolean(reveal)} onClose={() => setReveal(null)} labelledBy="reveal-title" className="reveal-modal">
        {reveal && (() => {
          const revealSlot = (SLOT_ORDER as string[]).includes(reveal.item.type) ? (reveal.item.type as EquipmentSlot) : null;
          const canEquip = reveal.is_upgrade && revealSlot !== null;
          const nextChest = data.unopened.find((entry) => entry.id !== reveal.chest.id) ?? null;
          const openAnotherBusy = openChest.isPending && nextChest !== null && openChest.variables?.chestRowId === nextChest.id;
          const look = { ...equipped };
          if (revealSlot) look[revealSlot] = reveal.item;
          const chestKey = reveal.chest.chestId;
          const chestArt = chestAssetPath(chestKey);
          const lootAccent = reveal.item.color ?? accent;
          return (
            <div
              key={revealNonce}
              className={`reveal-card reveal-reveal reveal-card--${reveal.item.rarity}`}
              style={vars({ '--loot-accent': lootAccent })}
            >
              <div
                className={cx('loot-scene', `loot-scene--${chestKey}`)}
                style={vars({ '--stage-glow': `${lootAccent}66` })}
              >
                <span className="loot-scene__glow" aria-hidden="true" />
                <span className="loot-scene__rays" aria-hidden="true" />
                <div className="loot-scene__chest" aria-hidden="true">
                  {chestArt ? (
                    <>
                      <img className="loot-chest__base" src={chestArt} alt="" />
                      <span className="loot-chest__core" />
                      <img className="loot-chest__lid" src={chestArt} alt="" />
                    </>
                  ) : (
                    <ChestArt chest={{ id: chestKey, accent: CHEST_ACCENTS[chestKey] ?? accent }} size={192} className="loot-chest__fallback" />
                  )}
                </div>
                <div className="loot-scene__sparks" aria-hidden="true">
                  {LOOT_SPARKS.map((spark, index) => (
                    <span
                      key={index}
                      style={vars({
                        '--spark-x': spark[0],
                        '--spark-y': spark[1],
                        '--spark-delay': spark[2],
                        '--spark-size': spark[3],
                      })}
                    />
                  ))}
                </div>
                <div className="loot-card">
                  <span className="eyebrow loot-card__eyebrow">{reveal.chest.name} открыт</span>
                  <div className="loot-card__art">
                    <ItemTile item={reveal.item} size="lg" />
                  </div>
                  <h2 id="reveal-title" className="display">{reveal.item.name}</h2>
                  <div className="reveal-card__chips">
                    <RarityChip rarity={reveal.rarity} />
                    <span className="pill">{ITEM_TYPE_LABELS[reveal.item.type]}</span>
                    <span className="pill">{bonusLabel(reveal.rarity)}</span>
                  </div>
                </div>
              </div>
              <div className="reveal-reveal__details">
                <p className="reveal-card__flavor">«{reveal.item.flavor}»</p>
                {reveal.is_duplicate ? (
                  <div className="pill pill--gold reveal-card__result">
                    <Sparkles size={14} /> Дубликат распылён в +{reveal.dust_gained} Магической пыли
                  </div>
                ) : (
                  <div className="pill pill--accent reveal-card__result">Новый предмет в вечной коллекции!</div>
                )}
                {canEquip && (
                  <div className="pill pill--gold reveal-card__result">
                    <Sparkles size={14} /> Лучше текущего — можно сразу использовать
                  </div>
                )}
                <div className="reveal-card__actions">
                  {nextChest && (
                    <Button
                      size="lg"
                      full
                      loading={openAnotherBusy}
                      disabled={openChest.isPending && !openAnotherBusy}
                      onClick={() => openChest.mutate({ chestRowId: nextChest.id })}
                    >
                      Открыть ещё один
                    </Button>
                  )}
                  {canEquip && (
                    <Button
                      size={nextChest ? 'md' : 'lg'}
                      full
                      variant="secondary"
                      loading={equipBusy === `${revealSlot}:${reveal.item.id}`}
                      onClick={() => {
                        equipItem.mutate({ slot: revealSlot, itemId: reveal.item.id });
                        setReveal(null);
                      }}
                    >
                      Использовать
                    </Button>
                  )}
                  {character && (
                    <ShareCardButton
                      full
                      variant="secondary"
                      label="Поделиться находкой"
                      data={{
                        kind: 'loot',
                        item: reveal.item,
                        chestName: reveal.chest.name,
                        isDuplicate: reveal.is_duplicate,
                        dustGained: reveal.dust_gained,
                        playerName: me.player.displayName,
                        academyName: me.config.academyName,
                        seasonName: me.config.seasonName,
                        character,
                        house,
                        equipped: look,
                        wandColor,
                      }}
                    />
                  )}
                  <Button
                    size={nextChest || canEquip ? 'md' : 'lg'}
                    full
                    variant={nextChest ? 'secondary' : 'primary'}
                    onClick={() => setReveal(null)}
                  >
                    Закрыть
                  </Button>
                </div>
                <p className="card-note">В копилке: {reveal.dust} Магической пыли</p>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}

function SceneBroom({ broom }: { broom: Item }) {
  const assetPath = broomAssetPath(broom.id);
  if (assetPath) {
    return <img className="scene-broom-art" src={assetPath} alt="" aria-hidden="true" loading="lazy" decoding="async" />;
  }
  const wood = broom.color ?? '#9A6A3E';
  const trim = broom.trim ?? '#D9C7A3';
  return (
    <svg viewBox="0 0 150 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <g transform="rotate(9 75 150)">
        <rect x="68" y="14" width="10" height="192" rx="5" fill={wood} />
        <rect x="70.5" y="18" width="3" height="184" rx="1.5" fill="#fff" opacity="0.22" />
        <rect x="65" y="6" width="16" height="14" rx="6" fill={wood} />
        <rect x="71" y="8" width="4" height="10" rx="2" fill={trim} opacity="0.65" />
        <rect x="61" y="196" width="24" height="18" rx="6" fill={trim} />
        <path d="M64 201 H82 M64 207 H82" stroke={wood} strokeWidth="1.8" opacity="0.5" strokeLinecap="round" />
        <path
          d="M67 212 C46 240 39 274 44 294 C57 281 67 273 75 268 C83 274 94 282 106 294 C111 272 102 240 83 212 Z"
          fill={trim}
        />
        <path
          d="M68 216 C59 244 55 270 58 287 M75 218 V287 M82 216 C91 244 95 270 92 287 M89 216 C97 239 101 260 99 278"
          fill="none"
          stroke={wood}
          strokeWidth="1.7"
          opacity="0.42"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

function SlotPickerRow({
  title,
  meta,
  active,
  busy,
  tile,
  onSelect,
}: {
  title: string;
  meta: string;
  active: boolean;
  busy: boolean;
  tile: React.ReactNode;
  onSelect: () => void;
}) {
  return (
    <div className="slot-picker-item">
      <button type="button" className={cx('slot-picker-row', active && 'is-active')} disabled={busy} onClick={onSelect}>
        <span className="slot-picker-row__tile">{tile}</span>
        <span className="slot-picker-row__body">
          <strong>{title}</strong>
          <span>{meta}</span>
        </span>
        <span className={cx('slot-picker-row__state', active && 'is-active')}>{active ? 'Используется' : 'Использовать'}</span>
      </button>
    </div>
  );
}
