import { useEffect, useRef } from 'react';
import * as Tone from 'tone';
import { usePlaybackStore } from '../../store/playback';
import classes from './Cadence.module.css';

/**
 * Marker travelling through the bar cards, which have to be the siblings
 * before it. It moves the DOM directly to not render anything per frame.
 */
export function Playhead() {
  const playback = usePlaybackStore((s) => s.cadence);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const line = ref.current;
    const grid = line?.parentElement;
    if (!playback || !line || !grid) return;

    let frame = 0;
    let current: Element | undefined;

    const highlight = (card?: Element) => {
      if (card === current) return;
      current?.removeAttribute('aria-current');
      card?.setAttribute('aria-current', 'true');
      current = card;
    };

    const draw = () => {
      // The audio clock keeps the marker in sync, also after a hidden tab.
      const elapsed = Tone.getContext().currentTime - playback.startTime;
      const position = elapsed / playback.barDuration;
      const bar = Math.floor(position);
      const card = grid.children[playback.firstBar + bar] as
        | HTMLElement
        | undefined;

      if (bar < playback.bars && card) {
        // Includes half of the gap on both sides, to move on without a jump.
        const gap = parseFloat(getComputedStyle(grid).columnGap) || 0;
        const x =
          card.offsetLeft -
          gap / 2 +
          (position - bar) * (card.offsetWidth + gap);

        line.style.transform = `translate(${x}px, ${card.offsetTop}px)`;
        line.style.height = `${card.offsetHeight}px`;
      }

      const playing = bar >= 0 && bar < playback.bars;
      line.style.visibility = playing && card ? 'visible' : 'hidden';
      highlight(playing ? card : undefined);

      if (bar < playback.bars) frame = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(frame);
      line.style.visibility = 'hidden';
      highlight();
    };
  }, [playback]);

  return <div ref={ref} className={classes.playhead} aria-hidden />;
}
