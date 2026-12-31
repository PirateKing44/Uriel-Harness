import { describe, expect, it } from 'vitest';
import { mediaFromLink, reviewLink } from '@/renderer/pages/conversation/Preview/components/MediaReview/mediaLinks';
import { getFileTypeInfo } from '@/renderer/utils/file/fileType';
import { resolveLocalFileLinkPath } from '@/renderer/components/Markdown/markdownUtils';

const host = 'https://mini.example.ts.net:8443';

describe('media review routing', () => {
  it.each(['https://other.example', 'http://localhost:8443', 'https://mini.ts.net.invalid'])(
    'never copies a private link on %s',
    (origin) => {
      expect(reviewLink({ kind: 'local', path: '/tmp/x.mp4' }, origin)).toBeUndefined();
    }
  );
  it.each(['https://mini.example.ts.net:8444', 'https://other.example', 'https://user@mini.example.ts.net:8443'])(
    'never reads local files for %s',
    (origin) => {
      expect(mediaFromLink(origin + '/api/fs/stream?kind=local&path=%2Ftmp%2Fx.mp4', host)).toBeNull();
    }
  );
  it.each(['local', 'upload', 'project'] as const)(
    'round trips %s paths, including characters that look like URL delimiters',
    (kind) => {
      const path = 'a+b #2 & 3 日本.MP4';
      const fileRef =
        kind === 'project' ? { kind, pe_id: 'pe', relative_path: path } : { kind, path: '/Volumes/Drive/' + path };
      const link = reviewLink(fileRef, host)!;
      expect(link).toContain('/#/review?');
      expect(link).not.toContain('+');
      expect(mediaFromLink(link, host)).toEqual({ kind: 'video', fileRef, name: path });
    }
  );
  it('keeps signed external URLs untouched', () => {
    const url = 'https://olive.example/file%20name.MP4?sig=a%2Bb#t=10';
    expect(mediaFromLink(url, host)).toEqual({ kind: 'video', name: 'file name.MP4', url });
  });
  it.each([
    'https://olive.example/ask?ref=a.mp4',
    'javascript:alert(1)',
    'https://media.example/%xy.mp4',
    host + '/#/review?kind=local&path=/tmp/test.html',
    host + '/#/review?kind=project&pe_id=x&relative_path=../x.mp4',
  ])('does not play %s', (url) => {
    expect(mediaFromLink(url, host)).toBeNull();
  });
  it('plays authenticated legacy stream links', () => {
    expect(mediaFromLink(host + '/api/fs/stream?kind=local&path=%2Ftmp%2Ftest+file.mp3', host)).toEqual({
      kind: 'audio',
      name: 'test file.mp3',
      fileRef: { kind: 'local', path: '/tmp/test file.mp3' },
    });
  });
  it('recognizes host files with encoded hash marks', () => {
    expect(resolveLocalFileLinkPath('/Volumes/Drive/My%20clip%20%231.mp4')).toBe('/Volumes/Drive/My clip #1.mp4');
  });
  it.each(['clip.mp4', 'movie.MOV', 'voice.M4A', 'music.ogg'])('keeps %s out of the text editor', (name) => {
    expect(getFileTypeInfo(name)).toMatchObject({
      editable: false,
      contentType: expect.stringMatching(/^(audio|video)$/),
    });
  });
});
