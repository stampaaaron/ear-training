import {
  Alert,
  Button,
  Card,
  Group,
  SegmentedControl,
  Stack,
  Switch,
  Text,
} from '@mantine/core';
import { useIntersection, useMediaQuery } from '@mantine/hooks';
import {
  IconCheck,
  IconChevronRight,
  IconEye,
  IconInfoCircle,
  IconPlayerPause,
  IconPlayerPlay,
  IconPlayerStop,
  IconRepeat,
  IconVolume,
  IconX,
} from '@tabler/icons-react';
import { useEffect, useRef, useState } from 'react';
import { createSearchParams, useNavigate, useSearchParams } from 'react-router';
import { MusicText } from '../../components/MusicText';
import { OptionsGrid } from '../../components/OptionsGrid';
import { Shell } from '../../layout/Shell';
import {
  canCheck,
  isAllCorrect,
  isComplete,
  isLocked,
  Verdict,
} from '../../helper/answers';
import { ChordFunction, chordFunctions } from '../../model/cadence';
import { getChordSymbol } from '../../model/chordNames';
import { QuizMode, QuizOption } from '../../model/quiz';
import { usePlayer } from '../../player';
import {
  answerGap,
  check,
  revealActiveGap,
  selectGap,
  toFunctions,
  useCadenceStore,
  useNextCadence,
} from '../../store/cadence';
import { useSet } from '../../store/sets';
import { defaultSettings, useSettings } from '../../store/settings';
import { useAudio } from '../AudioProvider';
import quizClasses from '../quiz/Quiz.module.css';
import classes from './Cadence.module.css';
import { CadenceVoicing } from '../../model/voiceLeading';
import { usePlaybackStore } from '../../store/playback';
import { Playhead } from './Playhead';

const verdictColors: Record<Verdict, string> = {
  correct: 'green',
  wrong: 'red',
  revealed: 'orange',
  confirmed: 'green',
};

export function Cadence() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { set, mode } = useSet(searchParams.get('quizSet') ?? '');

  const globalSettings = useSettings();
  const settings = { ...defaultSettings, ...(set?.settings ?? globalSettings) };
  const autoPlayNext = useSettings((s) => s.autoPlayNext);
  const chordSymbols = useSettings((s) => s.chordSymbols);

  const { playCadence, stopAll } = usePlayer(settings);
  const { loaded, loadError } = useAudio();

  const stored = useCadenceStore((s) => s.current);
  const cadence = stored?.setKey === set?.key ? stored : undefined;
  const nextCadence = useNextCadence();

  const complete = !!cadence && isComplete(cadence);
  // Revealed answers are worth a look, so only a solved one moves on by itself.
  const solved = !!cadence && isAllCorrect(cadence);
  const countVerdicts = (verdict: Verdict) =>
    cadence?.gaps.filter((gap) => cadence.verdicts[gap] === verdict).length ??
    0;
  const correctCount = countVerdicts('correct');
  const wrongCount = countVerdicts('wrong');
  const revealedCount = countVerdicts('revealed');
  const confirmedCount = countVerdicts('confirmed');
  // A revealed answer which had already been right counts as correct.
  const rightCount = correctCount + confirmedCount;
  const allRevealed = revealedCount + confirmedCount;
  const revealedNote = allRevealed ? `, ${allRevealed} revealed` : '';
  const score = `${rightCount}/${cadence?.gaps.length} correct${revealedNote}`;
  const activeLocked = !!cadence && isLocked(cadence, cadence.activeGap);

  const { ref: stickySentinelRef, entry } = useIntersection({
    rootMargin: '-64px 0px 0px 0px',
  });
  const isStuck = !!entry && !entry.isIntersecting;
  const isMobile = useMediaQuery('(max-width: 800px)', false, {
    getInitialValueInEffect: false,
  });

  const backUrl = {
    pathname: '/sets',
    search: createSearchParams({ mode }).toString(),
  };

  const handleNext = () => {
    if (!set) return;
    const next = nextCadence(set.key, toFunctions(set.options), settings);
    if (next) playCadence(next.voicings);
  };

  const nextRef = useRef(handleNext);
  useEffect(() => {
    nextRef.current = handleNext;
  });

  useEffect(() => {
    if (!solved || !autoPlayNext) return;
    const timeout = setTimeout(() => nextRef.current(), 2500);
    return () => clearTimeout(timeout);
  }, [solved, autoPlayNext]);

  // Same button objects as in the set, in the order of the vocabulary.
  const options = [...((set?.options ?? []) as QuizOption[])].sort(
    (a, b) =>
      chordFunctions.indexOf(toFunctions([a])[0]) -
      chordFunctions.indexOf(toFunctions([b])[0])
  );
  const activeAnswer = cadence?.answers[cadence.activeGap];
  const activeVerdict = cadence?.verdicts[cadence.activeGap];

  const playing = usePlaybackStore((s) => !!s.cadence);
  // Excerpts are only offered once the whole cadence has been heard. Kept
  // here, because playing an excerpt replaces the last heard chords.
  const heardAll = usePlaybackStore(
    (s) => !!cadence && s.heard === cadence.voicings
  );
  const [heardVoicings, setHeardVoicings] = useState<CadenceVoicing[]>();
  if (heardAll && heardVoicings !== cadence?.voicings) {
    setHeardVoicings(cadence?.voicings);
  }
  const heardOnce = !!cadence && heardVoicings === cadence.voicings;

  // A given or finished bar picked to listen to. It is remembered per cadence,
  // so it does not carry over to the next one. Without one, the active gap is
  // what is selected.
  const [picked, setPicked] = useState<{
    voicings: CadenceVoicing[];
    bar: number;
  }>();
  const pickedBar =
    cadence && picked?.voicings === cadence.voicings ? picked.bar : undefined;
  const selectedBar = pickedBar ?? (complete ? undefined : cadence?.activeGap);

  // Once heard, the replay button follows the selected bar: three bars around
  // it, the last three for the final bar, everything from the first one.
  const excerptStart =
    cadence && heardOnce && selectedBar
      ? Math.min(selectedBar - 1, cadence.chords.length - 3)
      : undefined;

  // Revealing is only offered for a gap the player has tapped. Moving on to the
  // next gap or selecting another bar takes it away again.
  const [tapped, setTapped] = useState<{
    voicings: CadenceVoicing[];
    gap: number;
  }>();
  const offerReveal =
    !!cadence &&
    pickedBar === undefined &&
    !activeLocked &&
    tapped?.voicings === cadence.voicings &&
    tapped.gap === cadence.activeGap;

  const replay = () => {
    if (!cadence) return;
    if (excerptStart === undefined) playCadence(cadence.voicings);
    else
      playCadence(
        cadence.voicings.slice(excerptStart, excerptStart + 3),
        excerptStart
      );
  };

  const replayLabel =
    excerptStart !== undefined
      ? `Bars ${excerptStart + 1}–${excerptStart + 3}`
      : 'Replay';

  // The first chord is the tonic, so its bass note gives the key.
  const label = (chordFunction: ChordFunction) =>
    chordSymbols && cadence
      ? getChordSymbol(chordFunction, cadence.voicings[0].bass)
      : chordFunction;

  const playbackControls = (
    <Button.Group w="100%">
      <Button
        flex={1}
        variant="outline"
        leftSection={
          playing ? <IconPlayerStop size={16} /> : <IconRepeat size={16} />
        }
        disabled={!cadence || !loaded}
        onClick={() => {
          if (playing) stopAll();
          else replay();
        }}
      >
        {playing ? 'Stop' : replayLabel}
      </Button>
      <Button
        flex={1}
        variant="outline"
        rightSection={<IconChevronRight size={16} />}
        disabled={!cadence || !loaded || (solved && autoPlayNext)}
        onClick={handleNext}
      >
        {complete && !(solved && autoPlayNext) ? 'Next' : 'Skip'}
      </Button>
    </Button.Group>
  );

  return (
    <Shell
      title={set?.label}
      noContentGap
      backUrl={backUrl}
      onBack={() => {
        stopAll();
        navigate(backUrl);
      }}
      rightSection={
        <Switch
          labelPosition="left"
          onLabel={<IconPlayerPlay size={12} />}
          offLabel={<IconPlayerPause size={12} />}
          checked={autoPlayNext}
          onChange={({ target: { checked } }) =>
            useSettings.setState({ autoPlayNext: checked })
          }
          label="Autoplay next"
        />
      }
      footer={isMobile ? playbackControls : undefined}
    >
      <div ref={stickySentinelRef} className={quizClasses.sentinel} />
      <Stack
        bg="white"
        px="lg"
        py="sm"
        gap="xs"
        className={quizClasses.stickyBar}
        data-stuck={isStuck || undefined}
      >
        {loadError && (
          <Alert color="red" title="Sound failed to load" icon={<IconX />}>
            {loadError.message}
          </Alert>
        )}
        {!loaded && !loadError && (
          <Alert color="blue" title="Loading sounds…" icon={<IconVolume />} />
        )}
        {!cadence && (
          <Button disabled={!set || !loaded} onClick={handleNext}>
            Start
          </Button>
        )}

        {cadence && (
          <>
            <div className={classes.cadenceContainer}>
              {cadence.chords.map((chord, index) => {
                const isGap = cadence.gaps.includes(index);
                const answer = cadence.answers[index];
                const verdict = cadence.verdicts[index];
                const editable = isGap && !isLocked(cadence, index);
                const active = editable && cadence.activeGap === index;
                const selected = selectedBar === index;
                const color = verdict
                  ? verdictColors[verdict]
                  : selected || active || answer
                    ? 'blue'
                    : undefined;

                return (
                  <Card
                    key={index}
                    component="button"
                    type="button"
                    withBorder
                    padding={6}
                    ta="center"
                    aria-label={`Bar ${index + 1}${editable ? ', open' : ''}`}
                    aria-pressed={selected}
                    disabled={!editable && !heardOnce}
                    onClick={() => {
                      if (editable) {
                        setTapped({ voicings: cadence.voicings, gap: index });
                        setPicked(undefined);
                        selectGap(index);
                      } else {
                        setPicked({
                          voicings: cadence.voicings,
                          bar: index,
                        });
                      }
                    }}
                    bg={verdict ? `${color}.0` : isGap ? 'white' : 'gray.1'}
                    style={{
                      cursor: editable || heardOnce ? 'pointer' : 'default',
                      // Right, but with help: green with an orange frame.
                      borderColor:
                        verdict === 'confirmed'
                          ? 'var(--mantine-color-orange-6)'
                          : color
                            ? `var(--mantine-color-${color}-6)`
                            : undefined,
                      borderStyle: editable && !answer ? 'dashed' : 'solid',
                      // Drawn outside of the layout: a wider border would move
                      // everything below on selection.
                      outline: selected
                        ? `1px solid var(--mantine-color-${verdict === 'confirmed' ? 'orange' : (color ?? 'blue')}-6)`
                        : undefined,
                    }}
                  >
                    {(verdict === 'confirmed' || verdict === 'revealed') && (
                      <IconEye
                        size={11}
                        color="var(--mantine-color-orange-7)"
                        style={{ position: 'absolute', top: 1, right: 1 }}
                        aria-label="Revealed"
                      />
                    )}
                    <Text c={isGap && !answer ? 'dimmed' : undefined}>
                      {!isGap ? (
                        <MusicText>{label(chord)}</MusicText>
                      ) : answer ? (
                        <MusicText>{label(answer)}</MusicText>
                      ) : (
                        '?'
                      )}
                    </Text>
                  </Card>
                );
              })}
              <Playhead />
            </div>

            {complete ? (
              <Alert
                color={solved ? 'green' : 'orange'}
                icon={solved ? <IconCheck /> : <IconInfoCircle />}
                py={6}
                styles={{ wrapper: { alignItems: 'center' } }}
              >
                <Group gap="xs" mih={26} wrap="nowrap">
                  <Text size="sm" fw={700}>
                    {solved
                      ? 'All correct'
                      : correctCount + confirmedCount
                        ? score
                        : 'Solution'}
                  </Text>
                  <Button
                    size="compact-sm"
                    ml="auto"
                    style={{ flexShrink: 0 }}
                    px={8}
                    color={solved ? 'green' : 'orange'}
                    rightSection={<IconChevronRight size={14} />}
                    disabled={!loaded}
                    onClick={handleNext}
                  >
                    Next
                  </Button>
                </Group>
              </Alert>
            ) : (
              // The same box as in the other quizzes, one row high. It keeps its
              // height, so nothing moves when a button appears.
              <Alert
                color={wrongCount ? 'red' : 'blue'}
                icon={
                  wrongCount ? <IconX /> : playing ? <IconVolume /> : undefined
                }
                py={6}
                styles={{ wrapper: { alignItems: 'center' } }}
              >
                <Group justify="space-between" gap="xs" mih={26}>
                  <Text size="sm">
                    {wrongCount > 0
                      ? score
                      : playing
                        ? 'Listen'
                        : cadence.gaps.some((gap) => !cadence.answers[gap]) &&
                          'Fill the gaps'}
                  </Text>
                  <Group gap="xs" ml="auto">
                    {offerReveal && (
                      <Button
                        size="compact-sm"
                        variant="subtle"
                        onClick={() => {
                          setPicked(undefined);
                          revealActiveGap();
                        }}
                      >
                        Reveal bar
                      </Button>
                    )}
                    {canCheck(cadence) && (
                      <Button
                        size="compact-sm"
                        onClick={() => {
                          setPicked(undefined);
                          check();
                        }}
                      >
                        Check answers
                      </Button>
                    )}
                  </Group>
                </Group>
              </Alert>
            )}
          </>
        )}
        {!isMobile && playbackControls}
      </Stack>

      {cadence && (
        <SegmentedControl
          size="xs"
          ml="auto"
          mb="xs"
          display="flex"
          w="fit-content"
          aria-label="Chord names"
          data={[
            { value: 'degrees', label: 'I II V' },
            { value: 'symbols', label: 'C Dm G' },
          ]}
          value={chordSymbols ? 'symbols' : 'degrees'}
          onChange={(value) =>
            useSettings.setState({ chordSymbols: value === 'symbols' })
          }
        />
      )}

      {cadence && (
        <OptionsGrid
          getName={(option) => label(option.name)}
          quizMode={QuizMode.cadences}
          availableOptions={options as QuizOption<QuizMode.cadences>[]}
          value={
            options.filter(
              (o) => o.name === activeAnswer
            ) as QuizOption<QuizMode.cadences>[]
          }
          isDisabled={() => complete}
          resolveColor={(option) =>
            activeVerdict === 'wrong' && option.name === activeAnswer
              ? 'red'
              : undefined
          }
          onSelect={(option) => {
            setPicked(undefined);
            answerGap(option.name);
          }}
        />
      )}
    </Shell>
  );
}
