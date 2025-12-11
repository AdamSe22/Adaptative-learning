import React, { useState } from 'react';
import { Course, User } from '../types';
import ProgressBar from '../components/ProgressBar';
import { Search, Bell, Book, FileText, PlayCircle, Sparkles, Layers, Trophy, Star, Flame, LayoutGrid, Award, Gamepad2, Shuffle, Type, Zap, BookOpen, FlaskConical } from 'lucide-react';
import Button from '../components/Button';
import QuizModal from '../components/QuizModal';
import FlashcardModal from '../components/FlashcardModal';
import GamificationHub from '../components/GamificationHub';
import GameModal from '../components/GameModal';
import CourseReader from '../components/CourseReader';
import FutureLab from '../components/FutureLab';
import { LEVELS } from '../constants';

interface StudentDashboardProps {
  user: User;
  courses: Course[];
  onLogout: () => void;
  onUpdateCourse?: (courseId: string, progress: number) => void;
  onEarnXP: (amount: number, reason: 'quiz' | 'flashcard' | 'perfect_quiz' | 'streak' | 'other', context?: any) => void;
}

const StudentDashboard: React.FC<StudentDashboardProps> = ({ user, courses, onLogout, onUpdateCourse, onEarnXP }) => {
  const [activeTab, setActiveTab] = useState<'courses' | 'gamification' | 'futurelab'>('courses');
  
  // Active Activities
  const [activeQuizCourse, setActiveQuizCourse] = useState<Course | null>(null);
  const [activeFlashcardCourse, setActiveFlashcardCourse] = useState<Course | null>(null);
  const [activeGame, setActiveGame] = useState<{course: Course, type: 'match' | 'trueFalse' | 'fillBlank'} | null>(null);
  const [activeReaderCourse, setActiveReaderCourse] = useState<Course | null>(null);

  const handleQuizComplete = (success: boolean, score: number, totalQuestions: number, timeElapsed: number) => {
    if (success) {
      if (activeQuizCourse && onUpdateCourse) {
        // Increment progress slightly for quiz
        const newProgress = Math.min(activeQuizCourse.progress + 5, 100);
        onUpdateCourse(activeQuizCourse.id, newProgress);
      }
      
      const isPerfect = score === totalQuestions;
      if (isPerfect) {
        onEarnXP(100, 'perfect_quiz', { time: timeElapsed });
      } else {
        onEarnXP(50, 'quiz', { time: timeElapsed });
      }
    }
  };

  const handleFlashcardsComplete = (xpEarned: number) => {
      onEarnXP(xpEarned, 'flashcard');
      setActiveFlashcardCourse(null);
  };

  const handleGameComplete = (xpEarned: number) => {
      onEarnXP(xpEarned, 'other'); // Or new reason 'game'
      setActiveGame(null);
  };

  const handleSectionComplete = () => {
     if (activeReaderCourse && onUpdateCourse) {
        // Significant progress for reading
        const newProgress = Math.min(activeReaderCourse.progress + 10, 100);
        onUpdateCourse(activeReaderCourse.id, newProgress);
        onEarnXP(10, 'other'); // XP for reading a section
     }
  };

  const currentLevelConfig = LEVELS.find(l => l.level === user.level) || LEVELS[0];
  const nextLevelXP = currentLevelConfig.maxXp;
  const xpProgress = ((user.xp - currentLevelConfig.minXp) / (currentLevelConfig.maxXp - currentLevelConfig.minXp)) * 100;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      {/* Modals */}
      {activeQuizCourse && activeQuizCourse.quiz && (
        <QuizModal 
          courseId={activeQuizCourse.id}
          title={activeQuizCourse.title} 
          questions={activeQuizCourse.quiz} 
          onClose={() => setActiveQuizCourse(null)}
          // @ts-ignore
          onExtendedComplete={handleQuizComplete}
        />
      )}

      {activeFlashcardCourse && activeFlashcardCourse.flashcards && (
          <FlashcardModal
            title={activeFlashcardCourse.title}
            flashcards={activeFlashcardCourse.flashcards}
            onClose={() => setActiveFlashcardCourse(null)}
            onComplete={handleFlashcardsComplete}
          />
      )}

      {activeGame && (
          <GameModal
             gameType={activeGame.type}
             title={activeGame.course.title}
             data={
                 activeGame.type === 'match' ? activeGame.course.matchPairs :
                 activeGame.type === 'trueFalse' ? activeGame.course.trueFalseQuestions :
                 activeGame.course.fillBlankQuestions
             }
             onClose={() => setActiveGame(null)}
             onComplete={handleGameComplete}
          />
      )}

      {activeReaderCourse && activeReaderCourse.structuredContent && (
          <CourseReader
             courseTitle={activeReaderCourse.title}
             data={activeReaderCourse.structuredContent}
             onClose={() => setActiveReaderCourse(null)}
             onSectionComplete={handleSectionComplete}
          />
      )}

      {/* Top Navigation */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setActiveTab('courses')}>
             <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-1.5 rounded-lg shadow-lg shadow-indigo-200">
                <Book className="text-white w-5 h-5" />
             </div>
             <span className="font-bold text-xl text-gray-900 tracking-tight hidden sm:block">AdaptLearn</span>
          </div>

          {/* Gamification Bar (Middle) */}
          <div className="flex-1 max-w-xl mx-4 sm:mx-8">
            <div className="flex items-center gap-3 bg-gray-50 px-4 py-1.5 rounded-full border border-gray-100 relative group cursor-pointer hover:bg-gray-100 transition-colors" onClick={() => setActiveTab('gamification')}>
                <div className="bg-yellow-100 p-1.5 rounded-full border border-yellow-200 group-hover:scale-110 transition-transform">
                    <Trophy className="w-4 h-4 text-yellow-600" />
                </div>
                <div className="flex-1">
                    <div className="flex justify-between text-[10px] font-bold text-gray-600 mb-0.5 uppercase tracking-wider">
                        <span>Level {user.level}</span>
                        <span className="text-indigo-500">{Math.floor(user.xp)} / {nextLevelXP} XP</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                        <div 
                          className="bg-gradient-to-r from-indigo-400 via-purple-500 to-pink-500 h-2 rounded-full transition-all duration-1000 relative" 
                          style={{ width: `${Math.min(xpProgress, 100)}%` }}
                        >
                            <div className="absolute top-0 left-0 w-full h-full bg-white/30 animate-pulse"></div>
                        </div>
                    </div>
                </div>
                
                {/* Streak */}
                <div className="hidden sm:flex flex-col items-center justify-center pl-3 border-l border-gray-200">
                   <Flame className="w-4 h-4 text-orange-500 animate-pulse" fill="currentColor" />
                   <span className="text-[10px] font-bold text-orange-600">{user.streak} d</span>
                </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3 pl-4 border-l border-gray-200">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-bold text-gray-900">{user.name}</p>
                <span className="text-xs text-indigo-600 font-medium bg-indigo-50 px-2 py-0.5 rounded-full">{user.levelTitle}</span>
              </div>
              <img
                className="h-9 w-9 rounded-full object-cover border-2 border-indigo-100 cursor-pointer hover:ring-2 hover:ring-indigo-400 transition-all"
                src={user.avatar}
                alt={user.name}
                onClick={() => setActiveTab('gamification')}
              />
              <Button variant="ghost" size="sm" onClick={onLogout} className="text-gray-400 hover:text-red-500">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        
        {/* Navigation Sub-Tabs */}
        <div className="flex space-x-1 bg-gray-200/50 p-1 rounded-xl w-fit mb-8 overflow-x-auto">
            <button 
                onClick={() => setActiveTab('courses')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${activeTab === 'courses' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
            >
                <div className="flex items-center gap-2"><LayoutGrid className="w-4 h-4"/> My Courses</div>
            </button>
            <button 
                onClick={() => setActiveTab('gamification')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${activeTab === 'gamification' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
            >
                <div className="flex items-center gap-2"><Award className="w-4 h-4"/> Profile & Badges</div>
            </button>
            <button 
                onClick={() => setActiveTab('futurelab')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${activeTab === 'futurelab' ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-md' : 'text-gray-500 hover:text-gray-700'}`}
            >
                <div className="flex items-center gap-2"><FlaskConical className="w-4 h-4"/> Future Lab 🚀</div>
            </button>
        </div>

        {activeTab === 'courses' ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 animate-slide-up">
            {courses.map((course) => (
                <div key={course.id} className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 flex flex-col h-full group hover:-translate-y-1">
                {/* Card Header Color */}
                <div className={`h-36 ${course.color} relative p-6 flex flex-col justify-between overflow-hidden`}>
                    <div className="absolute top-0 left-0 w-full h-full bg-white opacity-0 group-hover:opacity-10 transition-opacity"></div>
                    <div className="flex flex-wrap gap-2 relative z-10">
                        <span className="inline-block px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-semibold text-white w-fit shadow-sm">
                            {course.category}
                        </span>
                    </div>
                    
                    <div className="absolute -bottom-6 right-6 w-14 h-14 bg-white rounded-2xl shadow-lg flex items-center justify-center transform group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 z-20">
                        <div className={`${course.color.replace('bg-', 'text-')} font-bold text-2xl`}>
                        {course.title.charAt(0)}
                        </div>
                    </div>
                </div>
                
                <div className="p-6 pt-10 flex-1 flex flex-col">
                    <h3 className="text-lg font-bold text-gray-900 mb-2 line-clamp-1" title={course.title}>{course.title}</h3>
                    <p className="text-gray-500 text-sm mb-6 flex-1 line-clamp-2 leading-relaxed">{course.description}</p>
                    
                    <div className="mt-auto">
                    <ProgressBar progress={course.progress} colorClass={course.color} />
                    
                    <div className="mt-4 mb-4">
                        {course.structuredContent ? (
                            <Button 
                                onClick={() => setActiveReaderCourse(course)} 
                                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-200"
                            >
                                <BookOpen className="w-4 h-4 mr-2"/> Start Reading
                            </Button>
                        ) : (
                            <div className="p-2 bg-gray-50 rounded text-center text-xs text-gray-400 italic border border-gray-100">
                                Reading content not available
                            </div>
                        )}
                    </div>

                    {/* Activity Grid */}
                    <div className="grid grid-cols-3 gap-2">
                        {/* 1. QUIZ */}
                        {course.quiz && course.quiz.length > 0 ? (
                            <button 
                            onClick={() => setActiveQuizCourse(course)}
                            className="flex flex-col items-center justify-center p-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition-colors gap-1 border border-indigo-100"
                            >
                            <Sparkles className="w-4 h-4" />
                            <span className="text-[10px] font-bold uppercase">Quiz</span>
                            </button>
                        ) : (
                            <div className="bg-gray-50 rounded-lg border border-gray-100"></div>
                        )}

                        {/* 2. FLASHCARDS */}
                        {course.flashcards && course.flashcards.length > 0 ? (
                            <button
                                onClick={() => setActiveFlashcardCourse(course)}
                                className="flex flex-col items-center justify-center p-2 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 transition-colors gap-1 border border-purple-100"
                            >
                                <Layers className="w-4 h-4" />
                                <span className="text-[10px] font-bold uppercase">Cards</span>
                            </button>
                        ) : (
                            <div className="bg-gray-50 rounded-lg border border-gray-100"></div>
                        )}

                        {/* 3. ARCADE (New Games) */}
                        {course.matchPairs && course.matchPairs.length > 0 ? (
                            <button
                                onClick={() => setActiveGame({course, type: 'match'})}
                                className="flex flex-col items-center justify-center p-2 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 transition-colors gap-1 border border-orange-100"
                            >
                                <Gamepad2 className="w-4 h-4" />
                                <span className="text-[10px] font-bold uppercase">Arcade</span>
                            </button>
                        ) : (
                            <div className="bg-gray-50 rounded-lg border border-gray-100 flex items-center justify-center">
                                <span className="text-[10px] text-gray-300">...</span>
                            </div>
                        )}
                    </div>

                    {/* Quick Game Selector if Arcade is active */}
                    {course.matchPairs && course.matchPairs.length > 0 && (
                        <div className="mt-2 pt-2 border-t border-gray-100 flex justify-between px-1">
                            <button onClick={() => setActiveGame({course, type: 'match'})} className="text-gray-400 hover:text-blue-500" title="Match">
                                <Shuffle className="w-3 h-3" />
                            </button>
                            <button onClick={() => setActiveGame({course, type: 'trueFalse'})} className="text-gray-400 hover:text-red-500" title="True/False">
                                <Zap className="w-3 h-3" />
                            </button>
                             <button onClick={() => setActiveGame({course, type: 'fillBlank'})} className="text-gray-400 hover:text-green-500" title="Words">
                                <Type className="w-3 h-3" />
                            </button>
                        </div>
                    )}

                    </div>
                </div>
                </div>
            ))}
            </div>
          </>
        ) : activeTab === 'futurelab' ? (
          <FutureLab courses={courses} user={user} />
        ) : (
          <GamificationHub user={user} />
        )}
      </main>
    </div>
  );
};

export default StudentDashboard;