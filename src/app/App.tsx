import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { playEffect, playMapMusic, setVolumes } from "../audio/audio.ts";
import { navigationStages } from "../content/navigation.ts";
import { type PlayerRecord, type ProgressRecord, type SettingsChange, applyCompletion, loadSave, resetSave, saveCompletion, savePlayer, saveSettings } from "../database/saves.ts";
import { stageStates } from "../game/progress.ts";
import { type Attempt, countStars, earnedRewards, titleFor } from "../game/rewards.ts";
import { lightAt } from "../game/timeOfDay.ts";
import { CreatePlayer } from "../screens/CreatePlayer.tsx";
import { MapScreen } from "../screens/MapScreen.tsx";
import { StartScreen } from "../screens/StartScreen.tsx";
import { WorldScreen } from "../screens/WorldScreen.tsx";
import type { FinishedStage } from "../screens/StageScreen.tsx";

// The shell is large, so it loads only when a stage opens.
const loadStageScreen = () => import("../screens/StageScreen.tsx");
const StageScreen = lazy(() => loadStageScreen().then((m) => ({ default: m.StageScreen })));

type Screen = { name: "start" } | { name: "create" } | { name: "map"; intro: boolean; from: string | null; next: string | null } | { name: "stage"; id: string } | { name: "world"; justFinished: boolean };

const stageIds = navigationStages.map((s) => s.id);

export function App() {
  const [screen, setScreen] = useState<Screen>({ name: "start" });
  const [player, setPlayer] = useState<PlayerRecord | null>(null);
  const [progress, setProgress] = useState<ProgressRecord[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [canSave, setCanSave] = useState(true);

  useEffect(() => {
    loadSave()
      .then((save) => { setPlayer(save.player); setProgress(save.progress); })
      .catch(() => setCanSave(false))
      .finally(() => setLoaded(true));
  }, []);

  // Ready before they are needed, so a screen never opens without its picture
  useEffect(() => {
    for (const name of ["world", "village-scene"]) new Image().src = `./images/${name}.png`;
  }, []);

  const states = useMemo(() => stageStates(stageIds, Object.fromEntries(progress.map((p) => [p.stageId, p.stars]))), [progress]);

  const musicVolume = player?.musicVolume ?? 0.3, effectsVolume = player?.effectsVolume ?? 0.6, muted = player?.muted ?? false;
  useEffect(() => setVolumes(musicVolume, effectsVolume, muted), [musicVolume, effectsVolume, muted]);

  const timeOfDay = player?.timeOfDay ?? "automatic";
  useEffect(() => {
    if (screen.name === "start" || screen.name === "create") return;
    playMapMusic(lightAt(timeOfDay).glow > 0.5, screen.name === "stage");
    if (screen.name === "map") void loadStageScreen();
  }, [screen.name, timeOfDay]);

  const failSave = () => setCanSave(false);

  const create = (name: string, characterId: string) => {
    const created: PlayerRecord = { id: "player", name, characterId, points: 0, coins: 0, musicVolume, effectsVolume, muted, timeOfDay };
    setPlayer(created);
    setProgress([]);
    savePlayer(created).then(() => navigator.storage?.persist?.()).catch(failSave);
    setScreen({ name: "map", intro: true, from: null, next: null });
  };

  const changeSettings = (settings: SettingsChange) => {
    setPlayer((old) => old && { ...old, ...settings });
    if (canSave) saveSettings(settings).catch(failSave);
  };

  const finishStage = async (stageId: string, attempt: Attempt): Promise<FinishedStage> => {
    const stage = navigationStages.find((s) => s.id === stageId)!;
    const stars = countStars(stage, attempt), earned = earnedRewards(stage, attempt);
    const oldTitle = titleFor(player!.points);
    const inMemory = () => applyCompletion(player!, progress.find((p) => p.stageId === stageId), stageId, stars, earned);
    const result = canSave
      ? await saveCompletion(stageId, stars, earned).catch(() => { failSave(); return inMemory(); })
      : inMemory();
    setPlayer((old) => old && { ...old, points: result.player.points, coins: result.player.coins });
    setProgress((old) => [...old.filter((p) => p.stageId !== stageId), result.progress]);
    const title = titleFor(result.player.points);
    return { stars, items: result.items, newTitle: title === oldTitle ? null : title };
  };

  const reset = async () => {
    await resetSave().catch(failSave);
    setPlayer(null);
    setProgress([]);
    setScreen({ name: "start" });
  };

  /** Back to the map. After a first completion the character walks to the next stage, or the world map opens. */
  const leaveStage = (id: string, firstCompletion: boolean) => {
    const next = firstCompletion ? stageIds[stageIds.indexOf(id) + 1] ?? null : null;
    if (firstCompletion) playEffect("unlock");
    if (firstCompletion && !next) return setScreen({ name: "world", justFinished: true });
    setScreen({ name: "map", intro: false, from: id, next });
  };

  const lastPlace = () => {
    const completed = stageIds.filter((id) => states[id].state === "completed");
    return stageIds.find((id) => states[id].state === "current" && completed.length > 0) ?? completed.at(-1) ?? null;
  };

  return (
    <>
      {!canSave && <p className="save-warning" role="status">This browser is blocking storage, so your progress will not be saved.</p>}
      {screen.name === "start" && (
        <StartScreen ready={loaded} playerName={player?.name ?? null} onStart={() => {
          playEffect("click");
          setScreen(player ? { name: "world", justFinished: false } : { name: "create" });
        }} />
      )}
      {screen.name === "create" && <CreatePlayer onCreate={create} />}
      {screen.name === "world" && player && (
        <WorldScreen player={player} states={states} justFinished={screen.justFinished} onSettings={changeSettings} onReset={reset}
          onEnter={() => setScreen({ name: "map", intro: false, from: lastPlace(), next: null })} />
      )}
      {screen.name === "map" && player && (
        <MapScreen player={player} states={states} intro={screen.intro} from={screen.from} next={screen.next}
          onOpenStage={(id) => setScreen({ name: "stage", id })} onWorld={() => setScreen({ name: "world", justFinished: false })} onSettings={changeSettings} onReset={reset} />
      )}
      {screen.name === "stage" && player && (
        <Suspense fallback={<p className="loading">Opening the terminal…</p>}>
          <StageScreen key={screen.id} stage={navigationStages.find((s) => s.id === screen.id)!} number={stageIds.indexOf(screen.id) + 1}
            player={player} alreadyCompleted={states[screen.id].state === "completed"}
            onFinish={(attempt) => finishStage(screen.id, attempt)} onLeave={(first) => leaveStage(screen.id, first)} />
        </Suspense>
      )}
    </>
  );
}
