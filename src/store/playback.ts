import { create } from 'zustand';

type CadencePlayback = {
  /** Audio context time at which the first bar sounds. */
  startTime: number;
  barDuration: number;
  bars: number;
};

// Outside of the components, as playback may start before the page showing it
// mounts.
export const usePlaybackStore = create<{ cadence: CadencePlayback | null }>(
  () => ({ cadence: null })
);
