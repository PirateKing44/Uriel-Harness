import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TChatConversation } from '@/common/config/storage';
import type { TimelineSection } from '@/renderer/pages/conversation/GroupedHistory/types';

const COLLAPSED_SECTIONS_KEY = 'grouped-history-collapsed-sections';
const WORKSPACE_EXPANSION_STORAGE_KEY = 'aionui_workspace_expansion';

const mocks = vi.hoisted(() => ({
  params: {} as { id?: string },
  context: {
    clearCompletionUnread: vi.fn(),
    clearManualUnread: vi.fn(),
    setActiveConversation: vi.fn(),
    groupedHistory: { pinnedConversations: [], timelineSections: [] as TimelineSection[] },
  },
}));

vi.mock('react-router-dom', () => ({ useParams: () => mocks.params }));
vi.mock('@/renderer/hooks/context/ConversationHistoryContext', () => ({
  useConversationHistoryContext: () => mocks.context,
}));

import { useConversations } from '@/renderer/pages/conversation/GroupedHistory/hooks/useConversations';

const conversation = (id: string, workspace?: string): TChatConversation =>
  ({
    id,
    name: id,
    type: 'acp',
    extra: workspace ? { workspace, backend: 'test' } : { backend: 'test' },
  }) as TChatConversation;

const section = (workspaces: string[]): TimelineSection => ({
  timeline: 'Recent',
  items: workspaces.map((workspace) => ({
    type: 'workspace',
    time: 1,
    workspaceGroup: {
      workspace,
      display_name: workspace,
      conversations: [conversation(`${workspace}-chat`, workspace)],
    },
  })),
});

const setHistory = (timelineSections: TimelineSection[]): void => {
  mocks.context.groupedHistory.timelineSections = timelineSections;
};

beforeEach(() => {
  localStorage.clear();
  mocks.params = {};
  setHistory([]);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe('useConversations expansion persistence', () => {
  it('opens folders when data arrives after a fresh, unset start', async () => {
    const view = renderHook(() => useConversations());
    expect(localStorage.getItem(WORKSPACE_EXPANSION_STORAGE_KEY)).toBeNull();
    setHistory([section(['/projects/one'])]);
    view.rerender();

    await waitFor(() => expect(view.result.current.expandedWorkspaces).toEqual(['/projects/one']));
  });

  it('keeps every folder collapsed after remount when an explicit empty selection was saved', async () => {
    localStorage.setItem(WORKSPACE_EXPANSION_STORAGE_KEY, JSON.stringify(['/projects/one']));
    mocks.params = { id: '/projects/one-chat' };
    setHistory([section(['/projects/one'])]);

    const first = renderHook(() => useConversations());
    await waitFor(() => expect(first.result.current.expandedWorkspaces).toEqual(['/projects/one']));
    act(() => first.result.current.handleToggleWorkspace('/projects/one'));
    expect(first.result.current.expandedWorkspaces).toEqual([]);
    expect(localStorage.getItem(WORKSPACE_EXPANSION_STORAGE_KEY)).toBe('[]');
    first.unmount();

    const second = renderHook(() => useConversations());
    await waitFor(() => expect(second.result.current.expandedWorkspaces).toEqual([]));
  });

  it('does not discard a saved folder while the conversation list is only partially loaded', async () => {
    localStorage.setItem(WORKSPACE_EXPANSION_STORAGE_KEY, JSON.stringify(['/projects/one']));
    setHistory([section(['/projects/two'])]);
    const view = renderHook(() => useConversations());

    setHistory([section(['/projects/one', '/projects/two'])]);
    view.rerender();

    await waitFor(() => expect(view.result.current.expandedWorkspaces).toEqual(['/projects/one']));
  });

  it('does not let an initial active chat undo saved collapsed sections or project folders', async () => {
    localStorage.setItem(WORKSPACE_EXPANSION_STORAGE_KEY, JSON.stringify(['/projects/two']));
    localStorage.setItem(COLLAPSED_SECTIONS_KEY, JSON.stringify(['projects']));
    mocks.params = { id: '/projects/one-chat' };
    const { result, rerender } = renderHook(() => useConversations());
    setHistory([section(['/projects/one', '/projects/two'])]);
    rerender();

    await waitFor(() => expect(result.current.collapsedSections).toEqual(new Set(['projects'])));
    expect(result.current.expandedWorkspaces).toEqual(['/projects/two']);
  });

  it.each(['{', '[5]', 'null'])('uses the first-launch default for invalid storage %s', (raw) => {
    localStorage.setItem(WORKSPACE_EXPANSION_STORAGE_KEY, raw);
    setHistory([section(['/projects/one'])]);
    const { result } = renderHook(() => useConversations());
    expect(result.current.expandedWorkspaces).toEqual(['/projects/one']);
  });

  it('reveals a conversation when navigation happens after the list has loaded', async () => {
    localStorage.setItem(WORKSPACE_EXPANSION_STORAGE_KEY, '[]');
    setHistory([section(['/projects/one'])]);
    const view = renderHook(() => useConversations());
    await waitFor(() => expect(view.result.current.expandedWorkspaces).toEqual([]));

    act(() => {
      mocks.params = { id: '/projects/one-chat' };
      view.rerender();
    });

    await waitFor(() => expect(view.result.current.expandedWorkspaces).toEqual(['/projects/one']));
  });
});
