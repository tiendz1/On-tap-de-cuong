export type QuestionKind = 'mcq' | 'true_false' | 'short_answer' | 'essay';

export type OptionKey = 'A' | 'B' | 'C' | 'D';
export type StatementKey = 'a' | 'b' | 'c' | 'd';

export interface McqOption {
  key: OptionKey;
  text: string;
}

export interface McqQuestion {
  id: string;
  number: number;
  topic?: string;
  prompt: string;
  options: McqOption[];
  correctKey: OptionKey;
  explanation?: string;
  imageUrl?: string;
  imageCaption?: string;
  needsAnswer?: boolean;
}

export interface TrueFalseStatement {
  key: StatementKey;
  text: string;
  isTrue: boolean;
  explanation?: string;
}

export interface TrueFalseQuestion {
  id: string;
  number: number;
  topic?: string;
  prompt: string;
  passage: string;
  source?: string;
  statements: TrueFalseStatement[];
  imageUrl?: string;
  imageCaption?: string;
  needsAnswer?: boolean;
}

export interface ShortAnswerQuestion {
  id: string;
  number: number;
  topic?: string;
  prompt: string;
  acceptedAnswers: string[];
  hint?: string;
  explanation?: string;
  imageUrl?: string;
  imageCaption?: string;
  needsAnswer?: boolean;
}

export interface EssayIdeaPoint {
  id: string;
  section?: string;
  text: string;
  keywords: string[];
  weight: number;
}

export interface EssayQuestion {
  id: string;
  number: number;
  topic?: string;
  prompt: string;
  maxPoints: number;
  modelAnswer: string;
  ideaPoints: EssayIdeaPoint[];
  imageUrl?: string;
  imageCaption?: string;
  needsAnswer?: boolean;
}

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  tag?: string;
}

export interface StudyDeck {
  id: string;
  title: string;
  subject: string;
  institution?: string;
  scope?: string;
  createdAt: string;
  updatedAt: string;
  createdByUid?: string;
  createdByEmail?: string;
  mcq: McqQuestion[];
  trueFalse: TrueFalseQuestion[];
  shortAnswer: ShortAnswerQuestion[];
  essay: EssayQuestion[];
  flashcards: FlashcardItem[];
  summaryNotes?: string;
  userNotes?: string;
}

export interface QuestionAttempt {
  questionId: string;
  kind: QuestionKind;
  attempts: number;
  correctCount: number;
  lastScore: number; // 0 to 1
  lastAttemptAt: string;
  flagged: boolean;
}

export interface SrsState {
  cardId: string;
  interval: number; // days
  easeFactor: number;
  repetitions: number;
  nextReviewAt: string;
}

export interface ExamRecord {
  id: string;
  date: string;
  durationSec: number;
  score: number;
  maxScore: number;
  mcqScore: number;
  tfScore: number;
  saScore: number;
  essayScore: number;
}

export interface DeckProgress {
  attempts: Record<string, QuestionAttempt>;
  mistakeIds: string[];
  srs: Record<string, SrsState>;
  examHistory: ExamRecord[];
}

export type AccentPresetId =
  | 'aurora'
  | 'ocean'
  | 'sunset'
  | 'iris'
  | 'citrus'
  | 'amber'
  | 'custom';

export type BackdropPresetId =
  | 'christmas'
  | 'math'
  | 'chemistry'
  | 'physics'
  | 'informatics'
  | 'hacker'
  | 'matrix'
  | 'love'
  | 'starlight'
  | 'geometry'
  | 'custom'
  | 'none';

export type ThemeMode = 'system' | 'light' | 'dark';

export type SurfaceThemeId =
  | 'default'
  | 'paper'
  | 'ocean'
  | 'forest'
  | 'lavender'
  | 'nord'
  | 'custom';

export interface CustomThemePalette {
  bgPage: string;
  bgSidebar: string;
  bgSurface: string;
  bgSubtle: string;
  textPrimary: string;
  textMuted: string;
  border: string;
  accent: string;
}

export interface CustomThemeConfig {
  name?: string;
  light?: Partial<CustomThemePalette>;
  dark?: Partial<CustomThemePalette>;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  themeMode?: ThemeMode;
  surfaceTheme?: SurfaceThemeId;
  customTheme?: CustomThemeConfig;
  accentPreset: AccentPresetId;
  customAccentHex: string;
  backdropPreset: BackdropPresetId;
  customBackdropIcons: string;
  cardBlur?: boolean;
  cardBlurStrength?: number; // 10..100
  reduceEffects?: boolean;
  soundEnabled: boolean;
  soundVolume: number;
  geminiApiKey: string;
  geminiModel: string;
  pomodoroFocusMin: number;
  pomodoroBreakMin: number;
  streakDays: number;
  lastStudyDate: string;
  totalStudyMinutes: number;
}

export type HomeworkPriority = 'high' | 'normal' | 'low';

export interface HomeworkTaskItem {
  id: string;
  text: string;
  required?: boolean;
}

export interface HomeworkAttachment {
  label: string;
  url: string;
}

export interface HomeworkItem {
  id: string;
  title: string;
  subject: string;
  description?: string;
  dueAt: string; // ISO 8601 timestamp
  priority: HomeworkPriority;
  tasks: HomeworkTaskItem[];
  attachments?: HomeworkAttachment[];
  linkedDeckId?: string;
  createdAt: string;
  updatedAt: string;
  createdByUid?: string;
  createdByEmail?: string;
}

export interface PersonalTodoItem {
  id: string;
  text: string;
  done: boolean;
  createdAt: string;
  dueAt?: string;
}

export interface HomeworkTodoState {
  completedTaskKeys: Record<string, string>; // key: `${homeworkId}:${taskId}` -> ISO completedAt
  personalTodos: PersonalTodoItem[];
}

export type StudyTab =
  | 'dashboard'
  | 'homework'
  | 'library'
  | 'outline'
  | 'practice_all'
  | 'mcq'
  | 'true_false'
  | 'short_answer'
  | 'essay'
  | 'flashcards'
  | 'exam'
  | 'mistakes'
  | 'upload';
