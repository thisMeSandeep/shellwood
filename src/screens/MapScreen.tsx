import { useState } from "react";
import { Modal } from "../app/Modal.tsx";
import { RichText } from "../app/RichText.tsx";
import { TopBar } from "../app/TopBar.tsx";
import { playEffect, playFootstep } from "../audio/audio.ts";
import { introduction } from "../content/game.ts";
import { navigationStages } from "../content/navigation.ts";
import type { PlayerRecord, SettingsChange } from "../database/saves.ts";
import { PlaceMap } from "../map/PlaceMap.tsx";
import type { StageStates } from "../map/villageScene.ts";
import { CharacterSprite } from "../sprites/CharacterSprite.tsx";

interface Props {
  player: PlayerRecord;
  states: StageStates;
  intro: boolean;
  from: string | null;
  next: string | null;
  onOpenStage: (id: string) => void;
  onWorld: () => void;
  onSettings: (settings: SettingsChange) => void;
  onReset: () => void;
}

const firstStage = navigationStages[0].id;
const stateText = { locked: "Locked", current: "Next", completed: "Completed" };

export function MapScreen({ player, states, intro, from, next, onOpenStage, onWorld, onSettings, onReset }: Props) {
  const [introLine, setIntroLine] = useState(intro ? 0 : -1);
  const [here, setHere] = useState(from);
  const [walk, setWalk] = useState<{ id: string; open: boolean } | null>(
    next ? { id: next, open: false } : !intro && !from ? { id: firstStage, open: false } : null,
  );
  const [listOpen, setListOpen] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);

  const choose = (id: string) => {
    if (walk || introLine >= 0) return;
    if (states[id].state === "locked") return playEffect("locked");
    playEffect("click");
    if (here === id) return onOpenStage(id);
    setWalk({ id, open: true });
  };
  const arrive = (id: string) => {
    setHere(id);
    const shouldOpen = walk?.id === id && walk.open;
    setWalk(null);
    if (shouldOpen) onOpenStage(id);
  };
  const endIntro = () => {
    setIntroLine(-1);
    setWalk({ id: firstStage, open: false });
  };

  const target = navigationStages.find((s) => s.id === (walk?.id ?? here)) ?? navigationStages[0];
  const finished = navigationStages.every((s) => states[s.id].state === "completed");

  const stageList = (
    <ol className="stage-list">
      {navigationStages.map((stage, i) => {
        const { state, stars } = states[stage.id];
        return (
          <li key={stage.id}>
            <button disabled={state === "locked"} onClick={() => { playEffect("click"); onOpenStage(stage.id); }}>
              <span className={`stage-icon ${state}`} aria-hidden="true" />
              <span><strong>{i + 1}. {stage.title}</strong> <code>{stage.command}</code></span>
              <span className="stage-state">{stateText[state]}{state === "completed" && `, ${stars} of 3 stars`}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );

  return (
    <main className="map-screen">
      {mapFailed
        ? <section className="panel map-fallback"><h1>Village: Navigation</h1><p>The map could not start in this browser. You can still play every stage from this list.</p>{stageList}</section>
        : <PlaceMap stageStates={states} characterId={player.characterId} startStageId={from} walkToStageId={walk?.id ?? null}
            timeOfDay={player.timeOfDay} onStageClick={choose} onWalkFinished={arrive} onStep={playFootstep} onFail={() => setMapFailed(true)} />}

      <TopBar player={player} onSettings={onSettings} onReset={onReset}>
        <button className="button" onClick={() => { playEffect("click"); onWorld(); }}>World map</button>
        <button className="button" onClick={() => setListOpen(true)}>Stages</button>
      </TopBar>

      {introLine >= 0 ? (
        <section className="panel dialogue map-dialogue" aria-live="polite">
          <span className="portrait"><CharacterSprite id="mira" scale={4} /></span>
          <div>
            <h2>Mira</h2>
            <p><RichText text={introduction[introLine]} name={player.name} /></p>
            <div className="actions">
              <button className="button" autoFocus onClick={() => { playEffect("click"); if (introLine + 1 < introduction.length) setIntroLine(introLine + 1); else endIntro(); }}>
                {introLine + 1 < introduction.length ? "Next" : "Let's go"}
              </button>
              <button className="button plain" onClick={endIntro}>Skip</button>
            </div>
          </div>
        </section>
      ) : !mapFailed && (
        <section className="panel stage-card">
          <div>
            <small>{finished ? "Village complete. The Workshop is coming soon." : `Village: Navigation, stage ${navigationStages.indexOf(target) + 1} of ${navigationStages.length}`}</small>
            <h2>{target.title} <code>{target.command}</code></h2>
          </div>
          <button className="button large" disabled={Boolean(walk)} onClick={() => choose(target.id)}>
            {walk ? "Walking…" : states[target.id].state === "completed" ? "Play again" : "Begin"}
          </button>
        </section>
      )}

      {listOpen && <Modal title="Stages in the Village" onClose={() => setListOpen(false)}>{stageList}</Modal>}
    </main>
  );
}
