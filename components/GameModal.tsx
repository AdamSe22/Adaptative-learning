import React, { useState, useEffect } from 'react';
import { MatchPair, TrueFalseQuestion, FillBlankQuestion } from '../types';
import Button from './Button';
import { X, Trophy, Timer, Zap, CheckCircle, AlertCircle, Shuffle, Type, Repeat, ArrowRight } from 'lucide-react';

type GameType = 'match' | 'trueFalse' | 'fillBlank';

interface GameModalProps {
  gameType: GameType;
  title: string;
  data: any; // MatchPair[] | TrueFalseQuestion[] | FillBlankQuestion[]
  onClose: () => void;
  onComplete: (xp: number) => void;
}

const GameModal: React.FC<GameModalProps> = ({ gameType, title, data, onClose, onComplete }) => {
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [timeLeft, setTimeLeft] = useState(gameType === 'match' ? 120 : gameType === 'fillBlank' ? 90 : 0); // 0 for TF as it's per question

  // --- MATCH GAME LOGIC ---
  const [selectedTerm, setSelectedTerm] = useState<string | null>(null);
  const [matchedTerms, setMatchedTerms] = useState<string[]>([]); // Terms matched
  const [shuffledDefs, setShuffledDefs] = useState<{id: string, text: string}[]>([]);

  // --- TRUE FALSE LOGIC ---
  const [tfIndex, setTfIndex] = useState(0);
  const [tfStreak, setTfStreak] = useState(0);
  const [tfTimer, setTfTimer] = useState(10); // 10s per question
  const [tfFinished, setTfFinished] = useState(false);

  // --- FILL BLANK LOGIC ---
  const [fbIndex, setFbIndex] = useState(0);
  const [fbSelectedWord, setFbSelectedWord] = useState<string | null>(null);
  
  // INIT
  useEffect(() => {
    if (gameType === 'match') {
      const pairs = data as MatchPair[];
      const defs = pairs.map(p => ({ id: p.term, text: p.definition }));
      setShuffledDefs(defs.sort(() => Math.random() - 0.5));
    }
  }, [gameType, data]);

  // GLOBAL TIMER (Match & FillBlank)
  useEffect(() => {
    if ((gameType === 'match' || gameType === 'fillBlank') && !isFinished && timeLeft > 0) {
       const timer = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
       return () => clearInterval(timer);
    } else if (timeLeft === 0 && !isFinished && (gameType === 'match' || gameType === 'fillBlank')) {
       finishGame(false);
    }
  }, [timeLeft, isFinished, gameType]);

  // TF PER QUESTION TIMER
  useEffect(() => {
     if (gameType === 'trueFalse' && !isFinished) {
         if (tfTimer > 0) {
             const timer = setInterval(() => setTfTimer(prev => prev - 1), 1000);
             return () => clearInterval(timer);
         } else {
             handleTFAnswer(null); // Timeout
         }
     }
  }, [tfTimer, gameType, isFinished, tfIndex]);


  const finishGame = (success: boolean) => {
      setIsFinished(true);
      if (score > 0 || success) {
          onComplete(30); // Award XP
      }
  };

  // --- HANDLERS ---

  const handleMatchClick = (type: 'term' | 'def', text: string, id?: string) => {
     if (type === 'term') {
         setSelectedTerm(text);
     } else {
         if (!selectedTerm) return;
         // Check match
         if (selectedTerm === id) {
             // Correct
             setMatchedTerms(prev => [...prev, selectedTerm]);
             setSelectedTerm(null);
             setScore(prev => prev + 10);
             if (matchedTerms.length + 1 === (data as MatchPair[]).length) {
                 finishGame(true);
             }
         } else {
             // Wrong
             setSelectedTerm(null);
             // Visual shake could be added here
         }
     }
  };

  const handleTFAnswer = (answer: boolean | null) => {
     const currentQ = (data as TrueFalseQuestion[])[tfIndex];
     const isCorrect = answer === currentQ.isTrue;

     if (isCorrect) {
         let points = 10;
         if (tfStreak > 2) points *= 2; // Combo
         setScore(prev => prev + points);
         setTfStreak(prev => prev + 1);
     } else {
         setTfStreak(0);
     }

     if (tfIndex < (data as TrueFalseQuestion[]).length - 1) {
         setTfIndex(prev => prev + 1);
         setTfTimer(10);
     } else {
         finishGame(true);
     }
  };

  const handleWordClick = (word: string) => {
      const currentQ = (data as FillBlankQuestion[])[fbIndex];
      if (word === currentQ.missingWord) {
          setScore(prev => prev + 20);
          if (fbIndex < (data as FillBlankQuestion[]).length - 1) {
              setFbIndex(prev => prev + 1);
          } else {
              finishGame(true);
          }
      } else {
          // Penalty
          setScore(prev => Math.max(0, prev - 5));
      }
  };

  // --- RENDERS ---

  if (isFinished) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/90 backdrop-blur-md">
           <div className="bg-gray-800 rounded-3xl p-8 text-center max-w-md w-full border-2 border-indigo-500 shadow-[0_0_50px_rgba(79,70,229,0.3)] animate-scale-in">
               <Trophy className="w-20 h-20 text-yellow-400 mx-auto mb-6 drop-shadow-lg" />
               <h2 className="text-3xl font-bold text-white mb-2">Jeu Terminé !</h2>
               <p className="text-gray-400 mb-8">Score Final</p>
               <div className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500 mb-8">
                   {score}
               </div>
               <div className="flex items-center justify-center gap-2 text-indigo-300 font-bold mb-8">
                   <Zap className="w-5 h-5 fill-indigo-300" /> +30 XP Gagnés
               </div>
               <Button onClick={onClose} className="w-full bg-indigo-600 hover:bg-indigo-500 border-none text-lg py-4">
                   Continuer
               </Button>
           </div>
        </div>
      );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-gray-900 text-white">
       {/* HEADER */}
       <div className="px-6 py-4 flex justify-between items-center border-b border-gray-800 bg-gray-900/50 backdrop-blur">
           <div className="flex items-center gap-3">
               <div className={`p-2 rounded-lg ${gameType === 'match' ? 'bg-blue-600' : gameType === 'trueFalse' ? 'bg-red-600' : 'bg-green-600'}`}>
                   {gameType === 'match' && <Shuffle className="w-5 h-5"/>}
                   {gameType === 'trueFalse' && <Zap className="w-5 h-5"/>}
                   {gameType === 'fillBlank' && <Type className="w-5 h-5"/>}
               </div>
               <div>
                   <h2 className="font-bold text-lg leading-none">{title}</h2>
                   <p className="text-xs text-gray-400 mt-1">
                       {gameType === 'match' ? 'Associez les concepts' : gameType === 'trueFalse' ? 'Vrai ou Faux Rapide' : 'Complétez la phrase'}
                   </p>
               </div>
           </div>
           
           <div className="flex items-center gap-6">
               <div className="text-center">
                   <p className="text-xs text-gray-400 uppercase font-bold">Score</p>
                   <p className="text-2xl font-mono text-yellow-400">{score}</p>
               </div>
               {gameType !== 'trueFalse' && (
                   <div className="flex items-center gap-2 bg-gray-800 px-3 py-1 rounded-full border border-gray-700">
                       <Timer className="w-4 h-4 text-indigo-400" />
                       <span className={`font-mono font-bold ${timeLeft < 10 ? 'text-red-500 animate-pulse' : 'text-white'}`}>
                           {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
                       </span>
                   </div>
               )}
               <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                   <X className="w-6 h-6" />
               </button>
           </div>
       </div>

       {/* GAME AREA */}
       <div className="flex-1 overflow-y-auto p-4 md:p-8 flex items-center justify-center relative">
           
           {/* GAME 1: MATCH */}
           {gameType === 'match' && (
               <div className="w-full max-w-5xl grid grid-cols-2 gap-8 md:gap-16">
                   {/* Terms */}
                   <div className="space-y-4">
                       {(data as MatchPair[]).map((pair, idx) => {
                           const isMatched = matchedTerms.includes(pair.term);
                           const isSelected = selectedTerm === pair.term;
                           return (
                               <button
                                   key={idx}
                                   disabled={isMatched}
                                   onClick={() => handleMatchClick('term', pair.term)}
                                   className={`w-full p-4 rounded-xl border-2 text-left font-bold transition-all ${
                                       isMatched 
                                         ? 'opacity-30 bg-green-900 border-green-700 text-green-500 cursor-default' 
                                         : isSelected 
                                            ? 'bg-indigo-600 border-indigo-400 text-white shadow-[0_0_20px_rgba(79,70,229,0.5)] scale-105'
                                            : 'bg-gray-800 border-gray-700 hover:bg-gray-750 text-gray-200'
                                   }`}
                               >
                                   {pair.term}
                               </button>
                           );
                       })}
                   </div>
                   {/* Definitions */}
                   <div className="space-y-4">
                       {shuffledDefs.map((def, idx) => {
                           const isMatched = matchedTerms.includes(def.id);
                           return (
                               <button
                                   key={idx}
                                   disabled={isMatched}
                                   onClick={() => handleMatchClick('def', def.text, def.id)}
                                   className={`w-full p-4 rounded-xl border-2 text-left text-sm transition-all ${
                                       isMatched 
                                         ? 'opacity-30 bg-green-900 border-green-700 text-green-500 cursor-default' 
                                         : 'bg-gray-800 border-gray-700 hover:border-indigo-500 hover:text-white text-gray-300'
                                   }`}
                               >
                                   {def.text}
                               </button>
                           );
                       })}
                   </div>
               </div>
           )}

           {/* GAME 2: TRUE FALSE */}
           {gameType === 'trueFalse' && (
               <div className="w-full max-w-2xl text-center">
                   <div className="mb-8">
                       <span className="inline-block bg-gray-800 px-3 py-1 rounded-full text-xs text-gray-400 mb-4">
                           Question {tfIndex + 1} / {(data as TrueFalseQuestion[]).length}
                       </span>
                       <h3 className="text-3xl md:text-4xl font-bold leading-tight min-h-[120px] flex items-center justify-center">
                           {(data as TrueFalseQuestion[])[tfIndex].statement}
                       </h3>
                   </div>

                   {/* Timer Bar */}
                   <div className="w-full h-2 bg-gray-800 rounded-full mb-12 overflow-hidden">
                       <div 
                         className="h-full bg-indigo-500 transition-all duration-1000 ease-linear" 
                         style={{ width: `${(tfTimer / 10) * 100}%` }}
                       ></div>
                   </div>

                   <div className="grid grid-cols-2 gap-6">
                       <button 
                           onClick={() => handleTFAnswer(true)}
                           className="py-8 rounded-2xl bg-green-600 hover:bg-green-500 text-white text-2xl font-black uppercase tracking-widest shadow-lg hover:shadow-green-500/50 transition-all hover:-translate-y-1 active:translate-y-0"
                       >
                           VRAI
                       </button>
                       <button 
                           onClick={() => handleTFAnswer(false)}
                           className="py-8 rounded-2xl bg-red-600 hover:bg-red-500 text-white text-2xl font-black uppercase tracking-widest shadow-lg hover:shadow-red-500/50 transition-all hover:-translate-y-1 active:translate-y-0"
                       >
                           FAUX
                       </button>
                   </div>
                   
                   {tfStreak > 1 && (
                       <div className="mt-8 text-orange-400 font-bold animate-bounce">
                           <Zap className="inline w-5 h-5 mr-1" fill="currentColor"/> 
                           COMBO x{tfStreak > 2 ? '2' : '1.5'}!
                       </div>
                   )}
               </div>
           )}

           {/* GAME 3: FILL BLANK */}
           {gameType === 'fillBlank' && (
               <div className="w-full max-w-3xl flex flex-col h-full justify-center">
                   <div className="bg-gray-800 p-8 rounded-3xl border border-gray-700 mb-8 min-h-[200px] flex items-center justify-center text-center">
                       <p className="text-2xl md:text-3xl leading-relaxed text-gray-200">
                           {((data as FillBlankQuestion[])[fbIndex].sentence).split('___').map((part, i, arr) => (
                               <React.Fragment key={i}>
                                   {part}
                                   {i < arr.length - 1 && (
                                       <span className="inline-block w-32 border-b-4 border-indigo-500 mx-2 text-indigo-400 font-bold animate-pulse">
                                           ???
                                       </span>
                                   )}
                               </React.Fragment>
                           ))}
                       </p>
                   </div>

                   <div className="flex flex-wrap justify-center gap-4">
                       {[
                           (data as FillBlankQuestion[])[fbIndex].missingWord,
                           ...(data as FillBlankQuestion[])[fbIndex].distractors
                       ].sort(() => Math.random() - 0.5).map((word, idx) => (
                           <button 
                               key={idx}
                               onClick={() => handleWordClick(word)}
                               className="px-6 py-3 bg-gray-700 hover:bg-indigo-600 text-white rounded-xl font-bold text-lg shadow-md transition-colors border-b-4 border-gray-900 active:border-b-0 active:translate-y-1"
                           >
                               {word}
                           </button>
                       ))}
                   </div>
               </div>
           )}
           
       </div>
    </div>
  );
};

export default GameModal;