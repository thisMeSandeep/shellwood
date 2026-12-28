import { useState } from "react";
import { Modal } from "../app/Modal.tsx";
import { playEffect } from "../audio/audio.ts";
import { places } from "../content/openPlaces.ts";
import { type ShopItem, shopItems } from "../content/shop.ts";
import type { PlayerRecord } from "../database/saves.ts";
import { type Look, lookWith, offerFor } from "../game/shop.ts";
import { CharacterSprite, type Row } from "../sprites/CharacterSprite.tsx";

export interface ShopProps {
  owned: string[];
  finishedPlaces: string[];
  onBuy: (item: ShopItem) => Promise<boolean>;
  onWear: (look: Look) => void;
}

const turns: Row[] = [0, 2, 1, 3];

export function Shop({ player, owned, finishedPlaces, onBuy, onWear, onClose }: ShopProps & { player: PlayerRecord; onClose: () => void }) {
  const worn = { characterId: player.characterId, outfitId: player.outfitId };
  const wears = (item: ShopItem) => item.id === worn.characterId || item.id === worn.outfitId;
  const [item, setItem] = useState(shopItems.find((i) => i.id === player.outfitId)!);
  const [turn, setTurn] = useState(0);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const offer = offerFor(item, player.coins, owned, finishedPlaces);
  const placeName = places.find((p) => p.id === item.afterPlace)?.name;

  const choose = (next: ShopItem) => { playEffect("click"); setItem(next); setAsking(false); };
  const buy = async () => {
    setBusy(true);
    playEffect(await onBuy(item) ? "purchase" : "error");
    setBusy(false);
    setAsking(false);
  };

  const shelf = (kind: ShopItem["kind"], title: string) => (
    <section>
      <h3>{title}</h3>
      <div className="shop-items">
        {shopItems.filter((i) => i.kind === kind).map((i) => {
          const state = offerFor(i, player.coins, owned, finishedPlaces);
          return (
            <button key={i.id} className="shop-item" aria-pressed={i.id === item.id} onClick={() => choose(i)}>
              <CharacterSprite look={lookWith(worn, i)} scale={2} />
              <strong>{i.name}</strong>
              <small>{wears(i) ? "Wearing" : state === "owned" ? "Owned" : <><i className={`icon ${state === "notYet" ? "lock" : "coin"}`} aria-hidden="true" />{i.price}<span className="hidden-text"> coins{state === "notYet" && ", not on sale yet"}</span></>}</small>
            </button>
          );
        })}
      </div>
    </section>
  );

  return (
    <Modal title="Shop" className="shop" onClose={onClose}>
      <div className="shop-inside">
        <section className="shop-preview" aria-live="polite">
          <div className="shop-figure">
            <CharacterSprite look={lookWith(worn, item)} scale={4} row={turns[turn]} />
            <button className="button small plain" onClick={() => setTurn((turn + 1) % turns.length)}>Turn</button>
          </div>
          <h3>{item.name}</h3>
          <p className="shop-coins"><i className="icon coin" aria-hidden="true" />You have {player.coins} coins</p>
          {offer === "owned" && (wears(item)
            ? <p>You are wearing this.</p>
            : <button className="button" onClick={() => { playEffect("success"); onWear(lookWith(worn, item)); }}>Wear</button>)}
          {offer === "notYet" && <p>On sale for {item.price} coins after you finish the {placeName}.</p>}
          {offer === "tooFewCoins" && <p>This costs {item.price} coins. You need {item.price - player.coins} more.</p>}
          {offer === "canBuy" && (asking
            ? <div className="confirm" role="alert">
                <p>Buy {item.name} for {item.price} coins?</p>
                <button className="button" autoFocus disabled={busy} onClick={() => void buy()}>Buy</button>
                <button className="button plain" disabled={busy} onClick={() => setAsking(false)}>Not now</button>
              </div>
            : <button className="button" onClick={() => { playEffect("click"); setAsking(true); }}>Buy for {item.price}</button>)}
        </section>
        <div className="shop-shelves">
          {shelf("outfit", "Outfits")}
          {shelf("character", "Characters")}
        </div>
      </div>
    </Modal>
  );
}
