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

/** A round arrow: once more. */
export const Again = () => <LineIcon path="M11.7 7.4a4.8 4.8 0 1 1-1.3-3.7M10.9 1.4v2.7H8.2" size={15} width={1.5} />;

/** A lock, and the same one open. */
export const Locked = () => <LineIcon path="M3.2 6.4h7.6v5.4H3.2zM4.9 6.4V4.3a2.1 2.1 0 0 1 4.2 0v2.1" size={14} width={1.5} />;
export const Unlocked = () => <LineIcon path="M3.2 6.4h7.6v5.4H3.2zM4.9 6.4V4a2.1 2.1 0 0 1 4-.9" size={14} width={1.3} />;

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
