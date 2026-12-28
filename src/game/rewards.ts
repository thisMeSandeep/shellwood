import type { Stage } from "../content/types.ts";

export interface Attempt {
  hintsUsed: number;
  firstTryQuizIds: string[];
}

export interface RewardItem {
  id: string;
  label: string;
  points: number;
  coins: number;
}

export type Stars = 1 | 2 | 3;

export function earnedRewards(stage: Stage, attempt: Attempt): RewardItem[] {
  if (stage.kind === "final") return [{ id: "task", label: "Final task completed", points: 200, coins: 100 }];
  const items: RewardItem[] = [{ id: "task", label: "Task completed", points: 50, coins: 20 }];
  stage.quiz.forEach((question, i) => {
    if (attempt.firstTryQuizIds.includes(question.id)) {
      items.push({ id: `quiz:${question.id}`, label: `Question ${i + 1} correct first time`, points: 10, coins: 5 });
    }
  });
  if (attempt.hintsUsed === 0) items.push({ id: "noHints", label: "No hints used", points: 20, coins: 5 });
  return items;
}

/** Each reward is paid once per stage, so a replay pays only what was missed before. */
export function unpaidRewards(earned: RewardItem[], paidIds: string[]): RewardItem[] {
  return earned.filter((item) => !paidIds.includes(item.id));
}

export function countStars(stage: Stage, attempt: Attempt): Stars {
  if (stage.kind === "final") return attempt.hintsUsed === 0 ? 3 : attempt.hintsUsed === 1 ? 2 : 1;
  const perfectQuiz = attempt.firstTryQuizIds.length === stage.quiz.length;
  return (1 + (attempt.hintsUsed === 0 ? 1 : 0) + (perfectQuiz ? 1 : 0)) as Stars;
}

export const levelFor = (points: number): number => Math.floor(points / 300) + 1;

export function titleFor(points: number): string {
  const level = levelFor(points);
  if (level >= 15) return "Master Explorer";
  if (level >= 10) return "Pathfinder";
  if (level >= 6) return "Explorer";
  if (level >= 3) return "Traveller";
  return "Newcomer";
}
