import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ActivityItem } from '@renderer/pages/conversation/GroupedHistory/components/Activity/activity';
import {
  BOARD_KEY,
  boardRows,
  place,
  readPlacements,
  savePlacement,
} from '@renderer/pages/conversation/GroupedHistory/components/Activity/board';

const host = vi.hoisted(() => ({ read: vi.fn(), save: vi.fn() }));
vi.mock('@renderer/services/clientBusinessSettings', () => ({
  getClientBusinessSetting: host.read,
  setClientBusinessSetting: host.save,
}));

const item = (state: ActivityItem['state'], path: string, at = 1): ActivityItem => ({
  state,
  path,
  name: 'Same name',
  project: 'Project',
  at,
});
describe('Activity board', () => {
  beforeEach(() => vi.resetAllMocks());
  it('holds finished work for review and excludes inactive teams', () => {
    const queue = item('pending', '/conversation/a');
    const running = item('running', '/team/b');
    const waiting = item('waiting', '/hermes/archive/x');
    const complete = item('completed', '/conversation/d');
    expect(boardRows([queue, running, waiting, complete, item('idle', '/team/e')], {})).toEqual({
      queue: [queue],
      inProgress: [running],
      needsReview: [waiting, complete],
      complete: [],
    });
  });
  it('keeps a moved approval visible only once with its real state, even after another card becomes idle', () => {
    const waiting = item('waiting', '/conversation/a');
    const idle = item('idle', '/team/b', 5);
    const placements = place({ '/team/b': 'complete', '/missing': 'queue' }, waiting, 'complete');
    expect(boardRows([waiting, idle], placements, waiting.path)).toEqual({
      queue: [],
      inProgress: [],
      needsReview: [],
      complete: [waiting, idle],
    });
    expect(waiting.state).toBe('waiting');
  });
  it('prioritizes decisions, then unread replies, then read results even with old pins', () => {
    const unread = { ...item('completed', '/conversation/a', 3), unread: true };
    const read = item('completed', '/conversation/b', 9);
    const waiting = item('waiting', '/conversation/c', 1);
    const done = item('completed', '/conversation/d', 4);
    const old = {
      [unread.path]: 'complete',
      [read.path]: 'inProgress',
      [waiting.path]: 'queue',
      [done.path]: 'complete',
    };
    const rows = boardRows([read, unread, done, waiting], old);
    expect(rows.needsReview).toEqual([waiting, unread, read]);
    expect(rows.complete).toEqual([done]);
  });

  it('completes only the reviewed run, including across reload and a change in read status', async () => {
    const result = { ...item('completed', '/conversation/x', 13), unread: true };
    const saved = place({}, result, 'complete');
    expect(saved['@activity:/conversation/x']).toBe('completed:13');
    host.read.mockResolvedValue(saved);
    const pins = await readPlacements();
    const read = { ...result, unread: false };
    expect(boardRows([read], pins).complete).toEqual([read]);
    expect(boardRows([read], place(pins, read)).needsReview).toEqual([read]);
    const next = { ...result, at: 17 };
    expect(boardRows([next], pins).needsReview).toEqual([next]);
    const waiting = item('waiting', result.path, 13);
    expect(boardRows([waiting], pins).needsReview).toEqual([waiting]);
    const running = item('running', result.path, 14);
    expect(boardRows([running], pins).inProgress).toEqual([running]);
    expect(boardRows([next], place({}, running, 'inProgress')).needsReview).toEqual([next]);
  });

  it('ignores malformed columns and non-path keys', async () => {
    host.read.mockResolvedValue({ '/conversation/a': 'missing', name: 'complete', '/team/b': 'queue' });
    expect(await readPlacements()).toEqual({ '/team/b': 'queue' });
  });
  it('merges a fresh snapshot and removes only the chosen override when following activity', async () => {
    const path = '/hermes/profile%20one/a%2Fb';
    const card = item('completed', path);
    host.read
      .mockResolvedValueOnce({ '/team/a': 'inProgress' })
      .mockResolvedValueOnce(place({ '/team/a': 'needsReview' }, card, 'complete'));
    await savePlacement(card, 'complete');
    expect(host.save).toHaveBeenCalledWith(BOARD_KEY, {
      [path]: 'complete',
      ['@activity:' + path]: 'completed:1',
      '/team/a': 'inProgress',
    });
    await savePlacement(card);
    expect(host.save).toHaveBeenLastCalledWith(BOARD_KEY, { '/team/a': 'needsReview' });
  });
  it('does not overwrite an unreadable board', async () => {
    host.read.mockRejectedValue(new Error('offline'));
    await expect(savePlacement(item('idle', '/team/b'), 'queue')).rejects.toThrow('offline');
    expect(host.save).not.toHaveBeenCalled();
  });
});
