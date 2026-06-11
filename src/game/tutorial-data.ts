import type { TutorialChapterId } from '../stores/useTutorialStore';

export type StepType = 'info' | 'demo' | 'practice';

export interface TutorialStep {
  type: StepType;
  title: string;
  description: string;
  highlight?: 'canvas' | 'powerbar' | 'none';
  demoKey?: string;
  practiceGoal?: string;
  tips?: string[];
}

export interface TutorialChapter {
  id: TutorialChapterId;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  steps: TutorialStep[];
}

export const tutorialChapters: TutorialChapter[] = [
  {
    id: 'aiming',
    title: '基础瞄准',
    subtitle: '学习鼠标控制方向',
    icon: '🎯',
    color: 'amber',
    steps: [
      {
        type: 'info',
        title: '欢迎来到瞄准教程',
        description:
          '在台球游戏中，瞄准是最基础也是最重要的操作。你将通过移动鼠标来控制球杆的方向，瞄准线会实时显示白球的预计路径。',
        highlight: 'canvas',
        tips: [
          '移动鼠标来调整瞄准方向',
          '白色实线是白球的行进路径',
          '黄色虚线是目标球被击中后的方向',
        ],
      },
      {
        type: 'demo',
        title: '观察瞄准线',
        description:
          '注意观察画面中的瞄准线。白色实线表示白球将要行进的路径，黄色虚线表示目标球被击中后的预计方向。当瞄准线对准袋口时，会显示"预测进球"提示。',
        demoKey: 'aimLine',
        highlight: 'canvas',
      },
      {
        type: 'practice',
        title: '动手试试瞄准',
        description:
          '移动鼠标，尝试将瞄准线对准1号球。当你看到预测进球提示时，说明你已经成功瞄准了！多练习几次，找到手感。',
        practiceGoal: 'aim_at_target',
        highlight: 'canvas',
        tips: ['慢慢移动鼠标，感受瞄准的精度', '当预测进球出现时，说明角度正确'],
      },
      {
        type: 'practice',
        title: '尝试击球入袋',
        description:
          '现在尝试真正击球！按住鼠标左键蓄力，松开左键击球。试着将1号球打入袋中。不用担心力度，先感受击球的感觉。',
        practiceGoal: 'pocket_one_ball',
        highlight: 'canvas',
      },
      {
        type: 'info',
        title: '瞄准教程完成！',
        description:
          '恭喜你完成了瞄准教程！记住：瞄准线越长越清晰，说明你的瞄准越准确。在实战中，可以利用墙壁反弹来达到更好的击球效果。继续努力，你会越来越准的！',
        highlight: 'none',
      },
    ],
  },
  {
    id: 'power',
    title: '力度控制',
    subtitle: '理解蓄力条的使用',
    icon: '💪',
    color: 'emerald',
    steps: [
      {
        type: 'info',
        title: '了解蓄力系统',
        description:
          '击球的力度决定了白球的速度和行进距离。按住鼠标左键开始蓄力，力度条会自动上升；松开左键即发射。力度条从绿色（轻击）到黄色（中力）再到红色（全力）。',
        highlight: 'powerbar',
        tips: [
          '绿色区间（0-30%）：轻击，适合近距离精准击球',
          '黄色区间（30-70%）：中力，适合大多数常规击球',
          '红色区间（70-100%）：全力，适合开球或远距离击球',
        ],
      },
      {
        type: 'demo',
        title: '观察蓄力变化',
        description:
          '点击播放按钮，观察力度条的变化。蓄力时力度会持续上升，注意颜色变化所代表的力度等级。不同力度适合不同的击球场景。',
        demoKey: 'powerDemo',
        highlight: 'powerbar',
      },
      {
        type: 'practice',
        title: '轻击练习',
        description:
          '尝试按住鼠标左键，当力度条到达绿色区间（约20%-40%）时松开，轻柔地将白球推向目标球。控制力度是精准击球的关键！',
        practiceGoal: 'light_shot',
        highlight: 'canvas',
        tips: ['轻击更容易控制方向', '绿色区间是初学者的好朋友'],
      },
      {
        type: 'practice',
        title: '中力击球练习',
        description:
          '现在尝试用中等力度（黄色区间）击球。中力度是最常用的击球力度，既能保证球速，又相对容易控制。试着用中力度将球打入袋中。',
        practiceGoal: 'medium_shot',
        highlight: 'powerbar',
      },
      {
        type: 'info',
        title: '力度控制教程完成！',
        description:
          '力度控制需要反复练习才能掌握。小贴士：轻击往往比全力更精准；中力度适合大多数常规击球；全力主要用于开球或需要远距离击球时。记住：欲速则不达！',
        highlight: 'none',
      },
    ],
  },
  {
    id: 'rules',
    title: '规则入门',
    subtitle: '了解8球和9球的基本差异',
    icon: '📖',
    color: 'sky',
    steps: [
      {
        type: 'info',
        title: '8球规则概览',
        description:
          '8球是最经典的台球模式，使用15颗球：1-7号为全色球（实心），9-15号为半色球（条纹），8号为黑球。\n\n开局后第一个进球决定你负责全色还是半色，打完自己的7颗球后再打进8号球即可获胜。',
        highlight: 'none',
        tips: [
          '全色球（1-7号）：实心彩色球',
          '半色球（9-15号）：条纹彩色球',
          '8号球：黑色，最后打',
        ],
      },
      {
        type: 'info',
        title: '9球规则概览',
        description:
          '9球只使用1-9号球，节奏更快，更具挑战性。\n\n你必须总是先碰到场上编号最小的球，但只要9号球被打进袋中即获胜，无论是否按顺序。因此9球比赛中经常出现精彩的翻盘！',
        highlight: 'none',
        tips: [
          '必须先打编号最小的球',
          '9号球进袋即获胜',
          '可以利用其他球将9号球撞入袋中',
        ],
      },
      {
        type: 'demo',
        title: '8球与9球对比',
        description:
          '点击下方按钮，分别查看8球和9球的球桌布局。观察两种模式球的数量和排列方式的差异。',
        demoKey: 'rulesCompare',
        highlight: 'canvas',
      },
      {
        type: 'info',
        title: '如何选择模式？',
        description:
          '🎱 选择8球如果你：\n• 是台球新手\n• 喜欢策略性更强的比赛\n• 享受慢慢布局的乐趣\n\n⚡ 选择9球如果你：\n• 喜欢快节奏的刺激\n• 追求精准和技巧\n• 想挑战更高难度',
        highlight: 'none',
      },
      {
        type: 'info',
        title: '规则入门完成！',
        description:
          '你已经了解了8球和9球的基本规则。建议新手先从8球模式开始练习，因为8球的击球选择更多，容错率更高。当你对操作熟练后，再挑战节奏更快的9球模式！',
        highlight: 'none',
      },
    ],
  },
  {
    id: 'fouls',
    title: '犯规避免',
    subtitle: '识别常见犯规场景',
    icon: '⚠️',
    color: 'rose',
    steps: [
      {
        type: 'info',
        title: '什么是犯规？',
        description:
          '犯规会导致对方获得"自由球"权利——对方可以在桌面上任意位置放置白球。了解常见犯规场景可以帮助你避免失误，保护自己的优势。\n\n记住：一次犯规可能让你从优势变成劣势！',
        highlight: 'none',
        tips: [
          '自由球 = 对手可以任意放置白球',
          '犯规会给对手很好的进攻机会',
          '避免犯规比进球更重要',
        ],
      },
      {
        type: 'demo',
        title: '犯规场景一：白球落袋',
        description:
          '当白球被击入袋中时，判为犯规。这通常发生在大力击球或瞄准失误时。对方获得自由球，可以自由放置白球位置。\n\n点击播放查看演示。',
        demoKey: 'foulCuePocketed',
        highlight: 'canvas',
      },
      {
        type: 'demo',
        title: '犯规场景二：未击中目标球',
        description:
          '如果白球没有碰到任何球，判为犯规。此外，在8球模式中如果白球先碰到非目标球（不是你负责的球组），也判为犯规。在9球中必须先碰到编号最小的球。\n\n点击播放查看演示。',
        demoKey: 'foulNoHit',
        highlight: 'canvas',
      },
      {
        type: 'demo',
        title: '犯规场景三：打错球组',
        description:
          '在8球模式中，如果你负责全色球（1-7号），但白球先碰到了半色球（9-15号），则判为犯规。反之亦然。\n\n一定要认清自己该打什么球！点击播放查看演示。',
        demoKey: 'foulWrongBall',
        highlight: 'canvas',
      },
      {
        type: 'practice',
        title: '避免犯规练习',
        description:
          '现在来练习一下！桌上有几颗球，尝试瞄准并击打正确的球（1号全色球）。注意不要让白球落袋，也不要先碰到其他颜色的球。',
        practiceGoal: 'avoid_fouls',
        highlight: 'canvas',
        tips: ['击球前确认目标球', '控制力度，避免白球落袋', '宁可打不进也不要犯规'],
      },
      {
        type: 'info',
        title: '犯规避免教程完成！',
        description:
          '记住三条黄金法则：\n\n① 瞄准后再击球，避免白球落袋\n② 确保白球先碰到合法目标球\n③ 没有把握时用轻力度，宁可少进一球也不要犯规\n\n犯规不仅给对手自由球，还可能直接输掉比赛！',
        highlight: 'none',
      },
    ],
  },
  {
    id: 'practice',
    title: '实战演练',
    subtitle: '完成一局简化比赛',
    icon: '🏆',
    color: 'purple',
    steps: [
      {
        type: 'info',
        title: '准备实战！',
        description:
          '现在你已经掌握了瞄准、力度、规则和犯规避免的知识，是时候来一局真正的比赛了！\n\n我们将进行一局简化版的8球比赛，只有少量球在桌上。AI对手会打出较弱的球，给你足够的练习空间。',
        highlight: 'none',
        tips: [
          '放松心态，就像练习一样',
          '先观察再出杆',
          '享受比赛的过程'],
      },
      {
        type: 'practice',
        title: '开始比赛',
        description:
          '完成一局简化8球比赛。你只需要将3颗全色球（1-3号）和8号球打入袋中即可获胜。AI对手会随机打出较弱的球。\n\n准备好了就开始吧！祝你好运！',
        practiceGoal: 'complete_game',
        highlight: 'canvas',
      },
      {
        type: 'info',
        title: '恭喜完成全部教程！',
        description:
          '🎉 太棒了！你已掌握所有基本技能！\n\n现在你可以回到主菜单，开始真正的8球或9球比赛了。\n\n记住：台球是一项需要耐心和练习的运动。继续练习，你会越来越强的！\n\n祝你在台球之路上越走越远！🎱✨',
        highlight: 'none',
      },
    ],
  },
];
