import { install, update, useAppStatus } from "../app/pwa.ts";
import { GAME_NAME, GAME_TAGLINE } from "../content/game.ts";
import { about, author, guides } from "../content/site.ts";
import { worldPlaces } from "../content/places.ts";
import { CharacterSprite } from "../sprites/CharacterSprite.tsx";

interface Props {
  ready: boolean;
  playerName: string | null;
  onStart: () => void;
  onStory: () => void;
}

/** The build also writes this screen into index.html, so it must work without a browser. */
export function StartScreen({ ready, playerName, onStart, onStory }: Props) {
  const status = useAppStatus();
  return (
    <main className="start">
      <div className="start-scene">
        <a className="start-author" href={author.url} target="_blank" rel="noopener">Made by {author.handle} on X</a>
        <div className="start-title">
          <h1>{GAME_NAME}</h1>
          <p>{GAME_TAGLINE}</p>
          <button className="button large" disabled={!ready} onClick={onStart} autoFocus>
            {playerName ? `Continue as ${playerName}` : "Start"}
          </button>
          {playerName && <button className="button plain" onClick={onStory}>Hear the story of Linux</button>}
          {status === "install" && <button className="button plain" onClick={install}>Install the game</button>}
          {status === "update" && <button className="button plain" onClick={update}>Load the new version</button>}
          {!playerName && <a className="start-more" href="#about">What will I learn?</a>}
        </div>
        <div className="start-people"><CharacterSprite look={{ characterId: "explorer-1", outfitId: "traveller" }} scale={4} row={2} /><CharacterSprite look="mira" scale={4} /><CharacterSprite look={{ characterId: "explorer-2", outfitId: "traveller" }} scale={4} row={3} /></div>
      </div>
      {!playerName && (
        <section className="start-about" id="about">
          <h2>{about.title}</h2>
          {about.lines.map((line) => <p key={line}>{line}</p>)}
          <h2>{about.listTitle}</h2>
          <p>{about.listLine}</p>
          <ul>
            {guides.map((guide) => {
              const place = worldPlaces.find((p) => p.id === guide.placeId)!;
              return <li key={guide.slug}><a href={`./learn/${guide.slug}/`}>{place.module}</a><span>{place.name}: {place.problem}</span></li>;
            })}
          </ul>
          <p><a href="./learn/">Read all Linux lessons</a></p>
        </section>
      )}
    </main>
  );
}
