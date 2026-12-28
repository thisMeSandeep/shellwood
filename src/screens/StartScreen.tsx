import { GAME_NAME, GAME_TAGLINE } from "../content/game.ts";
import { CharacterSprite } from "../sprites/CharacterSprite.tsx";

export function StartScreen({ ready, playerName, onStart }: { ready: boolean; playerName: string | null; onStart: () => void }) {
  return (
    <main className="start">
      <div className="start-title">
        <h1>{GAME_NAME}</h1>
        <p>{GAME_TAGLINE}</p>
        <button className="button large" disabled={!ready} onClick={onStart} autoFocus>
          {playerName ? `Continue as ${playerName}` : "Start"}
        </button>
      </div>
      <div className="start-people"><CharacterSprite id="explorer-1" scale={4} row={2} /><CharacterSprite id="mira" scale={4} /><CharacterSprite id="explorer-2" scale={4} row={3} /></div>
    </main>
  );
}
