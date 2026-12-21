import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ChevronDown, Gift, Info, Sparkles } from 'lucide-react';
import type { EquipmentSlot, Item, ItemType, OpenChestResponse, WardrobeItem } from '@shared/types';
import { ITEM_TYPE_LABELS, RARITY_META, SLOT_LABELS, SLOT_ORDER } from '@shared/constants';
import { api, errorMessage } from '../lib/api';
import { formatDateTime, formatPercent } from '../lib/format';
import { queryKeys, useInvalidate, useMe } from '../lib/queries';
import { haptic } from '../lib/telegram';
import { ChestArt, GameCrest, HouseCrest, ItemTile, WandArt } from '../components/Art';
import { CharacterVisual } from '../components/Character';
import { ShareCardButton } from '../components/ShareCard';
import { useToast } from '../components/Toast';
import { Button, Card, EmptyState, ErrorState, Modal, ProgressBar, RarityChip, ScreenLoader, SectionTitle, cx, vars } from '../components/Ui';

const FILTERS: { value: 'all' | ItemType; label: string }[] = [
  { value: 'all', label: 'Всё' },
  { value: 'mantle', label: 'Мантии' },
  { value: 'wand', label: 'Палочки' },
  { value: 'broom', label: 'Мётлы' },
  { value: 'pet', label: 'Питомцы' },
  { value: 'frame', label: 'Сияние' },
];

const DUST_NOTE = 'Дубликаты превращаются в пыль: обычный предмет — 5, редкий — 12, эпический — 30, легендарный — 80, мифический — 200. Пыль можно обменять на базовый сундук.';

export function WardrobePage() {
  const { data: me } = useMe();
  const toast = useToast();
  const invalidate = useInvalidate();
  const wardrobeQuery = useQuery({ queryKey: queryKeys.wardrobe, queryFn: api.getWardrobe });

  const [filter, setFilter] = useState<'all' | ItemType>('all');
  const [openingId, setOpeningId] = useState<number | null>(null);
  const [reveal, setReveal] = useState<OpenChestResponse | null>(null);
  const [equipBusy, setEquipBusy] = useState<string | null>(null);

  const openChest = useMutation({
    mutationFn: api.openChest,
    onMutate: (id: number) => {
      setOpeningId(id);
      haptic('medium');
    },
    onSuccess: async (response) => {
      haptic(response.item.rarity === 'mythic' || response.item.rarity === 'legendary' || response.item.rarity === 'epic' ? 'success' : 'medium');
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
    mutationFn: api.buyDustChest,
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
  const visibleItems = filter === 'all' ? inventory : inventory.filter((entry) => entry.item.type === filter);
  const character = me.character;

  const equippedItems: Partial<Record<EquipmentSlot, Item | null>> = {};
  for (const slot of SLOT_ORDER) {
    equippedItems[slot] = data.equipment[slot] ? (catalogById.get(data.equipment[slot]!) ?? null) : null;
  }
  const wandColor = data.equipment.wand ? catalogById.get(data.equipment.wand)?.color : data.starterWand.color;
  const dustChest = data.chests.find((chest) => chest.id === me.config.dustChestId) ?? null;
  const dustPrice = me.config.dustChestPrice;
  const dustMissing = Math.max(0, dustPrice - data.dust);

  const itemForSlot = (slot: EquipmentSlot): Item | null => (data.equipment[slot] ? (catalogById.get(data.equipment[slot]!) ?? null) : null);

  return (
    <div className="wardrobe-page" style={vars({ '--accent': accent, '--house': accent, '--house-soft': house?.colors.soft ?? '#f6d9a4' })}>
      <div className="page-head">
        <span className="eyebrow">
          <Sparkles size={14} /> Гардероб
        </span>
        <h1 className="display">Твой образ</h1>
        <p className="lead">Надевай находки прямо на ученика. Всё, что выпало из сундуков, остаётся навсегда.</p>
      </div>

      {/* Сцена с персонажем */}
      <div className="look-stage">
        <div className="char-stage" style={vars({ '--stage-glow': `${accent}66` })}>
          {house ? <GameCrest house={house} size={160} className="char-stage__crest" /> : <HouseCrest size={150} className="char-stage__crest" />}
          {character ? (
            <CharacterVisual
              character={character}
              house={house}
              equipped={equippedItems}
              wandColor={wandColor}
              size={252}
              className="char-stage__char"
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
            <span className="pill pill--gold">
              <Sparkles size={13} /> {data.dust}
            </span>
          </div>
        </div>

        <div className="look-bar">
          {SLOT_ORDER.map((slot) => {
            const item = itemForSlot(slot);
            const isStarterWand = slot === 'wand' && !item;
            return (
              <div key={slot} className={cx('look-chip', !item && !isStarterWand && 'is-empty')}>
                <span className="look-chip__label">{SLOT_LABELS[slot]}</span>
                {item ? (
                  <ItemTile item={item} size="sm" />
                ) : isStarterWand ? (
                  <WandArt wand={{ id: data.starterWand.id, color: data.starterWand.color }} size={30} />
                ) : (
                  <span className="look-chip__dot" aria-hidden="true" />
                )}
                <span className="look-chip__name">{item?.name ?? (isStarterWand ? 'Стартовая' : 'Пусто')}</span>
              </div>
            );
          })}
        </div>
      </div>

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
      {dustChest && (
        <div className="dust-shop" style={vars({ '--chest': dustChest.accent })}>
          <ChestArt chest={dustChest} size={68} />
          <div className="dust-shop__body">
            <div className="dust-shop__head">
              <div className="dust-shop__title">
                <strong>Обмен пыли</strong>
                <span>Дубликаты из сундуков превращаются в пыль</span>
              </div>
              <span className="pill pill--gold">
                <Sparkles size={13} /> {data.dust} / {dustPrice}
              </span>
            </div>
            <ProgressBar
              value={Math.min(data.dust, dustPrice)}
              max={dustPrice}
              color={dustChest.accent}
              label="Накоплено пыли для обмена на сундук"
            />
            <Button
              size="md"
              full
              loading={buyDustChest.isPending}
              disabled={dustMissing > 0}
              onClick={() => buyDustChest.mutate()}
            >
              {dustMissing > 0 ? `Нужно ещё ${dustMissing} пыли` : `Обменять на «${dustChest.name}»`}
            </Button>
          </div>
        </div>
      )}

      {data.unopened.length === 0 ? (
        <EmptyState
          icon={<Gift size={24} />}
          title="Пока нет закрытых сундуков"
          text="Сундуки приходят за серию дней (3, 7, 14 и 28), за большой практикум недели и за особые события."
          action={
            <Link to="/" className="btn btn--secondary btn--md btn--full">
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

      {/* Коллекция */}
      <SectionTitle title="Коллекция" hint={`${inventory.length} ${inventory.length === 1 ? 'предмет' : inventory.length < 5 ? 'предмета' : 'предметов'} в гардеробе`} />
      <div className="filters" role="tablist" aria-label="Фильтр коллекции">
        {FILTERS.map((option) => (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={filter === option.value}
            className={cx('filter-chip', filter === option.value && 'is-active')}
            onClick={() => {
              haptic('select');
              setFilter(option.value);
            }}
          >
            {option.label}
          </button>
        ))}
      </div>

      {visibleItems.length === 0 ? (
        <EmptyState title="Здесь пока пусто" text="Открывай сундуки — и коллекция начнёт пополняться." />
      ) : (
        <div className="wardrobe-list">
          {visibleItems.map((entry) => (
            <WardrobeCard
              key={entry.item.id}
              entry={entry}
              busy={equipBusy === `${entry.item.type}:${entry.item.id}`}
              disabled={equipItem.isPending}
              onEquip={() => equipItem.mutate({ slot: entry.item.type, itemId: entry.item.id })}
              onUnequip={() => equipItem.mutate({ slot: entry.item.type, itemId: null })}
            />
          ))}
        </div>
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
      <SectionTitle title="Шансы сундуков" hint="Честно и без тайных процентов" />
      <div className="odds-list">
        {data.chests.map((chest) => {
          const totalWeight = chest.entries.reduce((sum, entry) => sum + entry.weight, 0);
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
                <div className="odds-card__sources">
                  {chest.sources.map((source) => (
                    <span key={source} className="pill">
                      {source}
                    </span>
                  ))}
                </div>
                <ul className="odds-rows">
                  {chest.entries.map((entry) => {
                    const item = catalogById.get(entry.itemId);
                    if (!item) return null;
                    return (
                      <li key={entry.itemId} className="odds-row">
                        <ItemTile item={item} size="sm" />
                        <div className="odds-row__info">
                          <strong>{item.name}</strong>
                          <span>{ITEM_TYPE_LABELS[item.type]}</span>
                        </div>
                        <RarityChip rarity={item.rarity} />
                        <b className="odds-row__percent">{formatPercent((entry.weight / totalWeight) * 100)}</b>
                      </li>
                    );
                  })}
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

function WardrobeCard({
  entry,
  busy,
  disabled,
  onEquip,
  onUnequip,
}: {
  entry: WardrobeItem;
  busy: boolean;
  disabled: boolean;
  onEquip: () => void;
  onUnequip: () => void;
}) {
  const { item, quantity, equipped } = entry;
  const canUnequip = item.type !== 'mantle' && item.type !== 'broom';
  return (
    <div className={cx('wardrobe-card', equipped && 'is-equipped', `wardrobe-card--${item.rarity}`)}>
      <ItemTile item={item} size="md" />
      <div className="wardrobe-card__body">
        <div className="wardrobe-card__head">
          <strong>{item.name}</strong>
          {quantity > 1 && <span className="wardrobe-card__qty">×{quantity}</span>}
        </div>
        <div className="wardrobe-card__chips">
          <RarityChip rarity={item.rarity} />
          <span className="pill">{SLOT_LABELS[item.type]}</span>
        </div>
        <p className="wardrobe-card__desc">{item.description}</p>
      </div>
      <div className="wardrobe-card__action">
        {equipped ? (
          canUnequip ? (
            <Button variant="secondary" size="sm" loading={busy} disabled={disabled && !busy} onClick={onUnequip}>
              Снять
            </Button>
          ) : (
            <span className="wardrobe-card__equipped">Надето</span>
          )
        ) : (
          <Button size="sm" loading={busy} disabled={disabled && !busy} onClick={onEquip}>
            Надеть
          </Button>
        )}
      </div>
    </div>
  );
}
