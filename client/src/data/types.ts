export type TrackId = 'penyisihan' | 'final';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type TopicGroup = 'Fondasi' | 'CCNA 1' | 'CCNA 2' | 'CCNA 3' | 'Toolkit' | 'Final';

export interface MicroQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface StepperNode {
  id: string;
  label: string;
  sublabel: string;
  kind: 'pc' | 'switch-l2' | 'switch-l3' | 'router' | 'server' | 'wlc' | 'cloud';
}

export interface StepperStep {
  title: string;
  description: string;
  activeNodeIds: string[];
  activeLinkIndexes: number[];
  highlightMetric?: string;
  codeSnippet?: string;
}

export interface FlashcardItem {
  category: string;
  front: string;
  back: string;
  verifyCmd?: string;
}

export type ModuleVisualizer =
  | { type: 'packet-walk' }
  | { type: 'vlsm-explorer'; presetCidr: string }
  | { type: 'acl-nat'; mode: 'acl' | 'nat' }
  | {
      type: 'topology-stepper';
      title: string;
      subtitle: string;
      nodes: StepperNode[];
      steps: StepperStep[];
      failoverToggle?: {
        label: string;
        activeTitle: string;
        activeDescription: string;
        brokenNodeId: string;
        backupNodeId: string;
      };
    }
  | {
      type: 'flashcards';
      title: string;
      subtitle: string;
      cards: FlashcardItem[];
    };

export interface CourseModule {
  slug: string;
  code: string;
  title: string;
  track: TrackId;
  stage: 1 | 2 | 3 | 5 | 6;
  stageLabel: string;
  topic: TopicGroup;
  difficulty: Difficulty;
  estimatedMinutes: number;
  summary: string;
  analogy: string;
  keyTakeaways: string[];
  ptTraps: string[];
  commandSpotlight?: { label: string; lines: string[] };
  visualizer: ModuleVisualizer;
  microQuiz: MicroQuizQuestion[];
  relatedDrillId?: string;
}

export interface QuizQuestionItem {
  id: string;
  prompt: string;
  configSnippet?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizChallenge {
  id: string;
  title: string;
  mode: 'quiz' | 'fault-hunt';
  topic: 'CCNA 1' | 'CCNA 2' | 'CCNA 3';
  difficulty: Difficulty;
  summary: string;
  questions: QuizQuestionItem[];
}

export interface StudyCaseChecklistItem {
  id: string;
  section: string;
  text: string;
  points: number;
}

export interface StudyCaseSpec {
  id: string;
  code: string;
  title: string;
  track: TrackId;
  platform: string;
  durationTarget: string;
  difficulty: Difficulty;
  scenario: string;
  topologySummary: StepperNode[];
  tasks: StudyCaseChecklistItem[];
  pocChecklist: string[];
  solutionSummary: string;
  solutionCommands: Array<{ device: string; commands: string[] }>;
  verifyCommands: string[];
  verifySamples?: Array<{ command: string; output: string }>;
}

export interface KamusEntry {
  id: string;
  term: string;
  category: 'hardware' | 'kabel' | 'istilah';
  ptMenu?: string;
  shortDesc: string;
  analogy: string;
  moduleSlug?: string;
}

export interface GoldenRule {
  number: number;
  title: string;
  command: string;
  reason: string;
}

export interface CheatSheetBlock {
  id: string;
  title: string;
  deviceScope: string;
  commands: string;
}
