import { Platform } from "react-native";
import { Audio, AVPlaybackStatus, InterruptionModeAndroid, InterruptionModeIOS } from "expo-av";
import * as FileSystem from "expo-file-system";
import type { AudioPlaybackState, AudioTrack, RepeatMode } from "@/types/audio";
import { isTrustedAudioUrl } from "@/constants/reciters";

/**
 * Module-level (NOT a React hook) singleton so playback survives screen
 * navigation and unmounts — components subscribe via `subscribe()` and read
 * `getState()`. `store/audioStore.ts` wraps this for React.
 *
 * Background audio: `staysActiveInBackground` keeps playback going when the
 * app is backgrounded (iOS needs UIBackgroundModes=audio, set in app.json).
 * Lock-screen / notification media controls are NOT provided by expo-av;
 * they would need a native player module (e.g. react-native-track-player)
 * and a development build — documented in docs/FEATURE_STATUS.md.
 */

type Listener = (state: AudioPlaybackState) => void;

export const DOWNLOADS_SUPPORTED = Platform.OS !== "web" && !!FileSystem.documentDirectory;
const DOWNLOAD_DIR = `${FileSystem.documentDirectory ?? ""}noor-audio/`;

let sound: Audio.Sound | null = null;
let listeners: Listener[] = [];
let audioModeConfigured = false;
/** Incremented on every play() so a slow, superseded load can't take over. */
let loadToken = 0;

let state: AudioPlaybackState = {
  currentTrack: null,
  isPlaying: false,
  isBuffering: false,
  positionMillis: 0,
  durationMillis: 0,
  rate: 1.0,
  repeatMode: "off",
  error: null,
};

function setState(partial: Partial<AudioPlaybackState>) {
  state = { ...state, ...partial };
  listeners.forEach((l) => l(state));
}

async function ensureAudioMode() {
  if (audioModeConfigured) return;
  try {
    await Audio.setAudioModeAsync({
      staysActiveInBackground: true,
      playsInSilentModeIOS: true,
      interruptionModeIOS: InterruptionModeIOS.DuckOthers,
      interruptionModeAndroid: InterruptionModeAndroid.DuckOthers,
      shouldDuckAndroid: true,
      allowsRecordingIOS: false,
    });
  } catch {
    // Web and some simulators reject parts of this; playback still works.
  }
  audioModeConfigured = true;
}

const onTrackEndListeners: Array<() => void> = [];
export function onTrackEnd(cb: () => void): () => void {
  onTrackEndListeners.push(cb);
  return () => {
    const idx = onTrackEndListeners.indexOf(cb);
    if (idx >= 0) onTrackEndListeners.splice(idx, 1);
  };
}

function onPlaybackStatusUpdate(status: AVPlaybackStatus) {
  if (!status.isLoaded) {
    if (status.error) {
      setState({ isPlaying: false, isBuffering: false, error: "تعذر تشغيل التلاوة. تحقق من الاتصال وحاول مجددًا." });
    }
    return;
  }

  setState({
    isPlaying: status.isPlaying,
    isBuffering: status.isBuffering,
    positionMillis: status.positionMillis ?? 0,
    durationMillis: status.durationMillis ?? state.durationMillis,
  });

  if (status.didJustFinish) {
    if (state.repeatMode === "one") {
      seek(0).then(() => resume());
    } else {
      onTrackEndListeners.forEach((cb) => cb());
    }
  }
}

export function subscribe(listener: Listener): () => void {
  listeners.push(listener);
  listener(state);
  return () => {
    listeners = listeners.filter((l) => l !== listener);
  };
}

export function getState(): AudioPlaybackState {
  return state;
}

export function localUriFor(reciterId: string, surahNumber: number): string {
  return `${DOWNLOAD_DIR}${reciterId}-surah-${surahNumber}.mp3`;
}

export async function isDownloaded(track: Pick<AudioTrack, "reciterId" | "surahNumber">): Promise<boolean> {
  if (!DOWNLOADS_SUPPORTED) return false;
  try {
    const info = await FileSystem.getInfoAsync(localUriFor(track.reciterId, track.surahNumber));
    return info.exists && (info as any).size !== 0;
  } catch {
    return false;
  }
}

export async function download(track: AudioTrack, onProgress?: (ratio: number) => void): Promise<string> {
  if (!DOWNLOADS_SUPPORTED) throw new Error("DOWNLOADS_UNSUPPORTED");
  if (!isTrustedAudioUrl(track.url)) throw new Error("UNTRUSTED_URL");
  await FileSystem.makeDirectoryAsync(DOWNLOAD_DIR, { intermediates: true }).catch(() => {});
  const uri = localUriFor(track.reciterId, track.surahNumber);
  const tmp = `${uri}.part`;
  const resumable = FileSystem.createDownloadResumable(track.url, tmp, {}, (progress) => {
    if (onProgress && progress.totalBytesExpectedToWrite > 0) {
      onProgress(progress.totalBytesWritten / progress.totalBytesExpectedToWrite);
    }
  });
  const result = await resumable.downloadAsync();
  if (!result || result.status !== 200) {
    await FileSystem.deleteAsync(tmp, { idempotent: true }).catch(() => {});
    throw new Error("DOWNLOAD_FAILED");
  }
  await FileSystem.moveAsync({ from: tmp, to: uri });
  return uri;
}

export async function deleteDownload(track: Pick<AudioTrack, "reciterId" | "surahNumber">): Promise<void> {
  if (!DOWNLOADS_SUPPORTED) return;
  await FileSystem.deleteAsync(localUriFor(track.reciterId, track.surahNumber), { idempotent: true });
}

export async function deleteAllDownloads(): Promise<void> {
  if (!DOWNLOADS_SUPPORTED) return;
  await FileSystem.deleteAsync(DOWNLOAD_DIR, { idempotent: true }).catch(() => {});
}

/** Loads and plays a track. Resolves false (with `state.error` set) instead of throwing. */
export async function play(track: AudioTrack, startAtMillis = 0): Promise<boolean> {
  const token = ++loadToken;
  if (!isTrustedAudioUrl(track.url)) {
    setState({ currentTrack: track, isPlaying: false, isBuffering: false, error: "مصدر الصوت غير موثوق." });
    return false;
  }
  await ensureAudioMode();

  if (sound) {
    const old = sound;
    sound = null;
    old.setOnPlaybackStatusUpdate(null);
    await old.unloadAsync().catch(() => {});
  }

  setState({ currentTrack: track, isBuffering: true, isPlaying: false, positionMillis: startAtMillis, durationMillis: 0, error: null });

  try {
    const local = await isDownloaded(track);
    const source = { uri: local ? localUriFor(track.reciterId, track.surahNumber) : track.url };
    const { sound: newSound } = await Audio.Sound.createAsync(source, {
      shouldPlay: true,
      rate: state.rate,
      shouldCorrectPitch: true,
      positionMillis: startAtMillis,
      progressUpdateIntervalMillis: 500,
    });
    if (token !== loadToken) {
      await newSound.unloadAsync().catch(() => {});
      return false;
    }
    sound = newSound;
    sound.setOnPlaybackStatusUpdate(onPlaybackStatusUpdate);
    setState({ isPlaying: true, isBuffering: false, currentTrack: { ...track, localUri: local ? source.uri : undefined } });
    return true;
  } catch {
    if (token === loadToken) {
      setState({ isPlaying: false, isBuffering: false, error: "تعذر تحميل التلاوة. تحقق من اتصالك بالإنترنت." });
    }
    return false;
  }
}

export async function pause(): Promise<void> {
  if (!sound) return;
  await sound.pauseAsync().catch(() => {});
  setState({ isPlaying: false });
}

export async function resume(): Promise<void> {
  if (!sound) return;
  await sound.playAsync().catch(() => {});
  setState({ isPlaying: true });
}

export async function stop(): Promise<void> {
  loadToken++;
  if (sound) {
    const old = sound;
    sound = null;
    old.setOnPlaybackStatusUpdate(null);
    await old.stopAsync().catch(() => {});
    await old.unloadAsync().catch(() => {});
  }
  setState({ isPlaying: false, isBuffering: false, positionMillis: 0, durationMillis: 0, currentTrack: null, error: null });
}

export function hasLoadedSound(): boolean {
  return sound !== null;
}

export async function seek(positionMillis: number): Promise<void> {
  if (!sound) return;
  const clamped = Math.max(0, state.durationMillis ? Math.min(positionMillis, state.durationMillis - 500) : positionMillis);
  await sound.setPositionAsync(clamped).catch(() => {});
  setState({ positionMillis: clamped });
}

export async function setRate(rate: number): Promise<void> {
  setState({ rate });
  if (!sound) return;
  await sound.setRateAsync(rate, true).catch(() => {});
}

export function setRepeatMode(mode: RepeatMode): void {
  setState({ repeatMode: mode });
}

export const audioService = {
  subscribe,
  getState,
  onTrackEnd,
  play,
  pause,
  resume,
  stop,
  seek,
  setRate,
  setRepeatMode,
  download,
  deleteDownload,
  deleteAllDownloads,
  isDownloaded,
  hasLoadedSound,
  localUriFor,
  DOWNLOADS_SUPPORTED,
};

export default audioService;
