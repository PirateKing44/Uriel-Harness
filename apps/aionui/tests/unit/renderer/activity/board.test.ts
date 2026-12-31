import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ActivityItem } from '@renderer/pages/conversation/GroupedHistory/components/Activity/activity';
import {
  BOARD_KEY,
  boardRows,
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
  it('maps live work to the four columns without adding inactive teams', () => {
    const queue = item('pending', '/conversation/a');
    const running = item('running', '/team/b');
    const waiting = item('waiting', '/hermes/archive/x');
    const complete = item('completed', '/conversation/d');
    expect(boardRows([queue, running, waiting, complete, item('idle', '/team/e')], {})).toEqual({
      queue: [queue],
      inProgress: [running],
      needsReview: [waiting],
      complete: [complete],
    });
  });
  it('keeps a moved approval visible only once with its real state, even after another card becomes idle', () => {
    const waiting = item('waiting', '/conversation/a');
    const idle = item('idle', '/team/b', 5);
    const placements = { '/conversation/a': 'complete', '/team/b': 'complete', '/missing': 'queue' } as const;
    expect(boardRows([waiting, idle], placements, waiting.path)).toEqual({
      queue: [],
      inProgress: [],
      needsReview: [],
      complete: [waiting, idle],
    });
    expect(waiting.state).toBe('waiting');
  });
  it('ignores malformed columns and non-path keys', async () => {
    host.read.mockResolvedValue({ '/conversation/a': 'missing', name: 'complete', '/team/b': 'queue' });
    expect(await readPlacements()).toEqual({ '/team/b': 'queue' });
  });
  it('merges a fresh snapshot and removes only the chosen override when following activity', async () => {
    const path = '/hermes/profile%20one/a%2Fb';
    host.read
      .mockResolvedValueOnce({ '/team/a': 'inProgress' })
      .mockResolvedValueOnce({ [path]: 'complete', '/team/a': 'needsReview' });
    await savePlacement(path, 'complete');
    expect(host.save).toHaveBeenCalledWith(BOARD_KEY, { [path]: 'complete', '/team/a': 'inProgress' });
    await savePlacement(path);
    expect(host.save).toHaveBeenLastCalledWith(BOARD_KEY, { '/team/a': 'needsReview' });
  });
  it('does not overwrite an unreadable board', async () => {
    host.read.mockRejectedValue(new Error('offline'));
    await expect(savePlacement('/team/b', 'queue')).rejects.toThrow('offline');
    expect(host.save).not.toHaveBeenCalled();
  });
});
