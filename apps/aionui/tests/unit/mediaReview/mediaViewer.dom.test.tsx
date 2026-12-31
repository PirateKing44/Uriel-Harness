import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import MediaViewer from '@/renderer/pages/conversation/Preview/components/MediaReview/MediaViewer';
import { reloadViaViewer } from '@/renderer/pages/conversation/Preview/context/tabReloaderRegistry';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('media controls', () => {
  it('streams project video, provides retry on failure and refreshes the actual player', () => {
    const { container } = render(
      <MediaViewer
        tabId='example'
        source={{ name: 'A.mov', kind: 'video', fileRef: { kind: 'project', pe_id: 'pe', relative_path: 'dir/A.mov' } }}
      />
    );
    const video = container.querySelector('video')!;
    expect(video.getAttribute('src')).toContain('/api/fs/stream?kind=project&pe_id=pe&relative_path=dir%2FA.mov');
    expect(video.controls && video.playsInline && video.preload === 'metadata').toBe(true);
    fireEvent.error(video);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    fireEvent.click(screen.getByText('common.retry'));
    const next = container.querySelector('video');
    expect(next).not.toBeNull();
    act(() => {
      reloadViaViewer('example');
    });
    expect(container.querySelector('video')).not.toBe(next);
  });
  it('offers the original signed audio link and hides loading on metadata', () => {
    const url = 'https://media.example/audio.mp3?signature=x%2By';
    const { container } = render(<MediaViewer source={{ name: 'audio.mp3', kind: 'audio', url }} />);
    const audio = container.querySelector('audio')!;
    expect(audio.src).toBe(url);
    fireEvent.loadedMetadata(audio);
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByText('common.openInSystemBrowser')).toBeInTheDocument();
  });
  it('refuses to frame a sign-in response as a PDF', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('<html/>', { headers: { 'content-type': 'text/html' } }))
    );
    const { container } = render(
      <MediaViewer source={{ kind: 'pdf', name: 'plan.pdf', fileRef: { kind: 'local', path: '/tmp/plan.pdf' } }} />
    );
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(container.querySelector('iframe')).toBeNull();
  });
});
