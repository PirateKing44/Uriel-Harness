import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'postcss';
import { describe, expect, it } from 'vitest';
import { FONT_SIZE_SPECS } from '@/common/config/fontSizes';
import { createInitStyle } from '@renderer/components/Markdown/ShadowView';

const chatSize = `var(--chat-font-size, ${FONT_SIZE_SPECS.chat.default}px)`;
const stylesheet = (path: string) =>
  parse(readFileSync(resolve(__dirname, '../../../packages/desktop/src/renderer', path), 'utf8'));

// jsdom doesn't evaluate media queries. Match the desktop rules against the
// minimal shared markup so a provider-specific wrapper cannot hide a regression.
function desktopSize(path: string, markup: string, selector: string) {
  const container = document.createElement('div');
  container.innerHTML = markup;
  const element = container.querySelector(selector);
  let size: string | undefined;
  stylesheet(path).walkAtRules('media', (media) => {
    if (media.params !== '(min-width: 768px)') return;
    media.walkRules((rule) => {
      if (!element?.matches(rule.selector)) return;
      rule.walkDecls('font-size', (decl) => {
        size = decl.value;
      });
    });
  });
  return size;
}

describe('desktop chat font size', () => {
  it('uses the chat default for Markdown replies before preferences load', () => {
    const style = createInitStyle();
    const body = parse(style.textContent ?? '').nodes.find((node) => node.type === 'rule' && node.selector === '*');
    expect(body?.toString()).toContain(chatSize);
  });

  it('follows chat size from New Chat through an existing conversation', () => {
    const input = '<textarea class="arco-textarea"></textarea>';
    const home = `<div class="guid-input-card-shell">${input}</div>`;
    const chat = `<div class="sendbox-panel"><div class="sendbox-highlight-container">
      ${input}<div class="sendbox-highlight-layer"></div></div></div>`;
    const css = 'styles/arco-override.css';
    expect(desktopSize(css, home, 'textarea')).toBe(chatSize);
    expect(desktopSize(css, chat, 'textarea')).toBe(chatSize);
    expect(desktopSize(css, chat, '.sendbox-highlight-layer')).toBe(chatSize);
  });

  it('keeps sent and queued text at the reply size', () => {
    const message =
      '<div class="message-item"><div class="message-text-body"><div class="whitespace-pre-wrap"></div></div></div>';
    expect(desktopSize('pages/conversation/Messages/messages.css', message, '.whitespace-pre-wrap')).toBe(chatSize);
    const header = stylesheet('components/chat/SendBox/ComposerHeader.module.css');
    const preview = header.nodes.find(
      (node) => node.type === 'rule' && node.selector === '.header :global(.command-queue-preview)'
    );
    expect(preview?.toString()).toContain(chatSize);
  });
});
