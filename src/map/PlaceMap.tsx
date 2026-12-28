import { useEffect, useRef } from "react";
import type { Layout } from "../content/placeTypes.ts";
import type { StageStates } from "../game/progress.ts";
import type { Look } from "../game/shop.ts";
import type { TimeOfDay } from "../game/timeOfDay.ts";
import type { PlaceScene } from "./placeScene.ts";

interface PlaceMapProps {
  layout: Layout;
  reveal: string | null;
  onReveal: () => void;
  stageStates: StageStates;
  look: Look;
  startStageId: string | null;
  walkToStageId: string | null;
  timeOfDay: TimeOfDay;
  raining: boolean;
  onStageClick: (stageId: string) => void;
  onWalkFinished: (stageId: string) => void;
  onStep: () => void;
  onFail: () => void;
}

export function PlaceMap(props: PlaceMapProps) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<PlaceScene | null>(null);
  const latest = useRef(props);
  latest.current = props;

  useEffect(() => {
    let closed = false;
    const start = async () => {
      const { createPlaceScene } = await import("./placeScene.ts");
      if (closed || !host.current) return;
      const created = await createPlaceScene(host.current, {
        layout: latest.current.layout,
        reveal: latest.current.reveal,
        onReveal: () => latest.current.onReveal(),
        look: latest.current.look,
        startStageId: latest.current.startStageId,
        states: latest.current.stageStates,
        timeOfDay: latest.current.timeOfDay,
        raining: latest.current.raining,
        reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
        onStageClick: (id) => latest.current.onStageClick(id),
        onWalkFinished: (id) => latest.current.onWalkFinished(id),
        onStep: () => latest.current.onStep(),
      });
      if (closed) return created.destroy();
      scene.current = created;
      if (latest.current.walkToStageId) created.walkTo(latest.current.walkToStageId);
    };
    start().catch((error: unknown) => {
      console.error("The map could not start", error);
      if (!closed) latest.current.onFail();
    });
    return () => {
      closed = true;
      scene.current?.destroy();
      scene.current = null;
    };
  }, []);

  useEffect(() => scene.current?.setStates(props.stageStates), [props.stageStates]);
  useEffect(() => scene.current?.setLook(props.look), [props.look]);
  useEffect(() => scene.current?.setTimeOfDay(props.timeOfDay), [props.timeOfDay]);
  useEffect(() => {
    if (props.walkToStageId) scene.current?.walkTo(props.walkToStageId);
  }, [props.walkToStageId]);

  return <div ref={host} className="map-canvas" data-raining={props.raining} />;
}
