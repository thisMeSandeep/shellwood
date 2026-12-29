import { useState } from "react";
import { playEffect } from "../audio/audio.ts";
import { shopItems } from "../content/shop.ts";
import { CharacterSprite } from "../sprites/CharacterSprite.tsx";

const characters = shopItems.filter((i) => i.kind === "character" && i.price === 0);

export function CreatePlayer({ onCreate }: { onCreate: (name: string, characterId: string) => void }) {
  const [name, setName] = useState("");
  const [characterId, setCharacterId] = useState(characters[0].id);
  const trimmed = name.trim();
  return (
    <main className="start">
      <div className="start-scene">
        <form className="panel create" onSubmit={(event) => {
          event.preventDefault();
          if (!trimmed) return;
          playEffect("success");
          onCreate(trimmed, characterId);
        }}>
          <h1>Who is exploring?</h1>
          <fieldset>
            <legend>Choose your explorer</legend>
            <div className="choices">
              {characters.map((c) => (
                <label key={c.id} className="choice">
                  <input type="radio" name="character" checked={characterId === c.id} onChange={() => { setCharacterId(c.id); playEffect("click"); }} />
                  <CharacterSprite look={{ characterId: c.id, outfitId: "traveller" }} scale={3} happy={characterId === c.id} />
                  <span>{c.name}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="field">
            Your name
            <input value={name} maxLength={16} autoFocus autoComplete="off" onChange={(event) => setName(event.target.value)} />
          </label>
          <button className="button large" disabled={!trimmed}>Enter the village</button>
        </form>
      </div>
    </main>
  );
}
