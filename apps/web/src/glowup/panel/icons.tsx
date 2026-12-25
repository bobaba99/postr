/** The line icons of the Glow up panel, and the picture that stands for a topic. */
import type { TopicId } from '@postr/shared';
import { WHITE } from '../drawing/colors';
import { TOPICS } from '../topics';

interface LineIconProps {
  path: string;
  size: number;
  width: number;
}

function LineIcon({ path, size, width }: LineIconProps) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 14 14"
      fill="none"
      stroke="currentColor"
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ display: 'block', flex: 'none' }}
    >
      <path d={path} />
    </svg>
  );
}

export const Caret = () => <LineIcon path="M3.5 5.5 7 9l3.5-3.5" size={13} width={1.7} />;
export const Cross = () => <LineIcon path="M3.6 3.6l6.8 6.8M10.4 3.6l-6.8 6.8" size={12} width={1.7} />;
export const Plus = () => <LineIcon path="M7 2.4v9.2M2.4 7h9.2" size={20} width={1.3} />;

/** The topic's heading icon in its own main color. The markup comes from the app's own drawings. */
export function TopicIcon({ topic, size }: { topic: TopicId; size: number }) {
  const { colors, headingIcon } = TOPICS[topic];
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="-7 -7 14 14"
      style={{ display: 'block', flex: 'none', overflow: 'visible' }}
      dangerouslySetInnerHTML={{ __html: headingIcon(colors.main, WHITE) }}
    />
  );
}
