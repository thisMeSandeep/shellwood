import { useLayoutEffect, useRef, useState } from "react";
import { TopBar } from "../app/TopBar.tsx";
import { playEffect } from "../audio/audio.ts";
import { navigationStages } from "../content/navigation.ts";
import { WORLD_HEIGHT, WORLD_WIDTH, worldPlaces } from "../content/places.ts";
import type { PlayerRecord, SettingsChange } from "../database/saves.ts";
import type { StageStates } from "../map/villageScene.ts";
import { CharacterSprite } from "../sprites/CharacterSprite.tsx";

interface Props {
  player: PlayerRecord;
  states: StageStates;
  justFinished: boolean;
  onEnter: () => void;
  onSettings: (settings: SettingsChange) => void;
  onReset: () => void;
}

/** The world map is plain HTML: one picture with a button for each place. */
export function WorldScreen({ player, states, justFinished, onEnter, onSettings, onReset }: Props) {
  const [selected, setSelected] = useState(worldPlaces[justFinished ? 1 : 0]);
  const [scale, setScale] = useState(2);
  const host = useRef<HTMLDivElement>(null);
  const done = navigationStages.filter((s) => states[s.id].state === "completed").length;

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
          <img src="./images/world.png" alt="" decoding="sync" />
          <h1 className="hidden-text">World map</h1>
          {worldPlaces.map((place) => (
            <button key={place.id} className={`world-place ${place.status}`} aria-pressed={place.id === selected.id}
              style={{ left: place.x * scale, top: (place.y - 46) * scale, width: 76 * scale, paddingTop: 48 * scale }}
              onClick={() => { playEffect(place.status === "open" ? "click" : "locked"); setSelected(place); }}
              onDoubleClick={() => { if (place.status === "open") onEnter(); }}>
              <span className="world-label"><strong>{place.name}: {place.module}</strong>{place.status === "comingSoon" && <small><i className="icon lock" aria-hidden="true" />Coming soon</small>}</span>
            </button>
          ))}
          <span className="world-player" style={{ left: 118 * scale, top: 232 * scale }}><CharacterSprite id={player.characterId} scale={scale / 2 >= 1.5 ? 1.5 : 1} /></span>
        </div>
      </div>
      <TopBar player={player} onSettings={onSettings} onReset={onReset} />
      <section className="panel stage-card" aria-live="polite">
        <div>
          <small>{selected.status === "open" ? `${done} of ${navigationStages.length} stages complete` : "Coming soon"}</small>
          <h2>{selected.name}: {selected.module}</h2>
          <p>{justFinished && selected.id === "workshop" ? `The village is safe, ${player.name}. Next, the Workshop needs you: its files are in the wrong places.` : selected.problem}</p>
        </div>
        {selected.status === "open"
          ? <button className="button large" autoFocus onClick={() => { playEffect("click"); onEnter(); }}>Enter</button>
          : <button className="button plain" onClick={() => setSelected(worldPlaces[0])}>Village</button>}
      </section>
    </main>
  );
}
