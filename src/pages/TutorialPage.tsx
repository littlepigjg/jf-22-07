import { useNavigate } from 'react-router-dom';
import { GraduationCap, Lock, CheckCircle2, ChevronRight, RotateCcw, X } from 'lucide-react';
import { useTutorialStore, type TutorialChapterId } from '../stores/useTutorialStore';
import { tutorialChapters } from '../game/tutorial-data';

export default function TutorialPage() {
  const navigate = useNavigate();
  const chapters = useTutorialStore((s) => s.chapters);
  const isChapterUnlocked = useTutorialStore((s) => s.isChapterUnlocked);
  const startChapter = useTutorialStore((s) => s.startChapter);
  const resetProgress = useTutorialStore((s) => s.resetProgress);

  const handleStartChapter = (id: TutorialChapterId) => {
    if (!isChapterUnlocked(id)) return;
    startChapter(id);
    navigate('/tutorial/chapter');
  };

  const handleReset = () => {
    if (confirm('确定要重置所有教程进度吗？此操作不可撤销。')) {
      resetProgress();
    }
  };

  const totalCompleted = Object.values(chapters).filter((c) => c.completed).length;
  const progressPct = Math.round((totalCompleted / 5) * 100);

  return (
    <div className="min-h-screen w-full relative overflow-hidden bg-[#0a0f0a]">
      <div className="absolute inset-0 opacity-25 pointer-events-none">
        <div className="absolute top-[10%] left-[15%] w-32 h-32 rounded-full bg-amber-400/20 blur-3xl animate-pulse" />
        <div className="absolute bottom-[15%] right-[20%] w-40 h-40 rounded-full bg-emerald-500/20 blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
      </div>

      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-6 py-12">
        <button
          onClick={() => navigate('/')}
          className="absolute top-6 right-6 p-2.5 rounded-xl bg-zinc-800/60 hover:bg-zinc-800 border border-zinc-700/60 text-zinc-300 hover:text-amber-300 transition-all"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-10">
          <div className="flex items-center justify-center gap-3 mb-4">
            <GraduationCap className="w-10 h-10 text-amber-400" />
            <h1 className="text-5xl font-serif font-black tracking-wide bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 bg-clip-text text-transparent">
              新手教程
            </h1>
          </div>
          <p className="text-zinc-500 tracking-wider text-sm">分步引导，掌握台球基础操作</p>

          <div className="mt-6 flex items-center justify-center gap-3">
            <div className="w-64 h-2.5 rounded-full bg-zinc-800 border border-zinc-700/50 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-300 transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="text-amber-300 text-sm font-bold">{progressPct}%</span>
          </div>
        </div>

        <div className="w-full max-w-lg space-y-4">
          {tutorialChapters.map((chapter, idx) => {
            const progress = chapters[chapter.id];
            const unlocked = isChapterUnlocked(chapter.id);
            const isActive = progress.currentStep > 0 && !progress.completed;

            return (
              <button
                key={chapter.id}
                onClick={() => handleStartChapter(chapter.id)}
                disabled={!unlocked}
                className={`w-full group relative rounded-2xl border p-5 text-left transition-all duration-300 ${
                  progress.completed
                    ? 'bg-gradient-to-br from-emerald-900/30 to-emerald-950/50 border-emerald-600/40 shadow-[0_0_20px_rgba(16,185,129,0.1)]'
                    : unlocked
                    ? 'bg-zinc-900/60 border-zinc-700/50 hover:border-amber-500/50 hover:bg-zinc-900/80 shadow-2xl'
                    : 'bg-zinc-900/30 border-zinc-800/40 opacity-50 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${
                      progress.completed
                        ? 'bg-emerald-800/40'
                        : unlocked
                        ? 'bg-amber-900/40 group-hover:bg-amber-800/40'
                        : 'bg-zinc-800/40'
                    }`}
                  >
                    {unlocked ? chapter.icon : <Lock className="w-5 h-5 text-zinc-600" />}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-zinc-500 text-xs font-bold">第{idx + 1}章</span>
                      {progress.completed && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      )}
                      {isActive && (
                        <span className="text-xs text-amber-300 bg-amber-900/40 px-2 py-0.5 rounded-full">
                          进行中
                        </span>
                      )}
                    </div>
                    <div
                      className={`font-bold text-base ${
                        progress.completed
                          ? 'text-emerald-200'
                          : unlocked
                          ? 'text-zinc-100'
                          : 'text-zinc-500'
                      }`}
                    >
                      {chapter.title}
                    </div>
                    <div className="text-xs text-zinc-500 mt-0.5">{chapter.subtitle}</div>
                  </div>

                  <div className="flex items-center gap-3">
                    {unlocked && !progress.completed && (
                      <div className="flex flex-col items-end gap-1">
                        <div className="w-16 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-amber-500 transition-all"
                            style={{
                              width: `${(progress.currentStep / progress.totalSteps) * 100}%`,
                            }}
                          />
                        </div>
                        <span className="text-[10px] text-zinc-500">
                          {progress.currentStep}/{progress.totalSteps}
                        </span>
                      </div>
                    )}
                    {unlocked && (
                      <ChevronRight
                        className={`w-5 h-5 transition-transform group-hover:translate-x-1 ${
                          progress.completed ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      />
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-8 flex gap-4">
          <button
            onClick={handleReset}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-800/60 hover:bg-zinc-800 border border-zinc-700/60 text-zinc-400 hover:text-rose-300 transition-all text-sm"
          >
            <RotateCcw className="w-4 h-4" />
            <span>重置进度</span>
          </button>
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 hover:from-amber-400 hover:to-amber-600 text-zinc-900 font-bold transition-all text-sm"
          >
            <span>返回主菜单</span>
          </button>
        </div>
      </div>
    </div>
  );
}
