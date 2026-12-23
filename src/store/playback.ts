import { create } from 'zustand';
import { CadenceVoicing } from '../model/voiceLeading';

type CadencePlayback = {
  /** Audio context time at which the first bar sounds. */
  startTime: number;
  barDuration: number;
  bars: number;
  /** Bar at which playback starts, if only an excerpt is played. */
  firstBar: number;
};

// Outside of the components, as playback may start before the page showing it
// mounts.
type PlaybackState = {
  cadence: CadencePlayback | null;
  /** The chords which were last played up to their final bar. */
  heard: CadenceVoicing[] | null;
};

export const usePlaybackStore = create<PlaybackState>()(() => ({
  cadence: null,
  heard: null,
}));
