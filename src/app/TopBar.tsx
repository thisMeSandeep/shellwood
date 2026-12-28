import { type ReactNode, useState } from "react";
import { playEffect } from "../audio/audio.ts";
import { credits } from "../content/credits.ts";
import type { PlayerRecord, SettingsChange } from "../database/saves.ts";
import { levelFor, titleFor } from "../game/rewards.ts";
import type { TimeOfDay } from "../game/timeOfDay.ts";
import { CharacterSprite } from "../sprites/CharacterSprite.tsx";
import { Shop, type ShopProps } from "../screens/Shop.tsx";
import { Modal } from "./Modal.tsx";

export interface BarProps extends ShopProps {
  player: PlayerRecord;
  onSettings: (settings: SettingsChange) => void;
  onReset: () => void;
}

/** "children" are extra buttons. */
export function TopBar({ player, onSettings, onReset, children, ...shop }: BarProps & { children?: ReactNode }) {
  const [shopOpen, setShopOpen] = useState(false);
  const [open, setOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  return (
    <>
      <header className="top-bar">
        <div className="panel badge">
          <span className="face"><CharacterSprite look={player} scale={2} /></span>
          <span><strong>{player.name}</strong><small>Level {levelFor(player.points)} · {titleFor(player.points)}</small></span>
        </div>
        <div className="panel badge counts">
          <span><i className="icon star" aria-hidden="true" />{player.points}<span className="hidden-text"> points</span></span>
          <span><i className="icon coin" aria-hidden="true" />{player.coins}<span className="hidden-text"> coins</span></span>
        </div>
        <nav>
          {children}
          <button className="button" onClick={() => { playEffect("click"); setShopOpen(true); }}>Shop</button>
          <button className="button" onClick={() => { setConfirmReset(false); setOpen(true); }}>Settings</button>
        </nav>
      </header>
      {shopOpen && <Shop {...shop} player={player} onClose={() => setShopOpen(false)} />}
      {open && (
        <Modal title="Settings" onClose={() => setOpen(false)}>
          <label className="field">Music<input type="range" min="0" max="1" step="0.05" value={player.musicVolume} onChange={(e) => onSettings({ musicVolume: Number(e.target.value) })} /></label>
          <label className="field">Effects<input type="range" min="0" max="1" step="0.05" value={player.effectsVolume} onChange={(e) => onSettings({ effectsVolume: Number(e.target.value) })} onPointerUp={() => playEffect("coin")} /></label>
          <button className="button plain" onClick={() => onSettings({ muted: !player.muted })}>{player.muted ? "Turn sound on" : "Turn sound off"}</button>
          <fieldset className="times">
            <legend>Time of day on the maps</legend>
            {(["automatic", "day", "night"] as TimeOfDay[]).map((t) => (
              <label key={t}><input type="radio" name="time" checked={player.timeOfDay === t} onChange={() => onSettings({ timeOfDay: t })} />{t[0].toUpperCase() + t.slice(1)}</label>
            ))}
          </fieldset>
          <details>
            <summary>Credits</summary>
            <ul>{credits.map((c) => <li key={c.what}><strong>{c.what}:</strong> {c.who}</li>)}</ul>
          </details>
          {confirmReset
            ? <div className="confirm" role="alert"><p>This deletes {player.name}, all stars, all coins and everything from the shop.</p><button className="button danger" onClick={onReset}>Delete my progress</button><button className="button plain" onClick={() => setConfirmReset(false)}>Keep playing</button></div>
            : <button className="button plain" onClick={() => setConfirmReset(true)}>Reset progress</button>}
        </Modal>
      )}
    </>
  );
}
