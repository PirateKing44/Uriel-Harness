import { getClientBusinessSetting, setClientBusinessSetting } from '@renderer/services/clientBusinessSettings';
import type { ActivityItem } from './activity';

export const BOARD_KEY = 'workspace.activityBoard';
export const COLUMNS = ['queue', 'inProgress', 'needsReview', 'complete'] as const;
export type Column = (typeof COLUMNS)[number];
export type Placements = Record<string, string>;
const defaults: Record<ActivityItem['state'], Column | undefined> = {
  pending: 'queue',
  running: 'inProgress',
  waiting: 'needsReview',
  completed: 'needsReview',
  idle: undefined,
};

export function isColumn(value: unknown): value is Column {
  return COLUMNS.some((column) => value === column);
}

// Keep the original path -> column entries readable by older clients. A move
// applies to this activity only, so a later run can bring a card back for review.
const stampKey = (path: string) => '@activity:' + path;
const stamp = (item: ActivityItem) => item.state + ':' + Math.trunc(item.at);

export function manualColumn(item: ActivityItem, placements: Placements): Column | undefined {
  const column = placements[item.path];
  if (!isColumn(column)) return;
  const saved = placements[stampKey(item.path)];
  if (saved !== undefined) return saved === stamp(item) ? column : undefined;
  // Older boards didn't record which run was moved. Keep explicit completion
  // for read results, but never let a legacy pin hide new requests or replies.
  if (item.state === 'waiting' || item.unread) return;
  if (item.state === 'completed' && column !== 'complete') return;
  return column;
}

function reviewPriority(item: ActivityItem) {
  return item.state === 'waiting' ? 0 : item.unread ? 1 : 2;
}

/** Only live source records may create cards. A setting never supplies a navigation target. */
export function boardRows(items: ActivityItem[], placements: Placements, moved?: string) {
  const rows: Record<Column, ActivityItem[]> = { queue: [], inProgress: [], needsReview: [], complete: [] };
  for (const item of items) {
    const column = manualColumn(item, placements) ?? (item.unread ? 'needsReview' : defaults[item.state]);
    if (column) rows[column].push(item);
  }
  for (const column of COLUMNS) {
    rows[column].sort(
      (a, b) =>
        (column === 'needsReview' ? reviewPriority(a) - reviewPriority(b) : 0) ||
        Number(b.path === moved) - Number(a.path === moved) ||
        b.at - a.at
    );
  }
  return rows;
}

export async function readPlacements(): Promise<Placements> {
  const raw = await getClientBusinessSetting(BOARD_KEY);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Placements = {};
  for (const [path, value] of Object.entries(raw)) {
    if (path.startsWith('/') && isColumn(value)) {
      result[path] = value;
      const key = stampKey(path);
      if (typeof raw[key] === 'string') result[key] = raw[key];
    }
  }
  return result;
}

export function place(placements: Placements, item: ActivityItem, column?: Column) {
  const next = { ...placements };
  const key = stampKey(item.path);
  if (column) {
    next[item.path] = column;
    next[key] = stamp(item);
  } else {
    delete next[item.path];
    delete next[key];
  }
  return next;
}

/** Refresh before merging to retain moves saved by another device. */
export async function savePlacement(item: ActivityItem, column?: Column) {
  const next = place(await readPlacements(), item, column);
  await setClientBusinessSetting(BOARD_KEY, next);
  return next;
}
