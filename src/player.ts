import * as Tone from 'tone';
import { Interval, intervalDistanceMap } from './model/interval';
import { defaultSettings, Settings } from './store/settings';
import { usePlaybackStore } from './store/playback';
import { QuizOption, QuizMode } from './model/quiz';
import { CadenceVoicing } from './model/voiceLeading';
import { useAudio } from './pages/AudioProvider';
import { resolveVoicingOctaveIntervals, Voicing } from './model/voicing';

export enum PlaybackMode {
  ascending = 'ascending',
  descending = 'descending',
  harmonic = 'harmonic',
}

export const playbackModeTranslationMap: Record<PlaybackMode, string> = {
  ascending: 'Ascending',
  descending: 'Descending',
  harmonic: 'Harmonic',
};

export const getRandomMidiNote = ([start, end]: [number, number]) => {
  return Math.floor(Math.random() * (end - start) + start);
};

export const usePlayer = ({
  noteToNoteDelay,
  releaseDelay,
  delayBetweenModes,
  startNoteRange,
  playBackModes,
  cadenceTempo = defaultSettings.cadenceTempo,
  cadenceBassVolume = defaultSettings.cadenceBassVolume,
}: Settings) => {
  const { getPiano, resetAudioIfNeeded } = useAudio();

  const stopAll = () => {
    const transport = Tone.getTransport();
    transport.cancel();
    transport.stop();
    usePlaybackStore.setState({ cadence: null });
    getPiano()?.releaseAll(Tone.now());
  };

  const playIntervals = async (
    chord: Interval[][] | Interval[],
    startNote = getRandomMidiNote(startNoteRange),
    sustained = true,
    modes: PlaybackMode[] = playBackModes
  ) => {
    await resetAudioIfNeeded();
    await Tone.start();
    await Tone.loaded();

    stopAll();
    Tone.getTransport().position = 0;

    const octaves = (Array.isArray(chord[0]) ? chord : [chord]) as Interval[][];

    let notes = octaves.flatMap((intervals, index) =>
      intervals.map((note) =>
        Tone.Frequency(startNote, 'midi')
          .transpose(intervalDistanceMap[note] + index * 12)
          .toNote()
      )
    );

    let offset = 0;

    modes.forEach((mode) => {
      // TODO lautstärke

      switch (mode) {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        case 'descending':
          notes = notes.reverse();
        // falls through
        case 'ascending':
          if (sustained) {
            notes.forEach((note, index) => {
              const t = offset + index * noteToNoteDelay;
              Tone.getTransport().schedule((time) => {
                getPiano()?.triggerAttack(note, time, 0.8);
              }, t);
            });
            offset = offset + notes.length * noteToNoteDelay + releaseDelay;
            Tone.getTransport().schedule((time) => {
              getPiano()?.releaseAll(time);
            }, offset);
          } else {
            notes.forEach((note, index) => {
              const t = offset + index * noteToNoteDelay;
              Tone.getTransport().schedule((time) => {
                getPiano()?.triggerAttackRelease(note, releaseDelay, time, 0.8);
              }, t);
            });
            offset = offset + notes.length * noteToNoteDelay + releaseDelay;
          }

          break;
        case 'harmonic':
          Tone.getTransport().schedule((time) => {
            getPiano()?.triggerAttack(notes, time, 0.8);
          }, offset);
          offset += releaseDelay;
          Tone.getTransport().schedule((time) => {
            getPiano()?.releaseAll(time);
          }, offset);
          break;
        default:
          break;
      }
      offset += delayBetweenModes;
    });

    Tone.getTransport().start();
  };

  const playCadence = async (
    cadence: CadenceVoicing[],
    // Where the chords sit in the full cadence, if this is only an excerpt.
    firstBar = 0
  ) => {
    await resetAudioIfNeeded();
    await Tone.start();
    await Tone.loaded();

    stopAll();
    Tone.getTransport().position = 0;

    const barDuration = (4 * 60) / cadenceTempo;
    let offset = 0;

    cadence.forEach(({ bass, upper }) => {
      const bassNote = Tone.Frequency(bass, 'midi').toNote();
      const upperNotes = upper.map((note) =>
        Tone.Frequency(note, 'midi').toNote()
      );

      Tone.getTransport().schedule((time) => {
        getPiano()?.triggerAttack(bassNote, time, cadenceBassVolume);
        getPiano()?.triggerAttack(upperNotes, time, 0.8);
      }, offset);
      offset += barDuration;
      Tone.getTransport().schedule((time) => {
        getPiano()?.releaseAll(time);
      }, offset);
    });

    // Stopping cancels these. Reaching the last bar is enough to count as
    // heard.
    Tone.getTransport().schedule(() => {
      usePlaybackStore.setState({ heard: cadence });
    }, offset - barDuration);
    Tone.getTransport().schedule(() => {
      usePlaybackStore.setState({ cadence: null });
    }, offset);

    const startTime = Tone.now();
    Tone.getTransport().start(startTime);
    usePlaybackStore.setState({
      cadence: { startTime, barDuration, bars: cadence.length, firstBar },
    });
  };

  const handlePlayOption = <M extends QuizMode>(
    mode: M,
    quizOption: QuizOption<M>,
    startNote?: number,
    voicing?: Voicing
  ) => {
    switch (mode) {
      case QuizMode.chords: {
        const chordIntervals = (quizOption as QuizOption<QuizMode.chords>)
          .intervals;

        const intervals = voicing
          ? resolveVoicingOctaveIntervals(chordIntervals, voicing)
          : chordIntervals;

        playIntervals(intervals, startNote);

        break;
      }
      case QuizMode.intervals:
        playIntervals(
          ['1', (quizOption as QuizOption<QuizMode.intervals>).interval],
          startNote
        );
        break;
      case QuizMode.scales:
        playIntervals(
          [...(quizOption as QuizOption<QuizMode.scales>).intervals, '8'],
          startNote,
          false,
          playBackModes.filter((mode) => mode !== PlaybackMode.harmonic)
        );
        break;
      default:
        break;
    }
  };

  return {
    playIntervals,
    handlePlayOption,
    getRandomMidiNote,
    playCadence,
    stopAll,
  };
};
