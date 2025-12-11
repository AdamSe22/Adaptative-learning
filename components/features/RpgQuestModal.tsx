import React, { useState, useEffect } from 'react';
import { Course, RpgCampaign, RpgMission, Question } from '../../types';
import { X, Map as MapIcon, Sword, Shield, Scroll, Crown, Skull, User, Sparkles, Heart, Zap, Lock, CheckCircle, ArrowRight, Dna, Compass, Ghost, Gem, Backpack } from 'lucide-react';
import Button from '../Button';
import { GoogleGenAI } from "@google/genai";

interface RpgQuestModalProps {
  courses: Course[];
  onClose: () => void;
}

const RpgQuestModal: React.FC<RpgQuestModalProps> = ({ courses, onClose }) => {
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [campaign, setCampaign] = useState<RpgCampaign | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  
  // View State
  const [view, setView] = useState<'intro' | 'map' | 'narrative' | 'battle'>('intro');
  const [activeMission, setActiveMission] = useState<RpgMission | null>(null);
  
  // Battle State
  const [battleState, setBattleState] = useState<{
    turn: number;
    enemyHp: number;
    maxEnemyHp: number;
    playerHp: number;
    log: string[];
    currentQuestion?: Question;
    questionIndex: number;
    isWin?: boolean;
    isLoss?: boolean;
  }>({ turn: 0, enemyHp: 100, maxEnemyHp: 100, playerHp: 100, log: [], questionIndex: 0 });

  const generateCampaign = async (course: Course) => {
    setIsGenerating(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `Crée une CAMPAGNE RPG ÉPIQUE pour le cours : "${course.title}".
      Description: "${course.description}".
      
      OBJECTIF: Transformer les concepts éducatifs en métaphores d'aventure.
      
      Structure le JSON strictement ainsi :
      {
        "worldName": "Nom du monde (ex: Le Royaume des Matrices, L'Archipel Quantique)",
        "lore": "Contexte narratif immersif expliquant pourquoi l'étudiant doit maîtriser ce sujet pour sauver ce monde.",
        "mainObjective": "Objectif final du joueur.",
        "mentor": { "name": "Nom Mentor", "role": "mentor", "description": "Court bio" },
        "missions": [
          {
             "id": 1,
             "chapterId": 1,
             "title": "Titre épique de la quête",
             "location": "Lieu metaphorique (ex: La Forêt des Dérivées)",
             "description": "Narrative situation where a concept blocks the path.",
             "enemy": { "name": "Nom Ennemi (Concept personnifié, ex: Le Golem d'Erreur)", "description": "Apparence liée au concept", "hp": 100, "concepts": ["concept1"] },
             "reward": { "name": "Nom Artefact", "description": "Effet", "icon": "Sword/Shield/Scroll/Gem", "power": "+10 Sagesse" },
             "coordinates": {"x": 20, "y": 80},
             "challenges": [
                {
                  "question": "Question de cours technique liée à ce chapitre",
                  "options": ["A", "B", "C", "D"],
                  "correctAnswer": "A",
                  "difficulty": "medium",
                  "explanation": "Pourquoi c'est la bonne réponse"
                },
                { "question": "...", "options": [...], "correctAnswer": "...", "difficulty": "medium" },
                { "question": "...", "options": [...], "correctAnswer": "...", "difficulty": "hard" }
             ]
          }
        ]
      }
      
      Génère 3 à 4 missions progressives. Les questions DOIVENT être éducatives et tester les connaissances du cours pour vaincre l'ennemi.`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: { responseMimeType: 'application/json' }
      });

      const data = JSON.parse(response.text || '{}');
      
      // Init Campaign
      const newCampaign: RpgCampaign = {
          ...data,
          playerStats: {
              hp: 100, maxHp: 100, mana: 50, maxMana: 50, level: 1, inventory: [], allies: []
          },
          missions: data.missions.map((m: any, i: number) => ({
              ...m,
              status: i === 0 ? 'available' : 'locked'
          }))
      };

      setCampaign(newCampaign);
      setSelectedCourse(course);
      setView('map');

    } catch (e) {
      console.error(e);
      alert("L'oracle n'a pas pu générer le monde. Réessayez.");
    } finally {
      setIsGenerating(false);
    }
  };

  const startMission = (mission: RpgMission) => {
      setActiveMission(mission);
      setView('narrative');
  };

  const enterBattle = () => {
      if (!activeMission || !selectedCourse) return;
      
      // Use specific challenges generated for this mission, or fallback to course quiz
      const initialQuestion = activeMission.challenges?.[0] || getRandomQuestion();

      // Setup Battle
      setBattleState({
          turn: 1,
          enemyHp: activeMission.enemy.hp,
          maxEnemyHp: activeMission.enemy.hp,
          playerHp: campaign?.playerStats.hp || 100,
          log: [`${activeMission.enemy.name} apparaît ! Préparez-vous au combat !`],
          currentQuestion: initialQuestion,
          questionIndex: 0,
          isWin: false,
          isLoss: false
      });
      setView('battle');
  };

  const getRandomQuestion = (): Question => {
      if (selectedCourse?.quiz && selectedCourse.quiz.length > 0) {
          return selectedCourse.quiz[Math.floor(Math.random() * selectedCourse.quiz.length)];
      }
      return {
          question: "Attaque standard : Quelle est la capitale de la France ?",
          options: ["Paris", "Lyon", "Marseille", "Toulouse"],
          correctAnswer: "Paris",
          difficulty: 'easy'
      };
  };

  const handleBattleAnswer = (answer: string) => {
      if (!battleState.currentQuestion || !activeMission) return;
      
      const isCorrect = answer === battleState.currentQuestion.correctAnswer;
      const dmgToEnemy = isCorrect ? 40 : 0; // Increased damage to keep battles shorter (3 hits)
      const dmgToPlayer = isCorrect ? 0 : 20;

      const newEnemyHp = Math.max(0, battleState.enemyHp - dmgToEnemy);
      const newPlayerHp = Math.max(0, battleState.playerHp - dmgToPlayer);
      
      const logEntry = isCorrect 
        ? `⚔️ Coup critique ! Vous infligez ${dmgToEnemy} dégâts.` 
        : `🛡️ Raté ! ${activeMission.enemy.name} contre-attaque (-${dmgToPlayer} HP).`;

      const isWin = newEnemyHp === 0;
      const isLoss = newPlayerHp === 0;

      // Determine next question
      let nextQuestion = undefined;
      let nextIndex = battleState.questionIndex + 1;
      
      if (!isWin && !isLoss) {
          // Try to get next specific question
          if (activeMission.challenges && nextIndex < activeMission.challenges.length) {
              nextQuestion = activeMission.challenges[nextIndex];
          } else {
              // Fallback if we run out of generated questions
              nextQuestion = getRandomQuestion();
          }
      }

      setBattleState(prev => ({
          ...prev,
          turn: prev.turn + 1,
          enemyHp: newEnemyHp,
          playerHp: newPlayerHp,
          log: [logEntry, ...prev.log],
          currentQuestion: nextQuestion,
          questionIndex: nextIndex,
          isWin,
          isLoss
      }));

      // Update Global Campaign Stats on damage taken (optional persistent HP)
      if (campaign) {
          setCampaign({
              ...campaign,
              playerStats: { ...campaign.playerStats, hp: newPlayerHp }
          });
      }
  };

  const resolveBattle = () => {
      if (!campaign || !activeMission) return;

      if (battleState.isWin) {
          // Unlock next mission & reward
          const updatedMissions = campaign.missions.map(m => {
              if (m.id === activeMission.id) return { ...m, status: 'completed' as const };
              if (m.id === activeMission.id + 1) return { ...m, status: 'available' as const };
              return m;
          });

          setCampaign({
              ...campaign,
              missions: updatedMissions,
              playerStats: {
                  ...campaign.playerStats,
                  inventory: [...campaign.playerStats.inventory, activeMission.reward],
                  hp: Math.min(campaign.playerStats.maxHp, campaign.playerStats.hp + 30) // Heal on victory
              }
          });
      } else {
          // Restore some HP to retry
           setCampaign({
              ...campaign,
              playerStats: { ...campaign.playerStats, hp: 50 }
          });
      }
      setView('map');
      setActiveMission(null);
  };

  // --- SUB-COMPONENTS RENDER ---

  const renderMap = () => {
      if (!campaign) return null;
      return (
          <div className="relative w-full h-full bg-[#1a1b26] overflow-hidden rounded-xl border border-gray-700 shadow-2xl">
              {/* Map Background (Grid/Decorations) */}
              <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/cartographer.png')]"></div>
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_transparent_0%,_#1a1b26_100%)] pointer-events-none"></div>

              {/* Paths */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none">
                  {campaign.missions.map((m, i) => {
                      if (i === campaign.missions.length - 1) return null;
                      const next = campaign.missions[i+1];
                      return (
                        <line 
                            key={i}
                            x1={`${m.coordinates.x}%`} y1={`${m.coordinates.y}%`}
                            x2={`${next.coordinates.x}%`} y2={`${next.coordinates.y}%`}
                            stroke={m.status === 'completed' ? '#fbbf24' : '#4b5563'}
                            strokeWidth="3"
                            strokeDasharray={m.status === 'completed' ? '0' : '5,5'}
                        />
                      );
                  })}
              </svg>

              {/* Nodes */}
              {campaign.missions.map((m) => (
                  <div 
                    key={m.id}
                    className={`absolute transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer group transition-all duration-300 ${activeMission?.id === m.id ? 'scale-110 z-20' : 'z-10'}`}
                    style={{ left: `${m.coordinates.x}%`, top: `${m.coordinates.y}%` }}
                    onClick={() => m.status !== 'locked' && startMission(m)}
                  >
                      <div className={`w-12 h-12 rounded-full border-4 flex items-center justify-center shadow-[0_0_20px_rgba(0,0,0,0.5)] transition-all ${
                          m.status === 'completed' ? 'bg-amber-500 border-amber-300 text-white' :
                          m.status === 'available' ? 'bg-indigo-600 border-indigo-400 text-white animate-pulse-slow hover:scale-110' :
                          'bg-gray-800 border-gray-600 text-gray-500 grayscale'
                      }`}>
                          {m.status === 'completed' ? <CheckCircle size={20} /> : m.status === 'locked' ? <Lock size={20} /> : <SwordsIcon size={24} />}
                      </div>
                      <div className={`mt-2 px-3 py-1 rounded bg-black/80 text-xs font-bold whitespace-nowrap border transition-opacity ${m.status === 'locked' ? 'opacity-0 group-hover:opacity-100 border-gray-600 text-gray-400' : 'border-indigo-500/50 text-white'}`}>
                          {m.title}
                      </div>
                  </div>
              ))}
          </div>
      );
  };

  const renderNarrative = () => {
      if (!activeMission || !campaign) return null;
      return (
          <div className="flex flex-col h-full bg-gray-900 text-white p-8 relative overflow-hidden">
               <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')] opacity-30"></div>
               
               <div className="relative z-10 max-w-2xl mx-auto text-center mt-10">
                   <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-500 mb-2">{activeMission.location}</h2>
                   <h3 className="text-xl text-indigo-300 font-serif italic mb-8">Chapitre {activeMission.chapterId} : {activeMission.title}</h3>
                   
                   <div className="bg-black/50 p-6 rounded-2xl border border-indigo-500/30 backdrop-blur-sm mb-8 text-left space-y-4">
                       <p className="leading-relaxed text-lg text-gray-200">{activeMission.description}</p>
                       <div className="flex items-center gap-4 mt-6 p-4 bg-red-900/20 border border-red-500/30 rounded-xl">
                           <div className="bg-red-900/50 p-3 rounded-full"><Skull className="text-red-500" size={32} /></div>
                           <div>
                               <h4 className="font-bold text-red-400 text-sm uppercase">Menace Détectée</h4>
                               <p className="font-bold text-xl">{activeMission.enemy.name}</p>
                               <p className="text-sm text-gray-400 italic">"{activeMission.enemy.description}"</p>
                           </div>
                       </div>
                   </div>

                   <Button onClick={enterBattle} className="w-full py-4 text-xl font-black bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500 border-none shadow-[0_0_30px_rgba(220,38,38,0.4)] transform hover:scale-105 transition-all">
                       <Sword className="mr-2 inline" /> COMBATTRE
                   </Button>
                   <button onClick={() => setView('map')} className="mt-4 text-gray-500 hover:text-white text-sm underline">Retour à la carte</button>
               </div>
          </div>
      );
  };

  const renderBattle = () => {
      if (!battleState || !activeMission) return null;
      
      if (battleState.isWin || battleState.isLoss) {
          return (
              <div className="flex flex-col items-center justify-center h-full bg-black/90 text-white p-8 animate-fade-in text-center">
                  {battleState.isWin ? (
                      <>
                        <Crown size={80} className="text-yellow-400 mb-4 animate-bounce" />
                        <h2 className="text-5xl font-black text-yellow-400 mb-4">VICTOIRE !</h2>
                        <p className="text-xl text-gray-300 mb-8">L'ennemi a été vaincu. Vous avez sécurisé la zone.</p>
                        <div className="bg-indigo-900/50 p-6 rounded-xl border border-indigo-500 mb-8 flex flex-col items-center">
                            <span className="text-xs font-bold text-indigo-300 uppercase mb-2">Récompense obtenue</span>
                            <div className="flex items-center gap-3">
                                <Gem className="text-pink-400" />
                                <span className="font-bold text-2xl">{activeMission.reward.name}</span>
                            </div>
                            <p className="text-sm text-indigo-200 mt-1">{activeMission.reward.power}</p>
                        </div>
                      </>
                  ) : (
                      <>
                        <Skull size={80} className="text-red-500 mb-4" />
                        <h2 className="text-5xl font-black text-red-500 mb-4">DÉFAITE...</h2>
                        <p className="text-xl text-gray-300 mb-8">Vous devez réviser vos concepts avant de revenir.</p>
                      </>
                  )}
                  <Button onClick={resolveBattle} className="px-10 py-3 bg-white text-black hover:bg-gray-200 font-bold">Continuer</Button>
              </div>
          );
      }

      return (
          <div className="flex flex-col h-full bg-gray-900 text-white">
              {/* Battle Header (HP Bars) */}
              <div className="h-24 bg-gray-800 border-b border-gray-700 flex justify-between items-center px-8 relative">
                  {/* Player */}
                  <div className="w-1/3">
                      <div className="flex justify-between text-sm mb-1 font-bold">
                          <span className="text-indigo-400">Héros (Vous)</span>
                          <span>{battleState.playerHp}/{100} HP</span>
                      </div>
                      <div className="w-full h-4 bg-gray-700 rounded-full overflow-hidden border border-gray-600">
                          <div className="h-full bg-indigo-500 transition-all duration-500" style={{ width: `${(battleState.playerHp/100)*100}%` }}></div>
                      </div>
                  </div>

                  {/* VS */}
                  <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-gray-700 border-4 border-gray-900 flex items-center justify-center font-black text-gray-400 italic">VS</div>

                  {/* Enemy */}
                  <div className="w-1/3 text-right">
                       <div className="flex justify-between text-sm mb-1 font-bold flex-row-reverse">
                          <span className="text-red-400">{activeMission.enemy.name}</span>
                          <span>{battleState.enemyHp}/{battleState.maxEnemyHp} HP</span>
                      </div>
                      <div className="w-full h-4 bg-gray-700 rounded-full overflow-hidden border border-gray-600">
                          <div className="h-full bg-red-500 transition-all duration-500" style={{ width: `${(battleState.enemyHp/battleState.maxEnemyHp)*100}%`, marginLeft: 'auto' }}></div>
                      </div>
                  </div>
              </div>

              {/* Battle Arena (Visuals & Question) */}
              <div className="flex-1 flex flex-col items-center justify-center p-8 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] relative">
                  
                  {/* Combat Log Overlay */}
                  <div className="absolute top-4 left-0 w-full flex justify-center pointer-events-none">
                      <div className="bg-black/60 px-4 py-2 rounded-full text-sm font-mono text-yellow-300 animate-fade-in-down">
                          {battleState.log[0]}
                      </div>
                  </div>

                  {/* Question Card */}
                  <div className="w-full max-w-3xl bg-gray-800/90 backdrop-blur border-2 border-indigo-500/50 rounded-2xl p-8 shadow-2xl transform transition-all animate-scale-in">
                      <div className="text-center mb-8">
                          <span className="inline-block px-3 py-1 bg-indigo-900 text-indigo-300 rounded text-xs font-bold uppercase mb-4 tracking-widest">Attaque en cours</span>
                          <h3 className="text-2xl md:text-3xl font-bold leading-snug">{battleState.currentQuestion?.question}</h3>
                          {battleState.currentQuestion?.explanation && (
                              <p className="text-xs text-gray-500 mt-2 italic hidden group-hover:block">(Indice: {battleState.currentQuestion.explanation})</p>
                          )}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {battleState.currentQuestion?.options.map((opt, i) => (
                              <button 
                                key={i}
                                onClick={() => handleBattleAnswer(opt)}
                                className="p-4 bg-gray-700 hover:bg-indigo-600 border border-gray-600 hover:border-indigo-400 rounded-xl text-left font-semibold transition-all hover:-translate-y-1 active:translate-y-0"
                              >
                                  <span className="opacity-50 mr-2 font-mono">{String.fromCharCode(65+i)}.</span> {opt}
                              </button>
                          ))}
                      </div>
                  </div>
              </div>
          </div>
      );
  };

  // --- MAIN LAYOUT ---

  if (view === 'intro') {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/95 backdrop-blur-xl animate-fade-in">
           <div className="bg-gray-900 border border-gray-700 rounded-3xl p-10 max-w-4xl w-full text-center relative overflow-hidden">
               <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"></div>
               <Sword size={64} className="mx-auto text-indigo-500 mb-6" />
               <h1 className="text-4xl font-black text-white mb-4">Mode Aventure RPG</h1>
               <p className="text-gray-400 text-lg mb-8 max-w-2xl mx-auto">Transformez vos cours en une quête épique. Affrontez les concepts, gagnez des artefacts et sauvez le monde de l'ignorance.</p>
               
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-10">
                   {courses.map(course => (
                       <button 
                         key={course.id}
                         onClick={() => generateCampaign(course)}
                         disabled={isGenerating}
                         className="group p-4 bg-gray-800 border border-gray-700 rounded-xl hover:border-indigo-500 hover:bg-gray-750 transition-all text-left relative overflow-hidden"
                       >
                           <div className="absolute inset-0 bg-indigo-600/10 translate-y-full group-hover:translate-y-0 transition-transform"></div>
                           <h3 className="font-bold text-white relative z-10">{course.title}</h3>
                           <p className="text-xs text-gray-500 mt-1 relative z-10">{course.category}</p>
                       </button>
                   ))}
               </div>
               
               {isGenerating && (
                   <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-20">
                       <Sparkles className="w-12 h-12 text-amber-400 animate-spin mb-4" />
                       <p className="text-amber-400 font-mono text-xl animate-pulse">L'Oracle génère votre destinée...</p>
                   </div>
               )}
               
               <button onClick={onClose} className="text-gray-500 hover:text-white text-sm">Annuler</button>
           </div>
        </div>
      );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black text-white animate-fade-in flex">
        {/* Sidebar (Stats/Inventory) */}
        <div className="w-80 bg-gray-900 border-r border-gray-800 flex flex-col z-20 shadow-2xl">
            <div className="p-6 border-b border-gray-800">
                <h2 className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-500 mb-1">{campaign?.worldName || "Monde Inconnu"}</h2>
                <div className="text-xs text-gray-500 font-mono">Niveau {campaign?.playerStats.level}</div>
            </div>
            
            <div className="p-6 space-y-6 flex-1 overflow-y-auto">
                {/* Stats */}
                <div className="space-y-3">
                    <div className="flex justify-between text-xs font-bold text-gray-400">
                        <span className="flex items-center gap-1"><Heart size={12} className="text-red-500"/> SANTÉ</span>
                        <span>{campaign?.playerStats.hp} / {campaign?.playerStats.maxHp}</span>
                    </div>
                    <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
                        <div className="bg-red-500 h-full transition-all duration-500" style={{ width: `${((campaign?.playerStats.hp || 0) / (campaign?.playerStats.maxHp || 100)) * 100}%` }}></div>
                    </div>

                    <div className="flex justify-between text-xs font-bold text-gray-400 pt-2">
                        <span className="flex items-center gap-1"><Zap size={12} className="text-blue-500"/> MANA</span>
                        <span>{campaign?.playerStats.mana} / {campaign?.playerStats.maxMana}</span>
                    </div>
                    <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
                        <div className="bg-blue-500 h-full transition-all duration-500" style={{ width: `${((campaign?.playerStats.mana || 0) / (campaign?.playerStats.maxMana || 100)) * 100}%` }}></div>
                    </div>
                </div>

                {/* Quest */}
                <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
                    <h3 className="text-sm font-bold text-amber-500 mb-2 flex items-center gap-2"><Scroll size={14} /> Quête Principale</h3>
                    <p className="text-xs text-gray-300 italic">"{campaign?.mainObjective}"</p>
                </div>

                {/* Inventory */}
                <div>
                    <h3 className="text-xs font-bold text-gray-500 uppercase mb-3 flex items-center gap-2"><Backpack size={12} /> Inventaire</h3>
                    <div className="grid grid-cols-4 gap-2">
                        {campaign?.playerStats.inventory.map((item, i) => (
                            <div key={i} className="aspect-square bg-gray-800 rounded border border-gray-700 flex items-center justify-center hover:border-amber-500 cursor-help group relative">
                                <Gem size={16} className="text-pink-400" />
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-32 bg-black border border-gray-700 p-2 rounded text-[10px] hidden group-hover:block z-50 pointer-events-none">
                                    <div className="font-bold text-white">{item.name}</div>
                                    <div className="text-gray-400">{item.power}</div>
                                </div>
                            </div>
                        ))}
                        {[...Array(Math.max(0, 8 - (campaign?.playerStats.inventory.length || 0)))].map((_, i) => (
                            <div key={`empty-${i}`} className="aspect-square bg-gray-800/30 rounded border border-gray-800"></div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="p-4 bg-gray-800 border-t border-gray-700">
                <Button onClick={onClose} variant="secondary" className="w-full bg-gray-900 border-gray-600 text-gray-400 hover:text-white">Sauvegarder & Quitter</Button>
            </div>
        </div>

        {/* Main View Area */}
        <div className="flex-1 relative">
            {view === 'map' && renderMap()}
            {view === 'narrative' && renderNarrative()}
            {view === 'battle' && renderBattle()}
        </div>

        <style>{`
            @keyframes pulse-slow {
                0%, 100% { transform: scale(1); opacity: 1; }
                50% { transform: scale(1.1); opacity: 0.8; }
            }
            .animate-pulse-slow {
                animation: pulse-slow 3s infinite;
            }
        `}</style>
    </div>
  );
};

// Helper Icon for visual variety
function SwordsIcon({ size }: { size: number }) {
    return (
        <div style={{ width: size, height: size }} className="relative">
             <Sword size={size} className="absolute top-0 left-0 transform rotate-12" />
        </div>
    );
}

export default RpgQuestModal;