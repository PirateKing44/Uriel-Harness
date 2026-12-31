import { getClientBusinessSetting, setClientBusinessSetting } from '@renderer/services/clientBusinessSettings';
import type { ActivityItem } from './activity';

export const BOARD_KEY = 'workspace.activityBoard';
export const COLUMNS = ['queue', 'inProgress', 'needsReview', 'complete'] as const;
export type Column = (typeof COLUMNS)[number];
export type Placements = Partial<Record<string, Column>>;
const defaults: Record<ActivityItem['state'], Column | undefined> = {
  pending: 'queue',
  running: 'inProgress',
  waiting: 'needsReview',
  completed: 'complete',
  idle: undefined,
};

export function isColumn(value: unknown): value is Column {
  return COLUMNS.some((column) => value === column);
}

/** Only live source records may create cards. A setting never supplies a navigation target. */
export function boardRows(items: ActivityItem[], placements: Placements, moved?: string) {
  const rows: Record<Column, ActivityItem[]> = { queue: [], inProgress: [], needsReview: [], complete: [] };
  for (const item of items) {
    const column = placements[item.path] ?? defaults[item.state];
    if (column) rows[column].push(item);
  }
  for (const column of COLUMNS) {
    rows[column].sort((a, b) => Number(b.path === moved) - Number(a.path === moved) || b.at - a.at);
  }
  return rows;
}

export async function readPlacements(): Promise<Placements> {
  const raw = await getClientBusinessSetting(BOARD_KEY);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Placements = {};
  for (const [path, value] of Object.entries(raw)) {
    if (path.startsWith('/') && isColumn(value)) result[path] = value;
  }
  return result;
}

export function place(placements: Placements, path: string, column?: Column) {
  const next = { ...placements };
  if (column) next[path] = column;
  else delete next[path];
  return next;
}

/** Refresh before merging to retain moves saved by another device. */
export async function savePlacement(path: string, column?: Column) {
  const next = place(await readPlacements(), path, column);
  await setClientBusinessSetting(BOARD_KEY, next);
  return next;
}
