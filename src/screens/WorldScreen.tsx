import { useLayoutEffect, useRef, useState } from "react";
import { TopBar } from "../app/TopBar.tsx";
import { playEffect } from "../audio/audio.ts";
import { places } from "../content/openPlaces.ts";
import { WORLD_HEIGHT, WORLD_WIDTH, worldPlaces } from "../content/places.ts";
import type { PlayerRecord, SettingsChange } from "../database/saves.ts";
import { type StageStates, isFinished, placeStatus } from "../game/progress.ts";
import { CharacterSprite } from "../sprites/CharacterSprite.tsx";

interface Props {
  player: PlayerRecord;
  states: StageStates;
  justFinished: string | null; // the place that was finished a moment ago
  onEnter: (placeId: string) => void;
  onSettings: (settings: SettingsChange) => void;
  onReset: () => void;
}

/** The world map is plain HTML: one picture with a button for each place. */
export function WorldScreen({ player, states, justFinished, onEnter, onSettings, onReset }: Props) {
  const status = worldPlaces.map((_, i) => placeStatus(places, i, states));
  const finishedIndex = worldPlaces.findIndex((p) => p.id === justFinished);
  const unfinished = places.findIndex((p, i) => status[i] === "open" && !isFinished(p, states));
  const here = unfinished >= 0 ? unfinished : places.length - 1; // the character waits at the newest open place
  const [index, setIndex] = useState(finishedIndex >= 0 ? Math.min(finishedIndex + 1, worldPlaces.length - 1) : here);
  const selected = worldPlaces[index], open = status[index] === "open";
  const [scale, setScale] = useState(2);
  const host = useRef<HTMLDivElement>(null);
  const stages = places[index]?.stages ?? [];
  const done = stages.filter((s) => states[s.id].state === "completed").length;

  useLayoutEffect(() => {
    const element = host.current!;
    const fit = () => {
      const density = Math.max(1, window.devicePixelRatio || 1);
      const whole = Math.floor(Math.min(element.clientWidth / WORLD_WIDTH, element.clientHeight / WORLD_HEIGHT) * density) / density;
      setScale(Math.max(2, whole));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  // On a small screen the map scrolls, so begin at the selected place
  useLayoutEffect(() => {
    const element = host.current!;
    element.scrollTo(selected.x * scale - element.clientWidth / 2, selected.y * scale - element.clientHeight / 2);
  }, [scale, selected]);

  return (
    <main className="world-screen">
      <div className="world-scroll" ref={host}>
        <div className="world" style={{ width: WORLD_WIDTH * scale, height: WORLD_HEIGHT * scale }}>
          <img className="world-picture" src="./images/world.png" alt="" decoding="sync" />
          <h1 className="hidden-text">World map</h1>
          {worldPlaces.map((place, i) => (
            <button key={place.id} className={`world-place ${status[i]}`} aria-pressed={place.id === selected.id}
              style={{ left: place.x * scale, top: (place.y - 46) * scale, width: 76 * scale, paddingTop: 48 * scale }}
              onClick={() => { playEffect(status[i] === "open" ? "click" : "locked"); setIndex(i); }}
              onDoubleClick={() => { if (status[i] === "open") onEnter(place.id); }}>
              <span className="world-label"><strong>{place.name}: {place.module}</strong>{status[i] !== "open" && <small><i className="icon lock" aria-hidden="true" />{status[i] === "locked" ? "Locked" : "Coming soon"}</small>}</span>
            </button>
          ))}
          {worldPlaces.map((place, i) => {
            const cleared = i === 0 || (places[i - 1] !== undefined && isFinished(places[i - 1], states));
            const clearing = finishedIndex >= 0 && i === finishedIndex + 1; // the clouds leave while the player watches
            return (!cleared || clearing) && (
              <img key={place.id} className={`world-clouds ${clearing ? "clearing" : ""}`} src="./images/clouds.png" alt=""
                style={{ left: place.x * scale, top: (place.y - 26) * scale, width: 112 * scale, animationDelay: clearing ? "0.6s" : `${-i * 1.7}s` }} />
            );
          })}
          <span className="world-player" style={{ left: (worldPlaces[here].x + 30) * scale, top: (worldPlaces[here].y + 6) * scale }}><CharacterSprite id={player.characterId} scale={scale / 2 >= 1.5 ? 1.5 : 1} /></span>
        </div>
      </div>
      <TopBar player={player} onSettings={onSettings} onReset={onReset} />
      <section className="panel stage-card" aria-live="polite">
        <div>
          <small>{open ? `${done} of ${stages.length} stages complete` : status[index] === "locked" ? `Finish the ${worldPlaces[index - 1].name} first` : "Coming soon"}</small>
          <h2>{selected.name}: {selected.module}</h2>
          <p>{selected.problem}</p>
        </div>
        {open
          ? <button className="button large" autoFocus onClick={() => { playEffect("click"); onEnter(selected.id); }}>Enter</button>
          : <button className="button plain" onClick={() => setIndex(here)}>Back to the {worldPlaces[here].name}</button>}
      </section>
    </main>
  );
}
