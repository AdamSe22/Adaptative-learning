import React, { useState, useEffect } from 'react';
import Login from './views/Login';
import StudentDashboard from './views/StudentDashboard';
import TeacherDashboard from './views/TeacherDashboard';
import { INITIAL_COURSES, MOCK_STUDENT_USER, MOCK_TEACHER_USER, LEVELS, BADGES } from './constants';
import { Course, UserRole, User } from './types';

function App() {
  const [userRole, setUserRole] = useState<UserRole>(null);
  const [courses, setCourses] = useState<Course[]>(INITIAL_COURSES);
  
  // État utilisateur pour gérer l'XP dynamiquement
  const [studentUser, setStudentUser] = useState<User>(MOCK_STUDENT_USER);
  const [notification, setNotification] = useState<{message: string, type: 'badge' | 'level' | 'xp'} | null>(null);

  const handleLogin = (role: UserRole) => {
    setUserRole(role);
  };

  const handleLogout = () => {
    setUserRole(null);
  };

  const handleUpdateCourseProgress = (courseId: string, progress: number) => {
    setCourses(prevCourses => 
      prevCourses.map(course => 
        course.id === courseId ? { ...course, progress } : course
      )
    );
  };

  // --- GAMIFICATION ENGINE ---

  // Effet pour masquer les notifications après 3s
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const handleEarnXP = (amount: number, reason: 'quiz' | 'flashcard' | 'perfect_quiz' | 'streak' | 'other', context?: any) => {
    setStudentUser(prev => {
      const newXp = prev.xp + amount;
      
      // 1. Level Calculation
      const newLevelConfig = LEVELS.slice().reverse().find(l => newXp >= l.minXp) || LEVELS[0];
      const hasLeveledUp = newLevelConfig.level > prev.level;

      // 2. Stats Update
      const newStats = { ...prev.stats };
      if (reason === 'quiz' || reason === 'perfect_quiz') newStats.quizzesCompleted += 1;
      if (reason === 'perfect_quiz') newStats.perfectQuizzes += 1;
      if (context?.time && context.time < 60) newStats.fastQuizzes += 1; // < 1 min

      // 3. Badge Checks
      const newBadges = [...prev.badges];
      const tryUnlockBadge = (id: string) => {
        if (!newBadges.includes(id)) {
           newBadges.push(id);
           setNotification({ message: `Badge Débloqué : ${BADGES.find(b => b.id === id)?.name} !`, type: 'badge' });
        }
      };

      if (newStats.quizzesCompleted >= 1) tryUnlockBadge('first_quiz');
      if (prev.streak >= 5) tryUnlockBadge('on_fire'); // Assuming streak is handled elsewhere or passed
      if (reason === 'perfect_quiz') tryUnlockBadge('perfectionist');
      if (newStats.coursesCompleted >= 3) tryUnlockBadge('bookworm');
      if (context?.time && context.time < 60) tryUnlockBadge('flash');
      
      // Calculate Average (Mocked logic for demo)
      if (reason === 'quiz' || reason === 'perfect_quiz') {
         // In real app, calculate average from score history. Here we simulate.
         const currentAvg = 85; 
         if (currentAvg > 90) tryUnlockBadge('precision');
      }

      // Notifications
      if (hasLeveledUp) {
        setNotification({ message: `Niveau Supérieur : ${newLevelConfig.title} !`, type: 'level' });
        // Play sound effect here if possible
      } else if (amount > 0) {
        // Optional: Toast for just XP? Maybe too noisy.
      }

      return {
        ...prev,
        xp: newXp,
        level: newLevelConfig.level,
        levelTitle: newLevelConfig.title,
        badges: newBadges,
        stats: newStats
      };
    });
  };

  // View Router Logic
  if (userRole === 'student') {
    return (
      <>
        {notification && (
          <div className="fixed top-20 right-4 z-[100] animate-bounce-short">
             <div className={`px-6 py-4 rounded-xl shadow-2xl border-2 flex items-center gap-4 ${
               notification.type === 'badge' ? 'bg-yellow-50 border-yellow-400 text-yellow-800' :
               notification.type === 'level' ? 'bg-purple-50 border-purple-500 text-purple-900' :
               'bg-white border-gray-200'
             }`}>
                <div className="text-2xl">{notification.type === 'badge' ? '🏆' : notification.type === 'level' ? '🆙' : '✨'}</div>
                <div>
                   <p className="font-bold text-lg">{notification.type === 'badge' ? 'Nouveau Badge !' : 'Level Up !'}</p>
                   <p className="text-sm">{notification.message}</p>
                </div>
             </div>
          </div>
        )}
        <StudentDashboard 
          user={studentUser} 
          courses={courses} 
          onLogout={handleLogout}
          onUpdateCourse={handleUpdateCourseProgress}
          onEarnXP={handleEarnXP}
        />
      </>
    );
  }

  if (userRole === 'teacher') {
    return (
      <TeacherDashboard 
        user={MOCK_TEACHER_USER} 
        courses={courses} 
        setCourses={setCourses} 
        onLogout={handleLogout} 
      />
    );
  }

  // Default to Login
  return <Login onLogin={handleLogin} />;
}

export default App;