import React, { useState, useEffect, useRef } from 'react';
import { Course, ExamConfig, ExamData, ExamResult } from '../../types';
import { X, Clock, AlertTriangle, FileText, CheckCircle, Shield, Award, Eye, EyeOff, Save, PenTool, BrainCircuit, Play } from 'lucide-react';
import Button from '../Button';
import { GoogleGenAI } from "@google/genai";

interface ExamSimulatorModalProps {
  courses: Course[];
  onClose: () => void;
}

const ExamSimulatorModal: React.FC<ExamSimulatorModalProps> = ({ courses, onClose }) => {
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [view, setView] = useState<'config' | 'generating' | 'intro' | 'active' | 'grading' | 'results'>('config');
  
  // Configuration State
  const [config, setConfig] = useState<ExamConfig>({
    durationMinutes: 60,
    questionCount: 10,
    difficulty: 'standard',
    includeOpenQuestions: true
  });

  // Exam Data State
  const [examData, setExamData] = useState<ExamData | null>(null);
  const [userAnswers, setUserAnswers] = useState<Record<number, string>>({});
  const [markedForReview, setMarkedForReview] = useState<number[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  
  // Session State
  const [timeLeft, setTimeLeft] = useState(0);
  const [warnings, setWarnings] = useState(0);
  const [result, setResult] = useState<ExamResult | null>(null);

  // --- GENERATION ---
  const generateExam = async () => {
    if (!selectedCourse) return;
    setView('generating');

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `Génère un EXAMEN FINAL pour le cours : "${selectedCourse.title}".
      Description: ${selectedCourse.description}.

      CONTRAINTES :
      - Durée : ${config.durationMinutes} minutes
      - ${config.questionCount} questions couvrant le sujet.
      - Difficulté : ${config.difficulty === 'standard' ? '30% facile, 50% moyen, 20% difficile' : config.difficulty === 'hard' ? '10% facile, 40% moyen, 50% difficile' : '100% difficile'}.
      - Mix types : ${config.includeOpenQuestions ? '50% QCM, 30% Ouvert, 20% Problème' : '100% QCM'}.

      Génère un JSON STRICT avec cette structure :
      {
        "metadata": {
          "title": "Nom officiel de l'examen",
          "duration": ${config.durationMinutes},
          "totalPoints": 100
        },
        "instructions": "Consignes strictes pour l'étudiant.",
        "formulaSheet": ["formule utile 1", "constante 2"],
        "questions": [
          {
            "id": 1,
            "type": "mcq" ou "open" ou "problem",
            "difficulty": "easy" ou "medium" ou "hard",
            "question": "Énoncé de la question",
            "options": ["A", "B", "C", "D"] (seulement si mcq),
            "answer": "La bonne réponse ou la logique attendue",
            "rubric": "Critères de notation (pour l'IA correctrice)",
            "points": 10,
            "explanation": "Explication pédagogique pour la correction"
          }
        ]
      }`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: { responseMimeType: 'application/json' }
      });

      const data = JSON.parse(response.text || '{}');
      setExamData(data);
      setTimeLeft(data.metadata.duration * 60);
      setView('intro');

    } catch (e) {
      console.error(e);
      alert("Erreur lors de la création de l'examen. Veuillez réessayer.");
      setView('config');
    }
  };

  // --- EXAM LOGIC ---

  // Timer & Focus Check
  useEffect(() => {
    if (view !== 'active') return;

    // Timer
    const timerInterval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          submitExam(); // Auto submit
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    // Focus Check (Anti-cheat simple)
    const handleVisibilityChange = () => {
      if (document.hidden) {
        setWarnings(prev => prev + 1);
        // Optional: Auto-fail if too many warnings
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(timerInterval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [view]);

  const submitExam = async () => {
    setView('grading');
    if (!examData) return;

    // IA Grading Logic
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      // Prepare data for grading
      const submissionData = examData.questions.map(q => ({
        id: q.id,
        question: q.question,
        type: q.type,
        correctAnswer: q.answer,
        rubric: q.rubric,
        studentAnswer: userAnswers[q.id] || "(Pas de réponse)",
        points: q.points
      }));

      const gradingPrompt = `Tu es un CORRECTEUR D'EXAMEN IMPARTIAL.
      Corrige cette copie d'étudiant.
      
      Données de l'examen : ${JSON.stringify(submissionData)}

      Pour chaque question :
      - Si QCM (mcq) : Compare strictement (A, B, C...).
      - Si Ouvert/Problème : Utilise le champ "rubric" et "correctAnswer" pour évaluer la réponse de l'étudiant. Sois juste mais rigoureux.
      
      Retourne ce JSON :
      {
        "aiAnalysis": "Commentaire général sur la performance (forces/faiblesses).",
        "questionResults": [
          {
            "questionId": 1,
            "isCorrect": boolean (true si > 50% des points),
            "scoreObtained": number (points gagnés),
            "feedback": "Explication courte de la note"
          }
        ]
      }`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: gradingPrompt,
        config: { responseMimeType: 'application/json' }
      });

      const gradingResult = JSON.parse(response.text || '{}');
      
      // Calculate totals
      const totalScore = gradingResult.questionResults.reduce((acc: number, curr: any) => acc + curr.scoreObtained, 0);
      const percentage = Math.round((totalScore / examData.metadata.totalPoints) * 100);

      setResult({
        score: totalScore,
        maxScore: examData.metadata.totalPoints,
        percentage,
        timeTaken: (examData.metadata.duration * 60) - timeLeft,
        warningsCount: warnings,
        passed: percentage >= 70,
        questionResults: gradingResult.questionResults,
        aiAnalysis: gradingResult.aiAnalysis
      });

      setView('results');

    } catch (e) {
      console.error(e);
      alert("Erreur lors de la correction. Validation manuelle requise.");
    }
  };

  // --- RENDERERS ---

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // 1. CONFIG VIEW
  if (view === 'config') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fade-in">
        <div className="bg-white w-full max-w-2xl rounded-3xl p-8 shadow-2xl relative overflow-hidden">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold flex items-center gap-2 text-gray-900">
              <Shield className="text-indigo-600" /> Simulateur d'Examen
            </h2>
            <button onClick={onClose}><X className="text-gray-500 hover:text-gray-800" /></button>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-black text-gray-900 mb-2 uppercase tracking-wide">Sélectionnez le cours</label>
              <select 
                className="w-full p-3 bg-white border-2 border-gray-300 rounded-xl text-gray-900 font-medium focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all outline-none appearance-none"
                onChange={(e) => setSelectedCourse(courses.find(c => c.id === e.target.value) || null)}
                defaultValue=""
              >
                <option value="" disabled>-- Choisir un cours --</option>
                {courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-black text-gray-900 mb-2 uppercase tracking-wide">Durée (minutes)</label>
                <input 
                  type="number" 
                  value={config.durationMinutes}
                  onChange={(e) => setConfig({...config, durationMinutes: parseInt(e.target.value)})}
                  className="w-full p-3 bg-white border-2 border-gray-300 rounded-xl text-gray-900 font-medium focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all outline-none"
                  min="10" max="240"
                />
              </div>
              <div>
                 <label className="block text-sm font-black text-gray-900 mb-2 uppercase tracking-wide">Questions</label>
                 <input 
                  type="number" 
                  value={config.questionCount}
                  onChange={(e) => setConfig({...config, questionCount: parseInt(e.target.value)})}
                  className="w-full p-3 bg-white border-2 border-gray-300 rounded-xl text-gray-900 font-medium focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 transition-all outline-none"
                  min="5" max="50"
                />
              </div>
            </div>

            <div>
               <label className="block text-sm font-black text-gray-900 mb-2 uppercase tracking-wide">Difficulté</label>
               <div className="flex gap-2">
                 {['standard', 'hard', 'nightmare'].map(diff => (
                   <button 
                    key={diff}
                    onClick={() => setConfig({...config, difficulty: diff as any})}
                    className={`flex-1 p-3 rounded-xl border-2 capitalize font-bold transition-all ${
                        config.difficulty === diff 
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-lg' 
                        : 'border-gray-300 bg-white text-gray-600 hover:border-gray-400 hover:bg-gray-50'
                    }`}
                   >
                     {diff}
                   </button>
                 ))}
               </div>
            </div>

            <div className="flex items-center gap-3 p-4 bg-white border-2 border-gray-200 rounded-xl hover:border-gray-300 transition-colors cursor-pointer" onClick={() => setConfig({...config, includeOpenQuestions: !config.includeOpenQuestions})}>
               <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${config.includeOpenQuestions ? 'bg-indigo-600 border-indigo-600' : 'border-gray-400 bg-white'}`}>
                   {config.includeOpenQuestions && <CheckCircle className="w-4 h-4 text-white" />}
               </div>
               <label className="text-sm font-bold text-gray-900 cursor-pointer">Inclure questions ouvertes & problèmes (Correction IA)</label>
            </div>

            <Button onClick={generateExam} disabled={!selectedCourse} className="w-full py-4 text-lg shadow-xl shadow-indigo-200 bg-gradient-to-r from-indigo-600 to-indigo-800 hover:from-indigo-700 hover:to-indigo-900 text-white font-black border-none">
               Générer l'Examen
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // 2. GENERATING VIEW
  if (view === 'generating') {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gray-900 text-white">
        <BrainCircuit className="w-20 h-20 text-indigo-500 animate-pulse mb-6" />
        <h2 className="text-3xl font-bold mb-2">Préparation de la salle d'examen...</h2>
        <p className="text-gray-400">L'IA rédige les sujets et sécurise l'environnement.</p>
      </div>
    );
  }

  // 3. INTRO VIEW
  if (view === 'intro' && examData) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fade-in">
        <div className="bg-white w-full max-w-3xl rounded-3xl p-10 shadow-2xl text-center">
           <Shield className="w-16 h-16 text-indigo-600 mx-auto mb-6" />
           <h1 className="text-3xl font-black text-gray-900 mb-2">{examData.metadata.title}</h1>
           <p className="text-xl text-gray-500 mb-8">{examData.metadata.duration} minutes • {examData.metadata.totalPoints} points</p>
           
           <div className="bg-red-50 border border-red-100 rounded-xl p-6 text-left mb-8">
              <h3 className="text-red-800 font-bold flex items-center gap-2 mb-2"><AlertTriangle className="w-5 h-5"/> Règles Strictes</h3>
              <ul className="list-disc pl-5 space-y-2 text-red-700 text-sm">
                 <li>Le chronomètre démarre dès que vous cliquez sur "Commencer".</li>
                 <li>Ne quittez pas cet onglet. Chaque sortie est enregistrée comme une alerte.</li>
                 <li>Aucune aide extérieure ou IA n'est autorisée.</li>
                 <li>La soumission est automatique à la fin du temps imparti.</li>
              </ul>
           </div>

           <Button onClick={() => setView('active')} className="w-full py-4 text-xl font-bold bg-indigo-600 hover:bg-indigo-700">
              Commencer l'épreuve
           </Button>
        </div>
      </div>
    );
  }

  // 4. ACTIVE EXAM VIEW
  if (view === 'active' && examData) {
    const currentQ = examData.questions[currentQuestionIndex];
    
    return (
      <div className="fixed inset-0 z-50 bg-gray-50 flex flex-col h-screen w-screen overflow-hidden">
        {/* Top Bar */}
        <div className="bg-white border-b border-gray-200 h-16 flex items-center justify-between px-6 shrink-0 shadow-sm">
           <div className="font-bold text-gray-700 truncate max-w-md">{examData.metadata.title}</div>
           
           <div className={`flex items-center gap-2 font-mono text-xl font-bold px-4 py-1 rounded-lg ${timeLeft < 300 ? 'bg-red-100 text-red-600 animate-pulse' : 'bg-gray-100 text-gray-800'}`}>
              <Clock className="w-5 h-5" /> {formatTime(timeLeft)}
           </div>

           <div className="flex items-center gap-4">
              {warnings > 0 && (
                <div className="flex items-center gap-1 text-red-500 text-sm font-bold">
                   <AlertTriangle className="w-4 h-4" /> {warnings} Alerte(s)
                </div>
              )}
              <Button onClick={() => { if(window.confirm("Soumettre l'examen ?")) submitExam() }} size="sm" className="bg-green-600 hover:bg-green-700 border-none">
                 Soumettre
              </Button>
           </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
           {/* Sidebar Navigation */}
           <div className="w-64 bg-white border-r border-gray-200 flex flex-col p-4 overflow-y-auto hidden md:flex">
              <h3 className="text-xs font-bold text-gray-400 uppercase mb-4">Questions</h3>
              <div className="grid grid-cols-4 gap-2">
                 {examData.questions.map((q, i) => {
                   const isAnswered = !!userAnswers[q.id];
                   const isFlagged = markedForReview.includes(q.id);
                   return (
                     <button
                       key={q.id}
                       onClick={() => setCurrentQuestionIndex(i)}
                       className={`h-10 rounded-lg font-bold text-sm relative transition-all ${
                         currentQuestionIndex === i ? 'bg-indigo-600 text-white shadow-md scale-105' :
                         isAnswered ? 'bg-gray-100 text-indigo-600' : 'bg-gray-50 text-gray-400 border border-gray-200'
                       }`}
                     >
                       {i + 1}
                       {isFlagged && <div className="absolute -top-1 -right-1 w-3 h-3 bg-yellow-400 rounded-full border border-white"></div>}
                     </button>
                   )
                 })}
              </div>
              
              <div className="mt-8">
                 <h3 className="text-xs font-bold text-gray-400 uppercase mb-4 flex items-center gap-2"><FileText className="w-4 h-4"/> Formulaires</h3>
                 <ul className="space-y-2">
                    {examData.formulaSheet.map((f, i) => (
                       <li key={i} className="text-xs bg-gray-100 p-2 rounded border border-gray-200 text-gray-600 font-mono">{f}</li>
                    ))}
                 </ul>
              </div>
           </div>

           {/* Question Area */}
           <div className="flex-1 overflow-y-auto p-6 md:p-12 bg-gray-50">
              <div className="max-w-3xl mx-auto">
                 <div className="flex justify-between items-start mb-6">
                    <span className="bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-sm font-bold">Question {currentQuestionIndex + 1}</span>
                    <div className="flex items-center gap-2">
                        <span className="text-gray-400 text-sm font-bold">{currentQ.points} pts</span>
                        <button 
                           onClick={() => {
                             if (markedForReview.includes(currentQ.id)) setMarkedForReview(prev => prev.filter(id => id !== currentQ.id));
                             else setMarkedForReview(prev => [...prev, currentQ.id]);
                           }}
                           className={`p-2 rounded-full transition-colors ${markedForReview.includes(currentQ.id) ? 'bg-yellow-100 text-yellow-600' : 'text-gray-300 hover:bg-gray-200'}`}
                           title="Marquer pour révision"
                        >
                           <Eye className="w-5 h-5" />
                        </button>
                    </div>
                 </div>

                 <h2 className="text-2xl font-medium text-gray-900 mb-8 leading-relaxed">
                    {currentQ.question}
                 </h2>

                 {currentQ.type === 'mcq' && currentQ.options ? (
                    <div className="space-y-4">
                       {currentQ.options.map((opt, idx) => (
                          <button
                             key={idx}
                             onClick={() => setUserAnswers({...userAnswers, [currentQ.id]: opt})}
                             className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                                userAnswers[currentQ.id] === opt 
                                ? 'border-indigo-600 bg-indigo-50 text-indigo-900 shadow-md' 
                                : 'border-gray-200 bg-white hover:border-indigo-300 text-gray-700'
                             }`}
                          >
                             <span className="font-bold mr-2">{String.fromCharCode(65+idx)}.</span> {opt}
                          </button>
                       ))}
                    </div>
                 ) : (
                    <div className="space-y-2">
                        <label className="text-sm font-bold text-gray-500 uppercase flex items-center gap-2"><PenTool className="w-4 h-4"/> Votre réponse</label>
                        <textarea 
                           value={userAnswers[currentQ.id] || ''}
                           onChange={(e) => setUserAnswers({...userAnswers, [currentQ.id]: e.target.value})}
                           className="w-full h-64 p-4 rounded-xl border border-gray-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none text-gray-800 leading-relaxed resize-none shadow-inner bg-white"
                           placeholder="Écrivez votre raisonnement ici..."
                        />
                        <p className="text-xs text-gray-400 text-right">Sauvegarde automatique active</p>
                    </div>
                 )}

                 <div className="mt-12 flex justify-between">
                     <Button 
                        disabled={currentQuestionIndex === 0} 
                        onClick={() => setCurrentQuestionIndex(prev => prev - 1)}
                        variant="secondary"
                     >
                        Précédent
                     </Button>
                     {currentQuestionIndex < examData.questions.length - 1 ? (
                        <Button onClick={() => setCurrentQuestionIndex(prev => prev + 1)}>Suivant</Button>
                     ) : (
                        <Button onClick={submitExam} className="bg-green-600 hover:bg-green-700 border-none shadow-lg shadow-green-200">Terminer l'examen</Button>
                     )}
                 </div>
              </div>
           </div>
        </div>
      </div>
    );
  }

  // 5. GRADING VIEW
  if (view === 'grading') {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gray-900 text-white">
        <div className="w-24 h-24 rounded-full border-4 border-indigo-500 border-t-transparent animate-spin mb-8"></div>
        <h2 className="text-3xl font-bold mb-2">Correction en cours...</h2>
        <p className="text-gray-400">L'IA analyse vos réponses et applique le barème.</p>
      </div>
    );
  }

  // 6. RESULTS VIEW
  if (view === 'results' && result && examData) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-100 overflow-y-auto">
         <div className="bg-white w-full max-w-4xl min-h-[90vh] rounded-3xl shadow-2xl flex flex-col relative overflow-hidden my-8">
             <button onClick={onClose} className="absolute top-6 right-6 p-2 bg-gray-100 rounded-full hover:bg-gray-200 z-10"><X/></button>
             
             {/* Header Result */}
             <div className={`p-10 text-center ${result.passed ? 'bg-gradient-to-b from-green-50 to-white' : 'bg-gradient-to-b from-red-50 to-white'}`}>
                 <div className={`w-32 h-32 mx-auto rounded-full flex items-center justify-center mb-6 shadow-xl ${result.passed ? 'bg-green-500 text-white' : 'bg-red-500 text-white'}`}>
                     {result.passed ? <Award className="w-16 h-16" /> : <AlertTriangle className="w-16 h-16" />}
                 </div>
                 <h1 className="text-4xl font-black text-gray-900 mb-2">{result.passed ? 'Certifié !' : 'Non validé'}</h1>
                 <p className="text-xl text-gray-500 mb-6">Score Final : <span className={`font-bold ${result.passed ? 'text-green-600' : 'text-red-600'}`}>{result.percentage}%</span></p>
                 
                 <div className="flex justify-center gap-8 text-sm text-gray-500 border-t border-gray-100 pt-6 max-w-lg mx-auto">
                     <div>
                        <div className="font-bold text-gray-900 text-lg">{formatTime(result.timeTaken)}</div>
                        <div>Temps</div>
                     </div>
                     <div>
                        <div className="font-bold text-gray-900 text-lg">{result.score}/{result.maxScore}</div>
                        <div>Points</div>
                     </div>
                     <div>
                        <div className={`font-bold text-lg ${result.warningsCount > 0 ? 'text-red-500' : 'text-green-500'}`}>{result.warningsCount}</div>
                        <div>Alertes Focus</div>
                     </div>
                 </div>
             </div>

             {/* Content */}
             <div className="p-10 bg-white flex-1">
                 
                 {/* AI Analysis */}
                 <div className="bg-indigo-50 rounded-2xl p-6 border border-indigo-100 mb-10">
                     <h3 className="font-bold text-indigo-800 flex items-center gap-2 mb-3"><BrainCircuit className="w-5 h-5"/> Analyse du Correcteur</h3>
                     <p className="text-indigo-900/80 leading-relaxed">{result.aiAnalysis}</p>
                 </div>

                 {/* Detailed Review */}
                 <h3 className="font-bold text-gray-900 mb-6 text-xl">Détail des réponses</h3>
                 <div className="space-y-6">
                     {examData.questions.map((q, i) => {
                         const qResult = result.questionResults.find(r => r.questionId === q.id);
                         if (!qResult) return null;

                         return (
                             <div key={q.id} className="border border-gray-200 rounded-xl p-6 hover:shadow-md transition-shadow">
                                 <div className="flex justify-between items-start mb-4">
                                     <div className="flex gap-3">
                                         <span className="bg-gray-100 w-8 h-8 rounded-lg flex items-center justify-center font-bold text-gray-500">{i+1}</span>
                                         <h4 className="font-bold text-gray-900 max-w-xl">{q.question}</h4>
                                     </div>
                                     <div className={`px-3 py-1 rounded-full text-sm font-bold ${qResult.isCorrect ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                         {qResult.scoreObtained}/{q.points} pts
                                     </div>
                                 </div>

                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm mb-4">
                                     <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                                         <span className="text-xs font-bold text-gray-400 uppercase block mb-1">Votre réponse</span>
                                         <p className="text-gray-800 font-medium">{qResult.userAnswer}</p>
                                     </div>
                                     <div className="bg-green-50 p-3 rounded-lg border border-green-100">
                                         <span className="text-xs font-bold text-green-600 uppercase block mb-1">Correction / Attendu</span>
                                         <p className="text-green-900 font-medium">{q.answer}</p>
                                     </div>
                                 </div>

                                 <div className="text-sm text-gray-500 italic border-l-2 border-gray-300 pl-3">
                                     Feedback : {qResult.feedback}
                                 </div>
                             </div>
                         )
                     })}
                 </div>
             </div>

             <div className="p-6 border-t border-gray-100 bg-gray-50 text-center">
                 <Button onClick={onClose} size="lg">Retour au Dashboard</Button>
             </div>
         </div>
      </div>
    );
  }

  return null;
};

export default ExamSimulatorModal;