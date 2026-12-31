import { chatFileRefPath, type ChatFileRef } from '@/common/types/chatFile';
import { getContentTypeByExtension } from '../../fileUtils';

export type MediaKind = 'audio' | 'video' | 'image' | 'pdf';

export function mediaKind(path: string): MediaKind | null {
  const type = getContentTypeByExtension(path);
  return type === 'audio' || type === 'video' || type === 'image' || type === 'pdf' ? type : null;
}

export function reviewFile(params: URLSearchParams): ChatFileRef | undefined {
  const kind = params.get('kind');
  const path = params.get(kind === 'project' ? 'relative_path' : 'path');
  if (!path || !mediaKind(path) || path.includes('\0')) return;
  if (kind === 'project') {
    const id = params.get('pe_id');
    if (id && !path.startsWith('/') && !path.split('/').includes('..')) {
      return { kind, pe_id: id, relative_path: path };
    }
  } else if ((kind === 'local' || kind === 'upload') && /^(\/|[A-Za-z]:[\\/])/.test(path)) {
    return { kind, path };
  }
}

/** A copied link carries the file identity in the fragment, never a session token. */
export function reviewLink(ref: ChatFileRef, origin = window.location.origin): string | undefined {
  if (!mediaKind(chatFileRefPath(ref)) || !/^https:\/\/[^/]+\.ts\.net(:\d+)?$/i.test(origin)) return;
  return origin + '/#/review?' + new URLSearchParams({ ...ref }).toString().replaceAll('+', '%20');
}

export type MediaSource = { kind: MediaKind; name: string; fileRef?: ChatFileRef; url?: string };

/** Only a link to this exact Uriel host can address a file on its filesystem. */
export function mediaFromLink(input: string, origin = window.location.origin): MediaSource | null {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return null;
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
  let fileRef: ChatFileRef | undefined;
  if (url.origin === origin) {
    if (url.pathname === '/api/fs/stream') fileRef = reviewFile(url.searchParams);
    if (url.pathname === '/' && url.hash.startsWith('#/review?')) {
      fileRef = reviewFile(new URLSearchParams(url.hash.slice('#/review?'.length)));
    }
  }
  const path = fileRef ? chatFileRefPath(fileRef) : url.pathname;
  let name = path.split(/[\\/]/).pop() || '';
  if (!fileRef) {
    try {
      name = decodeURIComponent(name);
    } catch {
      return null;
    }
  }
  const kind = mediaKind(name);
  return kind ? { kind, name, ...(fileRef ? { fileRef } : { url: url.href }) } : null;
}
