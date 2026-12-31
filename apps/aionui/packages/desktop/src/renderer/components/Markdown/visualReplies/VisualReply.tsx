import React, { useState } from 'react';
import { Button } from '@arco-design/web-react';
import { createLibrary, defineComponent, Renderer } from '@openuidev/react-lang';
import { z } from 'zod/v4';
import type { Visual } from './visualProtocol';
import styles from './VisualReply.module.css';

function Choices({
  labels,
  selected,
  select,
}: {
  labels: string[];
  selected: number;
  select: (index: number) => void;
}) {
  return (
    <div className={styles.choices}>
      {labels.map((label, i) => (
        <Button
          key={i}
          type={i === selected ? 'primary' : 'secondary'}
          aria-pressed={i === selected}
          onClick={() => select(i)}
        >
          {label}
        </Button>
      ))}
    </div>
  );
}

const strings = z.array(z.string());
const Compare = defineComponent({
  name: 'Compare',
  description: 'Compare options one criterion at a time.',
  props: z.object({ title: z.string(), options: strings, rows: strings, cells: z.array(strings) }),
  component: function CompareView({ props: { title, options, rows, cells } }) {
    const [row, setRow] = useState(0);
    return (
      <section className={styles.card} aria-label={title}>
        <strong>{title}</strong>
        <Choices labels={rows} selected={row} select={setRow} />
        <dl aria-live='polite'>
          {options.map((option, i) => (
            <div key={i} className={styles.entry}>
              <dt>{option}</dt>
              <dd>{cells[row][i]}</dd>
            </div>
          ))}
        </dl>
      </section>
    );
  },
});
const Steps = defineComponent({
  name: 'Steps',
  description: 'Inspect a sequence of steps.',
  props: z.object({ title: z.string(), labels: strings, details: strings }),
  component: function StepsView({ props: { title, labels, details } }) {
    const [active, setActive] = useState(0);
    return (
      <section className={styles.card} aria-label={title}>
        <strong>{title}</strong>
        <Choices labels={labels.map((s, i) => String(i + 1) + ' · ' + s)} selected={active} select={setActive} />
        <div className={styles.detail} aria-live='polite'>
          {details[active]}
        </div>
      </section>
    );
  },
});
const Trend = defineComponent({
  name: 'Trend',
  description: 'Explore a numeric series.',
  props: z.object({ title: z.string(), labels: strings, values: z.array(z.number()), unit: z.string() }),
  component: function TrendView({ props: { title, labels, values, unit } }) {
    const [selected, setSelected] = useState(values.length - 1);
    const low = Math.min(...values),
      high = Math.max(...values);
    const points = values.map((v, i) => [
      (i * 300) / (values.length - 1),
      high === low ? 50 : 95 - 90 * ((v - low) / (high - low)),
    ]);
    const format = (i: number) => String(values[i]) + (unit ? ' ' + unit : '');
    return (
      <section className={styles.card} aria-label={title}>
        <strong>{title}</strong>
        <div className={styles.reading} aria-live='polite'>
          {labels[selected]} · {format(selected)}
        </div>
        <svg viewBox='-6 -2 312 104' aria-hidden='true' className={styles.chart}>
          <polyline
            fill='none'
            stroke='currentColor'
            strokeWidth='2'
            strokeLinejoin='round'
            points={points.map((p) => p.join(',')).join(' ')}
          />
          <circle cx={points[selected][0]} cy={points[selected][1]} r='4' fill='currentColor' />
        </svg>
        <div className={styles.series}>
          {labels.map((label, i) => (
            <Button
              key={i}
              type={selected === i ? 'primary' : 'secondary'}
              aria-pressed={selected === i}
              onClick={() => setSelected(i)}
            >
              {label} · {format(i)}
            </Button>
          ))}
        </div>
      </section>
    );
  },
});

const library = createLibrary({ root: 'Compare', components: [Compare, Steps, Trend] });
export default function VisualReply({ visual, fallback }: { visual: Visual; fallback: React.ReactNode }) {
  const [failed, setFailed] = useState(false);
  const source = 'root = ' + visual.name + '(' + visual.args.map((arg) => JSON.stringify(arg)).join(',') + ')';
  return failed ? (
    fallback
  ) : (
    <Renderer
      key={source}
      library={library}
      response={source}
      isStreaming={false}
      onError={(errors) => {
        if (errors.length) setFailed(true);
      }}
    />
  );
}
