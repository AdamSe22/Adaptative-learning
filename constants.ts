import { Course, LevelConfig, Badge } from './types';

export const LEVELS: LevelConfig[] = [
  { level: 1, title: "Novice 🌱", minXp: 0, maxXp: 100, color: "text-green-600" },
  { level: 2, title: "Apprentice 📚", minXp: 100, maxXp: 300, color: "text-blue-600" },
  { level: 3, title: "Scholar 🎓", minXp: 300, maxXp: 600, color: "text-indigo-600" },
  { level: 4, title: "Expert ⭐", minXp: 600, maxXp: 1000, color: "text-purple-600" },
  { level: 5, title: "Master 👑", minXp: 1000, maxXp: 99999, color: "text-amber-500" }
];

export const BADGES: Badge[] = [
  { id: 'first_quiz', name: "First Quiz", description: "Complete your first quiz", icon: "Trophy", color: "bg-blue-100 text-blue-600", condition: "1 quiz" },
  { id: 'on_fire', name: "On Fire", description: "Complete 5 quizzes in a row", icon: "Flame", color: "bg-orange-100 text-orange-600", condition: "Streak" },
  { id: 'perfectionist', name: "Perfectionist", description: "Get 100% on a quiz", icon: "Star", color: "bg-yellow-100 text-yellow-600", condition: "100% Score" },
  { id: 'bookworm', name: "Bookworm", description: "Complete 3 courses", icon: "BookOpen", color: "bg-emerald-100 text-emerald-600", condition: "3 Courses" },
  { id: 'flash', name: "Flash", description: "Complete a quiz in under 1 min", icon: "Zap", color: "bg-purple-100 text-purple-600", condition: "< 1 min" },
  { id: 'precision', name: "Sharpshooter", description: "Average success rate > 90%", icon: "Target", color: "bg-red-100 text-red-600", condition: "> 90% Avg" },
];

export const INITIAL_COURSES: Course[] = [
  {
    id: '1',
    title: 'Advanced Mathematics',
    category: 'Exact Sciences',
    description: 'Integral calculus, linear algebra, and applied probabilities.',
    progress: 75,
    color: 'bg-indigo-600',
    iconName: 'Sigma',
    resources: ['chapter_1_algebra.pdf'],
    flashcards: [
      { front: "What is an identity matrix?", back: "A square matrix with 1s on the diagonal and 0s elsewhere." },
      { front: "Derivative of sin(x)?", back: "cos(x)" }
    ]
  },
  {
    id: '2',
    title: 'Quantum Physics',
    category: 'Physical Sciences',
    description: 'Introduction to the principles of quantum mechanics and relativity.',
    progress: 40,
    color: 'bg-violet-600',
    iconName: 'Atom',
    resources: []
  },
  {
    id: '3',
    title: 'Modern History',
    category: 'Humanities',
    description: 'Analysis of major geopolitical shifts of the 20th century.',
    progress: 10,
    color: 'bg-amber-600',
    iconName: 'History',
    resources: ['syllabus_2024.pdf', 'map_europe_1945.pdf']
  }
];

export const MOCK_STUDENT_USER = {
  name: "Alex Dupont",
  role: "student" as const,
  avatar: "https://picsum.photos/200",
  xp: 120,
  level: 2,
  levelTitle: "Apprentice 📚",
  badges: ["first_quiz"],
  streak: 3,
  stats: {
    quizzesCompleted: 1,
    perfectQuizzes: 0,
    fastQuizzes: 0,
    coursesCompleted: 0
  }
};

export const MOCK_LEADERBOARD = [
  { name: "Marie Curie", xp: 1450, avatar: "https://i.pravatar.cc/150?u=1" },
  { name: "Albert Einstein", xp: 1320, avatar: "https://i.pravatar.cc/150?u=2" },
  { name: "Alex Dupont", xp: 120, avatar: "https://picsum.photos/200" }, // Current User
  { name: "Isaac Newton", xp: 90, avatar: "https://i.pravatar.cc/150?u=3" },
  { name: "Nikola Tesla", xp: 45, avatar: "https://i.pravatar.cc/150?u=4" },
];

export const WEEKLY_PROGRESS_DATA = [
  { day: 'Mon', xp: 20 },
  { day: 'Tue', xp: 45 },
  { day: 'Wed', xp: 30 },
  { day: 'Thu', xp: 0 },
  { day: 'Fri', xp: 60 },
  { day: 'Sat', xp: 100 },
  { day: 'Sun', xp: 120 },
];

export const MOCK_TEACHER_USER = {
  name: "Prof. Adam Smith",
  role: "teacher" as const,
  avatar: "https://picsum.photos/201",
  xp: 0,
  level: 0,
  levelTitle: "Admin",
  badges: [],
  streak: 0,
  stats: { quizzesCompleted: 0, perfectQuizzes: 0, fastQuizzes: 0, coursesCompleted: 0 }
};