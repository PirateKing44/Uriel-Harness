import type { TChatConversation } from '@/common/config/storage';
import type { ConversationHistoryContextValue } from '@renderer/hooks/context/ConversationHistoryContext';
import type { HermesThreadActivity } from '@renderer/pages/hermes/logic/types';
import { hermesThreadPath } from '@renderer/pages/hermes/logic/routes';
import type { PendingInteraction } from '../../utils/chatStatus';
import { getActivityTime } from '@renderer/utils/chat/timeline';
import {
  buildWorktreeSourceMap,
  getConversationProjectWorkspace,
  getConversationWorktreeBranch,
} from '../../utils/groupingHelpers';

export const STATES = ['waiting', 'running', 'completed'] as const;
export type ActivityState = (typeof STATES)[number];
export type ActivityItem = {
  path: string;
  name: string;
  project: string;
  branch?: string;
  agent?: string;
  backend?: string;
  at: number;
  state: ActivityState | 'pending' | 'idle';
  conversationId?: string;
  unread?: boolean;
  interaction?: PendingInteraction;
};
type ActivitySource = Pick<
  ConversationHistoryContextValue,
  'isConversationWaitingConfirmation' | 'isConversationGenerating' | 'hasCompletionUnread' | 'conversations'
> &
  Partial<Pick<ConversationHistoryContextValue, 'isManualUnread' | 'getPendingInteraction'>>;

/** Each conversation appears once, even when a running turn is also blocked on approval. */
export function chatState(chat: TChatConversation, source: ActivitySource): ActivityState | undefined {
  if (source.isConversationWaitingConfirmation(chat.id)) return 'waiting';
  if (source.isConversationGenerating(chat.id)) return 'running';
  if (source.hasCompletionUnread(chat.id) || chat.status === 'finished') return 'completed';
  return undefined;
}

export function activityItems(
  source: ActivitySource,
  threads: HermesThreadActivity[],
  teams: ActivityItem[],
  projectLabel: (path: string | undefined) => string,
  hermesLabel: string
) {
  const items: ActivityItem[] = [];
  const roots = buildWorktreeSourceMap(source.conversations);
  for (const chat of source.conversations) {
    const state = chatState(chat, source) ?? (chat.status === 'pending' ? 'pending' : 'idle');
    const project = chat.extra?.custom_workspace ? getConversationProjectWorkspace(chat, roots) : undefined;
    items.push({
      state,
      conversationId: chat.id,
      interaction: state === 'waiting' ? source.getPendingInteraction?.(chat.id) : undefined,
      unread:
        state !== 'running' &&
        state !== 'waiting' &&
        (source.hasCompletionUnread(chat.id) || source.isManualUnread?.(chat.id)),
      path: `/conversation/${encodeURIComponent(chat.id)}`,
      name: chat.name,
      project: projectLabel(project),
      agent: chat.assistant?.name || chat.assistant?.backend,
      backend: chat.assistant?.backend,
      at: getActivityTime(chat),
      branch: getConversationWorktreeBranch(chat),
    });
  }
  for (const thread of threads) {
    const state = thread.state === 'working' ? 'running' : thread.state;
    items.push({
      state: state === 'running' || state === 'waiting' || state === 'completed' ? state : 'idle',
      unread: state === 'completed',
      path: hermesThreadPath(thread.profile, thread.sessionId),
      name: thread.title || thread.profile,
      project: hermesLabel,
      agent: thread.profile,
      at: thread.atMs,
    });
  }
  return items.concat(teams);
}

export function listRows(items: ActivityItem[]) {
  const rows: Record<ActivityState, ActivityItem[]> = { waiting: [], running: [], completed: [] };
  for (const item of items) {
    if (item.state !== 'pending' && item.state !== 'idle') rows[item.state].push(item);
  }
  for (const state of STATES) rows[state].sort((a, b) => b.at - a.at);
  return rows;
}

export function collectActivity(...args: Parameters<typeof activityItems>) {
  return listRows(activityItems(...args));
}

export function activityTime(at: number) {
  const ago = Math.max(0, Date.now() - at);
  const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto', style: 'narrow' });
  return ago < 60000
    ? formatter.format(0, 'second')
    : ago < 3600000
      ? formatter.format(-Math.floor(ago / 60000), 'minute')
      : ago < 86400000
        ? formatter.format(-Math.floor(ago / 3600000), 'hour')
        : new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
