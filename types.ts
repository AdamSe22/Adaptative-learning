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
  sentence: string; // "The ___ is important."
  missingWord: string; // "concept"
  distractors: string[]; // ["word1", "word2"]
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
  difficulty: 'easy' | 'medium' | 'advanced'; // Changed from French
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

// --- FUTURE LAB TYPES ---
export type FutureFeatureId = 
  | 'roleplay' 
  | 'virtuallab' 
  | 'realworld' 
  | 'videogen' 
  | 'rpgquest' 
  | 'analysis' 
  | 'copilot' 
  | 'analytics' 
  | 'pitch' 
  | 'multilingual' 
  | 'exam' 
  | 'infographic' 
  | 'mentor';

export type FeatureCategory = 'immersion' | 'analysis' | 'creation' | 'social';

export interface FutureFeature {
  id: FutureFeatureId;
  title: string;
  description: string;
  icon: any; // React Component
  color: string;
  status: 'beta' | 'new' | 'popular' | 'standard';
  category: FeatureCategory;
  usageStat: string; // e.g. "85% success rate"
  tutorialDuration: string; // e.g. "45s"
}

// --- RPG ENGINE TYPES ---
export interface RpgArtifact {
  name: string;
  description: string;
  icon: string; // lucide icon name
  power: string; // description of effect
}

export interface RpgCharacter {
  name: string;
  role: 'mentor' | 'ally' | 'antagonist';
  description: string;
  avatar?: string; // generated or placeholder
}

export interface RpgMission {
  id: number;
  chapterId: number; // links to Course Chapter
  title: string; // "The Fortress of Matrices"
  location: string;
  description: string;
  enemy: {
    name: string;
    description: string;
    hp: number;
    concepts: string[]; // concepts covered
  };
  reward: RpgArtifact;
  status: 'locked' | 'available' | 'completed';
  coordinates: { x: number, y: number }; // for map placement
  challenges?: Question[]; // Specific battle questions
}

export interface RpgCampaign {
  worldName: string;
  lore: string;
  mainObjective: string;
  mentor: RpgCharacter;
  missions: RpgMission[];
  playerStats: {
    hp: number;
    maxHp: number;
    mana: number;
    maxMana: number;
    level: number;
    inventory: RpgArtifact[];
    allies: RpgCharacter[];
  };
}

// --- VIDEO ENGINE TYPES ---

export interface VideoCharacterConfig {
  name: string;
  role: string;
  appearance: {
    style: string;
    mainColor: string;
    outfit: string;
  };
}

export interface VideoSubtitle {
  text: string;
  start: number;
  end: number;
  highlight?: string[]; // Words to highlight
}

export interface VideoScene {
  id: number;
  title: string;
  duration: number; // seconds
  startTime: number; // calculated
  character: {
    position: 'left' | 'center' | 'right';
    animation: string; // 'wave' | 'explain' | 'point'
    expression: 'neutral' | 'happy' | 'curious' | 'serious' | 'excited';
    gesture: string;
  };
  narration: {
    text: string;
  };
  subtitles: {
    text: string;
    timing: [number, number, string][]; // relative start, relative end, text segment
  };
  background: {
    type: 'gradient' | 'whiteboard' | 'scene' | 'celebration';
    colors?: string[];
    description?: string;
  };
  visual: {
    type: string;
    content: string; // Text description or content
    elements?: any[];
  };
}

export interface VideoProject {
  title: string;
  character: VideoCharacterConfig;
  scenes: VideoScene[];
  totalDuration: number;
}

// --- AI MENTOR TYPES ---

export interface StudentProfile {
  learningStyle: string; // 'visual' | 'auditory' | 'kinesthetic'
  personality: string; // 'structured' | 'spontaneous' | 'anxious' | 'ambitious'
  goals: string[];
  challenges: string[];
  motivations: string;
}

export interface AiMentor {
  name: string;
  title: string;
  avatar: {
    description: string;
    style: 'realistic' | 'cartoon' | 'bot' | 'adventurer';
    seed: string; // for avatar API
  };
  personality: {
    traits: string[];
    tone: string;
    teachingPhilosophy: string;
  };
  catchphrase: string;
  backstory: string;
  specialties: string[];
}

export interface MentorMessage {
  id: string;
  role: 'user' | 'mentor';
  text: string;
  timestamp: number;
  type?: 'advice' | 'motivation' | 'celebration' | 'warning';
}

// --- EXAM SIMULATOR TYPES ---

export interface ExamConfig {
  durationMinutes: number;
  questionCount: number;
  difficulty: 'standard' | 'hard' | 'nightmare';
  includeOpenQuestions: boolean;
}

export interface ExamQuestion {
  id: number;
  type: 'mcq' | 'open' | 'problem';
  difficulty: 'easy' | 'medium' | 'hard';
  chapterReference?: string;
  question: string;
  options?: string[]; // Only for MCQ
  answer: string; // Expected answer or logic
  rubric: string; // For grading open questions
  points: number;
  explanation: string;
}

export interface ExamData {
  metadata: {
    title: string;
    duration: number; // minutes
    totalPoints: number;
  };
  instructions: string;
  formulaSheet: string[];
  questions: ExamQuestion[];
}

export interface ExamResult {
  score: number;
  maxScore: number;
  percentage: number;
  timeTaken: number;
  warningsCount: number;
  passed: boolean;
  questionResults: {
    questionId: number;
    userAnswer: string;
    isCorrect: boolean; // Computed by AI for open questions
    scoreObtained: number;
    feedback: string;
  }[];
  aiAnalysis: string;
}