import React, { useState, useEffect, useRef } from 'react';
import { Course, AiMentor, StudentProfile, MentorMessage } from '../../types';
import { X, User, ArrowRight, BrainCircuit, Sparkles, Smile, Frown, Meh, Trophy, Target, MessageCircle, Send, Zap } from 'lucide-react';
import Button from '../Button';
import { GoogleGenAI } from "@google/genai";

interface MentorModalProps {
  courses: Course[];
  onClose: () => void;
}

const QUIZ_QUESTIONS = [
  {
    id: 'style',
    question: "Comment préfères-tu apprendre ?",
    options: [
      { value: "visuel", label: "Je préfère les schémas et vidéos 👁️" },
      { value: "auditif", label: "J'aime écouter et discuter 👂" },
      { value: "kinesthésique", label: "J'ai besoin de pratiquer et toucher 🖐️" },
      { value: "lecture", label: "Je préfère lire et prendre des notes 📝" }
    ]
  },
  {
    id: 'personality',
    question: "Comment te décrirais-tu face au travail ?",
    options: [
      { value: "structuré", label: "J'aime l'organisation et la routine 📅" },
      { value: "spontané", label: "Je travaille par pics d'énergie ⚡" },
      { value: "anxieux", label: "Je stresse facilement avant les examens 😰" },
      { value: "ambitieux", label: "Je veux être le meilleur, peu importe le coût 🏆" }
    ]
  },
  {
    id: 'challenge',
    question: "Quel est ton plus grand obstacle ?",
    options: [
      { value: "procrastination", label: "Je remets toujours à demain" },
      { value: "concentration", label: "Je me laisse distraire facilement" },
      { value: "confiance", label: "J'ai peur d'échouer" },
      { value: "méthode", label: "Je ne sais pas par où commencer" }
    ]
  },
  {
    id: 'motivation',
    question: "Qu'est-ce qui te motive le plus ?",
    options: [
      { value: "notes", label: "Avoir de bonnes notes et diplômes 🎓" },
      { value: "curiosité", label: "Comprendre comment le monde marche 🌍" },
      { value: "compétition", label: "Être meilleur que les autres 🥇" },
      { value: "utilité", label: "Acquérir des compétences utiles 🛠️" }
    ]
  }
];

const MentorModal: React.FC<MentorModalProps> = ({ courses, onClose }) => {
  const [view, setView] = useState<'quiz' | 'generating' | 'dashboard'>('quiz');
  
  // Quiz State
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  
  // Mentor State
  const [mentor, setMentor] = useState<AiMentor | null>(null);
  const [messages, setMessages] = useState<MentorMessage[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [mood, setMood] = useState<'happy' | 'neutral' | 'sad' | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // --- QUIZ LOGIC ---

  const handleAnswer = (value: string) => {
    const questionId = QUIZ_QUESTIONS[currentQuestion].id;
    const newAnswers = { ...answers, [questionId]: value };
    setAnswers(newAnswers);

    if (currentQuestion < QUIZ_QUESTIONS.length - 1) {
      setCurrentQuestion(prev => prev + 1);
    } else {
      generateMentor(newAnswers);
    }
  };

  // --- GENERATION LOGIC ---

  const generateMentor = async (finalAnswers: Record<string, string>) => {
    setView('generating');
    
    // Construct Profile
    const profile: StudentProfile = {
        learningStyle: finalAnswers['style'],
        personality: finalAnswers['personality'],
        challenges: [finalAnswers['challenge']],
        goals: ["Réussite académique", "Maîtrise des sujets"],
        motivations: finalAnswers['motivation']
    };

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const prompt = `Basé sur ce PROFIL ÉTUDIANT :
        ${JSON.stringify(profile)}

        CRÉE un MENTOR IA personnalisé et COMPLÉMENTAIRE aux faiblesses de l'étudiant.
        Ex: Si l'étudiant manque de rigueur -> mentor structuré. Si anxieux -> mentor rassurant.

        Retourne ce JSON strict :
        {
          "name": "Prénom + Titre (ex: Dr. Sophie Lumière)",
          "title": "Son rôle (ex: Stratège Cognitif)",
          "avatar": {
            "description": "Apparence détaillée",
            "style": "adventurer", 
            "seed": "use_a_unique_string_here"
          },
          "personality": {
            "traits": ["trait1", "trait2"],
            "tone": "comment il parle (ex: Bienveillant mais ferme)",
            "teachingPhilosophy": "sa méthode"
          },
          "catchphrase": "Phrase signature motivante",
          "backstory": "Histoire inspirante courte (2 phrases)",
          "specialties": ["domaine 1", "domaine 2"]
        }
        
        Style avatar options: 'adventurer', 'bot', 'lorelei', 'notionists'. Choisis celui qui fit le mieux.`;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: { responseMimeType: 'application/json' }
        });

        const data = JSON.parse(response.text || '{}');
        setMentor(data);
        
        // Initial Message
        setMessages([{
            id: 'init',
            role: 'mentor',
            text: `Bonjour ! Je suis ${data.name}. ${data.catchphrase}. J'ai analysé ton profil et je suis là pour t'aider à surmonter "${profile.challenges[0]}". Comment te sens-tu aujourd'hui ?`,
            timestamp: Date.now(),
            type: 'advice'
        }]);

        setView('dashboard');

    } catch (e) {
        console.error(e);
        alert("Erreur de connexion au QG des Mentors.");
        onClose();
    }
  };

  // --- CHAT LOGIC ---

  const handleSendMessage = async (customText?: string) => {
      const textToSend = customText || input;
      if (!textToSend.trim() || !mentor) return;

      const newMsg: MentorMessage = {
          id: Date.now().toString(),
          role: 'user',
          text: textToSend,
          timestamp: Date.now()
      };

      setMessages(prev => [...prev, newMsg]);
      setInput("");
      setIsTyping(true);

      try {
          const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
          
          // Context building
          const history = messages.slice(-5).map(m => `${m.role === 'user' ? 'Étudiant' : 'Mentor'}: ${m.text}`).join('\n');
          const moodContext = mood ? `Humeur actuelle de l'étudiant: ${mood}. Adapte ton ton.` : '';

          const prompt = `Tu es ${mentor.name}, le mentor personnel de cet étudiant.
          Ton profil: ${JSON.stringify(mentor.personality)}.
          Ta philosophie: ${mentor.personality.teachingPhilosophy}.
          
          Historique:
          ${history}
          ${moodContext}

          Étudiant: "${textToSend}"

          Réponds avec ton style unique. Sois bref (max 3 phrases) et impactant. 
          Si l'étudiant semble découragé, motive-le. S'il est distrait, recadre-le selon ton caractère.`;

          const response = await ai.models.generateContent({
              model: 'gemini-2.5-flash',
              contents: prompt
          });

          const aiMsg: MentorMessage = {
              id: (Date.now() + 1).toString(),
              role: 'mentor',
              text: response.text || "Je suis là.",
              timestamp: Date.now(),
              type: 'advice'
          };
          
          setMessages(prev => [...prev, aiMsg]);

      } catch (e) {
          console.error(e);
      } finally {
          setIsTyping(false);
      }
  };

  useEffect(() => {
    if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  // --- RENDERERS ---

  if (view === 'quiz') {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fade-in">
           <div className="bg-white w-full max-w-2xl rounded-3xl p-8 shadow-2xl relative overflow-hidden">
               <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-indigo-500 to-purple-500"></div>
               <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"><X /></button>

               <div className="text-center mb-8">
                   <div className="inline-block p-3 rounded-full bg-indigo-100 text-indigo-600 mb-4">
                       <BrainCircuit size={32} />
                   </div>
                   <h2 className="text-2xl font-bold text-gray-900">Initialisation du Mentor</h2>
                   <p className="text-gray-500">Réponds à ces questions pour trouver ton guide idéal.</p>
                   
                   <div className="flex justify-center gap-1 mt-4">
                       {QUIZ_QUESTIONS.map((_, i) => (
                           <div key={i} className={`h-1.5 rounded-full transition-all ${i === currentQuestion ? 'w-8 bg-indigo-600' : i < currentQuestion ? 'w-4 bg-indigo-200' : 'w-4 bg-gray-100'}`}></div>
                       ))}
                   </div>
               </div>

               <div className="mb-8 animate-slide-up">
                   <h3 className="text-xl font-bold text-gray-800 mb-6 text-center">{QUIZ_QUESTIONS[currentQuestion].question}</h3>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                       {QUIZ_QUESTIONS[currentQuestion].options.map((opt, idx) => (
                           <button 
                             key={idx}
                             onClick={() => handleAnswer(opt.value)}
                             className="p-4 border-2 border-gray-100 rounded-xl hover:border-indigo-500 hover:bg-indigo-50 text-left transition-all group"
                           >
                               <span className="font-bold text-gray-700 group-hover:text-indigo-700 block mb-1">{opt.label.split(' ')[0]}</span>
                               <span className="text-sm text-gray-500">{opt.label}</span>
                           </button>
                       ))}
                   </div>
               </div>
           </div>
        </div>
      );
  }

  if (view === 'generating') {
      return (
          <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gray-900 text-white">
              <Sparkles className="w-16 h-16 text-indigo-400 animate-spin mb-6" />
              <h2 className="text-3xl font-bold mb-2">Analyse de ton profil...</h2>
              <p className="text-gray-400">L'IA recherche le mentor parfait pour toi.</p>
          </div>
      );
  }

  if (view === 'dashboard' && mentor) {
      const avatarUrl = `https://api.dicebear.com/9.x/${mentor.avatar.style}/svg?seed=${mentor.avatar.seed}&backgroundColor=b6e3f4,c0aede,d1d4f9`;

      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fade-in">
           <div className="bg-gray-100 w-full max-w-6xl h-[90vh] rounded-3xl overflow-hidden flex shadow-2xl relative">
               
               {/* LEFT: MENTOR PROFILE */}
               <div className="w-80 bg-white border-r border-gray-200 flex flex-col p-6 overflow-y-auto hidden md:flex">
                   <div className="text-center mb-6">
                       <div className="w-32 h-32 mx-auto rounded-full border-4 border-indigo-100 overflow-hidden mb-4 shadow-lg bg-indigo-50">
                           <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                       </div>
                       <h2 className="text-xl font-bold text-gray-900">{mentor.name}</h2>
                       <p className="text-xs font-bold text-indigo-600 uppercase tracking-widest">{mentor.title}</p>
                   </div>

                   <div className="bg-gray-50 rounded-xl p-4 mb-6 border border-gray-100 relative">
                       <p className="text-sm text-gray-600 italic text-center">"{mentor.catchphrase}"</p>
                   </div>

                   <div className="space-y-6">
                       <div>
                           <h4 className="text-xs font-bold text-gray-400 uppercase mb-2">Histoire</h4>
                           <p className="text-sm text-gray-600 leading-relaxed">{mentor.backstory}</p>
                       </div>
                       <div>
                           <h4 className="text-xs font-bold text-gray-400 uppercase mb-2">Spécialités</h4>
                           <div className="flex flex-wrap gap-2">
                               {mentor.specialties.map((s, i) => (
                                   <span key={i} className="px-2 py-1 bg-indigo-50 text-indigo-700 rounded text-xs font-bold border border-indigo-100">{s}</span>
                               ))}
                           </div>
                       </div>
                       <div>
                           <h4 className="text-xs font-bold text-gray-400 uppercase mb-2">Méthode</h4>
                           <p className="text-xs text-gray-500 bg-yellow-50 p-2 rounded border border-yellow-100 text-yellow-800">
                               {mentor.personality.teachingPhilosophy}
                           </p>
                       </div>
                   </div>

                   <div className="mt-auto pt-6">
                       <Button variant="ghost" onClick={onClose} className="w-full text-gray-400">Fermer</Button>
                   </div>
               </div>

               {/* CENTER: CHAT */}
               <div className="flex-1 flex flex-col bg-gray-50 relative">
                   {/* Mobile Header */}
                   <div className="md:hidden h-16 bg-white border-b flex items-center justify-between px-4">
                        <div className="flex items-center gap-2">
                            <img src={avatarUrl} className="w-8 h-8 rounded-full" />
                            <span className="font-bold">{mentor.name}</span>
                        </div>
                        <button onClick={onClose}><X/></button>
                   </div>

                   <div className="flex-1 overflow-y-auto p-6 space-y-6" ref={scrollRef}>
                       {messages.map((msg) => (
                           <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                               {msg.role === 'mentor' && (
                                   <img src={avatarUrl} className="w-8 h-8 rounded-full mr-2 mt-1 border border-gray-300 bg-white" />
                               )}
                               <div className={`max-w-[75%] p-4 rounded-2xl text-sm shadow-sm ${
                                   msg.role === 'user' 
                                     ? 'bg-indigo-600 text-white rounded-tr-none' 
                                     : 'bg-white text-gray-800 border border-gray-200 rounded-tl-none'
                               }`}>
                                   {msg.text}
                               </div>
                           </div>
                       ))}
                       {isTyping && (
                           <div className="flex justify-start items-center gap-2">
                               <img src={avatarUrl} className="w-8 h-8 rounded-full mr-2 border border-gray-300 bg-white" />
                               <div className="bg-gray-200 rounded-full px-4 py-2 flex gap-1">
                                   <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></span>
                                   <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce delay-100"></span>
                                   <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce delay-200"></span>
                               </div>
                           </div>
                       )}
                   </div>

                   <div className="p-4 bg-white border-t border-gray-200">
                       <div className="flex gap-2">
                           <input 
                               type="text" 
                               value={input} 
                               onChange={(e) => setInput(e.target.value)}
                               onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                               placeholder={`Écrire à ${mentor.name}...`}
                               className="flex-1 bg-white border border-gray-300 focus:border-indigo-500 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-500 focus:ring-2 focus:ring-indigo-100 transition-all outline-none"
                           />
                           <button onClick={() => handleSendMessage()} disabled={!input.trim() || isTyping} className="bg-indigo-600 hover:bg-indigo-700 text-white p-3 rounded-xl disabled:opacity-50 transition-colors">
                               <Send className="w-5 h-5" />
                           </button>
                       </div>
                   </div>
               </div>

               {/* RIGHT: MOOD & ACTIONS */}
               <div className="w-72 bg-white border-l border-gray-200 p-6 flex flex-col gap-6 hidden lg:flex">
                   
                   {/* Mood Tracker */}
                   <div>
                       <h4 className="text-xs font-bold text-gray-400 uppercase mb-3">Comment ça va ?</h4>
                       <div className="flex justify-between bg-gray-50 p-2 rounded-xl border border-gray-100">
                           <button 
                             onClick={() => { setMood('happy'); handleSendMessage("[Mood: Positif] Je me sens super bien !"); }}
                             className={`p-2 rounded-lg transition-all ${mood === 'happy' ? 'bg-green-100 text-green-600 scale-110' : 'text-gray-400 hover:bg-white'}`}
                           >
                               <Smile className="w-6 h-6" />
                           </button>
                           <button 
                             onClick={() => { setMood('neutral'); handleSendMessage("[Mood: Neutre] Ça va, normal."); }}
                             className={`p-2 rounded-lg transition-all ${mood === 'neutral' ? 'bg-blue-100 text-blue-600 scale-110' : 'text-gray-400 hover:bg-white'}`}
                           >
                               <Meh className="w-6 h-6" />
                           </button>
                           <button 
                             onClick={() => { setMood('sad'); handleSendMessage("[Mood: Négatif] Je me sens dépassé ou fatigué."); }}
                             className={`p-2 rounded-lg transition-all ${mood === 'sad' ? 'bg-red-100 text-red-600 scale-110' : 'text-gray-400 hover:bg-white'}`}
                           >
                               <Frown className="w-6 h-6" />
                           </button>
                       </div>
                   </div>

                   {/* Quick Actions */}
                   <div className="space-y-3">
                       <h4 className="text-xs font-bold text-gray-400 uppercase">Actions Rapides</h4>
                       <button onClick={() => handleSendMessage("J'ai besoin d'un conseil stratégique pour mes révisions.")} className="w-full p-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-sm font-bold text-left flex items-center gap-2 transition-colors border border-indigo-100">
                           <Target className="w-4 h-4" /> Stratégie Révision
                       </button>
                       <button onClick={() => handleSendMessage("J'ai une baisse de motivation, booste-moi !")} className="w-full p-3 bg-yellow-50 hover:bg-yellow-100 text-yellow-700 rounded-xl text-sm font-bold text-left flex items-center gap-2 transition-colors border border-yellow-100">
                           <Zap className="w-4 h-4" /> Boost Motivation
                       </button>
                       <button onClick={() => handleSendMessage("Célébrons une petite victoire : j'ai fini un chapitre !")} className="w-full p-3 bg-green-50 hover:bg-green-100 text-green-700 rounded-xl text-sm font-bold text-left flex items-center gap-2 transition-colors border border-green-100">
                           <Trophy className="w-4 h-4" /> Célébrer Victoire
                       </button>
                   </div>

                   <div className="mt-auto bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl p-4 text-white text-center">
                       <Sparkles className="w-6 h-6 mx-auto mb-2 opacity-80" />
                       <p className="text-xs font-medium opacity-90">"L'éducation n'est pas le remplissage d'un seau, mais l'allumage d'un feu."</p>
                   </div>
               </div>

           </div>
        </div>
      );
  }

  return null;
};

export default MentorModal;