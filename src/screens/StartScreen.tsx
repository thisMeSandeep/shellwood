import { GAME_NAME, GAME_TAGLINE } from "../content/game.ts";
import { CharacterSprite } from "../sprites/CharacterSprite.tsx";

export function StartScreen({ ready, playerName, onStart, onStory }: { ready: boolean; playerName: string | null; onStart: () => void; onStory: () => void }) {
  return (
    <main className="start">
      <div className="start-title">
        <h1>{GAME_NAME}</h1>
        <p>{GAME_TAGLINE}</p>
        <button className="button large" disabled={!ready} onClick={onStart} autoFocus>
          {playerName ? `Continue as ${playerName}` : "Start"}
        </button>
        {playerName && <button className="button plain" onClick={onStory}>Hear the story of Linux</button>}
      </div>
      <div className="start-people"><CharacterSprite look={{ characterId: "explorer-1", outfitId: "traveller" }} scale={4} row={2} /><CharacterSprite look="mira" scale={4} /><CharacterSprite look={{ characterId: "explorer-2", outfitId: "traveller" }} scale={4} row={3} /></div>
    </main>
  );
}
