import React, { useState, useEffect } from 'react';
import { Course, FutureFeature, User } from '../types';
import { 
  Drama, FlaskConical, Briefcase, Video, Sword, FileSearch, 
  Bot, BarChart2, Mic, Globe, Lock, PenTool, UserCheck, Search, Play, Star, Sparkles
} from 'lucide-react';
import RoleplayModal from './features/RoleplayModal';
import VirtualLabModal from './features/VirtualLabModal';
import AiCopilotModal from './features/AiCopilotModal';
import VideoGenModal from './features/VideoGenModal';
import InfographicModal from './features/InfographicModal';
import RpgQuestModal from './features/RpgQuestModal';
import MentorModal from './features/MentorModal';
import ExamSimulatorModal from './features/ExamSimulatorModal';
import { GoogleGenAI } from "@google/genai";

interface FutureLabProps {
  courses: Course[];
  user?: User; // Optional for now to avoid breaking other imports, but needed for AI personalization
}

// Updated Features Data Structure
const FEATURES: FutureFeature[] = [
  // IMMERSION
  { id: 'roleplay', title: 'AI Roleplay', description: 'Chat with historical figures.', icon: Drama, color: 'bg-indigo-500', status: 'popular', category: 'immersion', usageStat: '92% engagement', tutorialDuration: '45s' },
  { id: 'virtuallab', title: 'Virtual Lab', description: 'Safe scientific experiments.', icon: FlaskConical, color: 'bg-emerald-500', status: 'new', category: 'immersion', usageStat: 'Realistic simulation', tutorialDuration: '1m' },
  { id: 'rpgquest', title: 'RPG Quests', description: 'Turn courses into adventures.', icon: Sword, color: 'bg-amber-500', status: 'beta', category: 'immersion', usageStat: 'Fun learning', tutorialDuration: '1m 20s' },
  { id: 'realworld', title: 'Case Studies', description: 'Solve real-world problems.', icon: Briefcase, color: 'bg-blue-500', status: 'standard', category: 'immersion', usageStat: 'Pro skills', tutorialDuration: '30s' },

  // ANALYSE
  { id: 'analysis', title: 'Doc Analysis', description: 'Instant PDF comprehension.', icon: FileSearch, color: 'bg-cyan-500', status: 'beta', category: 'analysis', usageStat: 'Time saved x10', tutorialDuration: '20s' },
  { id: 'analytics', title: 'Analytics', description: 'Performance dashboard.', icon: BarChart2, color: 'bg-teal-500', status: 'new', category: 'analysis', usageStat: 'Precise tracking', tutorialDuration: '30s' },
  { id: 'exam', title: 'Exam Simulator', description: 'Real conditions and stress.', icon: Lock, color: 'bg-red-500', status: 'beta', category: 'analysis', usageStat: 'Certification', tutorialDuration: '50s' },

  // CREATION
  { id: 'videogen', title: 'Video Studio', description: 'Generate video courses.', icon: Video, color: 'bg-rose-500', status: 'new', category: 'creation', usageStat: 'Visual memory', tutorialDuration: '1m' },
  { id: 'infographic', title: 'Infographics', description: 'Create memorable visuals.', icon: PenTool, color: 'bg-pink-500', status: 'new', category: 'creation', usageStat: 'Quick summary', tutorialDuration: '40s' },
  { id: 'pitch', title: 'Pitch Trainer', description: 'AI oral training.', icon: Mic, color: 'bg-orange-500', status: 'beta', category: 'creation', usageStat: 'Oral confidence', tutorialDuration: '1m' },

  // SOCIAL / MENTORAT
  { id: 'mentor', title: 'AI Mentor', description: 'Long-term personalized coaching.', icon: UserCheck, color: 'bg-lime-500', status: 'new', category: 'social', usageStat: '24/7 Support', tutorialDuration: '1m' },
  { id: 'copilot', title: 'Co-Pilot', description: 'Socratic homework help.', icon: Bot, color: 'bg-violet-500', status: 'popular', category: 'social', usageStat: 'Help, no answers', tutorialDuration: '45s' },
  { id: 'multilingual', title: 'Polyglot', description: 'Multilingual learning.', icon: Globe, color: 'bg-sky-500', status: 'beta', category: 'social', usageStat: 'Live translation', tutorialDuration: '30s' },
];

const FutureLab: React.FC<FutureLabProps> = ({ courses, user }) => {
  const [activeFeature, setActiveFeature] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<'all' | 'immersion' | 'analysis' | 'creation' | 'social'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [aiRecommendation, setAiRecommendation] = useState<string | null>(null);

  // Filter Logic
  const filteredFeatures = FEATURES.filter(f => {
    const matchesCategory = activeCategory === 'all' || f.category === activeCategory;
    const matchesSearch = f.title.toLowerCase().includes(searchQuery.toLowerCase()) || f.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // AI Recommendation Engine
  useEffect(() => {
    const getRecommendation = async () => {
      if (!user) return;
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const prompt = `Based on this succinct student profile: 
        Level ${user.level}, XP ${user.xp}.
        Suggest ONE feature from this list (Roleplay, Virtual Lab, RPG, Video Studio, Mentor, Exam Simulator) that could help them right now.
        Reply in English in this format: "Based on your [Level] profile, I recommend [Feature] because [Short Reason]."`;

        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt
        });
        setAiRecommendation(response.text);
      } catch (e) {
        console.error("AI Recommendation failed", e);
      }
    };
    
    // Only fetch once on mount
    getRecommendation();
  }, [user?.level]); // eslint-disable-line react-hooks/exhaustive-deps

  const renderActiveFeature = () => {
    switch (activeFeature) {
      case 'roleplay': return <RoleplayModal courses={courses} onClose={() => setActiveFeature(null)} />;
      case 'virtuallab': return <VirtualLabModal courses={courses} onClose={() => setActiveFeature(null)} />;
      case 'copilot': return <AiCopilotModal courses={courses} onClose={() => setActiveFeature(null)} />;
      case 'videogen': return <VideoGenModal courses={courses} onClose={() => setActiveFeature(null)} />;
      case 'infographic': return <InfographicModal courses={courses} onClose={() => setActiveFeature(null)} />;
      case 'rpgquest': return <RpgQuestModal courses={courses} onClose={() => setActiveFeature(null)} />;
      case 'mentor': return <MentorModal courses={courses} onClose={() => setActiveFeature(null)} />;
      case 'exam': return <ExamSimulatorModal courses={courses} onClose={() => setActiveFeature(null)} />;
      default: return null;
    }
  };

  return (
    <div className="animate-fade-in pb-20">
      {renderActiveFeature()}
      
      {/* HEADER SECTION */}
      <div className="text-center mb-10 relative">
        <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-violet-600 via-fuchsia-600 to-indigo-600 mb-4 tracking-tight">
          Future Lab <span className="text-sm font-medium text-gray-400 align-top ml-1">BETA</span>
        </h2>
        <p className="text-gray-500 max-w-2xl mx-auto text-lg">
          The incubator for experimental features. Explore, test, and shape the future of your education.
        </p>
        
        {/* Gamification Badge */}
        <div className="absolute top-0 right-0 hidden md:flex items-center gap-2 bg-yellow-100 text-yellow-800 px-4 py-2 rounded-full border border-yellow-200 shadow-sm animate-bounce-short">
           <Star className="w-4 h-4 fill-yellow-500 text-yellow-600" />
           <span className="text-xs font-bold uppercase tracking-wide">Early Adopter</span>
        </div>
      </div>

      {/* AI RECOMMENDATION BANNER */}
      {aiRecommendation && (
        <div className="mb-10 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl p-1 shadow-lg mx-auto max-w-4xl transform hover:scale-[1.01] transition-transform">
           <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 flex items-start gap-4 text-white">
              <div className="bg-white/20 p-2 rounded-full shrink-0">
                 <Sparkles className="w-6 h-6 text-yellow-300 animate-pulse" />
              </div>
              <div>
                 <h3 className="font-bold text-sm uppercase tracking-wider text-indigo-100 mb-1">AI Recommendation</h3>
                 <p className="text-md font-medium leading-snug">{aiRecommendation}</p>
              </div>
           </div>
        </div>
      )}

      {/* CONTROLS (TABS & SEARCH) */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-8 sticky top-20 z-20 bg-gray-50/95 backdrop-blur py-2">
         {/* Tabs */}
         <div className="flex bg-white p-1.5 rounded-xl shadow-sm border border-gray-200 overflow-x-auto max-w-full">
            {[
              { id: 'all', label: 'All', icon: LayoutGrid },
              { id: 'immersion', label: 'Immersion', icon: Drama },
              { id: 'analysis', label: 'Analysis', icon: BarChart2 },
              { id: 'creation', label: 'Creation', icon: PenTool },
              { id: 'social', label: 'Social', icon: UserCheck },
            ].map(tab => (
               <button
                 key={tab.id}
                 onClick={() => setActiveCategory(tab.id as any)}
                 className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${
                   activeCategory === tab.id 
                     ? 'bg-gray-900 text-white shadow-md' 
                     : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'
                 }`}
               >
                 <tab.icon size={16} />
                 {tab.label}
               </button>
            ))}
         </div>

         {/* Search */}
         <div className="relative w-full md:w-64 group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
            <input 
              type="text" 
              placeholder="Search a tool..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border-2 border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition-all font-medium"
            />
         </div>
      </div>

      {/* GRID LAYOUT */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredFeatures.map((feature) => (
          <div 
            key={feature.id}
            onClick={() => setActiveFeature(feature.id)}
            className="group bg-white rounded-2xl p-6 border border-gray-200 shadow-sm hover:shadow-2xl hover:border-transparent transition-all duration-300 cursor-pointer relative overflow-hidden flex flex-col h-full hover:-translate-y-2"
          >
            {/* Background Gradient Effect on Hover */}
            <div className={`absolute inset-0 ${feature.color} opacity-0 group-hover:opacity-5 transition-opacity duration-500`}></div>
            
            {/* Header */}
            <div className="flex justify-between items-start mb-4 relative z-10">
              <div className={`p-3.5 rounded-2xl ${feature.color} text-white shadow-lg group-hover:rotate-12 transition-transform duration-300`}>
                <feature.icon size={28} strokeWidth={1.5} />
              </div>
              <div className="flex flex-col items-end gap-2">
                 {feature.status && (
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest shadow-sm ${
                      feature.status === 'popular' ? 'bg-amber-100 text-amber-700' :
                      feature.status === 'new' ? 'bg-emerald-100 text-emerald-700' :
                      feature.status === 'beta' ? 'bg-purple-100 text-purple-700' :
                      'bg-gray-100 text-gray-600'
                    }`}>
                      {feature.status}
                    </span>
                 )}
              </div>
            </div>
            
            {/* Content */}
            <div className="flex-1 relative z-10">
                <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-indigo-600 transition-colors">{feature.title}</h3>
                <p className="text-sm text-gray-600 leading-relaxed mb-6 font-medium">{feature.description}</p>
                
                {/* Stats & Metadata */}
                <div className="flex items-center gap-4 text-xs font-semibold text-gray-400 mt-auto pt-4 border-t border-gray-100">
                    <span className="flex items-center gap-1 group-hover:text-indigo-500 transition-colors">
                        <BarChart2 className="w-3 h-3" /> {feature.usageStat}
                    </span>
                    <span className="flex items-center gap-1 group-hover:text-pink-500 transition-colors">
                        <Play className="w-3 h-3" /> {feature.tutorialDuration}
                    </span>
                </div>
            </div>
            
            {/* CTA Button overlay */}
            <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-white via-white to-transparent translate-y-full group-hover:translate-y-0 transition-transform duration-300 flex items-end justify-center z-20">
                <button className={`px-6 py-2 rounded-lg ${feature.color} text-white font-bold shadow-lg transform hover:scale-105 transition-all text-sm w-full`}>
                    Launch Experience
                </button>
            </div>
          </div>
        ))}
      </div>
      
      {/* Footer Disclaimer */}
      <div className="mt-16 text-center">
         <p className="text-xs text-gray-400 font-medium">
             Some features use generative AI models. Always verify important information.
         </p>
      </div>
    </div>
  );
};

// Helper icon for filter
function LayoutGrid(props: any) {
    return (
        <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>
    )
}

export default FutureLab;