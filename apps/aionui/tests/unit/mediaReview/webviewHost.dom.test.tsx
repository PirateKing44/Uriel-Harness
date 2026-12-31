import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import WebviewHost from '@/renderer/components/media/WebviewHost';
import { openExternalUrl } from '@/renderer/utils/platform';

vi.mock('@/common', () => ({ ipcBridge: {} }));
vi.mock('@/renderer/utils/platform', () => ({
  isElectronDesktop: () => false,
  openExternalUrl: vi.fn(async () => {}),
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe('remote browser without Electron privileges', () => {
  it('opens a working frame, preserves it past the timeout and hands off the exact original URL', () => {
    vi.useFakeTimers();
    const url = 'https://mini.example.ts.net:8884/Review.html?version=3';
    const { container } = render(<WebviewHost showNavBar url={url} />);
    const frame = screen.getByTitle('mini.example.ts.net:8884');
    expect(container.querySelector('webview')).toBeNull();
    expect(frame).toHaveAttribute('src', url);
    fireEvent.load(frame);
    act(() => vi.advanceTimersByTime(9000));
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.click(screen.getByText('common.openInSystemBrowser'));
    expect(openExternalUrl).toHaveBeenCalledWith(url);
  });
  it('retries a stalled page and navigates through the address bar', () => {
    vi.useFakeTimers();
    const { container } = render(<WebviewHost showNavBar url='https://olive.example/' />);
    const initial = container.querySelector('iframe');
    act(() => vi.advanceTimersByTime(9000));
    fireEvent.click(screen.getByText('common.retry'));
    expect(container.querySelector('iframe')).not.toBe(initial);
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'other.example/test' } });
    fireEvent.submit(input.closest('form')!);
    expect(container.querySelector('iframe')).toHaveAttribute('src', 'https://other.example/test');
  });
  it('isolates same-host content and refuses active protocols', () => {
    const { container, rerender } = render(<WebviewHost showNavBar url={window.location.origin + '/some-file'} />);
    expect(container.querySelector('iframe')?.getAttribute('sandbox')).not.toContain('allow-same-origin');
    rerender(<WebviewHost showNavBar url='javascript:alert(1)' />);
    expect(container.querySelector('iframe')).toBeNull();
    expect(screen.queryByText('common.openInSystemBrowser')).toBeNull();
  });
});
