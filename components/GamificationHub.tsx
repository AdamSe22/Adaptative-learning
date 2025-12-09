import React from 'react';
import { User, Badge } from '../types';
import { BADGES, MOCK_LEADERBOARD, WEEKLY_PROGRESS_DATA, LEVELS } from '../constants';
import { Trophy, Lock, Flame, Star, Zap, BookOpen, Target, Crown } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface GamificationHubProps {
  user: User;
}

const GamificationHub: React.FC<GamificationHubProps> = ({ user }) => {
  
  // Helper to get Icon component
  const getIcon = (iconName: string, className: string) => {
    switch (iconName) {
      case 'Trophy': return <Trophy className={className} />;
      case 'Flame': return <Flame className={className} />;
      case 'Star': return <Star className={className} />;
      case 'Zap': return <Zap className={className} />;
      case 'BookOpen': return <BookOpen className={className} />;
      case 'Target': return <Target className={className} />;
      default: return <Trophy className={className} />;
    }
  };

  const nextLevel = LEVELS.find(l => l.level === user.level + 1) || LEVELS[LEVELS.length - 1];
  const currentLevelConfig = LEVELS.find(l => l.level === user.level) || LEVELS[0];
  const progressToNext = user.xp >= 1000 ? 100 : ((user.xp - currentLevelConfig.minXp) / (currentLevelConfig.maxXp - currentLevelConfig.minXp)) * 100;

  return (
    <div className="space-y-8 animate-fade-in pb-10">
      
      {/* 1. Hero Stats Section */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-700 rounded-2xl p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 transform translate-x-10 -translate-y-10">
           <Trophy size={140} />
        </div>
        
        <div className="relative z-10 flex flex-col md:flex-row items-center gap-8">
           <div className="relative">
             <div className="w-24 h-24 rounded-full border-4 border-yellow-400 p-1 bg-white">
                <img src={user.avatar} alt="Avatar" className="w-full h-full rounded-full object-cover" />
             </div>
             <div className="absolute -bottom-3 -right-3 bg-yellow-400 text-yellow-900 font-bold w-10 h-10 rounded-full flex items-center justify-center border-4 border-indigo-700">
               {user.level}
             </div>
           </div>
           
           <div className="flex-1 w-full text-center md:text-left">
             <h2 className="text-3xl font-bold mb-1">{user.name}</h2>
             <p className="text-indigo-200 font-medium mb-4 flex items-center justify-center md:justify-start gap-2">
               {user.levelTitle} 
               <span className="bg-white/20 px-2 py-0.5 rounded text-xs">{user.xp} XP Totaux</span>
             </p>
             
             {/* XP Bar */}
             <div className="w-full bg-black/20 rounded-full h-4 mb-2 backdrop-blur-sm border border-white/10">
               <div 
                 className="bg-gradient-to-r from-yellow-400 to-orange-500 h-4 rounded-full transition-all duration-1000 ease-out shadow-[0_0_15px_rgba(250,204,21,0.5)]" 
                 style={{ width: `${progressToNext}%` }}
               ></div>
             </div>
             <div className="flex justify-between text-xs text-indigo-200">
               <span>{user.xp} XP</span>
               <span>{user.level < 5 ? `${nextLevel.minXp} XP (Niveau Suivant)` : 'Niveau Max !'}</span>
             </div>
           </div>

           <div className="bg-white/10 rounded-xl p-4 flex flex-col items-center min-w-[100px] backdrop-blur-md border border-white/10">
              <Flame className="w-8 h-8 text-orange-400 mb-1 animate-pulse" fill="currentColor" />
              <span className="text-2xl font-bold">{user.streak}</span>
              <span className="text-xs text-orange-200">Jours Streak</span>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* 2. Badges Grid (Left 2/3) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
             <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
               <Star className="w-5 h-5 text-yellow-500" fill="currentColor" /> Mes Badges
             </h3>
             
             <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
               {BADGES.map((badge) => {
                 const isUnlocked = user.badges.includes(badge.id);
                 return (
                   <div 
                     key={badge.id} 
                     className={`relative p-4 rounded-xl border-2 flex flex-col items-center text-center transition-all duration-300 ${
                       isUnlocked 
                         ? `border-${badge.color.split('-')[1]}-100 bg-gradient-to-br from-white to-${badge.color.split('-')[1]}-50 shadow-md transform hover:-translate-y-1` 
                         : 'border-gray-100 bg-gray-50 opacity-70 grayscale'
                     }`}
                   >
                     <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 ${isUnlocked ? badge.color : 'bg-gray-200 text-gray-400'}`}>
                       {isUnlocked ? getIcon(badge.icon, "w-6 h-6") : <Lock className="w-5 h-5" />}
                     </div>
                     <h4 className={`font-bold text-sm mb-1 ${isUnlocked ? 'text-gray-900' : 'text-gray-500'}`}>{badge.name}</h4>
                     <p className="text-xs text-gray-500 mb-2 leading-tight">{badge.description}</p>
                     {!isUnlocked && (
                       <span className="text-[10px] uppercase font-bold text-gray-400 bg-gray-200 px-2 py-0.5 rounded-full mt-auto">
                         {badge.condition}
                       </span>
                     )}
                   </div>
                 );
               })}
             </div>
          </div>

          {/* Weekly Progress Graph */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
             <h3 className="text-lg font-bold text-gray-900 mb-4">Progression Hebdomadaire</h3>
             <div className="h-64">
               <ResponsiveContainer width="100%" height="100%">
                 <BarChart data={WEEKLY_PROGRESS_DATA}>
                   <Tooltip 
                      cursor={{fill: '#f3f4f6'}}
                      contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'}}
                   />
                   <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill: '#9ca3af', fontSize: 12}} dy={10} />
                   <Bar dataKey="xp" radius={[4, 4, 0, 0]} barSize={30}>
                     {WEEKLY_PROGRESS_DATA.map((entry, index) => (
                       <Cell key={`cell-${index}`} fill={index === WEEKLY_PROGRESS_DATA.length - 1 ? '#4f46e5' : '#e5e7eb'} />
                     ))}
                   </Bar>
                 </BarChart>
               </ResponsiveContainer>
             </div>
          </div>
        </div>

        {/* 3. Leaderboard (Right 1/3) */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden sticky top-24">
            <div className="p-6 bg-gray-50 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Crown className="w-5 h-5 text-amber-500" /> Classement
              </h3>
            </div>
            
            <div className="divide-y divide-gray-100">
              {MOCK_LEADERBOARD.sort((a,b) => b.xp - a.xp).map((student, index) => {
                const isCurrentUser = student.name === user.name;
                return (
                  <div key={index} className={`p-4 flex items-center gap-3 ${isCurrentUser ? 'bg-indigo-50 border-l-4 border-indigo-500' : 'hover:bg-gray-50'}`}>
                    <div className={`w-8 h-8 flex-shrink-0 flex items-center justify-center font-bold rounded-full ${
                      index === 0 ? 'bg-yellow-100 text-yellow-600' : 
                      index === 1 ? 'bg-gray-200 text-gray-600' : 
                      index === 2 ? 'bg-orange-100 text-orange-600' : 'text-gray-400'
                    }`}>
                      {index + 1}
                    </div>
                    <img src={student.avatar} alt={student.name} className="w-10 h-10 rounded-full border border-gray-200" />
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium truncate ${isCurrentUser ? 'text-indigo-900' : 'text-gray-900'}`}>
                        {student.name} {isCurrentUser && '(Moi)'}
                      </p>
                      <p className="text-xs text-gray-500">{student.xp} XP</p>
                    </div>
                    {index < 3 && <Trophy className={`w-4 h-4 ${index === 0 ? 'text-yellow-500' : index === 1 ? 'text-gray-400' : 'text-orange-400'}`} />}
                  </div>
                );
              })}
            </div>
            <div className="p-4 text-center border-t border-gray-100">
               <p className="text-xs text-gray-400">Classe moyenne: 850 XP</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GamificationHub;