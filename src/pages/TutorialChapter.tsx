import { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  X,
  CheckCircle2,
  Play,
  RotateCcw,
  Info,
  Eye,
  MousePointerClick,
  Lightbulb,
  Trophy,
  ArrowRight,
} from 'lucide-react';
import { useTutorialStore } from '../stores/useTutorialStore';
import { tutorialChapters, type TutorialStep } from '../game/tutorial-data';
import { setupBalls } from '../game/table-setup';
import { applyShot, allBallsStopped, stepPhysics } from '../game/physics';
import { predictShot } from '../game/prediction';
import { drawTable, drawBall, roundRect } from '../game/draw-helpers';
import {
  BALL_RADIUS,
  MAX_POWER,
  TABLE,
  PLAYFIELD_LEFT,
  PLAYFIELD_RIGHT,
  PLAYFIELD_TOP,
  PLAYFIELD_BOTTOM,
  POCKETS,
  createBall,
} from '../game/constants';
import type { Ball } from '../game/types';
import TutorialOverlay from '../components/TutorialOverlay';

const CANVAS_W = 880;
const CANVAS_H = 480;

type GameMode = '8ball' | '9ball';

export default function TutorialChapter() {
  const navigate = useNavigate();
  const activeChapterId = useTutorialStore((s) => s.activeChapterId);
  const chapters = useTutorialStore((s) => s.chapters);
  const advanceStep = useTutorialStore((s) => s.advanceStep);
  const completeChapter = useTutorialStore((s) => s.completeChapter);
  const exitTutorial = useTutorialStore((s) => s.exitTutorial);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(performance.now());
  const mouseRef = useRef({ x: 0, y: 0 });
  const ballsRef = useRef<Ball[]>([]);
  const aimAngleRef = useRef(0);
  const powerRef = useRef(0);
  const isChargingRef = useRef(false);
  const animRef = useRef({ cueShrink: 0 });

  const [stepCompleted, setStepCompleted] = useState(false);
  const [aimAngle, setAimAngle] = useState(0);
  const [power, setPower] = useState(0);
  const [isCharging, setIsCharging] = useState(false);
  const [phase, setPhase] = useState<'aiming' | 'charging' | 'simulating'>('aiming');
  const [foulMessage, setFoulMessage] = useState<string | null>(null);
  const [pocketedCount, setPocketedCount] = useState(0);
  const [demoPhase, setDemoPhase] = useState(0);
  const [showAimLine, setShowAimLine] = useState(true);
  const [practiceGoalReached, setPracticeGoalReached] = useState(false);
  const [showTips, setShowTips] = useState(false);
  const [rulesMode, setRulesMode] = useState<'8ball' | '9ball'>('8ball');
  const [stepTransition, setStepTransition] = useState(false);
  const [playerScore, setPlayerScore] = useState(0);
  const [aiScore, setAiScore] = useState(0);
  const [isPlayerTurn, setIsPlayerTurn] = useState(true);
  const [gameMessage, setGameMessage] = useState<string | null>(null);

  const chapterData = tutorialChapters.find((c) => c.id === activeChapterId);
  const chapterProgress = activeChapterId ? chapters[activeChapterId] : null;
  const currentStepIndex = chapterProgress?.currentStep ?? 0;
  const currentStep: TutorialStep | undefined = chapterData?.steps[currentStepIndex];
  const isLastStep = chapterData
    ? currentStepIndex >= chapterData.steps.length - 1
    : false;

  const getHighlightSelector = useCallback(() => {
    if (!currentStep?.highlight || currentStep.highlight === 'none') return undefined;
    if (currentStep.highlight === 'canvas') return '[data-tutorial="canvas"]';
    if (currentStep.highlight === 'powerbar') return '[data-tutorial="powerbar"]';
    return undefined;
  }, [currentStep]);

  const initBalls = useCallback((mode: GameMode = '8ball') => {
    if (!activeChapterId) return;

    let newBalls: Ball[];

    if (activeChapterId === 'aiming') {
      const cueX = PLAYFIELD_LEFT + (PLAYFIELD_RIGHT - PLAYFIELD_LEFT) * 0.25;
      const centerY = (PLAYFIELD_TOP + PLAYFIELD_BOTTOM) / 2;
      newBalls = [
        createBall(0, cueX, centerY),
        createBall(1, PLAYFIELD_LEFT + (PLAYFIELD_RIGHT - PLAYFIELD_LEFT) * 0.7, centerY - 40),
      ];
    } else if (activeChapterId === 'power') {
      const cueX = PLAYFIELD_LEFT + (PLAYFIELD_RIGHT - PLAYFIELD_LEFT) * 0.25;
      const centerY = (PLAYFIELD_TOP + PLAYFIELD_BOTTOM) / 2;
      newBalls = [
        createBall(0, cueX, centerY),
        createBall(1, PLAYFIELD_LEFT + (PLAYFIELD_RIGHT - PLAYFIELD_LEFT) * 0.55, centerY),
        createBall(2, PLAYFIELD_LEFT + (PLAYFIELD_RIGHT - PLAYFIELD_LEFT) * 0.7, centerY - 60),
      ];
    } else if (activeChapterId === 'rules') {
      newBalls = setupBalls(mode);
    } else if (activeChapterId === 'fouls') {
      const cueX = PLAYFIELD_LEFT + (PLAYFIELD_RIGHT - PLAYFIELD_LEFT) * 0.25;
      const centerY = (PLAYFIELD_TOP + PLAYFIELD_BOTTOM) / 2;
      newBalls = [
        createBall(0, cueX, centerY),
        createBall(1, PLAYFIELD_LEFT + (PLAYFIELD_RIGHT - PLAYFIELD_LEFT) * 0.55, centerY - 30),
        createBall(9, PLAYFIELD_LEFT + (PLAYFIELD_RIGHT - PLAYFIELD_LEFT) * 0.55, centerY + 40),
        createBall(10, PLAYFIELD_LEFT + (PLAYFIELD_RIGHT - PLAYFIELD_LEFT) * 0.7, centerY),
      ];
    } else if (activeChapterId === 'practice') {
      const cueX = PLAYFIELD_LEFT + (PLAYFIELD_RIGHT - PLAYFIELD_LEFT) * 0.25;
      const centerY = (PLAYFIELD_TOP + PLAYFIELD_BOTTOM) / 2;
      newBalls = [
        createBall(0, cueX, centerY),
        createBall(1, PLAYFIELD_LEFT + (PLAYFIELD_RIGHT - PLAYFIELD_LEFT) * 0.6, centerY - 50),
        createBall(2, PLAYFIELD_LEFT + (PLAYFIELD_RIGHT - PLAYFIELD_LEFT) * 0.65, centerY + 30),
        createBall(3, PLAYFIELD_LEFT + (PLAYFIELD_RIGHT - PLAYFIELD_LEFT) * 0.75, centerY),
        createBall(8, PLAYFIELD_LEFT + (PLAYFIELD_RIGHT - PLAYFIELD_LEFT) * 0.8, centerY + 60),
      ];
      setPlayerScore(0);
      setAiScore(0);
      setIsPlayerTurn(true);
    } else {
      newBalls = setupBalls('8ball');
    }

    ballsRef.current = newBalls;
    setPocketedCount(0);
    setFoulMessage(null);
    setPracticeGoalReached(false);
    setStepCompleted(false);
    setPhase('aiming');
    setPower(0);
    setIsCharging(false);
    isChargingRef.current = false;
    powerRef.current = 0;
    setGameMessage(null);
  }, [activeChapterId]);

  useEffect(() => {
    initBalls(rulesMode);
  }, [initBalls, rulesMode]);

  useEffect(() => {
    setStepTransition(true);
    const timer = setTimeout(() => setStepTransition(false), 300);

    setStepCompleted(false);
    setPracticeGoalReached(false);
    setFoulMessage(null);
    setPhase('aiming');
    setPower(0);
    setIsCharging(false);
    isChargingRef.current = false;
    powerRef.current = 0;
    setDemoPhase(0);
    setShowTips(false);
    setGameMessage(null);

    if (activeChapterId !== 'rules') {
      initBalls();
    }

    return () => clearTimeout(timer);
  }, [currentStepIndex, activeChapterId, initBalls]);

  const checkPracticeGoal = useCallback(() => {
    if (!currentStep?.practiceGoal) return;

    const balls = ballsRef.current;
    const nonCuePocketed = balls.filter((b) => b.pocketed && b.id !== 0);

    if (currentStep.practiceGoal === 'aim_at_target') {
      const cue = balls.find((b) => b.id === 0);
      const target = balls.find((b) => b.id === 1);
      if (cue && target) {
        const dx = target.pos.x - cue.pos.x;
        const dy = target.pos.y - cue.pos.y;
        const angle = Math.atan2(dy, dx);
        const diff = Math.abs(angle - aimAngleRef.current);
        const normalizedDiff = Math.min(diff, Math.PI * 2 - diff);
        if (normalizedDiff < 0.12) {
          setPracticeGoalReached(true);
        }
      }
    } else if (currentStep.practiceGoal === 'pocket_one_ball') {
      if (nonCuePocketed.length >= 1) {
        setPracticeGoalReached(true);
      }
    } else if (currentStep.practiceGoal === 'light_shot') {
      if (nonCuePocketed.length > 0 && powerRef.current < 0.4) {
        setPracticeGoalReached(true);
      } else if (nonCuePocketed.length > 0) {
        setGameMessage('球进了！但力度稍大，试试用更轻的力度～');
      }
    } else if (currentStep.practiceGoal === 'medium_shot') {
      if (nonCuePocketed.length > 0 && powerRef.current >= 0.3 && powerRef.current <= 0.75) {
        setPracticeGoalReached(true);
      } else if (nonCuePocketed.length > 0) {
        setGameMessage('球进了！但力度不在中等范围内，再试一次～');
      }
    } else if (currentStep.practiceGoal === 'avoid_fouls') {
      const cuePocketed = balls.find((b) => b.id === 0)?.pocketed;
      if (!cuePocketed && nonCuePocketed.some((b) => b.id >= 1 && b.id <= 7)) {
        setPracticeGoalReached(true);
      }
    } else if (currentStep.practiceGoal === 'complete_game') {
      const playerBalls = nonCuePocketed.filter((b) => b.id >= 1 && b.id <= 7);
      const eightBall = nonCuePocketed.find((b) => b.id === 8);
      if (playerBalls.length >= 3 && eightBall) {
        setPracticeGoalReached(true);
        setGameMessage('🎉 恭喜你赢了这局比赛！');
      }
    }
  }, [currentStep]);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      ctx.fillStyle = '#0a0f0a';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      drawTable(ctx, TABLE);

      const balls = ballsRef.current;

      if (showAimLine && phase === 'aiming' && isPlayerTurn) {
        const activePower = powerRef.current > 0 ? powerRef.current : 0.5;
        const prediction = predictShot(balls, aimAngleRef.current, activePower, 1, 120);
        drawAimLine(ctx, balls, prediction);
      }

      for (const b of balls) {
        if (!b.pocketed) drawBall(ctx, b);
      }

      if (phase === 'aiming' && isPlayerTurn) {
        const cue = balls.find((bb) => bb.id === 0);
        if (cue) {
          drawCue(ctx, cue, aimAngleRef.current, powerRef.current);
        }
      }

      if (foulMessage) {
        drawFoulBanner(ctx, foulMessage);
      }

      if (gameMessage && phase === 'aiming') {
        drawGameMessage(ctx, gameMessage);
      }

      if (currentStep?.demoKey === 'foulCuePocketed' && demoPhase >= 1) {
        drawDemoIndicator(ctx, '白球落袋 → 犯规！对方获得自由球');
      }
      if (currentStep?.demoKey === 'foulNoHit' && demoPhase >= 1) {
        drawDemoIndicator(ctx, '未击中任何球 → 犯规！对方获得自由球');
      }
      if (currentStep?.demoKey === 'foulWrongBall' && demoPhase >= 1) {
        drawDemoIndicator(ctx, '先碰到非目标球 → 犯规！对方获得自由球');
      }
    },
    [phase, foulMessage, showAimLine, currentStep, demoPhase, gameMessage, isPlayerTurn],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;

    const loop = (time: number) => {
      const dt = Math.min(0.05, (time - lastTimeRef.current) / 1000);
      lastTimeRef.current = time;

      if (isChargingRef.current) {
        const newPower = Math.min(1, powerRef.current + dt * 0.9);
        powerRef.current = newPower;
        setPower(newPower);
        animRef.current.cueShrink = Math.min(0.6, newPower * 0.5);
      } else {
        animRef.current.cueShrink *= 0.9;
      }

      if (phase === 'simulating') {
        const substeps = 2;
        for (let i = 0; i < substeps; i++) {
          stepPhysics(ballsRef.current, 1 / 120, [], Date.now());
        }

        if (allBallsStopped(ballsRef.current)) {
          const cuePocketed = ballsRef.current.find((b) => b.id === 0)?.pocketed;
          if (cuePocketed) {
            setFoulMessage('白球落袋！犯规！');
            const cue = ballsRef.current.find((b) => b.id === 0);
            if (cue) {
              cue.pocketed = false;
              cue.pos = {
                x: PLAYFIELD_LEFT + (PLAYFIELD_RIGHT - PLAYFIELD_LEFT) * 0.25,
                y: (PLAYFIELD_TOP + PLAYFIELD_BOTTOM) / 2,
              };
              cue.vel = { x: 0, y: 0 };
            }
          }

          const nonCuePocketed = ballsRef.current.filter((b) => b.pocketed && b.id !== 0);
          setPocketedCount(nonCuePocketed.length);

          if (activeChapterId === 'practice' && currentStep?.practiceGoal === 'complete_game') {
            const playerBalls = nonCuePocketed.filter((b) => b.id >= 1 && b.id <= 7);
            setPlayerScore(playerBalls.length);
          }

          setPhase('aiming');
          setPower(0);
          setIsCharging(false);
          isChargingRef.current = false;
          powerRef.current = 0;

          checkPracticeGoal();
        }
      }

      draw(ctx);
      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [phase, draw, checkPracticeGoal, activeChapterId, currentStep]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const isPracticeStep = currentStep?.type === 'practice';
    const isDemoStep = currentStep?.type === 'demo';
    const isAimingAllowed = phase === 'aiming' && isPlayerTurn && (isPracticeStep || isDemoStep);

    const toLocal = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const sx = canvas.width / rect.width;
      const sy = canvas.height / rect.height;
      return {
        x: (e.clientX - rect.left) * sx,
        y: (e.clientY - rect.top) * sy,
      };
    };

    const onMove = (e: MouseEvent) => {
      if (!isAimingAllowed) return;
      const pt = toLocal(e);
      mouseRef.current = pt;
      const cue = ballsRef.current.find((b) => b.id === 0);
      if (cue) {
        const dx = pt.x - cue.pos.x;
        const dy = pt.y - cue.pos.y;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          const angle = Math.atan2(dy, dx);
          aimAngleRef.current = angle;
          setAimAngle(angle);
        }
      }

      if (currentStep?.practiceGoal === 'aim_at_target') {
        checkPracticeGoal();
      }
    };

    const onDown = () => {
      if (!isAimingAllowed) return;
      isChargingRef.current = true;
      setIsCharging(true);
      powerRef.current = 0.05;
      setPower(0.05);
      setPhase('charging');
      setGameMessage(null);
    };

    const onUp = () => {
      if (!isChargingRef.current) return;
      isChargingRef.current = false;
      setIsCharging(false);

      const p = powerRef.current;
      applyShot(ballsRef.current, aimAngleRef.current, p, MAX_POWER);
      setPhase('simulating');
      setFoulMessage(null);
    };

    canvas.addEventListener('mousemove', onMove);
    canvas.addEventListener('mousedown', onDown);
    window.addEventListener('mouseup', onUp);
    return () => {
      canvas.removeEventListener('mousemove', onMove);
      canvas.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
    };
  }, [currentStep, phase, checkPracticeGoal, isPlayerTurn]);

  useEffect(() => {
    if (practiceGoalReached) {
      setStepCompleted(true);
    }
  }, [practiceGoalReached]);

  const handleNext = () => {
    if (!chapterData || !activeChapterId) return;

    if (isLastStep) {
      completeChapter(activeChapterId);
      exitTutorial();
      navigate('/tutorial');
    } else {
      advanceStep();
    }
  };

  const handlePrev = () => {
    if (currentStepIndex > 0 && activeChapterId) {
      const chapters = useTutorialStore.getState().chapters;
      const chapter = chapters[activeChapterId];
      useTutorialStore.setState({
        chapters: {
          ...chapters,
          [activeChapterId]: { ...chapter, currentStep: currentStepIndex - 1 },
        },
      });
    }
  };

  const handleResetBalls = () => {
    initBalls();
    setGameMessage(null);
  };

  const handleRunDemo = () => {
    if (currentStep?.demoKey === 'aimLine') {
      let angle = aimAngleRef.current;
      const targetAngle = -0.3;
      const interval = setInterval(() => {
        angle += (targetAngle - angle) * 0.05;
        aimAngleRef.current = angle;
        setAimAngle(angle);
        if (Math.abs(angle - targetAngle) < 0.02) {
          clearInterval(interval);
        }
      }, 30);
    } else if (currentStep?.demoKey === 'powerDemo') {
      powerRef.current = 0;
      setPower(0);
      isChargingRef.current = true;
      setIsCharging(true);

      const targetPower = 0.6;
      const interval = setInterval(() => {
        const np = Math.min(targetPower, powerRef.current + 0.015);
        powerRef.current = np;
        setPower(np);
        if (np >= targetPower) {
          clearInterval(interval);
          setTimeout(() => {
            isChargingRef.current = false;
            setIsCharging(false);
            powerRef.current = 0;
            setPower(0);
          }, 800);
        }
      }, 30);
    } else if (currentStep?.demoKey === 'rulesCompare') {
      setRulesMode(rulesMode === '8ball' ? '9ball' : '8ball');
    } else if (currentStep?.demoKey === 'foulCuePocketed') {
      setDemoPhase(1);
      initBalls();
      setTimeout(() => {
        const cue = ballsRef.current.find((b) => b.id === 0);
        if (cue) {
          const angle = Math.atan2(
            POCKETS[0].pos.y - cue.pos.y,
            POCKETS[0].pos.x - cue.pos.x,
          );
          aimAngleRef.current = angle;
          setAimAngle(angle);
          applyShot(ballsRef.current, angle, 0.6, MAX_POWER);
          setPhase('simulating');
        }
      }, 300);
    } else if (currentStep?.demoKey === 'foulNoHit') {
      setDemoPhase(1);
      initBalls();
      setTimeout(() => {
        const cue = ballsRef.current.find((b) => b.id === 0);
        if (cue) {
          const angle = -Math.PI / 2;
          aimAngleRef.current = angle;
          setAimAngle(angle);
          applyShot(ballsRef.current, angle, 0.3, MAX_POWER);
          setPhase('simulating');
          setTimeout(() => {
            setFoulMessage('未击中任何球 → 犯规！');
          }, 800);
        }
      }, 300);
    } else if (currentStep?.demoKey === 'foulWrongBall') {
      setDemoPhase(1);
      initBalls();
      setTimeout(() => {
        const cue = ballsRef.current.find((b) => b.id === 0);
        const target = ballsRef.current.find((b) => b.id === 9);
        if (cue && target) {
          const angle = Math.atan2(target.pos.y - cue.pos.y, target.pos.x - cue.pos.x);
          aimAngleRef.current = angle;
          setAimAngle(angle);
          applyShot(ballsRef.current, angle, 0.5, MAX_POWER);
          setPhase('simulating');
          setTimeout(() => {
            setFoulMessage('先碰到半色球 → 犯规！你应该打全色球');
          }, 800);
        }
      }, 300);
    }
  };

  if (!chapterData || !chapterProgress) return null;

  const highlightSelector = getHighlightSelector();

  const stepTypeConfig = {
    info: { icon: Info, label: '说明', color: 'sky' },
    demo: { icon: Eye, label: '演示', color: 'amber' },
    practice: { icon: MousePointerClick, label: '练习', color: 'emerald' },
  };

  const currentTypeConfig = stepTypeConfig[currentStep?.type || 'info'];

  return (
    <div className="min-h-screen w-full bg-[#0a0f0a] relative overflow-hidden">
      {highlightSelector && (
        <TutorialOverlay highlightSelector={highlightSelector} highlightPadding={12}>
          <></>
        </TutorialOverlay>
      )}

      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-[1100px]">
          <div className="flex items-center justify-between mb-4 px-2">
            <button
              onClick={() => {
                exitTutorial();
                navigate('/tutorial');
              }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-800/60 hover:bg-zinc-800 border border-zinc-700/60 text-zinc-300 hover:text-amber-300 transition-all text-sm font-semibold"
            >
              <X className="w-4 h-4" />
              <span>退出教程</span>
            </button>

            <div className="flex items-center gap-3">
              <span className="text-2xl">{chapterData.icon}</span>
              <div>
                <div className="text-amber-300 font-bold">{chapterData.title}</div>
                <div className="text-zinc-500 text-xs">
                  步骤 {currentStepIndex + 1} / {chapterData.steps.length}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowAimLine(!showAimLine)}
                className={`p-2 rounded-xl border transition-all ${
                  showAimLine
                    ? 'bg-amber-900/40 border-amber-600/50 text-amber-300'
                    : 'bg-zinc-800/60 border-zinc-700/60 text-zinc-400'
                }`}
                title={showAimLine ? '隐藏瞄准线' : '显示瞄准线'}
              >
                <Eye className="w-4 h-4" />
              </button>
              <button
                onClick={handleResetBalls}
                className="p-2 rounded-xl bg-zinc-800/60 hover:bg-zinc-800 border border-zinc-700/60 text-zinc-400 hover:text-amber-300 transition-all"
                title="重置球"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="w-full h-1.5 rounded-full bg-zinc-800 mb-4 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-300 transition-all duration-500 ease-out"
              style={{
                width: `${((currentStepIndex + 1) / chapterData.steps.length) * 100}%`,
              }}
            />
          </div>

          <div className="flex items-start gap-5 justify-center">
            <div className="flex flex-col gap-4" data-tutorial="canvas">
              <div className="relative inline-block">
                <canvas
                  ref={canvasRef}
                  width={CANVAS_W}
                  height={CANVAS_H}
                  className="rounded-xl shadow-2xl border border-amber-900/60 cursor-crosshair transition-all duration-300"
                  style={{ maxWidth: '100%', height: 'auto' }}
                />

                {currentStep?.type === 'practice' && !practiceGoalReached && phase === 'aiming' && isPlayerTurn && (
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-xl bg-amber-900/80 border border-amber-500/50 text-amber-200 text-sm font-bold whitespace-nowrap animate-pulse">
                    <MousePointerClick className="w-4 h-4 inline mr-2" />
                    {currentStep.practiceGoal === 'aim_at_target'
                      ? '移动鼠标瞄准1号球'
                      : currentStep.practiceGoal === 'pocket_one_ball'
                      ? '按住左键蓄力，松开击球入袋'
                      : currentStep.practiceGoal === 'light_shot'
                      ? '用轻力度（绿色区）击球'
                      : currentStep.practiceGoal === 'medium_shot'
                      ? '用中等力度（黄色区）击球'
                      : currentStep.practiceGoal === 'avoid_fouls'
                      ? '击打全色球，避免犯规'
                      : '击打全色球和8号球，赢得比赛'}
                  </div>
                )}

                {practiceGoalReached && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/30 rounded-xl backdrop-blur-[1px]">
                    <div className="px-8 py-4 rounded-2xl bg-emerald-900/90 border-2 border-emerald-400/60 text-emerald-100 font-bold text-xl shadow-2xl animate-bounce">
                      <CheckCircle2 className="w-7 h-7 inline mr-3 -mt-1" />
                      练习完成！
                    </div>
                  </div>
                )}

                {activeChapterId === 'rules' && currentStep?.demoKey === 'rulesCompare' && (
                  <div className="absolute top-4 left-1/2 -translate-x-1/2 flex gap-2">
                    <button
                      onClick={() => setRulesMode('8ball')}
                      className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                        rulesMode === '8ball'
                          ? 'bg-amber-500 text-zinc-900'
                          : 'bg-zinc-800/80 text-zinc-300 hover:bg-zinc-700'
                      }`}
                    >
                      8球模式
                    </button>
                    <button
                      onClick={() => setRulesMode('9ball')}
                      className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                        rulesMode === '9ball'
                          ? 'bg-amber-500 text-zinc-900'
                          : 'bg-zinc-800/80 text-zinc-300 hover:bg-zinc-700'
                      }`}
                    >
                      9球模式
                    </button>
                  </div>
                )}

                {activeChapterId === 'practice' && currentStep?.practiceGoal === 'complete_game' && (
                  <div className="absolute top-4 right-4 px-3 py-2 rounded-lg bg-zinc-900/80 border border-zinc-700/60 text-sm">
                    <div className="flex items-center gap-3">
                      <div className="text-center">
                        <div className="text-zinc-500 text-xs">你</div>
                        <div className="text-emerald-400 font-bold">{playerScore}</div>
                      </div>
                      <div className="text-zinc-600">vs</div>
                      <div className="text-center">
                        <div className="text-zinc-500 text-xs">AI</div>
                        <div className="text-rose-400 font-bold">{aiScore}</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex-shrink-0 pt-2" data-tutorial="powerbar">
              <div
                className={`transition-all duration-300 ${
                  power > 0 || currentStep?.highlight === 'powerbar' ? 'opacity-100 scale-100' : 'opacity-50 scale-95'
                }`}
              >
                <div className="text-amber-300 text-xs font-bold mb-2 tracking-widest text-center">
                  POWER
                </div>
                <div className="relative w-12 h-72 rounded-full bg-zinc-900/80 border-2 border-amber-700/50 overflow-hidden shadow-inner">
                  <div
                    className="absolute bottom-0 left-0 right-0 rounded-b-full transition-all duration-75"
                    style={{
                      height: `${Math.max(2, power * 100)}%`,
                      background:
                        'linear-gradient(to top, #22c55e 0%, #22c55e 30%, #eab308 55%, #ef4444 85%, #b91c1c 100%)',
                      boxShadow: `inset 0 -6px 12px rgba(0,0,0,0.4)`,
                    }}
                  />
                  {[0.25, 0.5, 0.75].map((mark) => (
                    <div
                      key={mark}
                      className="absolute left-0 right-0 h-0.5 bg-white/15"
                      style={{ bottom: `${mark * 100}%` }}
                    />
                  ))}
                  <div className="absolute left-1 right-1 top-1/3 h-px bg-emerald-400/30" />
                  <div className="absolute left-1 right-1 top-2/3 h-px bg-amber-400/30" />
                </div>
                <div className="mt-3 text-center">
                  <div
                    className="text-3xl font-bold font-mono transition-colors duration-150"
                    style={{
                      color:
                        power < 0.4
                          ? '#4ade80'
                          : power < 0.75
                          ? '#facc15'
                          : '#ef4444',
                    }}
                  >
                    {Math.round(power * 100)}
                  </div>
                  <div className="text-[10px] text-zinc-500 uppercase tracking-wider">%</div>
                </div>

                <div className="mt-4 space-y-1 text-[10px] text-zinc-500">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-emerald-500" />
                    <span>轻击</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-amber-500" />
                    <span>中力</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-500" />
                    <span>全力</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className={`mt-5 max-w-[880px] mx-auto transition-all duration-300 ${stepTransition ? 'opacity-0 translate-y-2' : 'opacity-100 translate-y-0'}`}>
            <div className="rounded-2xl bg-zinc-900/70 backdrop-blur-xl border border-zinc-700/50 p-6 shadow-2xl">
              <div className="flex items-start gap-4">
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    currentStep?.type === 'info'
                      ? 'bg-sky-900/40 text-sky-300'
                      : currentStep?.type === 'demo'
                      ? 'bg-amber-900/40 text-amber-300'
                      : 'bg-emerald-900/40 text-emerald-300'
                  }`}
                >
                  <currentTypeConfig.icon className="w-6 h-6" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <span
                      className={`text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                        currentStep?.type === 'info'
                          ? 'bg-sky-900/40 text-sky-300'
                          : currentStep?.type === 'demo'
                          ? 'bg-amber-900/40 text-amber-300'
                          : 'bg-emerald-900/40 text-emerald-300'
                      }`}
                    >
                      {currentTypeConfig.label}
                    </span>
                    <h3 className="text-xl font-bold text-zinc-100">
                      {currentStep?.title}
                    </h3>
                  </div>

                  <p className="text-zinc-400 leading-relaxed whitespace-pre-line">
                    {currentStep?.description}
                  </p>

                  {currentStep?.tips && currentStep.tips.length > 0 && (
                    <div className="mt-3">
                      <button
                        onClick={() => setShowTips(!showTips)}
                        className="flex items-center gap-2 text-amber-400 hover:text-amber-300 text-sm font-semibold transition-colors"
                      >
                        <Lightbulb className="w-4 h-4" />
                        <span>{showTips ? '隐藏提示' : '查看提示'}</span>
                        <ChevronRight
                          className={`w-4 h-4 transition-transform ${showTips ? 'rotate-90' : ''}`}
                        />
                      </button>
                      {showTips && (
                        <div className="mt-2 p-3 rounded-xl bg-amber-900/20 border border-amber-700/30 space-y-1.5">
                          {currentStep.tips.map((tip, i) => (
                            <div key={i} className="flex items-start gap-2 text-amber-200/80 text-sm">
                              <span className="text-amber-400 mt-0.5">•</span>
                              <span>{tip}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {currentStep?.type === 'demo' && currentStep.demoKey && (
                    <button
                      onClick={handleRunDemo}
                      className="mt-4 flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-zinc-900 text-sm font-bold transition-all shadow-lg hover:shadow-amber-500/25 hover:scale-105 active:scale-95"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>
                        {currentStep.demoKey === 'rulesCompare'
                          ? `切换到${rulesMode === '8ball' ? '9球' : '8球'}模式`
                          : '播放演示'}
                      </span>
                    </button>
                  )}

                  {currentStep?.type === 'practice' && (
                    <div className="mt-4 flex items-center gap-3">
                      {practiceGoalReached ? (
                        <div className="flex items-center gap-2 text-emerald-300 font-bold">
                          <CheckCircle2 className="w-5 h-5" />
                          目标达成！
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-amber-300">
                          <div className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
                          等待完成练习...
                        </div>
                      )}
                      <button
                        onClick={handleResetBalls}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-800/60 hover:bg-zinc-800 border border-zinc-700/60 text-zinc-400 hover:text-amber-300 text-sm transition-all"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        重置
                      </button>
                    </div>
                  )}

                  {foulMessage && currentStep?.type !== 'practice' && (
                    <div className="mt-4 px-4 py-3 rounded-xl bg-rose-900/30 border border-rose-700/40 text-rose-300">
                      ⚠️ {foulMessage}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-zinc-700/40 flex items-center justify-between">
                <button
                  onClick={handlePrev}
                  disabled={currentStepIndex === 0}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    currentStepIndex === 0
                      ? 'bg-zinc-800/30 text-zinc-600 cursor-not-allowed'
                      : 'bg-zinc-800/60 hover:bg-zinc-800 border border-zinc-700/60 text-zinc-300 hover:text-amber-300 hover:scale-105 active:scale-95'
                  }`}
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>上一步</span>
                </button>

                <div className="flex gap-2">
                  {chapterData.steps.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        if (activeChapterId && i <= currentStepIndex) {
                          const chapters = useTutorialStore.getState().chapters;
                          const chapter = chapters[activeChapterId];
                          useTutorialStore.setState({
                            chapters: {
                              ...chapters,
                              [activeChapterId]: { ...chapter, currentStep: i },
                            },
                          });
                        }
                      }}
                      className={`w-2.5 h-2.5 rounded-full transition-all ${
                        i === currentStepIndex
                          ? 'bg-amber-400 scale-150'
                          : i < currentStepIndex
                          ? 'bg-amber-600/60 hover:bg-amber-500/60 cursor-pointer'
                          : 'bg-zinc-700'
                      }`}
                    />
                  ))}
                </div>

                <button
                  onClick={handleNext}
                  disabled={
                    currentStep?.type === 'practice' && !practiceGoalReached
                  }
                  className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${
                    currentStep?.type === 'practice' && !practiceGoalReached
                      ? 'bg-zinc-800/30 text-zinc-600 cursor-not-allowed'
                      : isLastStep
                      ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white shadow-lg hover:shadow-emerald-500/25 hover:scale-105 active:scale-95'
                      : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-zinc-900 shadow-lg hover:shadow-amber-500/25 hover:scale-105 active:scale-95'
                  }`}
                >
                  <span>
                    {isLastStep
                      ? '完成教程'
                      : currentStep?.type === 'practice' && practiceGoalReached
                      ? '继续'
                      : '下一步'}
                  </span>
                  {isLastStep ? (
                    <Trophy className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function drawCue(
  ctx: CanvasRenderingContext2D,
  cue: Ball,
  angle: number,
  pwr: number,
) {
  const shrink = pwr * 30;
  const dist = BALL_RADIUS * 2 + 18 - shrink;
  const startX = cue.pos.x + Math.cos(angle + Math.PI) * dist;
  const startY = cue.pos.y + Math.sin(angle + Math.PI) * dist;
  const endX = startX + Math.cos(angle + Math.PI) * 200;
  const endY = startY + Math.sin(angle + Math.PI) * 200;

  ctx.save();
  ctx.strokeStyle = '#f7f1e0';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.lineTo(endX, endY);
  ctx.stroke();

  const tipEndX = cue.pos.x + Math.cos(angle + Math.PI) * (BALL_RADIUS + 2);
  const tipEndY = cue.pos.y + Math.sin(angle + Math.PI) * (BALL_RADIUS + 2);
  const tipStartX = startX + Math.cos(angle) * 6;
  const tipStartY = startY + Math.sin(angle) * 6;
  ctx.strokeStyle = '#2a6a3f';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(tipStartX, tipStartY);
  ctx.lineTo(tipEndX, tipEndY);
  ctx.stroke();

  ctx.strokeStyle = '#3d2817';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(
    startX + Math.cos(angle + Math.PI) * 35,
    startY + Math.sin(angle + Math.PI) * 35,
  );
  ctx.lineTo(endX, endY);
  ctx.stroke();
  ctx.restore();
}

function drawAimLine(
  ctx: CanvasRenderingContext2D,
  balls: Ball[],
  prediction: ReturnType<typeof predictShot>,
) {
  for (let i = 0; i < prediction.segments.length; i++) {
    const seg = prediction.segments[i];
    if (!seg.isCuePath) continue;
    ctx.save();
    ctx.strokeStyle = seg.isSolid
      ? 'rgba(255,255,255,0.85)'
      : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash(seg.isSolid ? [] : [6, 6]);
    ctx.beginPath();
    ctx.moveTo(seg.start.x, seg.start.y);
    ctx.lineTo(seg.end.x, seg.end.y);
    ctx.stroke();
    ctx.restore();
  }

  if (prediction.targetBallPath) {
    ctx.save();
    ctx.strokeStyle = 'rgba(245,208,51,0.7)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(prediction.targetBallPath.start.x, prediction.targetBallPath.start.y);
    ctx.lineTo(prediction.targetBallPath.end.x, prediction.targetBallPath.end.y);
    ctx.stroke();
    ctx.restore();
  }

  if (prediction.willPocket.length > 0) {
    const cue = balls.find((b) => b.id === 0);
    if (cue) {
      ctx.save();
      ctx.fillStyle = 'rgba(74,222,128,0.9)';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'left';
      const ids = prediction.willPocket.filter((i) => i !== 0).join(', ');
      if (ids) {
        const text = `预测进球: ${ids}号`;
        const x = cue.pos.x + 25;
        const y = cue.pos.y - 30;
        ctx.shadowColor = 'rgba(74,222,128,0.5)';
        ctx.shadowBlur = 10;
        ctx.fillText(text, x, y);
      }
      ctx.restore();
    }
  }
}

function drawFoulBanner(ctx: CanvasRenderingContext2D, msg: string) {
  ctx.save();
  const w = 420;
  const h = 48;
  const x = (CANVAS_W - w) / 2;
  const y = 60;
  ctx.fillStyle = 'rgba(127,29,29,0.95)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(248,113,113,0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fecaca';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`⚠️ ${msg}`, x + w / 2, y + h / 2);
  ctx.restore();
}

function drawGameMessage(ctx: CanvasRenderingContext2D, text: string) {
  ctx.save();
  const w = Math.min(500, text.length * 14 + 40);
  const h = 42;
  const x = (CANVAS_W - w) / 2;
  const y = CANVAS_H - 70;
  ctx.fillStyle = 'rgba(212,168,75,0.15)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(212,168,75,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#d4a84b';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2);
  ctx.restore();
}

function drawDemoIndicator(ctx: CanvasRenderingContext2D, text: string) {
  ctx.save();
  const w = 460;
  const h = 42;
  const x = (CANVAS_W - w) / 2;
  const y = CANVAS_H - 55;
  ctx.fillStyle = 'rgba(212,168,75,0.12)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(212,168,75,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#f5d033';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`📌 ${text}`, x + w / 2, y + h / 2);
  ctx.restore();
}
