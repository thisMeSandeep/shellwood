import {
  Application, Container, Graphics, ImageSource, Particle, ParticleContainer, Rectangle, RenderTexture, Sprite, Texture, type Ticker,
} from "pixi.js";
import { type Changing, type Layout, MAP_HEIGHT, MAP_WIDTH, isVisible } from "../content/placeTypes.ts";
import type { StageStates } from "../game/progress.ts";
import type { Look } from "../game/shop.ts";
import { type TimeOfDay, lightAt } from "../game/timeOfDay.ts";
import { FRAME_HEIGHT, FRAME_WIDTH } from "../sprites/frames.ts";
import { loadImage } from "../sprites/images.ts";
import { dressedSheet } from "../sprites/look.ts";
import { mainPath } from "./directories.ts";
import { nearestIndex } from "./path.ts";

interface SceneOptions {
  layout: Layout;
  reveal: string | null; // a stage that was just finished: its changes appear after a moment
  look: Look;
  startStageId: string | null; // null: the player is arriving for the first time
  states: StageStates;
  timeOfDay: TimeOfDay;
  raining: boolean;
  reducedMotion: boolean;
  onStageClick: (stageId: string) => void;
  onWalkFinished: (stageId: string) => void;
  onStep: () => void;
  onReveal: () => void;
}

export interface PlaceScene {
  setStates(states: StageStates): void;
  setTimeOfDay(timeOfDay: TimeOfDay): void;
  setLook(look: Look): void;
  walkTo(stageId: string): void;
  destroy(): void;
}

const WALK_SPEED = 92; // art pixels per second
const LIGHT_SCALE = 0.5;
const LEAF_COUNT = 40;
const DROP_COUNT = 500;
const SPLASH_COUNT = 60;
const MARKERS = ["stage-current", "stage-completed", "stage-locked", "star-full", "star-empty", "lock", "arrow", "bird-1", "bird-2", "smoke", "glint", "raindrop", "splash"];

async function loadTexture(name: string): Promise<Texture> {
  return new Texture({ source: new ImageSource({ resource: await loadImage(name), scaleMode: "nearest" }) });
}

function glowTexture(): Texture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d")!;
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgba(255,196,128,1)");
  gradient.addColorStop(0.35, "rgba(255,158,92,0.55)");
  gradient.addColorStop(1, "rgba(255,130,60,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return new Texture({ source: new ImageSource({ resource: canvas, scaleMode: "linear" }) });
}

export async function createPlaceScene(host: HTMLElement, options: SceneOptions): Promise<PlaceScene> {
  const { layout } = options;
  const { stagePositions } = layout;
  const falling = layout.falling ?? "leaf";
  const names = [...new Set([...layout.objects.flatMap((o) => [o.image, ...(o.frames ?? [])]), ...MARKERS, falling, layout.ground])];
  const app = new Application();
  const density = Math.max(1, window.devicePixelRatio || 1);
  const [loaded, firstSheet] = await Promise.all([
    Promise.all(names.map(loadTexture)),
    dressedSheet(options.look),
    app.init({
      width: Math.max(1, host.clientWidth), height: Math.max(1, host.clientHeight), resolution: density, autoDensity: true,
      antialias: false, roundPixels: true, backgroundColor: "#2b6776", preference: "webgl",
    }),
  ]);
  const textures = Object.fromEntries(names.map((name, i) => [name, loaded[i]]));
  const glow = glowTexture();
  app.canvas.setAttribute("aria-hidden", "true");
  app.canvas.style.touchAction = "none";
  host.append(app.canvas);

  const sprite = (name: string, x: number, y: number, parent: Container, anchorY = 0.5) => {
    const s = new Sprite(textures[name]);
    s.anchor.set(0.5, anchorY);
    s.position.set(x, y);
    parent.addChild(s);
    return s;
  };

  // ---- Layers, back to front
  const world = new Container();
  const ground = new Container();
  const standing = new Container({ sortableChildren: true });
  const air = new Container();
  const lighting = new Container();
  const rain = new Container();
  const signs = new Container();
  world.addChild(new Sprite(textures[layout.ground]), ground, standing, air, lighting, rain, signs);
  app.stage.addChild(world);

  const glints = options.reducedMotion ? [] : layout.glints.map((p, i) => ({ s: sprite("glint", p.x, p.y, ground), offset: i * 1.7 }));

  let states = options.states;
  let hidden = options.reveal && [...layout.objects, ...layout.lamps, ...layout.chimneys].some((o) => o.from === options.reveal || o.until === options.reveal) ? options.reveal : null;
  const isDone = (id: string) => states[id].state === "completed" && id !== hidden;
  const shows = (item: Changing) => isVisible(item, isDone);

  /** "change" runs from 0 to 1 while an object appears or disappears. */
  const things = layout.objects.map((object) => {
    const s = sprite(object.image, object.x, object.y, object.flat ? ground : standing, 1);
    s.zIndex = object.y;
    s.visible = shows(object);
    return { object, s, shown: s.visible, change: 1 };
  });
  const updateThings = () => {
    for (const thing of things) {
      const shown = shows(thing.object);
      if (shown === thing.shown) continue;
      thing.shown = shown;
      thing.change = options.reducedMotion ? 1 : 0;
      thing.s.visible = shown || !options.reducedMotion;
    }
  };

  // ---- Stage points
  const points = Object.entries(stagePositions).map(([id, position]) => {
    const plate = sprite("stage-locked", position.x, position.y, ground);
    const sign = new Container();
    sign.position.set(position.x, position.y);
    signs.addChild(sign);
    return { id, position, plate, sign };
  });
  const drawStates = () => {
    for (const { id, plate, sign } of points) {
      const { state, stars } = states[id];
      plate.texture = textures[`stage-${state}`];
      sign.removeChildren().forEach((child) => child.destroy());
      if (state === "locked") sprite("lock", 0, 0, sign);
      if (state === "current") sprite("arrow", 0, -58, sign);
      if (state === "completed") for (let i = 0; i < 3; i++) sprite(i < stars ? "star-full" : "star-empty", (i - 1) * 13, 26 + (i === 1 ? 2 : 0), sign);
    }
  };
  drawStates();

  // ---- Character
  const cutFrames = (sheet: HTMLCanvasElement) => {
    const source = new ImageSource({ resource: sheet, scaleMode: "nearest" });
    return [0, 1, 2, 3].map((row) => [0, 1, 2, 3].map((column) => new Texture({
      source, frame: new Rectangle(column * FRAME_WIDTH, row * FRAME_HEIGHT, FRAME_WIDTH, FRAME_HEIGHT),
    })));
  };
  const dropFrames = (old: Texture[][]) => {
    const { source } = old[0][0];
    old.flat().forEach((frame) => frame.destroy());
    source.destroy();
  };
  let frames = cutFrames(firstSheet);
  const player = new Container();
  const shadow = new Graphics().ellipse(0, 0, 10, 4).fill({ color: "#33421c", alpha: 0.4 });
  const body = new Sprite(frames[0][0]);
  body.anchor.set(0.5, 1);
  body.y = 2;
  player.addChild(shadow, body);
  standing.addChild(player);

  const path = mainPath(layout);
  const indexOf = (stageId: string) => nearestIndex(path, stagePositions[stageId]);
  let place = options.startStageId ? indexOf(options.startStageId) : 24;
  let walk: { target: number; stageId: string } | null = null;
  let walkTime = 0;
  let lastStepFrame = 0;
  const positionPlayer = () => {
    const i = Math.min(path.length - 1, Math.floor(place));
    const a = path[i], b = path[Math.min(path.length - 1, i + 1)], t = place - i;
    player.position.set(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
    player.zIndex = player.y;
  };
  positionPlayer();

  // ---- Camera. The scale is a whole number of device pixels, so the art stays sharp.
  let scale = 2;
  let view = { width: 0, height: 0 }; // art pixels
  const camera = { x: player.x, y: player.y };
  let dragged = false;
  const clampCamera = () => {
    camera.x = Math.max(view.width / 2, Math.min(MAP_WIDTH - view.width / 2, camera.x));
    camera.y = Math.max(view.height / 2, Math.min(MAP_HEIGHT - view.height / 2, camera.y));
  };
  const placeWorld = () => {
    clampCamera();
    const css = scale / density;
    world.position.set(
      -Math.round((camera.x - view.width / 2) * scale) / density,
      -Math.round((camera.y - view.height / 2) * scale) / density,
    );
    world.scale.set(css);
  };
  const resize = () => {
    const width = Math.max(1, host.clientWidth), height = Math.max(1, host.clientHeight);
    app.renderer.resize(width, height);
    const deviceWidth = width * density, deviceHeight = height * density;
    // About 720 art pixels across, but always enough to cover the screen
    scale = Math.max(2, Math.round(deviceWidth / 720), Math.ceil(Math.max(deviceWidth / MAP_WIDTH, deviceHeight / MAP_HEIGHT)));
    view = { width: deviceWidth / scale, height: deviceHeight / scale };
    placeWorld();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  // ---- Air: leaves, smoke, birds
  const golden = layout.objects.filter((o) => /^(tree|birch)-(gold|red|blossom)$/.test(o.image));
  const leaves = new ParticleContainer({ texture: textures[falling], dynamicProperties: { position: true, rotation: true, color: true } });
  const smoke = new ParticleContainer({ texture: textures.smoke, dynamicProperties: { position: true, vertex: true, color: true } });
  air.addChild(smoke, leaves);
  const leafState = Array.from({ length: options.reducedMotion || options.raining ? 0 : LEAF_COUNT }, (_, i) => {
    const particle = new Particle({ texture: textures[falling], anchorX: 0.5, anchorY: 0.5, alpha: 0 });
    leaves.addParticle(particle);
    return { particle, tree: golden[i % golden.length], life: Math.random() * 9, x: Math.random(), speed: 0.8 + Math.random() * 0.5 };
  });
  const smokeState = layout.chimneys.flatMap((chimney) => Array.from({ length: options.reducedMotion ? 0 : 7 }, (_, i) => {
    const particle = new Particle({ texture: textures.smoke, anchorX: 0.5, anchorY: 0.5, alpha: 0 });
    smoke.addParticle(particle);
    return { particle, chimney, offset: i / 7 };
  }));
  const birds = Array.from({ length: options.reducedMotion || options.raining ? 0 : 3 }, (_, i) => ({ s: sprite("bird-1", -100, -100, air), offset: i }));

  // ---- Rain. The drops stay near the camera, so none are wasted outside the screen.
  const rainParticles = (name: string, count: number) => {
    const layer = new ParticleContainer({ texture: textures[name], dynamicProperties: { position: true, color: true } });
    rain.addChild(layer);
    return Array.from({ length: options.raining ? count : 0 }, () => {
      const particle = new Particle({ texture: textures[name], anchorX: 0.5, anchorY: 1, alpha: 0 });
      layer.addParticle(particle);
      return { particle, x: Math.random() * MAP_WIDTH, y: Math.random() * MAP_HEIGHT, speed: 0.8 + Math.random() * 0.4, offset: Math.random() };
    });
  };
  const splashes = rainParticles("splash", SPLASH_COUNT);
  const drops = rainParticles("raindrop", DROP_COUNT);
  const wrap = (value: number, start: number, length: number) => start + ((((value - start) % length) + length) % length);
  const moveRain = () => {
    const left = camera.x - view.width / 2 - 10, top = camera.y - view.height / 2, width = view.width + 20, height = view.height + 14;
    for (const { particle, x, y, speed } of drops) {
      particle.x = wrap(x - time * 90 * speed, left, width);
      particle.y = wrap(y + time * 430 * speed, top, height);
      particle.alpha = 0.3 + speed * 0.25;
    }
    for (const splash of splashes) {
      const t = (time * 2.2 * splash.speed + splash.offset) % 1;
      if (t < 0.1) { splash.x = Math.random() * MAP_WIDTH; splash.y = Math.random() * MAP_HEIGHT; }
      splash.particle.x = wrap(splash.x, left, width);
      splash.particle.y = wrap(splash.y, top, height);
      splash.particle.alpha = t < 0.1 ? 0 : (1 - t) * 0.6;
    }
  };

  // ---- Lighting
  /** Rain makes the day a little darker, and the lamps come on. */
  const lightNow = () => {
    const light = lightAt(timeOfDay);
    return options.raining ? { color: light.color.map((c, i) => c * [0.74, 0.81, 0.88][i]), glow: Math.max(light.glow, 0.45) } : light;
  };
  const lightMap = RenderTexture.create({ width: MAP_WIDTH * LIGHT_SCALE, height: MAP_HEIGHT * LIGHT_SCALE });
  lightMap.source.scaleMode = "linear";
  const lightScene = new Container();
  const lightColor = new Sprite(Texture.WHITE);
  lightColor.setSize(MAP_WIDTH * LIGHT_SCALE, MAP_HEIGHT * LIGHT_SCALE);
  lightScene.addChild(lightColor);
  const makeGlow = (x: number, y: number, radius: number, parent: Container, size: number) => {
    const s = new Sprite(glow);
    s.anchor.set(0.5);
    s.blendMode = "add";
    s.position.set(x * size, y * size);
    s.width = s.height = radius * 2 * size;
    parent.addChild(s);
    return s;
  };
  const current = () => points.find((p) => states[p.id].state === "current");
  const pools = layout.lamps.map((lamp, i) => ({ lamp, s: makeGlow(lamp.x, lamp.y, lamp.radius, lightScene, LIGHT_SCALE), radius: lamp.radius, offset: i * 2.3 }));
  const stagePool = makeGlow(0, 0, 60, lightScene, LIGHT_SCALE);
  const darkness = new Sprite(lightMap);
  darkness.scale.set(1 / LIGHT_SCALE);
  darkness.blendMode = "multiply";
  const halos = new Container();
  const haloSprites = layout.lamps.map((lamp) => ({ lamp, s: makeGlow(lamp.x, lamp.y, lamp.radius * 0.45, halos, 1) }));
  lighting.addChild(darkness, halos);
  let timeOfDay = options.timeOfDay;

  let time = 0;
  const drawLight = () => {
    const light = lightNow();
    lighting.visible = light.glow > 0 || light.color.some((c) => c < 255);
    if (!lighting.visible) return;
    lightColor.tint = (light.color[0] << 16) | (light.color[1] << 8) | light.color[2];
    for (const { lamp, s } of [...pools, ...haloSprites]) s.visible = shows(lamp);
    for (const { s, radius, offset } of pools) {
      const flicker = options.reducedMotion ? 1 : 1 + Math.sin(time * 7 + offset) * 0.02 + Math.sin(time * 2.3 + offset * 3) * 0.03;
      s.width = s.height = radius * 2 * LIGHT_SCALE * flicker;
      s.alpha = light.glow;
    }
    const target = current();
    stagePool.visible = Boolean(target);
    if (target) stagePool.position.set(target.position.x * LIGHT_SCALE, target.position.y * LIGHT_SCALE);
    stagePool.alpha = light.glow * 0.8;
    halos.alpha = light.glow * 0.5;
    app.renderer.render({ container: lightScene, target: lightMap });
  };

  // ---- Movement
  const finishWalk = () => {
    if (!walk) return;
    place = walk.target;
    const { stageId } = walk;
    walk = null;
    body.texture = frames[0][0];
    positionPlayer();
    options.onWalkFinished(stageId);
  };
  const moveWalk = (seconds: number) => {
    if (!walk) return;
    const before = { x: player.x, y: player.y };
    const direction = Math.sign(walk.target - place);
    let left = WALK_SPEED * seconds;
    while (left > 0 && place !== walk.target) {
      const i = Math.max(0, Math.min(path.length - 2, direction > 0 ? Math.floor(place) : Math.ceil(place) - 1));
      const length = Math.max(0.1, Math.hypot(path[i + 1].x - path[i].x, path[i + 1].y - path[i].y));
      const edge = direction > 0 ? i + 1 : i;
      const step = Math.min(left / length, Math.abs(edge - place), Math.abs(walk.target - place));
      place = Math.abs(edge - place) - step < 1e-6 ? edge : place + direction * step;
      left -= Math.max(step * length, 1e-3);
    }
    positionPlayer();
    const dx = player.x - before.x, dy = player.y - before.y;
    walkTime += seconds;
    const frame = Math.floor(walkTime * 7.5) % 4;
    const row = Math.abs(dx) > Math.abs(dy) * 0.8 ? (dx > 0 ? 2 : 3) : dy > 0 ? 0 : 1;
    if (dx || dy) body.texture = frames[row][frame];
    if (frame % 2 === 1 && lastStepFrame !== frame) options.onStep();
    lastStepFrame = frame;
    if (place === walk.target) finishWalk();
  };

  let revealIn: number | null = hidden ? (options.reducedMotion ? 0 : 0.8) : null;
  let waitingWalk: string | null = null;
  const startWalk = (stageId: string) => {
    dragged = false;
    walk = { target: indexOf(stageId), stageId };
    if (options.reducedMotion || place === walk.target) {
      finishWalk();
      if (options.reducedMotion) { camera.x = player.x; camera.y = player.y; }
    }
  };

  const update = (ticker: Ticker) => {
    const seconds = Math.min(0.1, ticker.deltaMS / 1000);
    time += seconds;
    moveWalk(seconds);

    if (!dragged) {
      const ease = 1 - Math.exp(-seconds * 4.5);
      camera.x += (player.x - camera.x) * ease;
      camera.y += (player.y - 24 - camera.y) * ease;
    }
    placeWorld();

    for (const { id, sign } of points) if (!options.reducedMotion && states[id].state === "current") {
      const arrow = sign.children[0];
      if (arrow) arrow.y = -58 + Math.round(Math.sin(time * 4) * 3);
    }
    for (const { s, offset } of glints) s.alpha = Math.max(0, Math.sin(time * 0.9 + offset)) * 0.75;
    for (const leaf of leafState) {
      leaf.life += seconds * leaf.speed;
      if (leaf.life > 9) { leaf.life = 0; leaf.x = Math.random(); }
      const t = leaf.life / 9;
      leaf.particle.x = leaf.tree.x + (leaf.x - 0.5) * 70 + t * 80 + Math.sin(time * 1.6 + leaf.x * 9) * 7;
      leaf.particle.y = leaf.tree.y - 86 + t * 104;
      leaf.particle.rotation = Math.sin(time * 2 + leaf.x * 20) * 1.4;
      leaf.particle.alpha = Math.min(1, t * 8, (1 - t) * 6);
    }
    for (const puff of smokeState) {
      const t = (time * 0.16 + puff.offset) % 1;
      puff.particle.x = puff.chimney.x + t * 20 + Math.sin(t * 6 + puff.offset * 9) * 4;
      puff.particle.y = puff.chimney.y - 28 - t * 52 + 8;
      puff.particle.scaleX = puff.particle.scaleY = 0.6 + t * 1.2;
      puff.particle.alpha = shows(puff.chimney) ? Math.min(t * 5, 1 - t) * 0.6 : 0;
    }
    for (const { s, offset } of birds) {
      const t = (time + offset * 1.1) % 34;
      s.visible = lightAt(timeOfDay).glow < 0.5;
      s.position.set(-60 + t * 62 - offset * 20, 300 - t * 7 + offset * 17 + Math.sin(time * 1.4 + offset) * 6);
      s.texture = textures[Math.floor(time * 5 + offset) % 2 ? "bird-1" : "bird-2"];
    }
    for (const thing of things) {
      const { object, s } = thing;
      if (object.frames && !options.reducedMotion) s.texture = textures[object.frames[Math.floor(time * 8) % object.frames.length]];
      if (thing.change === 1) continue;
      thing.change = Math.min(1, thing.change + seconds * 2);
      const t = thing.change;
      if (thing.shown) s.scale.set(1, 1 - (1 - t) ** 2 * Math.cos(t * 9)); // springs up from the ground
      else s.alpha = 1 - t;
      if (t === 1) { s.scale.set(1); s.alpha = 1; s.visible = thing.shown; }
    }
    if (revealIn !== null && (revealIn -= seconds) <= 0) {
      if (hidden) {
        hidden = null;
        updateThings();
        options.onReveal();
        revealIn = 1.3; // time to look before walking on
      } else {
        revealIn = null;
        if (waitingWalk) startWalk(waitingWalk);
      }
    }
    if (options.raining) moveRain();
    drawLight();
  };
  app.ticker.add(update);

  // ---- Mouse and touch: a short press is a click, a longer move drags the map
  let press: { x: number; y: number; cameraX: number; cameraY: number; moved: boolean } | null = null;
  const stageUnder = (event: PointerEvent) => {
    const box = app.canvas.getBoundingClientRect();
    const x = (event.clientX - box.left - world.x) / world.scale.x, y = (event.clientY - box.top - world.y) / world.scale.y;
    return points.find((p) => Math.abs(p.position.x - x) < 26 && y > p.position.y - 66 && y < p.position.y + 36);
  };
  const down = (event: PointerEvent) => {
    app.canvas.setPointerCapture(event.pointerId);
    press = { x: event.clientX, y: event.clientY, cameraX: camera.x, cameraY: camera.y, moved: false };
  };
  const move = (event: PointerEvent) => {
    if (!press) {
      app.canvas.style.cursor = stageUnder(event) ? "pointer" : "grab";
      return;
    }
    const dx = event.clientX - press.x, dy = event.clientY - press.y;
    if (Math.hypot(dx, dy) > 6) press.moved = true;
    if (!press.moved || walk) return;
    dragged = true;
    app.canvas.style.cursor = "grabbing";
    camera.x = press.cameraX - dx / world.scale.x;
    camera.y = press.cameraY - dy / world.scale.y;
  };
  const up = (event: PointerEvent) => {
    const wasClick = press && !press.moved;
    press = null;
    if (!wasClick || walk) return;
    const point = stageUnder(event);
    if (point) options.onStageClick(point.id);
  };
  const cancel = () => { press = null; };
  app.canvas.addEventListener("pointerdown", down);
  app.canvas.addEventListener("pointermove", move);
  app.canvas.addEventListener("pointerup", up);
  app.canvas.addEventListener("pointercancel", cancel);

  const visibility = () => (document.hidden ? app.ticker.stop() : app.ticker.start());
  document.addEventListener("visibilitychange", visibility);

  let look = options.look;
  let destroyed = false;
  const changeLook = async (next: Look) => {
    if (next.characterId === look.characterId && next.outfitId === look.outfitId) return;
    look = next;
    const sheet = await dressedSheet(next);
    if (destroyed || look !== next) return; // a newer look was chosen while this one loaded
    const old = frames;
    frames = cutFrames(sheet);
    body.texture = frames[0][0];
    dropFrames(old);
  };

  return {
    setLook(next) { changeLook(next).catch((error: unknown) => console.error("The new look could not load", error)); },
    setStates(next) { states = next; drawStates(); updateThings(); },
    setTimeOfDay(next) { timeOfDay = next; },
    walkTo(stageId) {
      if (revealIn === null) startWalk(stageId);
      else waitingWalk = stageId;
    },
    destroy() {
      destroyed = true;
      document.removeEventListener("visibilitychange", visibility);
      observer.disconnect();
      app.ticker.remove(update);
      app.destroy({ removeView: true }, { children: true });
      dropFrames(frames);
      lightMap.destroy(true);
      glow.destroy(true);
      Object.values(textures).forEach((texture) => texture.destroy(true));
    },
  };
}
