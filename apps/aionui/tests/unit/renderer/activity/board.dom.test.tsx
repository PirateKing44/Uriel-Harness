import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { SWRConfig } from 'swr';
import ActivityBoard from '@renderer/pages/conversation/GroupedHistory/components/Activity/ActivityBoard';

const host = vi.hoisted(() => ({ read: vi.fn(), save: vi.fn(), navigate: vi.fn() }));
vi.mock('@renderer/services/clientBusinessSettings', () => ({
  getClientBusinessSetting: host.read,
  setClientBusinessSetting: host.save,
}));
vi.mock('@renderer/components/agent/AgentBadge', () => ({ AgentLogoIcon: () => null }));
vi.mock('react-router-dom', () => ({ useNavigate: () => host.navigate }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
const path = '/conversation/one';
function mount() {
  render(
    <SWRConfig value={{ provider: () => new Map(), shouldRetryOnError: false }}>
      <ActivityBoard items={[{ path, name: 'Review changes', project: 'App', state: 'waiting', at: 1 }]} />
    </SWRConfig>
  );
}
const lane = (name: string) => within(screen.getByRole('region', { name: 'common.activity.board.' + name }));
describe('Activity board interactions', () => {
  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
  });
  it('restores a saved move, shows the live approval and opens the right chat', async () => {
    host.read.mockResolvedValue({ [path]: 'queue' });
    mount();
    await screen.findByText('Review changes');
    expect(lane('queue').getByText('common.activity.waiting')).toBeTruthy();
    fireEvent.click(lane('queue').getByText('Review changes'));
    expect(host.navigate).toHaveBeenCalledWith(path);
    expect(host.save).not.toHaveBeenCalled();
  });
  it('allows retry after a failed load', async () => {
    host.read.mockRejectedValueOnce(new Error('offline')).mockResolvedValue({});
    mount();
    fireEvent.click(await screen.findByText('common.activity.board.retry'));
    expect(await screen.findByText('Review changes')).toBeTruthy();
  });
  it('rolls back a rejected move and keeps navigation separate', async () => {
    host.read.mockResolvedValue({});
    host.save.mockRejectedValue(new Error('offline'));
    mount();
    fireEvent.click(await screen.findByRole('combobox'));
    fireEvent.click(await screen.findByRole('option', { name: 'common.activity.board.complete' }));
    await waitFor(() => expect(host.save).toHaveBeenCalledWith('workspace.activityBoard', { [path]: 'complete' }));
    expect(await screen.findByText('common.activity.board.saveError')).toBeTruthy();
    await waitFor(() => expect(lane('needsReview').getByText('Review changes')).toBeTruthy());
    expect(host.navigate).not.toHaveBeenCalled();
  });
});
