/** TOPIC: the topic in use, and the menu of all topics that it opens. */
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties, FocusEvent, KeyboardEvent, RefObject } from 'react';
import type { PosterLook, TopicId } from '@postr/shared';
import { usePosterStore } from '@/stores/posterStore';
import { TOPIC_IDS, TOPIC_NAMES } from '../look';
import { PanelButton } from './PanelButton';
import { Section } from './Section';
import { chooseTopic } from './clicks';
import { Caret, TopicIcon } from './icons';
import { CHIP, DIM, TEXT, grid, line, type } from './styles';

export function TopicMenu({ look }: { look: PosterLook }) {
  const [isOpen, setIsOpen] = useState(false);
  const whole = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const close = useCallback(() => setIsOpen(false), []);
  const closeAndReturn = useCallback(() => {
    setIsOpen(false);
    opener.current?.focus();
  }, []);
  useClosing(isOpen, whole, close, closeAndReturn);

  // Tab leaves the menu for the next thing in the panel. A click on nothing, or another window, is no such place.
  const closeBehind = ({ relatedTarget }: FocusEvent) => {
    if (relatedTarget && !whole.current?.contains(relatedTarget)) close();
  };
  return (
    <div ref={whole} onBlur={closeBehind} style={{ position: 'relative' }}>
      <Section label="TOPIC" gap={6}>
        <PanelButton
          ref={opener}
          className="postr-glow-chip"
          aria-expanded={isOpen}
          aria-controls={isOpen ? menuId : undefined}
          onClick={() => setIsOpen(!isOpen)}
          style={{ ...line(11), ...type(15, 600, TEXT), width: '100%', height: 44, padding: '0 13px', borderRadius: 8, background: CHIP }}
        >
          <TopicIcon topic={look.topic} size={22} />
          <span>{TOPIC_NAMES[look.topic]}</span>{' '}
          <span style={{ ...line(7), ...type(13, 500, DIM), marginLeft: 'auto' }}>
            {originOf(look)}
            <Caret />
          </span>
        </PanelButton>
      </Section>
      {isOpen && (
        <Topics
          id={menuId}
          current={look.topic}
          onPick={(topic) => {
            chooseTopic(topic);
            closeAndReturn();
          }}
        />
      )}
    </div>
  );
}

/** The title names no topic when the drawing for any topic stands on the poster. */
function originOf({ topic, topicFromTitle }: PosterLook): string {
  if (!topicFromTitle) return 'your choice';
  return topic === 'any' ? '' : 'from your title';
}

/** While the menu is open: a press beside it closes it, Escape closes it alone, and Undo and Redo change the look under it. */
function useClosing(isOpen: boolean, whole: RefObject<HTMLElement | null>, close: () => void, closeAndReturn: () => void): void {
  useEffect(() => {
    if (!isOpen) return undefined;
    const press = ({ target }: PointerEvent) => {
      if (!(target instanceof Node && whole.current?.contains(target))) close();
    };
    const key = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      closeAndReturn();
    };
    // Heard on the way down, because the blocks of the poster keep a press to themselves.
    document.addEventListener('pointerdown', press, true);
    document.addEventListener('keydown', key, true);
    const stopWatchingPoster = usePosterStore.subscribe((now, before) => {
      if (now.doc?.look !== before.doc?.look) closeAndReturn();
    });
    return () => {
      stopWatchingPoster();
      document.removeEventListener('pointerdown', press, true);
      document.removeEventListener('keydown', key, true);
    };
  }, [isOpen, whole, close, closeAndReturn]);
}

const COLUMNS = 2;

const menuStyle: CSSProperties = {
  ...grid(COLUMNS, 2),
  position: 'absolute',
  zIndex: 5,
  top: '100%',
  left: 0,
  right: 0,
  marginTop: 6,
  padding: 7,
  borderRadius: 10,
  border: '1px solid #353548',
  background: '#1d1d2a',
  boxShadow: '0 18px 44px rgba(0, 0, 0, 0.55)',
};

/** Where a key moves from the topic at `at`; undefined for a key that is not the menu's. */
function placeAfter(key: string, at: number, count: number): number | undefined {
  const places: Partial<Record<string, number>> = {
    ArrowRight: at + 1,
    ArrowLeft: at - 1,
    ArrowDown: at + COLUMNS,
    ArrowUp: at - COLUMNS,
    Home: 0,
    End: count - 1,
  };
  return places[key];
}

function Topics({ id, current, onPick }: { id: string; current: TopicId; onPick: (topic: TopicId) => void }) {
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => menu.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus(), []);

  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    const topics = [...event.currentTarget.querySelectorAll('button')];
    const at = topics.findIndex((topic) => topic === document.activeElement);
    const next = event.metaKey || event.ctrlKey || event.altKey ? undefined : placeAfter(event.key, at, topics.length);
    if (next === undefined) return;
    event.preventDefault(); // or the sidebar scrolls
    topics[next]?.focus();
  };
  return (
    <div ref={menu} id={id} role="group" aria-label="Topics" data-postr-takes-escape="" className="postr-glow-pop" onKeyDown={move} style={menuStyle}>
      {TOPIC_IDS.map((topic) => (
        <PanelButton
          key={topic}
          still
          className="postr-glow-row"
          aria-pressed={topic === current}
          tabIndex={-1} // arrows move inside the menu, and Tab leaves it
          onClick={() => onPick(topic)}
          style={{ ...line(9), ...type(13.5, 500, TEXT), height: 36, padding: '0 9px', borderRadius: 6 }}
        >
          <TopicIcon topic={topic} size={19} />
          <span>{TOPIC_NAMES[topic]}</span>
        </PanelButton>
      ))}
    </div>
  );
}
