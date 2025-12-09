import { Course, LevelConfig, Badge } from './types';

export const LEVELS: LevelConfig[] = [
  { level: 1, title: "Débutant 🌱", minXp: 0, maxXp: 100, color: "text-green-600" },
  { level: 2, title: "Apprenti 📚", minXp: 100, maxXp: 300, color: "text-blue-600" },
  { level: 3, title: "Studieux 🎓", minXp: 300, maxXp: 600, color: "text-indigo-600" },
  { level: 4, title: "Expert ⭐", minXp: 600, maxXp: 1000, color: "text-purple-600" },
  { level: 5, title: "Maître 👑", minXp: 1000, maxXp: 99999, color: "text-amber-500" }
];

export const BADGES: Badge[] = [
  { id: 'first_quiz', name: "Premier Quiz", description: "Compléter votre premier quiz", icon: "Trophy", color: "bg-blue-100 text-blue-600", condition: "1 quiz" },
  { id: 'on_fire', name: "En Feu", description: "Réussir 5 quiz d'affilée", icon: "Flame", color: "bg-orange-100 text-orange-600", condition: "Streak" },
  { id: 'perfectionist', name: "Perfectionniste", description: "Obtenir 100% à un quiz", icon: "Star", color: "bg-yellow-100 text-yellow-600", condition: "100% Score" },
  { id: 'bookworm', name: "Rat de bibliothèque", description: "Terminer 3 cours", icon: "BookOpen", color: "bg-emerald-100 text-emerald-600", condition: "3 Cours" },
  { id: 'flash', name: "Éclair", description: "Terminer un quiz en moins de 1min", icon: "Zap", color: "bg-purple-100 text-purple-600", condition: "< 1 min" },
  { id: 'precision', name: "Précision", description: "Taux de réussite moyen > 90%", icon: "Target", color: "bg-red-100 text-red-600", condition: "> 90% Avg" },
];

export const INITIAL_COURSES: Course[] = [
  {
    id: '1',
    title: 'Mathématiques Avancées',
    category: 'Sciences Exactes',
    description: 'Calcul intégral, algèbre linéaire et probabilités appliquées.',
    progress: 75,
    color: 'bg-indigo-600',
    iconName: 'Sigma',
    resources: ['chapitre_1_algebre.pdf'],
    flashcards: [
      { front: "Qu'est-ce qu'une matrice identité ?", back: "Une matrice carrée avec des 1 sur la diagonale et des 0 ailleurs." },
      { front: "Dérivée de sin(x) ?", back: "cos(x)" }
    ]
  },
  {
    id: '2',
    title: 'Physique Quantique',
    category: 'Sciences Physiques',
    description: 'Introduction aux principes de la mécanique quantique et relativité.',
    progress: 40,
    color: 'bg-violet-600',
    iconName: 'Atom',
    resources: []
  },
  {
    id: '3',
    title: 'Histoire Moderne',
    category: 'Sciences Humaines',
    description: 'Analyse des grands bouleversements géopolitiques du XXe siècle.',
    progress: 10,
    color: 'bg-amber-600',
    iconName: 'History',
    resources: ['syllabus_2024.pdf', 'carte_europe_1945.pdf']
  }
];

export const MOCK_STUDENT_USER = {
  name: "Alexandre Dupont",
  role: "student" as const,
  avatar: "https://picsum.photos/200",
  xp: 120,
  level: 2,
  levelTitle: "Apprenti 📚",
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
  { name: "Alexandre Dupont", xp: 120, avatar: "https://picsum.photos/200" }, // Current User
  { name: "Isaac Newton", xp: 90, avatar: "https://i.pravatar.cc/150?u=3" },
  { name: "Nikola Tesla", xp: 45, avatar: "https://i.pravatar.cc/150?u=4" },
];

export const WEEKLY_PROGRESS_DATA = [
  { day: 'Lun', xp: 20 },
  { day: 'Mar', xp: 45 },
  { day: 'Mer', xp: 30 },
  { day: 'Jeu', xp: 0 },
  { day: 'Ven', xp: 60 },
  { day: 'Sam', xp: 100 },
  { day: 'Dim', xp: 120 },
];

export const MOCK_TEACHER_USER = {
  name: "Prof. Sarah Martin",
  role: "teacher" as const,
  avatar: "https://picsum.photos/201",
  xp: 0,
  level: 0,
  levelTitle: "Admin",
  badges: [],
  streak: 0,
  stats: { quizzesCompleted: 0, perfectQuizzes: 0, fastQuizzes: 0, coursesCompleted: 0 }
};