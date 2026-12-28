import { useLayoutEffect, useRef, useState } from "react";
import { openAll } from "../app/openAll.ts";
import { RichText } from "../app/RichText.tsx";
import { type BarProps, TopBar } from "../app/TopBar.tsx";
import { playEffect } from "../audio/audio.ts";
import { farewell } from "../content/game.ts";
import { places } from "../content/openPlaces.ts";
import { WORLD_HEIGHT, WORLD_WIDTH, worldPlaces } from "../content/places.ts";
import { type StageStates, isFinished, placeStatus } from "../game/progress.ts";
import { levelFor, titleFor } from "../game/rewards.ts";
import { CharacterSprite } from "../sprites/CharacterSprite.tsx";

interface Props {
  bar: BarProps;
  states: StageStates;
  justFinished: string | null; // the place that was finished a moment ago
  onEnter: (placeId: string) => void;
}

/** The world map is plain HTML: one picture with a button for each place. */
export function WorldScreen({ bar, states, justFinished, onEnter }: Props) {
  const { player } = bar;
  const status = worldPlaces.map((_, i) => placeStatus(places, i, states, openAll));
  const finishedIndex = worldPlaces.findIndex((p) => p.id === justFinished);
  const unfinished = places.findIndex((p, i) => status[i] === "open" && !isFinished(p, states));
  const here = unfinished >= 0 ? unfinished : places.length - 1; // the character waits at the newest open place
  const [index, setIndex] = useState(finishedIndex >= 0 ? Math.min(finishedIndex + 1, worldPlaces.length - 1) : here);
  const selected = worldPlaces[index], open = status[index] === "open";
  const [scale, setScale] = useState(2);
  const host = useRef<HTMLDivElement>(null);
  const { stages } = places[index];
  const everything = places.flatMap((p) => p.stages);
  const [goodbye, setGoodbye] = useState(justFinished === places.at(-1)!.id && places.every((p) => isFinished(p, states)) ? 0 : -1);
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
              <span className="world-label"><strong>{place.name}: {place.module}</strong>{status[i] !== "open" && <small><i className="icon lock" aria-hidden="true" />Locked</small>}</span>
            </button>
          ))}
          {worldPlaces.map((place, i) => {
            const cleared = status[i] === "open";
            const clearing = finishedIndex >= 0 && i === finishedIndex + 1; // the clouds leave while the player watches
            return (!cleared || clearing) && (
              <img key={place.id} className={`world-clouds ${clearing ? "clearing" : ""}`} src="./images/clouds.png" alt=""
                style={{ left: place.x * scale, top: (place.y - 26) * scale, width: 112 * scale, animationDelay: clearing ? "0.6s" : `${-i * 1.7}s` }} />
            );
          })}
          <span className="world-player" style={{ left: (worldPlaces[here].x + 30) * scale, top: (worldPlaces[here].y + 6) * scale }}><CharacterSprite look={player} scale={scale / 2 >= 1.5 ? 1.5 : 1} /></span>
        </div>
      </div>
      <TopBar {...bar} />
      {goodbye >= 0 ? (
        <section className="panel dialogue map-dialogue" aria-live="polite">
          <span className="portrait"><CharacterSprite look="mira" scale={4} /></span>
          <div>
            <h2>Mira</h2>
            <p><RichText text={farewell[goodbye]} name={player.name} /></p>
            {goodbye === farewell.length - 1 && <p className="good">{titleFor(player.points)}, level {levelFor(player.points)}: {everything.length} stages and {everything.reduce((n, s) => n + states[s.id].stars, 0)} of {everything.length * 3} stars</p>}
            <div className="actions">
              <button key={goodbye} className="button" autoFocus onClick={() => { playEffect("click"); setGoodbye(goodbye + 1 < farewell.length ? goodbye + 1 : -1); }}>{goodbye + 1 < farewell.length ? "Next" : "Goodbye, Mira"}</button>
            </div>
          </div>
        </section>
      ) : <section className="panel stage-card" aria-live="polite">
        <div>
          <small>{open ? `${done} of ${stages.length} stages complete` : `Finish the ${worldPlaces[index - 1].name} first`}</small>
          <h2>{selected.name}: {selected.module}</h2>
          <p>{selected.problem}</p>
        </div>
        {open
          ? <button className="button large" autoFocus onClick={() => { playEffect("click"); onEnter(selected.id); }}>Enter</button>
          : <button className="button plain" onClick={() => setIndex(here)}>Back to the {worldPlaces[here].name}</button>}
      </section>}
    </main>
  );
}
