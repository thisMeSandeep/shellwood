import { type ReactNode, useEffect, useMemo, useState } from "react";
import { RichText } from "../app/RichText.tsx";
import { playEffect } from "../audio/audio.ts";
import type { Place } from "../content/placeTypes.ts";
import type { QuizQuestion, Stage } from "../content/types.ts";
import type { PlayerRecord } from "../database/saves.ts";
import { allChecksPass, practiceStepDone } from "../game/checks.ts";
import type { Attempt, RewardItem, Stars } from "../game/rewards.ts";
import { HOME, type ShellResult, createGameShell } from "../shell/gameShell.ts";
import { Terminal, isWideTable, promptFor } from "../terminal/Terminal.tsx";
import { StageScene } from "./StageScene.tsx";

export interface FinishedStage { stars: Stars; items: RewardItem[]; newTitle: string | null }

interface Props {
  place: Place;
  doneIds: string[];
  stage: Stage;
  number: number;
  player: PlayerRecord;
  alreadyCompleted: boolean;
  onFinish: (attempt: Attempt) => Promise<FinishedStage>;
  onLeave: (firstCompletion: boolean) => void;
}

type Step = "learn" | "practise" | "task" | "quiz" | "result";
const stepNames: Record<Step, string> = { learn: "Learn", practise: "Practise", task: "Task", quiz: "Quiz", result: "Result" };

export function StageScreen({ place, doneIds, stage, number, player, alreadyCompleted, onFinish, onLeave }: Props) {
  const [replay] = useState(alreadyCompleted);
  const [step, setStep] = useState<Step>("learn");
  const [line, setLine] = useState(0);
  const [practised, setPractised] = useState(0);
  const [taskDone, setTaskDone] = useState(false);
  const [hints, setHints] = useState(0);
  const [question, setQuestion] = useState(0);
  const [firstTry, setFirstTry] = useState<string[]>([]);
  const [resets, setResets] = useState(0);
  const [result, setResult] = useState<FinishedStage | null>(null);
  const [saving, setSaving] = useState(false);
  const [cwd, setCwd] = useState<string | null>(null); // null until the first command of a step

  const steps: Step[] = ["learn", ...(stage.practice ? ["practise" as const] : []), "task", ...(stage.quiz.length ? ["quiz" as const] : []), "result"];
  const lines = [stage.storyLine, ...stage.learn.lines];
  const practice = stage.practice?.steps ?? [];

  const part = step === "learn" || step === "practise" ? step : "task"; // the quiz and result stay where the task ended
  const startDirectory = (part === "task" ? stage.task : stage.practice ?? stage.task).startDirectory;

  // A new shell for each part, and again after every reset
  const shell = useMemo(() => {
    void resets;
    return createGameShell(stage.files, part === "learn" ? HOME : startDirectory, stage.locks, stage.programs, stage.network);
  }, [stage, part, startDirectory, resets]);
  useEffect(() => () => shell.stopAll(), [shell]);

  const finish = async (firstTryQuizIds: string[]) => {
    if (saving) return;
    setSaving(true);
    const finished = await onFinish({ hintsUsed: hints, firstTryQuizIds });
    setResult(finished);
    setStep("result");
    playEffect("victory");
  };

  const goNext = () => {
    const next = steps[steps.indexOf(step) + 1];
    if (next === "result") void finish(firstTry);
    else {
      setStep(next);
      if (next !== "quiz") setCwd(null);
    }
  };

  const commandFinished = async (outcome: ShellResult) => {
    setCwd(outcome.host ? `${outcome.host}:${outcome.cwd}` : outcome.cwd);
    if (step === "practise" && practised < practice.length && practiceStepDone(practice[practised], outcome)) {
      setPractised(practised + 1);
      playEffect("success");
    }
    if (step === "task" && !taskDone && (await allChecksPass(stage.task.checks, shell, outcome))) {
      setTaskDone(true);
      playEffect("success");
    }
  };

  const reset = () => {
    setResets(resets + 1);
    setCwd(null);
    if (step === "practise") setPractised(0);
    if (step === "task") setTaskDone(false);
  };

  const next = (label: string, action: () => void) => (
    <button key={label} className="button" autoFocus disabled={saving} onClick={() => { playEffect("click"); action(); }}>{label}</button>
  );

  let speech: ReactNode = null;
  let actions: ReactNode = null;
  let work: ReactNode = null;

  if (step === "learn") {
    const last = line === lines.length - 1;
    speech = <p><RichText text={lines[line]} name={player.name} /></p>;
    actions = <>
      <button className="button" autoFocus onClick={() => { playEffect("click"); if (last) goNext(); else setLine(line + 1); }}>
        {last ? (stage.practice ? "Try it" : "Start the task") : "Next"}
      </button>
      {line > 0 && <button className="button plain" onClick={() => setLine(line - 1)}>Back</button>}
      <span className="count">{line + 1} of {lines.length}</span>
    </>;
    const { example, recap } = stage.learn;
    work = (
      <section className="terminal example" aria-label="Example">
        <div className="terminal-output">
          <h2>{example ? "Example" : "Commands you know"}</h2>
          {example && line > 0 && <>
            <div className="typed"><span className="prompt">{promptFor(example.directory ?? HOME, stage.plainPrompt)}</span> {example.command}</div>
            {example.output && <pre className={isWideTable(example.command) ? "wide-table" : undefined}>{example.output}</pre>}
            {example.endDirectory && <div className="typed"><span className="prompt">{promptFor(example.endDirectory)}</span></div>}
          </>}
          {recap && <dl>{recap.map((r) => <div key={r.command}><dt>{r.command}</dt><dd>{r.meaning}</dd></div>)}</dl>}
        </div>
      </section>
    );
  }

  if (step === "practise") {
    const done = practised === practice.length;
    speech = done ? <p className="good">Well done. Now try a problem without the exact command.</p> : <p><RichText text={practice[practised].instruction} /></p>;
    actions = done ? next("Go to the task", goNext) : <span className="count">Step {practised + 1} of {practice.length}</span>;
  }

  if (step === "task") {
    speech = <>
      <p><RichText text={stage.task.description} /></p>
      {taskDone ? <><p className="good">That's it. Task complete.</p>{stage.task.discovery && <p><RichText text={stage.task.discovery} name={player.name} /></p>}</>
        : stage.task.hints.slice(0, hints).map((hint, i) => <p key={hint} className="hint"><strong>Hint {i + 1}:</strong> <RichText text={hint} /></p>)}
    </>;
    actions = taskDone ? next(stage.quiz.length ? "Go to the quiz" : "Finish", goNext)
      : hints < stage.task.hints.length
        ? <button className="button plain" onClick={() => setHints(hints + 1)}>{hints ? "Second hint" : "Show a hint"}</button>
        : <span className="count">No more hints</span>;
  }

  if (step === "practise" || step === "task") {
    work = <Terminal key={`${step}-${resets}`} shell={shell} plainPrompt={stage.plainPrompt} network={Boolean(stage.network)}
      finished={step === "task" ? taskDone : practised === practice.length} onResult={(r) => void commandFinished(r)} />;
  }

  if (step === "quiz") {
    const current = stage.quiz[question];
    speech = <><small>Question {question + 1} of {stage.quiz.length}</small><p><RichText text={current.question} /></p></>;
    work = <Quiz key={current.id} question={current} saving={saving} onNext={(correctFirst) => {
      const correct = correctFirst ? [...firstTry, current.id] : firstTry;
      setFirstTry(correct);
      if (question + 1 < stage.quiz.length) setQuestion(question + 1);
      else void finish(correct);
    }} />;
  }

  if (step === "result" && result) {
    speech = <p><RichText text={stage.closingLine ?? "Well done, {name}. Let's keep going."} name={player.name} /></p>;
    work = <Result result={result} onContinue={() => onLeave(!replay)} />;
  }

  return (
    <main className="stage">
      <header className="stage-bar">
        {step !== "result" && <button className="button small" onClick={() => onLeave(false)}>Back to map</button>}
        <h1><span>Stage {number}</span>{stage.title}</h1>
        <ol aria-label="Steps">{steps.map((s) => <li key={s} aria-current={s === step ? "step" : undefined} className={steps.indexOf(s) < steps.indexOf(step) ? "done" : ""}>{stepNames[s]}</li>)}</ol>
        {(step === "practise" || step === "task") && <button className="button small" onClick={reset}>Reset files</button>}
      </header>
      <StageScene place={place} doneIds={doneIds} directory={cwd ?? startDirectory} visit={`${part}-${resets}`} showNames={!stage.plainPrompt} look={player} happy={taskDone && step !== "quiz"}>
        <section className="panel dialogue speech">
          <h2>Mira</h2>
          <div aria-live="polite">{speech}</div>
          {actions && <div className="actions">{actions}</div>}
        </section>
      </StageScene>
      <div className="work">{work}</div>
    </main>
  );
}

function shuffled(count: number): number[] {
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

function Quiz({ question, saving, onNext }: { question: QuizQuestion; saving: boolean; onNext: (correctFirst: boolean) => void }) {
  const [order] = useState(() => shuffled(question.options.length));
  const [wrong, setWrong] = useState<number[]>([]);
  const [right, setRight] = useState(false);
  const answer = (option: number) => {
    if (option === question.correctIndex) { setRight(true); playEffect("success"); }
    else { setWrong([...wrong, option]); playEffect("error"); }
  };
  return (
    <section className="quiz" aria-label="Answers">
      <div className="options">
        {order.map((option) => {
          const state = right && option === question.correctIndex ? "right" : wrong.includes(option) ? "wrong" : "";
          return (
            <button key={option} className={`option ${state}`} disabled={right || wrong.includes(option)} onClick={() => answer(option)}>
              <span><RichText text={question.options[option]} /></span>
              {state && <strong>{state === "right" ? "✓ Correct" : "✗ Not this one"}</strong>}
            </button>
          );
        })}
      </div>
      <div className="explanation" aria-live="polite">
        {(right || wrong.length > 0) && <p><RichText text={question.explanation} />{!right && " Try again."}</p>}
        {right && <button className="button" autoFocus disabled={saving} onClick={() => onNext(wrong.length === 0)}>Continue</button>}
      </div>
    </section>
  );
}

function Result({ result, onContinue }: { result: FinishedStage; onContinue: () => void }) {
  const points = result.items.reduce((sum, i) => sum + i.points, 0), coins = result.items.reduce((sum, i) => sum + i.coins, 0);
  return (
    <section className="result" aria-label="Result">
      <div className="big-stars" role="img" aria-label={`${result.stars} of 3 stars`}>{[1, 2, 3].map((n) => <i key={n} className={n <= result.stars ? "full" : ""} />)}</div>
      {result.items.length > 0 ? (
        <table>
          <thead><tr><th>Reward</th><th>Points</th><th>Coins</th></tr></thead>
          <tbody>{result.items.map((i) => <tr key={i.id}><td>{i.label}</td><td>+{i.points}</td><td>+{i.coins}</td></tr>)}</tbody>
          <tfoot><tr><td>Total</td><td>+{points}</td><td>+{coins}</td></tr></tfoot>
        </table>
      ) : <p>You already earned these rewards, so there is nothing new this time.</p>}
      {result.newTitle && <p className="new-title">New title: <strong>{result.newTitle}</strong></p>}
      <button className="button large" autoFocus onClick={() => { playEffect(coins ? "coin" : "click"); onContinue(); }}>Back to the map</button>
    </section>
  );
}
