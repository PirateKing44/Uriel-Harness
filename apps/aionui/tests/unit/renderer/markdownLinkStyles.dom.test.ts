/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createInitStyle } from '@renderer/components/Markdown/ShadowView';

const previewCss = readFileSync(
  path.resolve(__dirname, '../../../packages/desktop/src/renderer/styles/markdown.css'),
  'utf8'
);

describe.each(['chat', 'preview'])('%s Markdown link styles', (surface) => {
  const style = document.createElement('style');
  const body = document.createElement('div');

  beforeEach(() => {
    const css = surface === 'chat' ? createInitStyle().textContent! : previewCss;
    // jsdom doesn't resolve the host's custom properties when computing inherited colors.
    style.textContent = css.replaceAll('var(--primary)', 'blue').replaceAll('var(--text-primary)', 'black');
    body.className = surface === 'chat' ? 'markdown-shadow-body' : 'aionui-markdown';
    document.head.append(style);
    document.body.append(body);
  });

  afterEach(() => {
    style.remove();
    body.remove();
  });

  it.each([
    '<a href="/file">PDF</a>',
    '<a href="/file"><strong>Video</strong></a>',
    '<strong><a href="/file">Video</a></strong>',
    '<a href="/file"><code>campaign.csv</code></a>',
  ])('keeps the label visibly linked in %s', (html) => {
    body.innerHTML = html;
    const link = body.querySelector('a')!;
    expect(getComputedStyle(link.firstElementChild ?? link).color).toBe('rgb(0, 0, 255)');
    expect(getComputedStyle(link).textDecoration).toContain('underline');
  });

  it('leaves ordinary bold text in the body color without a link underline', () => {
    body.innerHTML = '<strong>Recommendation</strong>';
    const label = getComputedStyle(body.firstElementChild!);
    expect(label.color).toBe('rgb(0, 0, 0)');
    expect(label.textDecoration).not.toContain('underline');
  });
});
