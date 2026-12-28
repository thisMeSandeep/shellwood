import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { playEffect, playMapMusic, setVolumes } from "../audio/audio.ts";
import { places } from "../content/openPlaces.ts";
import type { ShopItem } from "../content/shop.ts";
import { type PlayerRecord, type ProgressRecord, type SettingsChange, applyCompletion, loadSave, resetSave, saveCompletion, savePlayer, savePurchase, saveSettings } from "../database/saves.ts";
import { type StageStates, isFinished, stageStates } from "../game/progress.ts";
import { type Attempt, countStars, earnedRewards, titleFor } from "../game/rewards.ts";
import { type Look, applyPurchase } from "../game/shop.ts";
import { lightAt } from "../game/timeOfDay.ts";
import { willItRain } from "../game/weather.ts";
import { CreatePlayer } from "../screens/CreatePlayer.tsx";
import { MapScreen } from "../screens/MapScreen.tsx";
import { StartScreen } from "../screens/StartScreen.tsx";
import { StoryScreen } from "../screens/StoryScreen.tsx";
import { WorldScreen } from "../screens/WorldScreen.tsx";
import type { FinishedStage } from "../screens/StageScreen.tsx";
import { openAll } from "./openAll.ts";
import type { BarProps } from "./TopBar.tsx";

// The shell is large, so it loads only when a stage opens.
const loadStageScreen = () => import("../screens/StageScreen.tsx");
const StageScreen = lazy(() => loadStageScreen().then((m) => ({ default: m.StageScreen })));

type Screen = { name: "start" } | { name: "create" } | { name: "story"; isNew: boolean } | { name: "map"; placeId: string; intro: boolean; from: string | null; next: string | null; justDone: string | null } | { name: "stage"; id: string } | { name: "world"; justFinished: string | null };

const allStages = places.flatMap((p) => p.stages);
const placeOfStage = (id: string) => places.find((p) => p.stages.some((s) => s.id === id))!;

export function App() {
  const [screen, setScreen] = useState<Screen>({ name: "start" });
  const [player, setPlayer] = useState<PlayerRecord | null>(null);
  const [progress, setProgress] = useState<ProgressRecord[]>([]);
  const [owned, setOwned] = useState<string[]>([]);
  const [raining, setRaining] = useState(false); // stays the same until the player leaves for the world map
  const [loaded, setLoaded] = useState(false);
  const [canSave, setCanSave] = useState(true);

  const readSave = () => loadSave().then((save) => { setPlayer(save.player); setProgress(save.progress); setOwned(save.owned); });
  useEffect(() => {
    readSave()
      .catch(() => setCanSave(false))
      .finally(() => setLoaded(true));
  }, []);

  // Ready before they are needed, so a screen never opens without its picture
  useEffect(() => {
    for (const name of ["world", "village-scene"]) new Image().src = `./images/${name}.png`;
  }, []);

  const states = useMemo(() => {
    const stars = Object.fromEntries(progress.map((p) => [p.stageId, p.stars]));
    return Object.assign({}, ...places.map((p) => stageStates(p.stages.map((s) => s.id), stars, openAll))) as StageStates;
  }, [progress]);

  const musicVolume = player?.musicVolume ?? 0.3, effectsVolume = player?.effectsVolume ?? 0.6, muted = player?.muted ?? false;
  useEffect(() => setVolumes(musicVolume, effectsVolume, muted), [musicVolume, effectsVolume, muted]);

  const timeOfDay = player?.timeOfDay ?? "automatic";
  useEffect(() => {
    if (screen.name === "start" || screen.name === "create") return;
    playMapMusic(screen.name === "story" || lightAt(timeOfDay).glow > 0.5, screen.name === "stage", raining && screen.name === "map");
    if (screen.name === "map") void loadStageScreen();
  }, [screen.name, timeOfDay, raining]);

  const failSave = () => setCanSave(false);

  const create = (name: string, characterId: string) => {
    const created: PlayerRecord = { id: "player", name, characterId, outfitId: "traveller", points: 0, coins: 0, musicVolume, effectsVolume, muted, timeOfDay };
    setPlayer(created);
    setRaining(false); // the first visit is always dry
    setProgress([]);
    setOwned([]);
    savePlayer(created).then(() => navigator.storage?.persist?.()).catch(failSave);
    setScreen({ name: "story", isNew: true });
  };

  const changeSettings = (settings: SettingsChange) => {
    setPlayer((old) => old && { ...old, ...settings });
    if (canSave) saveSettings(settings).catch(failSave);
  };

  const finishStage = async (stageId: string, attempt: Attempt): Promise<FinishedStage> => {
    const stage = allStages.find((s) => s.id === stageId)!;
    const stars = countStars(stage, attempt), earned = earnedRewards(stage, attempt, places.indexOf(placeOfStage(stageId)) + 1);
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

  /** Buys an item and puts it on. */
  const buy = async (item: ShopItem): Promise<boolean> => {
    const inMemory = () => applyPurchase(player!, owned, item);
    const bought = canSave ? await savePurchase(item).catch(() => { failSave(); return inMemory(); }) : inMemory();
    if (!bought) { // the save changed somewhere else, such as in a second tab
      if (canSave) await readSave().catch(failSave);
      return false;
    }
    setPlayer((old) => old && { ...old, coins: bought.coins, characterId: bought.characterId, outfitId: bought.outfitId });
    setOwned((old) => [...old, item.id]);
    return true;
  };

  const wear = (look: Look) => {
    setPlayer((old) => old && { ...old, ...look });
    if (canSave) saveSettings(look).catch(failSave);
  };

  const reset = async () => {
    await resetSave().catch(failSave);
    setPlayer(null);
    setProgress([]);
    setOwned([]);
    setScreen({ name: "start" });
  };

  /** Back to the map. After a first completion the character walks to the next stage. */
  const leaveStage = (id: string, firstCompletion: boolean) => {
    const place = placeOfStage(id);
    const next = firstCompletion ? place.stages[place.stages.findIndex((s) => s.id === id) + 1]?.id ?? null : null;
    if (firstCompletion) playEffect("unlock");
    setScreen({ name: "map", placeId: place.id, intro: false, from: id, next, justDone: firstCompletion ? id : null });
  };

  /** Where the player stands when entering a place: the next stage, or the last finished one. */
  const standingIn = (placeId: string) => {
    const stageIds = places.find((p) => p.id === placeId)!.stages.map((s) => s.id);
    const completed = stageIds.filter((id) => states[id].state === "completed");
    return stageIds.find((id) => states[id].state === "current" && completed.length > 0) ?? completed.at(-1) ?? null;
  };

  const bar: BarProps | null = player && {
    player, owned, finishedPlaces: places.filter((p) => isFinished(p, states)).map((p) => p.id),
    onSettings: changeSettings, onReset: reset, onBuy: buy, onWear: wear,
  };

  return (
    <>
      {!canSave && <p className="save-warning" role="status">This browser is blocking storage, so your progress will not be saved.</p>}
      {screen.name === "start" && (
        <StartScreen ready={loaded} playerName={player?.name ?? null} onStart={() => {
          playEffect("click");
          setScreen(player ? { name: "world", justFinished: null } : { name: "create" });
        }} onStory={() => { playEffect("click"); setScreen({ name: "story", isNew: false }); }} />
      )}
      {screen.name === "create" && <CreatePlayer onCreate={create} />}
      {screen.name === "story" && player && (
        <StoryScreen player={player} onDone={() => setScreen(screen.isNew ? { name: "map", placeId: "village", intro: true, from: null, next: null, justDone: null } : { name: "world", justFinished: null })} />
      )}
      {screen.name === "world" && bar && (
        <WorldScreen bar={bar} states={states} justFinished={screen.justFinished}
          onEnter={(placeId) => { setRaining(willItRain()); setScreen({ name: "map", placeId, intro: false, from: standingIn(placeId), next: null, justDone: null }); }} />
      )}
      {screen.name === "map" && bar && (
        <MapScreen key={screen.placeId} place={places.find((p) => p.id === screen.placeId)!} bar={bar} states={states} raining={raining} intro={screen.intro} from={screen.from} next={screen.next} justDone={screen.justDone}
          onOpenStage={(id) => setScreen({ name: "stage", id })} onWorld={() => setScreen({ name: "world", justFinished: screen.justDone && screen.justDone === placeOfStage(screen.justDone).stages.at(-1)?.id ? screen.placeId : null })} />
      )}
      {screen.name === "stage" && player && (
        <Suspense fallback={<p className="loading">Opening the terminal…</p>}>
          <StageScreen key={screen.id} place={placeOfStage(screen.id)} doneIds={progress.map((p) => p.stageId)} stage={allStages.find((s) => s.id === screen.id)!} number={placeOfStage(screen.id).stages.findIndex((s) => s.id === screen.id) + 1}
            player={player} alreadyCompleted={states[screen.id].state === "completed"}
            onFinish={(attempt) => finishStage(screen.id, attempt)} onLeave={(first) => leaveStage(screen.id, first)} />
        </Suspense>
      )}
    </>
  );
}
