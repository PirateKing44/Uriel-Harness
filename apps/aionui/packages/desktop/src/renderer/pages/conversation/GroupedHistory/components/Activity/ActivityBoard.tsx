import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import useSWR from 'swr';
import { Button, Select, Spin } from '@arco-design/web-react';
import { FolderClose, More, Pin } from '@icon-park/react';
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { AgentLogoIcon } from '@renderer/components/agent/AgentBadge';
import { activityTime, type ActivityItem } from './activity';
import {
  BOARD_KEY,
  COLUMNS,
  boardRows,
  isColumn,
  manualColumn,
  place,
  readPlacements,
  savePlacement,
  type Column,
  type Placements,
} from './board';
import styles from './ActivityBoard.module.css';

type Move = (path: string, column?: Column) => void;
type CardProps = { item: ActivityItem; manual: boolean; column: Column; move: Move; saving: boolean };

function CardContents({ item, manual }: Pick<CardProps, 'item' | 'manual'>) {
  const { t } = useTranslation();
  const waiting =
    item.interaction === 'question'
      ? t('conversation.history.status.waitingAnswer')
      : item.interaction === 'plan-review'
        ? t('conversation.history.status.planReview')
        : item.interaction === 'approval'
          ? t('common.activity.approval')
          : t('common.activity.waiting');
  const title = item.name || t('conversation.welcome.newConversation');
  return (
    <>
      <span className={styles.project}>
        <FolderClose size={14} />
        <span>{item.project}</span>
        {manual && (
          <span title={t('common.activity.board.manual')}>
            <Pin size={13} />
          </span>
        )}
      </span>
      <strong title={title}>{title}</strong>
      <span className={styles.meta}>
        {item.backend && <AgentLogoIcon backend={item.backend} />}
        <span>{item.agent || item.branch}</span>
        {item.at > 0 && <time dateTime={new Date(item.at).toISOString()}>{activityTime(item.at)}</time>}
      </span>
      {(item.state === 'waiting' || item.unread || (manual && item.state === 'running')) && (
        <span className={styles.live} data-state={item.unread ? 'unread' : item.state}>
          {item.state === 'waiting'
            ? waiting
            : item.unread
              ? t('messages.delivery.pending')
              : t('common.activity.running')}
        </span>
      )}
    </>
  );
}

function BoardCard({ item, manual, column, move, saving }: CardProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: item.path, disabled: saving });
  const name = item.name || t('conversation.welcome.newConversation');
  const label = t('common.activity.board.move', { name });
  return (
    <article ref={setNodeRef} className={styles.card} data-dragging={isDragging}>
      <Button type='text' {...listeners} className={styles.open} onClick={() => void navigate(item.path)}>
        <CardContents item={item} manual={manual} />
      </Button>
      <div className={styles.actions} title={label} role='group' aria-label={label}>
        <Select
          bordered={false}
          disabled={saving}
          value={manual ? column : 'auto'}
          triggerProps={{ autoAlignPopupWidth: false, position: 'br' }}
          arrowIcon={null}
          renderFormat={() => <More size={18} />}
          onChange={(value: string) => {
            if (value === 'auto') move(item.path);
            else if (isColumn(value)) move(item.path, value);
          }}
        >
          {COLUMNS.map((id) => (
            <Select.Option key={id} value={id}>
              {t(`common.activity.board.${id}`)}
            </Select.Option>
          ))}
          <Select.Option value='auto'>{t('common.activity.board.auto')}</Select.Option>
        </Select>
      </div>
    </article>
  );
}

function Lane({
  id,
  items,
  placements,
  move,
  saving,
  moved,
}: {
  id: Column;
  items: ActivityItem[];
  placements: Placements;
  move: Move;
  saving: boolean;
  moved?: string;
}) {
  const { t } = useTranslation();
  const { isOver, setNodeRef } = useDroppable({ id });
  const [limit, setLimit] = useState(24);
  const list = useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    if (moved && list.current) list.current.scrollTop = 0;
  }, [moved]);
  const title = t(`common.activity.board.${id}`);
  return (
    <section className={styles.lane} data-column={id} data-over={isOver} ref={setNodeRef} aria-label={title}>
      <h2>
        {title}
        <span>{items.length}</span>
      </h2>
      <div ref={list} className={styles.stack}>
        {!items.length && <div className={styles.empty}>{t('common.activity.board.drop')}</div>}
        {items.slice(0, limit).map((item) => (
          <BoardCard
            key={item.path}
            item={item}
            column={id}
            manual={!!manualColumn(item, placements)}
            move={move}
            saving={saving}
          />
        ))}
        {items.length > limit && (
          <Button type='text' onClick={() => setLimit(limit + 24)}>
            {t('common.more')}
          </Button>
        )}
      </div>
    </section>
  );
}

/** Moves change the shared board only. Agent execution and decisions stay in the source chat. */
export default function ActivityBoard({ items }: { items: ActivityItem[] }) {
  const { t } = useTranslation();
  const { data, error, mutate } = useSWR(BOARD_KEY, readPlacements, { refreshInterval: 30000 });
  const [drag, setDrag] = useState<ActivityItem>();
  const [moved, setMoved] = useState<string>();
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [failed, setFailed] = useState(false);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 7 } })
  );
  if (!data && !error) return <Spin />;
  if (!data)
    return (
      <div role='alert'>
        {t('common.activity.board.loadError')}{' '}
        <Button onClick={() => void mutate()}>{t('common.activity.board.retry')}</Button>
      </div>
    );
  const rows = boardRows(items, data, moved);
  const move: Move = (path, column) => {
    const item = items.find((entry) => entry.path === path);
    if (!item || savingRef.current || manualColumn(item, data) === column) return;
    savingRef.current = true;
    setFailed(false);
    setSaving(true);
    setMoved(path);
    void mutate(() => savePlacement(item, column), {
      optimisticData: place(data, item, column),
      rollbackOnError: true,
      revalidate: false,
    })
      .catch(() => {
        setMoved(undefined);
        setFailed(true);
      })
      .finally(() => {
        savingRef.current = false;
        setSaving(false);
      });
  };
  return (
    <>
      {failed ? (
        <p className={styles.error} role='alert'>
          {t('common.activity.board.saveError')}
        </p>
      ) : (
        <p className={styles.hint}>{t('common.activity.board.hint')}</p>
      )}
      <DndContext
        sensors={sensors}
        collisionDetection={pointerWithin}
        onDragStart={({ active }) => setDrag(items.find((item) => item.path === active.id))}
        onDragCancel={() => setDrag(undefined)}
        onDragEnd={({ active, over }) => {
          setDrag(undefined);
          if (over && isColumn(over.id) && !rows[over.id].some((item) => item.path === active.id)) {
            move(String(active.id), over.id);
          }
        }}
      >
        <div className={styles.board} aria-busy={saving}>
          {COLUMNS.map((id) => (
            <Lane
              key={id}
              id={id}
              items={rows[id]}
              placements={data}
              move={move}
              saving={saving}
              moved={rows[id][0]?.path === moved ? moved : undefined}
            />
          ))}
        </div>
        {createPortal(
          <DragOverlay dropAnimation={null}>
            {drag && (
              <div className={styles.preview} data-workspace='v3'>
                <CardContents item={drag} manual={!!manualColumn(drag, data)} />
              </div>
            )}
          </DragOverlay>,
          document.body
        )}
      </DndContext>
    </>
  );
}
