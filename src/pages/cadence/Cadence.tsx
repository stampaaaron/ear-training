import { Alert, Button, Card, Stack } from '@mantine/core';
import {
  IconChevronRight,
  IconPlayerStop,
  IconRepeat,
  IconX,
} from '@tabler/icons-react';
import { createSearchParams, useNavigate, useSearchParams } from 'react-router';
import { MusicText } from '../../components/MusicText';
import { Shell } from '../../layout/Shell';
import { usePlayer } from '../../player';
import {
  toFunctions,
  useCadenceStore,
  useNextCadence,
} from '../../store/cadence';
import { useSet } from '../../store/sets';
import { useSettings } from '../../store/settings';
import { useAudio } from '../AudioProvider';
import classes from './Cadence.module.css';

export function Cadence() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { set, mode } = useSet(searchParams.get('quizSet') ?? '');

  const globalSettings = useSettings();
  const settings = set?.settings ?? globalSettings;

  const { playCadence, stopAll } = usePlayer(settings);
  const { loaded, loadError } = useAudio();

  const stored = useCadenceStore((s) => s.current);
  const cadence = stored?.setKey === set?.key ? stored : undefined;
  const nextCadence = useNextCadence();

  const backUrl = {
    pathname: '/sets',
    search: createSearchParams({ mode }).toString(),
  };

  const handleNext = () => {
    if (!set) return;
    const next = nextCadence(set.key, toFunctions(set.options), settings);
    if (next) playCadence(next.voicings);
  };

  return (
    <Shell
      title={set?.label}
      backUrl={backUrl}
      onBack={() => {
        stopAll();
        navigate(backUrl);
      }}
    >
      <Stack>
        {loadError && (
          <Alert color="red" title="Sound failed to load" icon={<IconX />}>
            {loadError.message}
          </Alert>
        )}

        <Button.Group w="100%">
          <Button
            flex={1}
            variant="outline"
            leftSection={<IconRepeat size={16} />}
            disabled={!cadence || !loaded}
            onClick={() => cadence && playCadence(cadence.voicings)}
          >
            Replay
          </Button>
          <Button
            flex={1}
            variant="outline"
            leftSection={<IconPlayerStop size={16} />}
            onClick={stopAll}
          >
            Stop
          </Button>
          <Button
            flex={1}
            variant="outline"
            rightSection={<IconChevronRight size={16} />}
            disabled={!set || !loaded}
            onClick={handleNext}
          >
            {cadence ? 'Next' : 'Start'}
          </Button>
        </Button.Group>

        {cadence && (
          <div className={classes.cadenceContainer}>
            {cadence.chords.map((chord, index) => (
              <Card key={index} withBorder padding="xs" ta="center">
                <MusicText>{chord}</MusicText>
              </Card>
            ))}
          </div>
        )}
      </Stack>
    </Shell>
  );
}
