export type UserRole = 'student' | 'teacher' | null;

export interface Question {
  question: string;
  options: string[];
  correctAnswer: string;
  difficulty: 'easy' | 'medium' | 'hard';
  concept?: string;
  explanation?: string;
}

export interface Flashcard {
  front: string;
  back: string;
}

// --- NEW GAME TYPES ---
export interface MatchPair {
  term: string;
  definition: string;
}

export interface TrueFalseQuestion {
  statement: string;
  isTrue: boolean;
}

export interface FillBlankQuestion {
  sentence: string; // "Le ___ est important."
  missingWord: string; // "concept"
  distractors: string[]; // ["mot1", "mot2"]
}

// --- NEW READER TYPES ---
export interface GlossaryTerm {
  term: string;
  definition: string;
}

export interface Section {
  id: string;
  title: string;
  content: string; // Markdown format
  keyPoints: string[];
  difficulty: 'facile' | 'intermédiaire' | 'avancé';
  read?: boolean; // Progress tracking
}

export interface Chapter {
  id: number;
  title: string;
  sections: Section[];
}

export interface CourseStructure {
  title: string;
  description: string;
  estimatedTime: string;
  chapters: Chapter[];
  glossary: GlossaryTerm[];
  summary: string;
}

export interface Note {
  sectionId: string;
  text: string;
  createdAt: number;
}

export interface Course {
  id: string;
  title: string;
  category: string;
  description: string;
  progress: number; // 0-100
  color: string;
  iconName: string;
  resources: string[];
  
  // Content
  quiz?: Question[];
  flashcards?: Flashcard[];
  
  // Games
  matchPairs?: MatchPair[];
  trueFalseQuestions?: TrueFalseQuestion[];
  fillBlankQuestions?: FillBlankQuestion[];

  // Structured Reader Content
  structuredContent?: CourseStructure;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  condition: string;
}

export interface User {
  name: string;
  role: UserRole;
  avatar?: string;
  xp: number;
  level: number;
  levelTitle: string;
  badges: string[]; // IDs of unlocked badges
  streak: number;
  stats: {
    quizzesCompleted: number;
    perfectQuizzes: number;
    fastQuizzes: number; // < 5 mins
    coursesCompleted: number;
  };
}

export interface StudentGroup {
  name: string;
  focus: string;
  students: string[];
  color: string;
  reason: string;
}

export interface LevelConfig {
  level: number;
  title: string;
  minXp: number;
  maxXp: number;
  color: string;
}