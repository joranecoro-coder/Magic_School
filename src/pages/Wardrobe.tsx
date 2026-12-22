import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ChevronDown, Gift, Info, Sparkles, Star, Trash2 } from 'lucide-react';
import type { BuyChestResponse, EquipmentSlot, Item, OpenChestResponse, PaymentStatusResponse, WardrobeItem } from '@shared/types';
import { ITEM_TYPE_LABELS, RARITY_META, SLOT_LABELS, SLOT_ORDER, isProtectedStarterItem } from '@shared/constants';
import { api, errorMessage } from '../lib/api';
import { formatDateTime, formatPercent, formatPoints } from '../lib/format';
import { queryKeys, useInvalidate, useMe } from '../lib/queries';
import { haptic, isTelegramEnvironment, openInvoice } from '../lib/telegram';
import { ChestArt, GameCrest, HouseCrest, ItemTile, WandArt } from '../components/Art';
import { CharacterVisual } from '../components/Character';
import { ShareCardButton } from '../components/ShareCard';
import { useToast } from '../components/Toast';
import { Button, Card, EmptyState, ErrorState, Modal, ProgressBar, RarityChip, ScreenLoader, SectionTitle, cx, vars } from '../components/Ui';

const DUST_NOTE = 'Дубликаты и стёртые в пыль вещи превращаются в пыль: обычный — 5, редкий (синий) — 12, эпический (фиолетовый) — 30, мифический (золотой) — 200. Пыль можно обменять на сундуки в разделе «Сундуки».';
const LEFT_SLOTS: EquipmentSlot[] = ['hat', 'mantle', 'wand'];
const RIGHT_SLOTS: EquipmentSlot[] = ['broom', 'pet'];

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/** После оплаты счёта вебхук Telegram может прийти с небольшой задержкой — ждём подтверждения. */
async function waitForPaidPayment(paymentId: number): Promise<PaymentStatusResponse | null> {
  for (let attempt = 0; attempt < 8; attempt += 1) {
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

  const [section, setSection] = useState<'look' | 'chests'>('look');
  const [pickerSlot, setPickerSlot] = useState<EquipmentSlot | null>(null);
  const [openingId, setOpeningId] = useState<number | null>(null);
  const [reveal, setReveal] = useState<OpenChestResponse | null>(null);
  const [equipBusy, setEquipBusy] = useState<string | null>(null);
  const [destroyTarget, setDestroyTarget] = useState<WardrobeItem | null>(null);

  const openChest = useMutation({
    mutationFn: api.openChest,
    onMutate: (id: number) => {
      setOpeningId(id);
      haptic('medium');
    },
    onSuccess: async (response) => {
      haptic(response.item.rarity === 'mythic' || response.item.rarity === 'epic' ? 'success' : 'medium');
      setReveal(response);
      await invalidate(queryKeys.wardrobe, queryKeys.me, queryKeys.home);
    },
    onError: async (error) => {
      haptic('error');
      toast.show(errorMessage(error), 'error');
      await invalidate(queryKeys.wardrobe, queryKeys.me);
    },
    onSettled: () => setOpeningId(null),
  });

  const buyDustChest = useMutation({
    mutationFn: (chestId: string) => api.buyDustChest(chestId),
    onSuccess: async (response) => {
      haptic('success');
      toast.show(`«${response.chest.chest.name}» ждёт в закрытых сундуках`, 'success');
      await invalidate(queryKeys.wardrobe, queryKeys.me, queryKeys.home);
    },
    onError: async (error) => {
      haptic('error');
      toast.show(errorMessage(error), 'error');
      await invalidate(queryKeys.wardrobe, queryKeys.me);
    },
  });

  const buyStarsChest = useMutation({
    mutationFn: async (chestId: string) => {
      const response: BuyChestResponse = await api.buyStarsChest(chestId);
      if (response.mode === 'demo') return { chestName: response.chestName, paid: true };
      if (!response.invoiceUrl) throw new Error('Не удалось получить ссылку на оплату');
      const invoiceUrl = response.invoiceUrl;
      const paid = await new Promise<boolean>((resolve, reject) => {
        const opened = openInvoice(invoiceUrl, (status) => {
          if (status === 'paid' || status === 'pending') {
            waitForPaidPayment(response.paymentId)
              .then((payment) => resolve(Boolean(payment)))
              .catch((error: unknown) => reject(error));
          } else if (status === 'cancelled') {
            reject(new Error('Оплата отменена'));
          } else {
            reject(new Error('Оплата не завершена. Попробуй ещё раз.'));
          }
        });
        if (!opened) reject(new Error('Открой приложение в Telegram, чтобы оплатить звёздами'));
      });
      return { chestName: response.chestName, paid };
    },
    onSuccess: async (result) => {
      haptic(result.paid ? 'success' : 'light');
      toast.show(
        result.paid
          ? `«${result.chestName}» ждёт в закрытых сундуках`
          : 'Платёж обрабатывается — сундук появится после подтверждения',
        result.paid ? 'success' : 'info',
      );
      await invalidate(queryKeys.wardrobe, queryKeys.me, queryKeys.home);
    },
    onError: async (error) => {
      haptic('error');
      toast.show(errorMessage(error), 'error');
      await invalidate(queryKeys.wardrobe, queryKeys.me, queryKeys.home);
    },
  });

  const destroyItem = useMutation({
    mutationFn: (itemId: string) => api.destroyItem(itemId),
    onSuccess: async (response) => {
      haptic('success');
      toast.show(`«${response.item.name}» стёрт в пыль: +${response.dustGained} пыли`, 'success');
      setDestroyTarget(null);
      await invalidate(queryKeys.wardrobe, queryKeys.me, queryKeys.home);
    },
    onError: async (error) => {
      haptic('error');
      toast.show(errorMessage(error), 'error');
      setDestroyTarget(null);
      await invalidate(queryKeys.wardrobe, queryKeys.me);
    },
  });

  const equipItem = useMutation({
    mutationFn: (payload: { slot: EquipmentSlot; itemId: string | null }) => api.equip(payload.slot, payload.itemId),
    onMutate: (payload) => setEquipBusy(`${payload.slot}:${payload.itemId ?? 'none'}`),
    onSuccess: async () => {
      haptic('success');
      await invalidate(queryKeys.wardrobe, queryKeys.me);
    },
    onError: (error) => {
      haptic('error');
      toast.show(errorMessage(error), 'error');
    },
    onSettled: () => setEquipBusy(null),
  });

  const catalogById = useMemo(() => new Map((wardrobeQuery.data?.catalog ?? []).map((item) => [item.id, item])), [wardrobeQuery.data?.catalog]);

  if (wardrobeQuery.isPending) return <ScreenLoader label="Распахиваем шкаф…" />;
  if (wardrobeQuery.error || !wardrobeQuery.data) {
    return <ErrorState message={wardrobeQuery.error ? errorMessage(wardrobeQuery.error) : 'Не удалось загрузить гардероб'} onRetry={() => void wardrobeQuery.refetch()} />;
  }
  if (!me) return null;

  const data = wardrobeQuery.data;
  const house = me.house;
  const accent = house?.colors.primary ?? '#e8b86a';
  const inventory = data.inventory;
  const character = me.character;

  const equippedItems: Partial<Record<EquipmentSlot, Item | null>> = {};
  for (const slot of SLOT_ORDER) {
    equippedItems[slot] = data.equipment[slot] ? (catalogById.get(data.equipment[slot]!) ?? null) : null;
  }
  const itemForSlot = (slot: EquipmentSlot): Item | null => (data.equipment[slot] ? (catalogById.get(data.equipment[slot]!) ?? null) : null);
  const equippedWandId = data.equipment.wand ?? data.starterWand.id;
  const wandColor = data.equipment.wand ? catalogById.get(data.equipment.wand)?.color : data.starterWand.color;
  const dustOffers = me.config.dustChests
    .map((offer) => ({ offer, chest: data.chests.find((chest) => chest.id === offer.chestId) ?? null }))
    .filter((entry): entry is { offer: (typeof me.config.dustChests)[number]; chest: (typeof data.chests)[number] } => entry.chest !== null);
  const starsOffers = me.config.starsChests
    .map((offer) => ({ offer, chest: data.chests.find((chest) => chest.id === offer.chestId) ?? null }))
    .filter((entry): entry is { offer: (typeof me.config.starsChests)[number]; chest: (typeof data.chests)[number] } => entry.chest !== null);

  const pickerItems = pickerSlot ? inventory.filter((entry) => entry.item.type === pickerSlot) : [];
  const pickerEquippedId = pickerSlot ? data.equipment[pickerSlot] : null;
  const pickerCanRemove = pickerSlot !== null && pickerSlot !== 'mantle' && pickerSlot !== 'broom';

  const openPicker = (slot: EquipmentSlot) => {
    haptic('select');
    setPickerSlot(slot);
  };

  const renderSlot = (slot: EquipmentSlot) => {
    const item = itemForSlot(slot);
    const isStarterWand = slot === 'wand' && !item;
    const itemName = item?.name ?? (isStarterWand ? data.starterWand.name : null);
    return (
      <button
        key={slot}
        type="button"
        className={cx('wardrobe-slot', itemName && 'has-item', pickerSlot === slot && 'is-open')}
        onClick={() => openPicker(slot)}
        aria-label={`${SLOT_LABELS[slot]}: ${itemName ?? 'не надето'}. Открыть выбор`}
      >
        <span className="wardrobe-slot__icon">
          {item ? (
            <ItemTile item={item} size="sm" />
          ) : isStarterWand ? (
            <WandArt wand={{ id: data.starterWand.id, color: data.starterWand.color }} size={36} />
          ) : (
            <span className="wardrobe-slot__plus" aria-hidden="true">+</span>
          )}
        </span>
        <span className="wardrobe-slot__label">{SLOT_LABELS[slot]}</span>
        <span className="wardrobe-slot__name">{itemName ?? 'нет'}</span>
      </button>
    );
  };

  return (
    <div
      className={cx('wardrobe-page', section === 'look' && 'wardrobe-page--fit')}
      style={vars({ '--accent': accent, '--house': accent, '--house-soft': house?.colors.soft ?? '#f6d9a4' })}
    >
      <div className="page-head wardrobe-head">
        <span className="eyebrow">
          <Sparkles size={14} /> Гардероб
        </span>
        <h1 className="display">{section === 'chests' ? 'Сундуки' : 'Твой образ'}</h1>
        <p className="lead">
          {section === 'chests'
            ? 'Открывай закрытые сундуки, покупай новые за пыль или Telegram Stars и смотри шансы.'
            : 'Нажми на слот слева или справа, чтобы выбрать вещь из коллекции.'}
        </p>
      </div>

      <div className="wardrobe-tabs" role="tablist" aria-label="Разделы гардероба">
        <button
          type="button"
          role="tab"
          aria-selected={section === 'look'}
          className={cx('wardrobe-tab', section === 'look' && 'is-active')}
          onClick={() => {
            haptic('select');
            setSection('look');
          }}
        >
          <Sparkles size={15} /> Образ
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={section === 'chests'}
          className={cx('wardrobe-tab', section === 'chests' && 'is-active')}
          onClick={() => {
            haptic('select');
            setSection('chests');
          }}
        >
          <Gift size={15} /> Сундуки
          {data.unopened.length > 0 && <span className="wardrobe-tab__badge">{data.unopened.length}</span>}
        </button>
      </div>

      {section === 'look' && (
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
                  equipped={equippedItems}
                  wandColor={wandColor}
                  wandId={equippedWandId}
                  showWand
                  size={360}
                  className="char-stage__char wardrobe-stage__char"
                  ariaLabel={`${character.name} в полном образе`}
                />
              ) : house ? (
                <GameCrest house={house} size={150} className="char-stage__char" />
              ) : (
                <HouseCrest size={150} className="char-stage__char" />
              )}
              <div className="char-stage__caption">
                <span className="char-stage__name">
                  <strong>{character?.name ?? me.player.displayName}</strong>
                  <span>{house ? `Дом ${house.name}` : 'Академия'}</span>
                </span>
                <span className="pill pill--gold wardrobe-coef" title="Суммарный коэффициент надетых вещей">
                  <Sparkles size={13} /> ×{formatPoints(data.coefficient)}
                </span>
              </div>
            </div>

            <div className="wardrobe-slots wardrobe-slots--right" aria-label="Слоты справа">
              {RIGHT_SLOTS.map(renderSlot)}
            </div>
          </div>
          <p className="wardrobe-look__hint">
            Факультету идут базовые очки, тебе — с коэффициентом образа. Бонусы надетых вещей складываются.
          </p>
        </div>
      )}

      {section === 'chests' && (
        <>
          {/* Сундуки */}
          <SectionTitle
            title="Закрытые сундуки"
            hint={data.unopened.length > 0 ? 'Нажми «Открыть» — выпадет случайная находка' : undefined}
            action={
              <span className="pill pill--gold">
                <Sparkles size={13} /> {data.dust} пыли
              </span>
            }
          />
          {data.unopened.length === 0 ? (
            <EmptyState
              icon={<Gift size={24} />}
              title="Пока нет закрытых сундуков"
              text="Сундуки приходят за серию дней (3, 7, 14 и 28), за большой практикум недели, за приглашение друга, а ещё их можно купить за пыль или Telegram Stars."
              action={
                <Link to="/practice" className="btn btn--secondary btn--md btn--full">
                  <span>К практике дня</span>
                </Link>
              }
            />
          ) : (
            <div className="chest-list">
              {data.unopened.map((entry) => {
                const busy = openingId === entry.id;
                return (
                  <div key={entry.id} className="chest-row" style={vars({ '--chest': entry.chest.accent })}>
                    <ChestArt chest={entry.chest} size={78} />
                    <div className="chest-row__info">
                      <strong>{entry.chest.name}</strong>
                      <span>{entry.sourceLabel}</span>
                      <span className="chest-row__sub">{entry.chest.subtitle}</span>
                    </div>
                    <Button size="sm" loading={busy} disabled={openingId !== null && !busy} onClick={() => openChest.mutate(entry.id)}>
                      Открыть
                    </Button>
                  </div>
                );
              })}
            </div>
          )}

          {dustOffers.length > 0 && (
            <>
              <SectionTitle
                title="Обмен пыли"
                hint="Пыль дают дубликаты из сундуков и вещи, стёртые в пыль"
                action={
                  <span className="pill pill--gold">
                    <Sparkles size={13} /> {data.dust} пыли
                  </span>
                }
              />
              <div className="dust-shop-list">
                {dustOffers.map(({ offer, chest }) => {
                  const missing = Math.max(0, offer.price - data.dust);
                  const busy = buyDustChest.isPending && buyDustChest.variables === chest.id;
                  const usage = data.dustChestUsage[chest.id];
                  const weeklyLimit = usage?.weeklyLimit ?? offer.weeklyLimit ?? null;
                  const limitReached = weeklyLimit !== null && (usage?.used ?? 0) >= weeklyLimit;
                  return (
                    <div key={chest.id} className="dust-shop" style={vars({ '--chest': chest.accent })}>
                      <ChestArt chest={chest} size={68} />
                      <div className="dust-shop__body">
                        <div className="dust-shop__head">
                          <div className="dust-shop__title">
                            <strong>{chest.name}</strong>
                            <span>{chest.subtitle}</span>
                            {weeklyLimit !== null && (
                              <span className={cx('dust-shop__limit', limitReached && 'is-exhausted')}>
                                {limitReached
                                  ? `Лимит на неделю исчерпан${usage?.resetAt ? ` · обновится ${formatDateTime(usage.resetAt)}` : ''}`
                                  : `В неделю: ${usage?.used ?? 0} / ${weeklyLimit}`}
                              </span>
                            )}
                          </div>
                          <span className="pill pill--gold">
                            <Sparkles size={13} /> {data.dust} / {offer.price}
                          </span>
                        </div>
                        <ProgressBar
                          value={Math.min(data.dust, offer.price)}
                          max={offer.price}
                          color={chest.accent}
                          label={`Накоплено пыли для обмена на «${chest.name}»`}
                        />
                        <Button
                          size="md"
                          full
                          loading={busy}
                          disabled={missing > 0 || limitReached || (buyDustChest.isPending && !busy)}
                          onClick={() => buyDustChest.mutate(chest.id)}
                        >
                          {limitReached
                            ? 'Лимит на неделю исчерпан'
                            : missing > 0
                              ? `Нужно ещё ${missing} пыли`
                              : `Обменять за ${offer.price} пыли`}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="card-note">
                Ненужную вещь можно стереть в пыль: открой слот в разделе «Образ» и нажми на значок корзины рядом с вещью.
              </p>
            </>
          )}

          {starsOffers.length > 0 && (
            <>
              <SectionTitle
                title="Купить за Telegram Stars"
                hint="Оплата проходит через Telegram; сундук появится в закрытых сундуках"
                action={
                  <span className="pill pill--gold">
                    <Star size={13} /> Telegram Stars
                  </span>
                }
              />
              <div className="dust-shop-list">
                {starsOffers.map(({ offer, chest }) => {
                  const busy = buyStarsChest.isPending && buyStarsChest.variables === chest.id;
                  return (
                    <div key={chest.id} className="dust-shop dust-shop--stars" style={vars({ '--chest': chest.accent })}>
                      <ChestArt chest={chest} size={68} />
                      <div className="dust-shop__body">
                        <div className="dust-shop__head">
                          <div className="dust-shop__title">
                            <strong>{chest.name}</strong>
                            <span>{chest.subtitle}</span>
                          </div>
                          <span className="pill pill--gold">
                            <Star size={13} /> {offer.price} ⭐
                          </span>
                        </div>
                        <div className="odds-rarity-list odds-rarity-list--compact" aria-label={`Шансы редкостей в «${chest.name}»`}>
                          {chest.rarityOdds.map((row) => (
                            <span
                              key={row.rarity}
                              className="odds-rarity"
                              style={vars({ '--rarity': RARITY_META[row.rarity].color })}
                            >
                              <span>{RARITY_META[row.rarity].label}</span>
                              <b>{formatPercent(row.percent)}</b>
                            </span>
                          ))}
                        </div>
                        <Button
                          size="md"
                          full
                          loading={busy}
                          icon={<Star size={16} />}
                          disabled={buyStarsChest.isPending && !busy}
                          onClick={() => buyStarsChest.mutate(chest.id)}
                        >
                          {`Купить за ${offer.price} ⭐`}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
              {!isTelegramEnvironment() && (
                <p className="card-note">В демо-режиме вне Telegram покупка подтверждается сразу — это удобно для проверки интерфейса.</p>
              )}
            </>
          )}

          {/* История открытий */}
          {data.recentOpened.length > 0 && (
            <>
              <SectionTitle title="Последние находки" />
              <Card className="history-list">
                {data.recentOpened.map((record) => (
                  <div key={record.id} className="history-row">
                    <span className={`history-row__dot history-row__dot--${record.rarity}`} aria-hidden="true" />
                    <div className="history-row__info">
                      <strong>{record.itemName}</strong>
                      <span>
                        {record.chestName} · {formatDateTime(record.openedAt)}
                      </span>
                    </div>
                    <RarityChip rarity={record.rarity} />
                  </div>
                ))}
              </Card>
            </>
          )}

          {/* Шансы сундуков */}
          <SectionTitle title="Шансы сундуков" hint="Вероятности редкостей и каждого предмета — без скрытых весов" />
          <div className="odds-list">
            {data.chests.map((chest) => {
              const pityItem = chest.pity ? catalogById.get(chest.pity.itemId) : null;
              return (
                <details key={chest.id} className="odds-card" style={vars({ '--chest': chest.accent })}>
                  <summary>
                    <ChestArt chest={chest} size={46} />
                    <span className="odds-card__summary">
                      <strong>{chest.name}</strong>
                      <span>{chest.subtitle}</span>
                    </span>
                    <ChevronDown size={18} className="odds-card__chevron" />
                  </summary>
                  <div className="odds-card__body">
                    <p className="card-text">{chest.description}</p>
                    <div className="odds-rarity-list" aria-label={`Шансы редкостей в «${chest.name}»`}>
                      {chest.rarityOdds.map((row) => (
                        <span
                          key={row.rarity}
                          className="odds-rarity"
                          style={vars({ '--rarity': RARITY_META[row.rarity].color })}
                        >
                          <span>{RARITY_META[row.rarity].label}</span>
                          <b>{formatPercent(row.percent)}</b>
                        </span>
                      ))}
                    </div>
                    <div className="odds-card__sources">
                      {chest.sources.map((source) => (
                        <span key={source} className="pill">
                          {source}
                        </span>
                      ))}
                    </div>
                    <div className="odds-rows-head">
                      <span>Предмет</span>
                      <span>Шанс</span>
                    </div>
                    <ul className="odds-rows">
                      {chest.entries
                        .flatMap((entry) => {
                          const item = catalogById.get(entry.itemId);
                          return item ? [{ entry, item }] : [];
                        })
                        .sort(
                          (a, b) =>
                            RARITY_META[a.item.rarity].order - RARITY_META[b.item.rarity].order ||
                            a.item.name.localeCompare(b.item.name, 'ru'),
                        )
                        .map(({ entry, item }) => (
                          <li key={entry.itemId} className="odds-row">
                            <ItemTile item={item} size="sm" />
                            <div className="odds-row__info">
                              <strong>{item.name}</strong>
                              <span>{ITEM_TYPE_LABELS[item.type]}</span>
                            </div>
                            <RarityChip rarity={item.rarity} />
                            <b className="odds-row__percent">{formatPercent(entry.percent)}</b>
                          </li>
                        ))}
                    </ul>
                    <p className="odds-card__pity">
                      <Info size={15} />
                      {chest.pity && pityItem
                        ? `Гарантия: «${pityItem.name}» выпадет не позже ${chest.pity.every}-го открытия этого сундука, если не выпал раньше. После выпадения счётчик начинается заново.`
                        : 'У этого сундука нет гарантии: каждый бросок независим, шансы не меняются от открытия к открытию.'}
                    </p>
                    <p className="card-note">{DUST_NOTE}</p>
                  </div>
                </details>
              );
            })}
          </div>
        </>
      )}

      {/* Выбор вещи из слота */}
      <Modal open={pickerSlot !== null} onClose={() => setPickerSlot(null)} labelledBy="slot-picker-title" className="slot-modal">
        {pickerSlot && (
          <>
            <div className="slot-modal__head">
              <span className="eyebrow">Коллекция · {SLOT_LABELS[pickerSlot]}</span>
              <h2 id="slot-picker-title" className="display">
                {SLOT_LABELS[pickerSlot]}
              </h2>
              <p className="card-note">
                {pickerItems.length > 0
                  ? 'Выбери вещь — она сразу появится на ученике.'
                  : 'В этой категории пока нет доступных вещей.'}
              </p>
            </div>

            <div className="slot-picker">
              {pickerSlot === 'wand' && (
                <SlotPickerRow
                  title={`Стартовая · ${data.starterWand.name}`}
                  meta="Обычная · ×1.0"
                  active={!pickerEquippedId}
                  busy={equipItem.isPending}
                  tile={<WandArt wand={{ id: data.starterWand.id, color: data.starterWand.color }} size={44} />}
                  onSelect={() => {
                    equipItem.mutate({ slot: 'wand', itemId: null });
                    setPickerSlot(null);
                  }}
                />
              )}
              {pickerItems.map((entry) => {
                const item = entry.item;
                const active = pickerEquippedId === item.id;
                const coefficient = RARITY_META[item.rarity].coefficient;
                const dust = RARITY_META[item.rarity].dust;
                const destroyBlocked = active && entry.quantity <= 1;
                return (
                  <SlotPickerRow
                    key={item.id}
                    title={item.name}
                    meta={`${RARITY_META[item.rarity].label} · ×${coefficient.toFixed(1)}${entry.quantity > 1 ? ` · ${entry.quantity} шт.` : ''}`}
                    active={active}
                    busy={equipBusy === `${item.type}:${item.id}`}
                    tile={<ItemTile item={item} size="md" />}
                    onSelect={() => {
                      equipItem.mutate({ slot: item.type, itemId: item.id });
                      setPickerSlot(null);
                    }}
                    destroy={
                      isProtectedStarterItem(item)
                        ? undefined
                        : {
                            label: `Стереть «${item.name}» в пыль и получить ${dust} пыли`,
                            blocked: destroyBlocked,
                            blockedReason: destroyBlocked ? 'Сначала снимите предмет — надетую вещь нельзя стереть' : undefined,
                            onDestroy: () => {
                              haptic('select');
                              setDestroyTarget(entry);
                            },
                          }
                    }
                  />
                );
              })}
            </div>

            {pickerCanRemove && pickerEquippedId && (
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

      {/* Подтверждение стирания вещи */}
      <Modal
        open={destroyTarget !== null}
        onClose={() => {
          if (!destroyItem.isPending) setDestroyTarget(null);
        }}
        labelledBy="destroy-title"
        className="destroy-modal"
      >
        {destroyTarget && (() => {
          const item = destroyTarget.item;
          const dust = RARITY_META[item.rarity].dust;
          const remaining = destroyTarget.quantity - 1;
          return (
            <div className="destroy-confirm">
              <span className="eyebrow">Подтверждение</span>
              <h2 id="destroy-title" className="display">
                Стереть в пыль?
              </h2>
              <div className="destroy-confirm__item">
                <ItemTile item={item} size="md" />
                <div className="destroy-confirm__info">
                  <strong>{item.name}</strong>
                  <span>
                    <RarityChip rarity={item.rarity} /> · {ITEM_TYPE_LABELS[item.type]}
                    {destroyTarget.quantity > 1 ? ` · ${destroyTarget.quantity} шт.` : ''}
                  </span>
                </div>
              </div>
              <p className="card-text">
                «{item.name}» исчезнет из гардероба навсегда. Взамен ты получишь{' '}
                <b className="destroy-confirm__dust">+{dust} пыли</b>
                {remaining > 0 ? `, а в коллекции останется ещё ${remaining} шт.` : '.'}
              </p>
              <div className="destroy-confirm__actions">
                <Button variant="secondary" full disabled={destroyItem.isPending} onClick={() => setDestroyTarget(null)}>
                  Оставить
                </Button>
                <Button
                  variant="danger"
                  full
                  loading={destroyItem.isPending}
                  icon={<Trash2 size={16} />}
                  onClick={() => destroyItem.mutate(item.id)}
                >
                  Стереть в пыль
                </Button>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Модалка с находкой */}
      <Modal open={Boolean(reveal)} onClose={() => setReveal(null)} labelledBy="reveal-title" className="reveal-modal">
        {reveal && (() => {
          const look = { ...equippedItems };
          look[reveal.item.type] = reveal.item;
          return (
            <div className={`reveal-card reveal-card--${reveal.item.rarity}`}>
              <span className="eyebrow">{reveal.chest.name} открыт</span>
              <div className="reveal-stage" style={vars({ '--stage-glow': `${reveal.item.color ?? accent}66` })}>
                {character && (
                  <CharacterVisual
                    character={character}
                    house={house}
                    equipped={look}
                    wandColor={reveal.item.type === 'wand' ? reveal.item.color : wandColor}
                    wandId={reveal.item.type === 'wand' ? reveal.item.id : equippedWandId}
                    showWand
                    size={206}
                    className="char-stage__char"
                    ariaLabel={`${character.name} с находкой ${reveal.item.name}`}
                  />
                )}
                <div className="reveal-stage__tile">
                  <ItemTile item={reveal.item} size="lg" className="reveal-card__pulse" />
                </div>
              </div>
              <h2 id="reveal-title" className="display">
                {reveal.item.name}
              </h2>
              <div className="reveal-card__chips">
                <RarityChip rarity={reveal.item.rarity} />
                <span className="pill">{ITEM_TYPE_LABELS[reveal.item.type]}</span>
              </div>
              <p className="reveal-card__desc">{reveal.item.description}</p>
              <p className="reveal-card__flavor">«{reveal.item.flavor}»</p>
              {reveal.isDuplicate ? (
                <div className="pill pill--gold reveal-card__result">
                  <Sparkles size={14} /> Дубликат превращён в +{reveal.dustGained} пыли
                </div>
              ) : (
                <div className="pill pill--accent reveal-card__result">Новая находка в коллекции!</div>
              )}
              <div className="reveal-card__actions">
                {character && (
                  <ShareCardButton
                    full
                    variant="secondary"
                    label="Поделиться находкой"
                    data={{
                      kind: 'loot',
                      item: reveal.item,
                      chestName: reveal.chest.name,
                      isDuplicate: reveal.isDuplicate,
                      dustGained: reveal.dustGained,
                      playerName: me.player.displayName,
                      academyName: me.config.academyName,
                      seasonName: me.config.seasonName,
                      character,
                      house,
                      equipped: look,
                      wandColor: reveal.item.type === 'wand' ? reveal.item.color : wandColor,
                    }}
                  />
                )}
                <Button size="lg" full onClick={() => setReveal(null)}>
                  Забрать
                </Button>
              </div>
              <p className="card-note">В копилке: {reveal.dust} пыли</p>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}

function SlotPickerRow({
  title,
  meta,
  active,
  busy,
  tile,
  onSelect,
  destroy,
}: {
  title: string;
  meta: string;
  active: boolean;
  busy: boolean;
  tile: React.ReactNode;
  onSelect: () => void;
  destroy?: {
    label: string;
    blocked: boolean;
    blockedReason?: string;
    onDestroy: () => void;
  };
}) {
  return (
    <div className="slot-picker-item">
      <button
        type="button"
        className={cx('slot-picker-row', active && 'is-active')}
        disabled={busy}
        onClick={onSelect}
      >
        <span className="slot-picker-row__tile">{tile}</span>
        <span className="slot-picker-row__body">
          <strong>{title}</strong>
          <span>{meta}</span>
        </span>
        <span className={cx('slot-picker-row__state', active && 'is-active')}>{active ? 'Надето' : 'Надеть'}</span>
      </button>
      {destroy && (
        <button
          type="button"
          className="slot-picker-row__destroy"
          aria-label={destroy.label}
          title={destroy.blockedReason ?? destroy.label}
          disabled={destroy.blocked || busy}
          onClick={destroy.onDestroy}
        >
          <Trash2 size={17} />
        </button>
      )}
    </div>
  );
}
