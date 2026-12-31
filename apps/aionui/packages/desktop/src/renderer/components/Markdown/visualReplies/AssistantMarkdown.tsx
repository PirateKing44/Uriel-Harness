import React, { lazy, Suspense, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import MarkdownView from '@renderer/components/Markdown';
import { splitReply, visualText } from './visualProtocol';

const VisualReply = lazy(() => import('./VisualReply'));

class VisualBoundary extends React.Component<React.PropsWithChildren<{ fallback: React.ReactNode }>> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** Opt in only at assistant message sites. Document previews and tool results still show code. */
export default function AssistantMarkdown({ children, ...props }: React.ComponentProps<typeof MarkdownView>) {
  const parts = useMemo(() => splitReply(children), [children]);
  const { t } = useTranslation();
  return (
    <>
      {parts.map((part, i) => {
        if ('text' in part)
          return (
            <MarkdownView key={i} {...props}>
              {part.text}
            </MarkdownView>
          );
        if (!part.complete) return null;
        if (!part.visual) return <small key={i}>{t('messages.visualUnavailable')}</small>;
        const fallback = <div className='whitespace-pre-wrap [overflow-wrap:anywhere]'>{visualText(part.visual)}</div>;
        return (
          <VisualBoundary key={i} fallback={fallback}>
            <Suspense fallback={fallback}>
              <VisualReply visual={part.visual} fallback={fallback} />
            </Suspense>
          </VisualBoundary>
        );
      })}
    </>
  );
}
