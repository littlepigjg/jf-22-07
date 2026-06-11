import { create } from 'zustand';

export type TutorialChapterId =
  | 'aiming'
  | 'power'
  | 'rules'
  | 'fouls'
  | 'practice';

export interface ChapterProgress {
  completed: boolean;
  currentStep: number;
  totalSteps: number;
}

export interface TutorialState {
  activeChapterId: TutorialChapterId | null;
  chapters: Record<TutorialChapterId, ChapterProgress>;
  showTutorial: boolean;
}

const TUTORIAL_KEY = 'billiards_tutorial_progress';

const defaultChapters: Record<TutorialChapterId, ChapterProgress> = {
  aiming: { completed: false, currentStep: 0, totalSteps: 5 },
  power: { completed: false, currentStep: 0, totalSteps: 5 },
  rules: { completed: false, currentStep: 0, totalSteps: 5 },
  fouls: { completed: false, currentStep: 0, totalSteps: 6 },
  practice: { completed: false, currentStep: 0, totalSteps: 3 },
};

function loadProgress(): Record<TutorialChapterId, ChapterProgress> {
  try {
    const raw = localStorage.getItem(TUTORIAL_KEY);
    if (!raw) return { ...defaultChapters };
    const parsed = JSON.parse(raw);
    return { ...defaultChapters, ...parsed };
  } catch {
    return { ...defaultChapters };
  }
}

function saveProgress(chapters: Record<TutorialChapterId, ChapterProgress>): void {
  try {
    localStorage.setItem(TUTORIAL_KEY, JSON.stringify(chapters));
  } catch {}
}

interface TutorialStore extends TutorialState {
  startChapter: (id: TutorialChapterId) => void;
  advanceStep: () => void;
  completeChapter: (id: TutorialChapterId) => void;
  exitTutorial: () => void;
  isChapterUnlocked: (id: TutorialChapterId) => boolean;
  resetProgress: () => void;
  setShowTutorial: (v: boolean) => void;
}

const chapterOrder: TutorialChapterId[] = ['aiming', 'power', 'rules', 'fouls', 'practice'];

export const useTutorialStore = create<TutorialStore>((set, get) => ({
  activeChapterId: null,
  chapters: loadProgress(),
  showTutorial: false,

  startChapter: (id) => {
    const chapters = get().chapters;
    const chapter = chapters[id];
    set({
      activeChapterId: id,
      showTutorial: true,
      chapters: {
        ...chapters,
        [id]: { ...chapter, currentStep: chapter.completed ? 0 : chapter.currentStep },
      },
    });
  },

  advanceStep: () => {
    const { activeChapterId, chapters } = get();
    if (!activeChapterId) return;
    const chapter = chapters[activeChapterId];
    const nextStep = Math.min(chapter.currentStep + 1, chapter.totalSteps - 1);
    const updated = {
      ...chapters,
      [activeChapterId]: { ...chapter, currentStep: nextStep },
    };
    saveProgress(updated);
    set({ chapters: updated });
  },

  completeChapter: (id) => {
    const chapters = get().chapters;
    const updated = {
      ...chapters,
      [id]: { ...chapters[id], completed: true, currentStep: chapters[id].totalSteps },
    };
    saveProgress(updated);
    set({ chapters: updated });
  },

  exitTutorial: () => {
    const chapters = get().chapters;
    saveProgress(chapters);
    set({ activeChapterId: null, showTutorial: false });
  },

  isChapterUnlocked: (id) => {
    const chapters = get().chapters;
    const idx = chapterOrder.indexOf(id);
    if (idx === 0) return true;
    const prevId = chapterOrder[idx - 1];
    return chapters[prevId].completed;
  },

  resetProgress: () => {
    const reset = { ...defaultChapters };
    saveProgress(reset);
    set({ chapters: reset, activeChapterId: null, showTutorial: false });
  },

  setShowTutorial: (v) => set({ showTutorial: v }),
}));
