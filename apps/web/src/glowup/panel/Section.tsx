/** A part of the Look tab under its small capitals: TOPIC, LOOK or COLORS. */
import { useId } from 'react';
import type { ReactNode } from 'react';
import { TEXT, caption, column, line, type } from './styles';

interface SectionProps {
  label: string;
  /** What is chosen now, at the right end of the label. */
  note?: string;
  gap: number;
  children: ReactNode;
}

export function Section({ label, note, gap, children }: SectionProps) {
  const labelId = useId();
  return (
    <div role="group" aria-labelledby={labelId} style={column(gap)}>
      <div style={{ ...line(8), justifyContent: 'space-between', minHeight: 18 }}>
        <span id={labelId} style={caption}>
          {label}
        </span>
        {note && <span style={type(12.5, 500, TEXT)}>{note}</span>}
      </div>
      {children}
    </div>
  );
}
