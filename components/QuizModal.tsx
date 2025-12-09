import React, { useState, useEffect } from 'react';
import { Question } from '../types';
import Button from './Button';
import { X, CheckCircle, AlertCircle, Trophy, ArrowRight, Clock, RefreshCw, Lightbulb, BrainCircuit, Info } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";

interface QuizModalProps {
  courseId: string;
  title: string;
  questions: Question[];
  onClose: () => void;
  onComplete?: (success: boolean) => void; // Legacy compatibility
  onExtendedComplete?: (success: boolean, score: number, total: number, timeElapsed: number) => void; // New gamified handler
}

const QuizModal: React.FC<QuizModalProps> = ({ title, questions, onClose, onComplete, onExtendedComplete }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  
  // Timer State
  const initialTime = 30 * questions.length; // Dynamic time based on question count (30s per Q)
  const [timeLeft, setTimeLeft] = useState(30); // Per question timer
  const [totalTimeElapsed, setTotalTimeElapsed] = useState(0); // Total time tracker
  
  const [incorrectQuestions, setIncorrectQuestions] = useState<{question: string, correctAnswer: string, userAnswer: string}[]>([]);
  const [aiRecommendations, setAiRecommendations] = useState<string[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const currentQuestion = questions[currentIndex];
  const progressPercentage = ((currentIndex) / questions.length) * 100;

  // Global Timer for stats
  useEffect(() => {
    if (showResult) return;
    const interval = setInterval(() => {
        setTotalTimeElapsed(prev => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [showResult]);

  // Per Question Timer Logic
  useEffect(() => {
    if (showResult || isAnswered) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleTimeUp();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [currentIndex, isAnswered, showResult]);

  const handleTimeUp = () => {
    setIsAnswered(true);
    setSelectedOption(null); // No option selected
    // Add to incorrect list
    setIncorrectQuestions(prev => [...prev, {
      question: currentQuestion.question,
      correctAnswer: currentQuestion.correctAnswer,
      userAnswer: "Temps écoulé"
    }]);
  };

  const handleOptionSelect = (option: string) => {
    if (isAnswered) return;
    setSelectedOption(option);
    setIsAnswered(true);

    if (option === currentQuestion.correctAnswer) {
      setScore(prev => prev + 1);
    } else {
       setIncorrectQuestions(prev => [...prev, {
        question: currentQuestion.question,
        correctAnswer: currentQuestion.correctAnswer,
        userAnswer: option
      }]);
    }
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setSelectedOption(null);
      setIsAnswered(false);
      setTimeLeft(30); // Reset timer for next question
    } else {
      finishQuiz();
    }
  };

  const finishQuiz = async () => {
    setShowResult(true);
    // Score update happens in render, but final value is `score` (if last answer was wrong) or `score + 1` (if right).
    // Wait, state `score` is updated in handleOptionSelect. So `score` here is correct.
    // NOTE: React state update is async. But here we call finishQuiz via Next button, so score is stable.
    
    // Determine success
    const passThreshold = Math.ceil(questions.length * 0.66);
    const isSuccess = score >= passThreshold;
    
    // Call legacy handler
    if (onComplete) {
       onComplete(isSuccess);
    }

    // Call gamified handler
    if (onExtendedComplete) {
        onExtendedComplete(isSuccess, score, questions.length, totalTimeElapsed);
    }
  };

  // Effect to trigger AI analysis and callback when result is shown
  useEffect(() => {
    if (showResult) {
      const passThreshold = Math.ceil(questions.length * 0.66);
      const isSuccess = score >= passThreshold;
      
      if (!isSuccess && incorrectQuestions.length > 0) {
        analyzeErrors();
      }
    }
  }, [showResult]);

  const analyzeErrors = async () => {
    setIsAnalyzing(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `Un étudiant a raté les questions suivantes dans un quiz sur "${title}" : 
      ${JSON.stringify(incorrectQuestions)}. 
      
      Identifie les concepts clés non maîtrisés. 
      Génère 3 recommandations d'apprentissage concrètes, motivantes et brèves (max 15 mots chacune).
      Format JSON attendu : { "recommendations": ["conseil 1", "conseil 2", "conseil 3"] }`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: { responseMimeType: 'application/json' }
      });

      const text = response.text;
      if (text) {
        const json = JSON.parse(text);
        if (json.recommendations) {
          setAiRecommendations(json.recommendations);
        }
      }
    } catch (e) {
      console.error("AI Analysis failed", e);
      setAiRecommendations(["Revoyez le chapitre complet.", "Concentrez-vous sur les définitions clés.", "Refaites les exercices pratiques."]);
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (showResult) {
    const percentage = Math.round((score / questions.length) * 100);
    const isSuccess = percentage >= 66;

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm transition-all duration-300">
        <div className="bg-gray-900 rounded-3xl shadow-2xl max-w-lg w-full p-8 text-center relative overflow-hidden animate-scale-in border border-gray-700">
          {/* Background decoration */}
          <div className={`absolute top-0 left-0 w-full h-2 ${isSuccess ? 'bg-green-500' : 'bg-amber-500'}`}></div>

          <div className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg ${isSuccess ? 'bg-green-900/30 text-green-400 ring-2 ring-green-500/50' : 'bg-amber-900/30 text-amber-400 ring-2 ring-amber-500/50'}`}>
            {isSuccess ? <Trophy className="w-12 h-12" /> : <RefreshCw className="w-12 h-12" />}
          </div>

          <h2 className="text-3xl font-bold text-white mb-2">
            {isSuccess ? 'Félicitations !' : 'Continuez vos efforts !'}
          </h2>
          <p className="text-gray-300 mb-6">
            {isSuccess 
              ? `Vous maîtrisez les concepts de ${title}.` 
              : `Vous y êtes presque pour ${title}. Voici de quoi vous aider.`}
          </p>
          
          <div className="flex justify-center items-end gap-2 mb-8 bg-gray-800/50 p-4 rounded-xl border border-gray-700">
             <div>
                <span className={`text-4xl font-bold ${isSuccess ? 'text-green-400' : 'text-amber-400'}`}>{score}</span>
                <span className="text-gray-500 text-sm"> / {questions.length} pts</span>
             </div>
             <div className="h-10 w-px bg-gray-700 mx-4"></div>
             <div>
                <span className={`text-4xl font-bold ${isSuccess ? 'text-green-400' : 'text-amber-400'}`}>{percentage}%</span>
                <span className="text-gray-500 text-sm"> réussite</span>
             </div>
          </div>

          {/* AI Recommendations Section */}
          {!isSuccess && (
            <div className="bg-gray-800 rounded-xl p-5 mb-8 text-left border border-gray-700 shadow-inner">
              <h4 className="font-semibold text-indigo-300 mb-3 flex items-center gap-2">
                <BrainCircuit className="w-5 h-5" /> Analyse de l'IA
              </h4>
              {isAnalyzing ? (
                <div className="flex items-center gap-2 text-indigo-300 text-sm">
                  <div className="animate-spin h-4 w-4 border-2 border-indigo-400 border-t-transparent rounded-full"></div>
                  Analyse de vos erreurs en cours...
                </div>
              ) : (
                <ul className="space-y-2">
                  {aiRecommendations.length > 0 ? aiRecommendations.map((rec, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-gray-300">
                      <Lightbulb className="w-4 h-4 mt-0.5 flex-shrink-0 text-amber-400" />
                      <span>{rec}</span>
                    </li>
                  )) : (
                    <li className="text-sm text-gray-400">Aucune erreur majeure détectée ou analyse impossible.</li>
                  )}
                </ul>
              )}
            </div>
          )}
          
          <div className="flex gap-3">
             <Button onClick={onClose} variant="secondary" className="flex-1 bg-gray-700 text-white border-gray-600 hover:bg-gray-600 hover:text-white">
               Fermer
             </Button>
             {!isSuccess && (
               <Button onClick={() => {
                 // Reset logic
                 setCurrentIndex(0);
                 setScore(0);
                 setShowResult(false);
                 setIsAnswered(false);
                 setTimeLeft(30);
                 setTotalTimeElapsed(0);
                 setIncorrectQuestions([]);
                 setAiRecommendations([]);
               }} className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white border-none shadow-lg shadow-indigo-900/20">
                 Réessayer
               </Button>
             )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="bg-gray-900 rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh] border border-gray-700">
        {/* Header */}
        <div className="bg-gray-900 px-6 py-4 border-b border-gray-800 flex justify-between items-center sticky top-0 z-10">
          <div>
            <h2 className="text-lg font-bold text-white">{title}</h2>
            <div className="flex items-center gap-2 mt-1">
               <span className="text-xs font-medium text-gray-300 bg-gray-800 px-2 py-0.5 rounded-full border border-gray-700">
                 {currentIndex + 1} / {questions.length}
               </span>
               <span className={`text-xs font-medium px-2 py-0.5 rounded-full flex items-center gap-1 border ${
                 timeLeft < 10 ? 'text-red-400 bg-red-900/20 border-red-900/30 animate-pulse' : 'text-indigo-300 bg-indigo-900/20 border-indigo-900/30'
               }`}>
                 <Clock className="w-3 h-3" /> {timeLeft}s
               </span>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white p-2 rounded-full hover:bg-gray-800 transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Linear Progress Bar */}
        <div className="w-full bg-gray-800 h-1">
          <div className="bg-indigo-500 h-1 transition-all duration-300 ease-linear shadow-[0_0_10px_rgba(99,102,241,0.5)]" style={{ width: `${progressPercentage}%` }}></div>
        </div>

        {/* Body */}
        <div className="p-6 md:p-10 overflow-y-auto flex-1 flex flex-col justify-center bg-gray-900">
          <div className="flex justify-between items-center mb-4">
             <span className={`inline-block text-xs font-bold tracking-wider uppercase ${
                currentQuestion.difficulty === 'easy' ? 'text-green-400' : 
                currentQuestion.difficulty === 'medium' ? 'text-yellow-400' : 'text-red-400'
             }`}>
                {currentQuestion.difficulty === 'easy' ? 'Facile' : currentQuestion.difficulty === 'medium' ? 'Moyenne' : 'Difficile'}
             </span>
             {currentQuestion.concept && (
                 <span className="text-xs text-gray-500 font-mono border border-gray-800 px-2 py-1 rounded-full">
                     {currentQuestion.concept}
                 </span>
             )}
          </div>
          
          <h3 className="text-2xl font-medium text-white mb-8 leading-snug">
            {currentQuestion.question}
          </h3>

          <div className="grid grid-cols-1 gap-3">
            {currentQuestion.options.map((option, idx) => {
              let buttonStyle = "border-gray-700 bg-gray-800 text-gray-200 hover:bg-indigo-900/40 hover:border-indigo-500 hover:text-white";
              let icon = null;

              if (isAnswered) {
                if (option === currentQuestion.correctAnswer) {
                  buttonStyle = "bg-green-900/40 border-green-500 text-green-100 ring-1 ring-green-500 shadow-[0_0_15px_rgba(34,197,94,0.2)]";
                  icon = <CheckCircle className="w-5 h-5 text-green-400" />;
                } else if (option === selectedOption) {
                   buttonStyle = "bg-red-900/40 border-red-500 text-red-100 ring-1 ring-red-500 shadow-[0_0_15px_rgba(239,68,68,0.2)]";
                   icon = <AlertCircle className="w-5 h-5 text-red-400" />;
                } else {
                  buttonStyle = "opacity-40 border-gray-800 bg-gray-800 text-gray-500 cursor-not-allowed";
                }
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleOptionSelect(option)}
                  disabled={isAnswered}
                  className={`w-full text-left p-4 rounded-xl border-2 transition-all duration-200 flex justify-between items-center group ${buttonStyle} ${!isAnswered ? 'shadow-lg hover:shadow-xl hover:-translate-y-0.5' : ''}`}
                >
                  <span className="font-medium text-lg">{option}</span>
                  {icon}
                </button>
              );
            })}
          </div>

          {/* Explanation Section */}
          {isAnswered && currentQuestion.explanation && (
             <div className="mt-6 p-4 bg-gray-800 rounded-lg border border-gray-700 animate-fade-in">
                <div className="flex gap-2 items-start text-indigo-300 mb-1">
                   <Info className="w-5 h-5 flex-shrink-0 mt-0.5" />
                   <span className="font-bold text-sm uppercase tracking-wide">Explication</span>
                </div>
                <p className="text-gray-300 text-sm ml-7 leading-relaxed">
                   {currentQuestion.explanation}
                </p>
             </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-800 bg-gray-900 flex justify-between items-center">
           <div className="text-sm text-gray-400 italic">
              {isAnswered ? (selectedOption === currentQuestion.correctAnswer ? <span className="text-green-400 font-bold">Bonne réponse !</span> : <span className="text-red-400 font-bold">Oups, raté !</span>) : "Sélectionnez une réponse"}
           </div>
           
           {isAnswered && (
             <Button 
              onClick={handleNext} 
              className="flex items-center gap-2 px-8 animate-bounce-short bg-indigo-600 hover:bg-indigo-500 text-white border-none shadow-lg shadow-indigo-500/30"
            >
              {currentIndex === questions.length - 1 ? 'Voir Résultat' : 'Suivant'}
              <ArrowRight className="w-4 h-4" />
            </Button>
           )}
        </div>
      </div>
    </div>
  );
};

export default QuizModal;