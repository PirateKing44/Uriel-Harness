import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import AssistantMarkdown from '@renderer/components/Markdown/visualReplies/AssistantMarkdown';
import { parseVisual, plainReply, splitReply } from '@renderer/components/Markdown/visualReplies/visualProtocol';

vi.mock('@renderer/components/Markdown', () => ({
  default: ({ children }: { children: string }) => <div>{children}</div>,
}));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
const fence = (body: string) => '```openui\n' + body + '\n```';
const compare = 'root = Compare("Kitchen",["Maple","Harbor"],["Price","Wait"],[["$10","$15"],["4 days","3 days"]])';
const steps = 'root = Steps("Release",["Build","Review"],["Compiled","Awaiting review"])';
const trend = 'root = Trend("Margin",["Mon","Tue","Wed"],[-8,2,14],"%")';

describe('assistant visual replies', () => {
  it.each([
    'root = Query("tools",[])',
    'root = Steps("A",["a","b"],["a"])',
    'root = Trend("x",["A","B"],[0,1e999],"")',
    'root = Trend("x",["A","B"],[true,3],"")',
    'root = Compare("A",["a","b"],["Cost"],[["10"]])',
    steps + '\nnext = Mutation("write",[])',
    steps.replace('Build', ' '.repeat(121)),
    steps.replace('"Review"', 'Query("tools",[])'),
    ' '.repeat(16384) + steps,
  ])('rejects invalid data %#', (source) => {
    expect(parseVisual(source)).toBeNull();
  });
  it('leaves quoted, nested, ordinary and example code alone', () => {
    for (const text of [
      'Hi',
      '```ts\nconst x = 3;\n```',
      '````md\n' + fence(steps) + '\n````',
      fence(steps)
        .split('\n')
        .map((line) => '> ' + line)
        .join('\n'),
    ]) {
      expect(splitReply(text)).toEqual([{ text }]);
    }
  });
  it('copies all values, including collapsed rows, without the transport syntax', () => {
    const copy = plainReply('Summary\n' + fence(compare) + '\nEnd');
    expect(copy).toContain('Wait — Maple 4 days · Harbor 3 days');
    expect(copy).not.toContain('openui');
    expect(copy).toMatch(/^Summary\nKitchen/);
    expect(copy.endsWith('\nEnd')).toBe(true);
  });
  it('hides incomplete input and renders only valid complete blocks on replay', async () => {
    const { container, rerender } = render(
      <AssistantMarkdown>{'Summary\n' + fence(compare).slice(0, -1)}</AssistantMarkdown>
    );
    expect(container.textContent?.trim()).toBe('Summary');
    rerender(<AssistantMarkdown>{'Summary\n' + fence('root = Bad()')}</AssistantMarkdown>);
    expect(container.textContent).toContain('messages.visualUnavailable');
    rerender(<AssistantMarkdown>{'Summary\n' + fence(compare) + '\nEnd'}</AssistantMarkdown>);
    fireEvent.click(await screen.findByRole('button', { name: 'Wait' }, { timeout: 5000 }));
    expect(screen.getByText('4 days')).toBeTruthy();
    expect(screen.getByText('End')).toBeTruthy();
  });
  it('keeps independent interactive controls for negative series and workflow details', async () => {
    render(<AssistantMarkdown>{fence(trend) + '\n' + fence(steps)}</AssistantMarkdown>);
    fireEvent.click(await screen.findByRole('button', { name: 'Mon · -8 %' }));
    expect(screen.getAllByText('Mon · -8 %')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: '2 · Review' }));
    expect(screen.getByText('Awaiting review')).toBeTruthy();
  });
  it('shows strings literally without instantiating content', async () => {
    const { container } = render(
      <AssistantMarkdown>{fence(steps.replace('Compiled', '<img src=x>'))}</AssistantMarkdown>
    );
    expect(await screen.findByText('<img src=x>')).toBeTruthy();
    expect(container.querySelector('img')).toBeNull();
  });
});
