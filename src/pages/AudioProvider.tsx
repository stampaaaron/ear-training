import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  PropsWithChildren,
} from 'react';
import * as Tone from 'tone';

const PIANO_URLS = { A2: 'A2.wav', A3: 'A3.wav', A4: 'A4.wav', A5: 'A5.wav' };

const AudioContextReact = createContext<{
  getPiano: () => Tone.Sampler | undefined;
  loaded: boolean;
  loadError: Error | null;
  resetAudioIfNeeded: () => Promise<void>;
}>({
  getPiano: () => undefined,
  loaded: false,
  loadError: null,
  resetAudioIfNeeded: async () => {},
});

const loadSampler = () =>
  new Promise<Tone.Sampler>((resolve, reject) => {
    const sampler = new Tone.Sampler({
      urls: PIANO_URLS,
      onload: () => resolve(sampler),
      onerror: reject,
      baseUrl: '/',
    }).toDestination();
  });

export function AudioProvider({ children }: PropsWithChildren) {
  const pianoRef = useRef<Tone.Sampler | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<Error | null>(null);
  const needsReset = useRef(false);
  const detachStateListener = useRef<() => void>(() => {});

  const bindStateListener = () => {
    detachStateListener.current();
    const rawContext = Tone.getContext().rawContext as AudioContext;
    const handleStateChange = () => {
      // iOS can drop real audio output after an interruption (call,
      // Control Center, Bluetooth route change, backgrounding) while the
      // context reports anything other than "running" — flag a rebuild.
      if (rawContext.state !== 'running') needsReset.current = true;
    };
    rawContext.addEventListener('statechange', handleStateChange);
    detachStateListener.current = () =>
      rawContext.removeEventListener('statechange', handleStateChange);
  };

  useEffect(() => {
    let cancelled = false;
    loadSampler()
      .then((sampler) => {
        if (cancelled) return;
        pianoRef.current = sampler;
        bindStateListener();
        setLoaded(true);
      })
      .catch((error) => {
        if (cancelled) return;
        setLoadError(error);
      });

    const handleVisibilityChange = () => {
      // iOS's reported AudioContext state after returning to the
      // foreground can't be trusted (it may say "running" while no audio
      // actually reaches the speaker), so always rebuild on the next play
      // rather than trying to detect the broken state precisely.
      if (document.visibilityState === 'visible') needsReset.current = true;
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange
      );
      detachStateListener.current();
    };
  }, []);

  const resetAudioIfNeeded = async () => {
    if (!needsReset.current) return;
    needsReset.current = false;

    // Closing the old context changes its state too, which must not be taken
    // for another interruption — or every later playback would rebuild again.
    detachStateListener.current();
    pianoRef.current?.dispose();
    pianoRef.current = null;
    Tone.getContext().dispose();
    Tone.setContext(new Tone.Context());
    // Resume immediately, before any awaited work below — iOS only grants
    // a very short window after the triggering tap in which a *new*
    // AudioContext can be resumed; a fetch/decode in between is enough to
    // lose it and leave the context silently stuck suspended.
    await Tone.start();

    // The samples usually come from the cache right away; only announce the
    // reload if it takes long enough to notice, so that the page doesn't jump.
    const announce = setTimeout(() => setLoaded(false), 500);
    setLoadError(null);
    try {
      pianoRef.current = await loadSampler();
      bindStateListener();
      setLoaded(true);
    } catch (error) {
      setLoaded(false);
      setLoadError(error as Error);
    } finally {
      clearTimeout(announce);
    }
  };

  return (
    <AudioContextReact.Provider
      value={{
        getPiano: () => pianoRef.current ?? undefined,
        loaded,
        loadError,
        resetAudioIfNeeded,
      }}
    >
      {children}
    </AudioContextReact.Provider>
  );
}

export function useAudio() {
  return useContext(AudioContextReact);
}
