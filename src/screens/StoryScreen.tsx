import { useEffect, useRef, useState } from "react";
import { RichText } from "../app/RichText.tsx";
import { playEffect } from "../audio/audio.ts";
import { STORY_HEIGHT, STORY_WIDTH, type StoryPicture, readingTime, story } from "../content/story.ts";
import type { PlayerRecord } from "../database/saves.ts";
import { CharacterSprite } from "../sprites/CharacterSprite.tsx";
import { FRAME_HEIGHT, FRAME_WIDTH } from "../sprites/frames.ts";
import { loadImage } from "../sprites/images.ts";
import { dressedSheet } from "../sprites/look.ts";

const framesOf = (picture: StoryPicture) => [1, 2, 3].map((n) => `story-${picture.name}-${n}`);

/** One moving picture of the story, with the player's own character in it. */
function Picture({ picture, player }: { picture: StoryPicture; player: PlayerRecord }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { characterId, outfitId } = player;
  useEffect(() => {
    let timer = 0, closed = false;
    Promise.all([Promise.all(framesOf(picture).map(loadImage)), dressedSheet({ characterId, outfitId }), loadImage("mira")]).then(([frames, me, mira]) => {
      const context = canvas.current?.getContext("2d");
      if (closed || !context) return;
      let beat = 0;
      const draw = () => {
        context.drawImage(frames[beat++ % frames.length], 0, 0);
        for (const { who, x, y, row } of picture.people ?? []) {
          context.drawImage(who === "mira" ? mira : me, 0, row * FRAME_HEIGHT, FRAME_WIDTH, FRAME_HEIGHT, x - FRAME_WIDTH / 2, y - FRAME_HEIGHT, FRAME_WIDTH, FRAME_HEIGHT);
        }
      };
      draw();
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) timer = window.setInterval(draw, 260);
    }).catch((error: unknown) => console.error("A story picture could not load", error)); // the words are enough
    return () => { closed = true; clearInterval(timer); };
  }, [picture, characterId, outfitId]);
  return <canvas ref={canvas} className="story-picture" width={STORY_WIDTH} height={STORY_HEIGHT} aria-hidden="true" />;
}

/** Mira tells the history of Linux. Each line stays long enough to read, and then the next one comes by itself. */
export function StoryScreen({ player, onDone }: { player: PlayerRecord; onDone: () => void }) {
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);
  const { picture, text } = story[at], last = at === story.length - 1;
  useEffect(() => { for (const { picture } of story) for (const name of framesOf(picture)) loadImage(name).catch(() => undefined); }, []);

  return (
    <main className="story">
      <h1 className="hidden-text">The story of Linux</h1>
      <Picture key={picture.name} picture={picture} player={player} />
      <button className="button plain story-skip" onClick={() => { playEffect("click"); onDone(); }}>Skip story</button>
      <section className="panel dialogue map-dialogue">
        <span className="portrait"><CharacterSprite look="mira" scale={4} /></span>
        <div className="story-words">
          <h2>Mira <span className="count">{at + 1} of {story.length}</span></h2>
          <div aria-live="polite"><p key={at} className="story-line"><RichText text={text} name={player.name} /></p></div>
          <div className="actions">
            <button className="button" autoFocus onClick={() => { playEffect(last ? "success" : "click"); if (last) onDone(); else setAt(at + 1); }}>{last ? "Begin the adventure" : "Next"}</button>
            {at > 0 && <button className="button plain" onClick={() => setAt(at - 1)}>Back</button>}
            {!last && <button className="button plain" onClick={() => setPaused(!paused)}>{paused ? "Continue" : "Pause"}</button>}
          </div>
        </div>
        {/* The line fills up while the player reads. When it is full, the story goes on */}
        {!last && <i key={at} className="story-time" aria-hidden="true" style={{ animationDuration: `${readingTime(text)}s`, animationPlayState: paused ? "paused" : "running" }} onAnimationEnd={() => setAt(at + 1)} />}
      </section>
    </main>
  );
}
