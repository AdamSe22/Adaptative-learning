import React, { useState, useEffect } from 'react';
import { CourseStructure, Section, Note } from '../types';
import { 
  Menu, X, ChevronLeft, ChevronRight, BookOpen, Clock, 
  Type, CheckSquare, Search, Volume2, Highlighter, 
  MessageCircle, Bookmark, Save, Maximize, Minimize, Settings,
  Lightbulb, HelpCircle, ArrowUp, CheckCircle, ArrowRight, BrainCircuit, Sparkles
} from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import Button from './Button';

interface CourseReaderProps {
  courseTitle: string;
  data: CourseStructure;
  onClose: () => void;
  onSectionComplete: () => void;
}

// Simple internal component to render pseudo-markdown
const SimpleMarkdown: React.FC<{ content: string }> = ({ content }) => {
  if (!content) return null;
  
  const lines = content.split('\n');
  return (
    <div className="space-y-4">
      {lines.map((line, idx) => {
        if (line.startsWith('### ')) return <h3 key={idx} className="text-xl font-bold text-purple-300 mt-6 mb-2">{line.replace('### ', '')}</h3>;
        if (line.startsWith('## ')) return <h2 key={idx} className="text-2xl font-bold text-indigo-300 mt-8 mb-4 border-b border-indigo-500/30 pb-2">{line.replace('## ', '')}</h2>;
        if (line.startsWith('# ')) return <h1 key={idx} className="text-3xl font-extrabold text-white mt-4 mb-6">{line.replace('# ', '')}</h1>;
        if (line.startsWith('> ')) return <blockquote key={idx} className="border-l-4 border-yellow-500 bg-yellow-500/10 pl-4 py-2 italic text-gray-300 my-4 rounded-r">{line.replace('> ', '')}</blockquote>;
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={idx} className="ml-4 list-disc text-gray-300 marker:text-cyan-400">{line.replace(/^[-*] /, '')}</li>;
        // Bold replacement logic (simple)
        const parts = line.split(/(\*\*.*?\*\*)/g);
        return (
          <p key={idx} className="leading-relaxed text-gray-300">
            {parts.map((part, i) => 
               part.startsWith('**') && part.endsWith('**') 
               ? <strong key={i} className="text-white font-bold text-lg">{part.slice(2, -2)}</strong> 
               : part
            )}
          </p>
        );
      })}
    </div>
  );
};

const CourseReader: React.FC<CourseReaderProps> = ({ courseTitle, data, onClose, onSectionComplete }) => {
  // State
  const [currentChapterIdx, setCurrentChapterIdx] = useState(0);
  const [currentSectionIdx, setCurrentSectionIdx] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [toolsOpen, setToolsOpen] = useState(true);
  const [fontSize, setFontSize] = useState(16);
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [activeNoteInput, setActiveNoteInput] = useState<string | null>(null); // Section ID
  const [noteInputValue, setNoteInputValue] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<{role: 'user'|'model', text: string}[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isChatLoading, setIsChatLoading] = useState(false);

  // Derived state
  const chapters = data.chapters || [];
  const currentChapter = chapters[currentChapterIdx];
  const currentSection = currentChapter?.sections[currentSectionIdx];
  const totalSections = chapters.reduce((acc, ch) => acc + ch.sections.length, 0);
  // Calculate simplistic progress
  let absoluteSectionIndex = 0;
  for (let i = 0; i < currentChapterIdx; i++) absoluteSectionIndex += chapters[i].sections.length;
  absoluteSectionIndex += currentSectionIdx + 1;
  const progressPercent = Math.round((absoluteSectionIndex / totalSections) * 100);

  // -- HANDLERS --

  const handleNext = () => {
    if (currentSectionIdx < currentChapter.sections.length - 1) {
      setCurrentSectionIdx(prev => prev + 1);
    } else if (currentChapterIdx < chapters.length - 1) {
      setCurrentChapterIdx(prev => prev + 1);
      setCurrentSectionIdx(0);
    }
    onSectionComplete();
    // Scroll to top
    const mainContent = document.getElementById('main-content');
    if (mainContent) mainContent.scrollTop = 0;
  };

  const handlePrev = () => {
    if (currentSectionIdx > 0) {
      setCurrentSectionIdx(prev => prev - 1);
    } else if (currentChapterIdx > 0) {
      setCurrentChapterIdx(prev => prev - 1);
      // Set to last section of prev chapter
      setCurrentSectionIdx(chapters[currentChapterIdx - 1].sections.length - 1);
    }
    const mainContent = document.getElementById('main-content');
    if (mainContent) mainContent.scrollTop = 0;
  };

  const toggleBookmark = (id: string) => {
    if (bookmarks.includes(id)) setBookmarks(prev => prev.filter(b => b !== id));
    else setBookmarks(prev => [...prev, id]);
  };

  const speakText = () => {
     if (!currentSection) return;
     const utterance = new SpeechSynthesisUtterance(currentSection.content);
     utterance.lang = 'fr-FR';
     window.speechSynthesis.cancel(); // Stop previous
     window.speechSynthesis.speak(utterance);
  };

  const saveNote = () => {
     if (activeNoteInput && noteInputValue.trim()) {
        const newNote: Note = { sectionId: activeNoteInput, text: noteInputValue, createdAt: Date.now() };
        setNotes(prev => [...prev, newNote]);
        setNoteInputValue("");
        setActiveNoteInput(null);
     }
  };

  const handleAIChat = async () => {
     if (!chatInput.trim()) return;
     const userMsg = chatInput;
     setChatMessages(prev => [...prev, { role: 'user', text: userMsg }]);
     setChatInput("");
     setIsChatLoading(true);

     try {
       const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
       const prompt = `Tu es un tuteur pédagogique pour le cours "${courseTitle}". 
       Contexte actuel: Chapitre "${currentChapter.title}", Section "${currentSection.title}".
       Contenu de la section: "${currentSection.content.substring(0, 500)}...".
       
       Question de l'étudiant: "${userMsg}".
       Réponds de manière concise, encourageante et pédagogique.`;

       const response = await ai.models.generateContent({
         model: 'gemini-2.5-flash',
         contents: prompt
       });
       
       const aiMsg = response.text || "Désolé, je n'ai pas pu analyser la réponse.";
       setChatMessages(prev => [...prev, { role: 'model', text: aiMsg }]);
     } catch (e) {
       setChatMessages(prev => [...prev, { role: 'model', text: "Erreur de connexion à l'IA." }]);
     } finally {
       setIsChatLoading(false);
     }
  };

  // -- RENDER --

  if (!currentSection) return <div className="text-white p-10">Chargement du cours...</div>;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-gray-900 text-gray-100 overflow-hidden font-sans">
      
      {/* 1. TOP BAR */}
      <div className="h-14 bg-gray-900 border-b border-gray-800 flex items-center justify-between px-4 shrink-0 z-20">
         <div className="flex items-center gap-4">
             <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-white transition-colors">
                <Menu className="w-5 h-5" />
             </button>
             <h1 className="font-bold text-lg text-white truncate max-w-xs md:max-w-md">{courseTitle}</h1>
             <span className="text-sm text-gray-500 hidden md:inline-flex items-center gap-1">
                <ChevronRight className="w-4 h-4" /> {currentChapter.title}
             </span>
         </div>

         <div className="flex items-center gap-3">
             <div className="hidden md:flex items-center gap-2 bg-gray-800 px-3 py-1 rounded-full border border-gray-700">
                <Clock className="w-3 h-3 text-indigo-400" />
                <span className="text-xs font-mono">25 min</span>
             </div>
             <div className="flex items-center gap-1 bg-gray-800 rounded-lg p-1 border border-gray-700">
                 <button onClick={() => setFontSize(Math.max(12, fontSize - 2))} className="p-1.5 hover:bg-gray-700 rounded text-xs font-bold w-8">A-</button>
                 <button onClick={() => setFontSize(16)} className="p-1.5 hover:bg-gray-700 rounded text-xs font-bold w-8 text-indigo-400">A</button>
                 <button onClick={() => setFontSize(Math.min(24, fontSize + 2))} className="p-1.5 hover:bg-gray-700 rounded text-xs font-bold w-8">A+</button>
             </div>
             <button onClick={() => setToolsOpen(!toolsOpen)} className={`p-2 rounded-lg transition-colors ${toolsOpen ? 'bg-indigo-600 text-white' : 'hover:bg-gray-800 text-gray-400'}`}>
                <Settings className="w-5 h-5" />
             </button>
             <button onClick={onClose} className="p-2 bg-red-600 hover:bg-red-700 text-white rounded-lg ml-2">
                <X className="w-5 h-5" />
             </button>
         </div>
      </div>

      {/* BODY */}
      <div className="flex-1 flex overflow-hidden relative">
         
         {/* A. SIDEBAR NAV */}
         <div className={`${sidebarOpen ? 'w-72 translate-x-0' : 'w-0 -translate-x-full'} bg-gray-900 border-r border-gray-800 flex flex-col transition-all duration-300 absolute md:relative h-full z-10`}>
             <div className="p-4 border-b border-gray-800">
                 <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Progression</span>
                    <span className="text-xs text-indigo-400 font-bold">{progressPercent}%</span>
                 </div>
                 <div className="w-full bg-gray-800 rounded-full h-1.5">
                    <div className="bg-indigo-500 h-1.5 rounded-full transition-all duration-500" style={{ width: `${progressPercent}%` }}></div>
                 </div>
             </div>
             <div className="flex-1 overflow-y-auto p-2 space-y-4">
                 {chapters.map((chapter, idx) => (
                     <div key={chapter.id}>
                         <div className="px-3 py-2 text-sm font-bold text-gray-400 uppercase flex items-center gap-2">
                            <span className="bg-gray-800 w-5 h-5 rounded flex items-center justify-center text-[10px]">{idx + 1}</span>
                            {chapter.title}
                         </div>
                         <div className="space-y-0.5 mt-1">
                             {chapter.sections.map((sec, secIdx) => {
                                 const isActive = idx === currentChapterIdx && secIdx === currentSectionIdx;
                                 const isCompleted = idx < currentChapterIdx || (idx === currentChapterIdx && secIdx < currentSectionIdx);
                                 return (
                                     <button 
                                        key={sec.id}
                                        onClick={() => { setCurrentChapterIdx(idx); setCurrentSectionIdx(secIdx); }}
                                        className={`w-full text-left px-4 py-2 text-sm rounded-lg flex items-center justify-between group transition-colors ${isActive ? 'bg-indigo-900/50 text-indigo-300 border border-indigo-500/30' : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'}`}
                                     >
                                         <span className="truncate">{sec.title}</span>
                                         {isCompleted ? <CheckCircle className="w-3 h-3 text-green-500 flex-shrink-0" /> : isActive ? <BookOpen className="w-3 h-3 text-indigo-400 flex-shrink-0" /> : null}
                                     </button>
                                 );
                             })}
                         </div>
                     </div>
                 ))}
             </div>
         </div>

         {/* B. MAIN CONTENT */}
         <div id="main-content" className="flex-1 overflow-y-auto bg-gradient-to-br from-gray-900 via-[#1a1b2e] to-gray-900 relative scroll-smooth">
             <div className="max-w-3xl mx-auto px-6 py-12 md:py-16 min-h-full flex flex-col">
                 
                 {/* Section Header */}
                 <div className="mb-8 border-b border-gray-800 pb-6">
                     <div className="flex items-center gap-2 text-indigo-400 text-sm font-medium mb-2 uppercase tracking-wide">
                        <span>Chapitre {currentChapterIdx + 1}</span>
                        <ChevronRight className="w-3 h-3" />
                        <span>Section {currentSectionIdx + 1}</span>
                     </div>
                     <h1 className="text-3xl md:text-4xl font-bold text-white mb-4 leading-tight">{currentSection.title}</h1>
                     <div className="flex items-center gap-4">
                        <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${
                            currentSection.difficulty === 'facile' ? 'bg-green-900/50 text-green-400 border border-green-700' : 
                            currentSection.difficulty === 'intermédiaire' ? 'bg-yellow-900/50 text-yellow-400 border border-yellow-700' : 
                            'bg-red-900/50 text-red-400 border border-red-700'
                        }`}>
                            {currentSection.difficulty}
                        </span>
                        <div className="flex gap-2 ml-auto">
                            <button onClick={speakText} title="Lire le texte" className="p-2 rounded-full bg-gray-800 hover:bg-indigo-600 text-gray-400 hover:text-white transition-colors"><Volume2 className="w-4 h-4"/></button>
                            <button onClick={() => toggleBookmark(currentSection.id)} title="Marquer" className={`p-2 rounded-full bg-gray-800 transition-colors ${bookmarks.includes(currentSection.id) ? 'text-yellow-400' : 'text-gray-400 hover:text-white'}`}><Bookmark className="w-4 h-4"/></button>
                            <button onClick={() => setActiveNoteInput(activeNoteInput ? null : currentSection.id)} title="Ajouter une note" className="p-2 rounded-full bg-gray-800 hover:bg-green-600 text-gray-400 hover:text-white transition-colors"><Highlighter className="w-4 h-4"/></button>
                        </div>
                     </div>
                 </div>

                 {/* Note Input Area */}
                 {activeNoteInput === currentSection.id && (
                     <div className="mb-6 bg-yellow-900/20 border border-yellow-700/50 rounded-lg p-4 animate-fade-in">
                         <h4 className="text-yellow-500 text-sm font-bold mb-2 flex items-center gap-2"><Highlighter className="w-3 h-3"/> Nouvelle Note</h4>
                         <textarea 
                            value={noteInputValue}
                            onChange={(e) => setNoteInputValue(e.target.value)}
                            className="w-full bg-black/30 border border-gray-700 rounded p-2 text-sm text-white focus:ring-1 focus:ring-yellow-500 outline-none resize-none"
                            rows={3}
                            placeholder="Vos pensées sur cette section..."
                         ></textarea>
                         <div className="flex justify-end gap-2 mt-2">
                             <Button size="sm" variant="ghost" onClick={() => setActiveNoteInput(null)}>Annuler</Button>
                             <Button size="sm" onClick={saveNote} className="bg-yellow-600 hover:bg-yellow-500 text-white border-none">Sauvegarder</Button>
                         </div>
                     </div>
                 )}

                 {/* Content Renderer */}
                 <div className="prose prose-invert prose-lg max-w-none" style={{ fontSize: `${fontSize}px` }}>
                     <SimpleMarkdown content={currentSection.content} />
                 </div>

                 {/* Navigation Footer */}
                 <div className="mt-16 pt-8 border-t border-gray-800 flex justify-between items-center">
                     <button 
                        onClick={handlePrev} 
                        disabled={currentChapterIdx === 0 && currentSectionIdx === 0}
                        className="flex items-center gap-2 text-gray-400 hover:text-white disabled:opacity-30 disabled:hover:text-gray-400 transition-colors"
                     >
                         <ChevronLeft className="w-5 h-5" /> Précédent
                     </button>
                     <Button onClick={handleNext} className="bg-indigo-600 hover:bg-indigo-500 text-white px-8 py-3 rounded-full shadow-[0_0_20px_rgba(79,70,229,0.4)] hover:shadow-[0_0_30px_rgba(79,70,229,0.6)] transition-all">
                         {currentChapterIdx === chapters.length - 1 && currentSectionIdx === currentChapter.sections.length - 1 ? "Terminer le cours" : "Section Suivante"} <ArrowRight className="w-4 h-4 ml-2" />
                     </Button>
                 </div>

             </div>
         </div>

         {/* C. TOOLS SIDEBAR (Right) */}
         <div className={`${toolsOpen ? 'w-80 translate-x-0' : 'w-0 translate-x-full'} bg-gray-900 border-l border-gray-800 transition-all duration-300 absolute right-0 h-full z-20 flex flex-col md:relative`}>
             <div className="p-4 bg-gray-900 border-b border-gray-800 font-bold text-gray-300 flex items-center gap-2">
                <BrainCircuit className="w-5 h-5 text-purple-400" /> Outils d'apprentissage
             </div>
             
             <div className="flex-1 overflow-y-auto p-4 space-y-6">
                 
                 {/* Key Points */}
                 <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
                     <h4 className="text-sm font-bold text-cyan-400 mb-3 flex items-center gap-2"><Lightbulb className="w-4 h-4"/> Points Clés</h4>
                     <div className="space-y-2">
                         {currentSection.keyPoints.map((point, i) => (
                             <label key={i} className="flex items-start gap-2 cursor-pointer group">
                                 <input type="checkbox" className="mt-1 rounded bg-gray-700 border-gray-600 text-cyan-500 focus:ring-0" />
                                 <span className="text-sm text-gray-400 group-hover:text-gray-200 transition-colors leading-snug">{point}</span>
                             </label>
                         ))}
                     </div>
                 </div>

                 {/* Glossary */}
                 <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
                     <h4 className="text-sm font-bold text-purple-400 mb-3 flex items-center gap-2"><BookOpen className="w-4 h-4"/> Glossaire</h4>
                     <div className="space-y-3">
                         {data.glossary.slice(0, 4).map((term, i) => (
                             <div key={i} className="text-sm">
                                 <span className="font-bold text-gray-200 block">{term.term}</span>
                                 <span className="text-gray-500 text-xs leading-tight">{term.definition}</span>
                             </div>
                         ))}
                         <button className="text-xs text-indigo-400 hover:text-indigo-300 underline w-full text-center">Voir tout</button>
                     </div>
                 </div>

                 {/* My Notes Preview */}
                 {notes.filter(n => n.sectionId === currentSection.id).length > 0 && (
                     <div className="bg-yellow-900/10 rounded-xl p-4 border border-yellow-700/30">
                         <h4 className="text-sm font-bold text-yellow-500 mb-3">Mes Notes</h4>
                         <div className="space-y-2">
                             {notes.filter(n => n.sectionId === currentSection.id).map((note, i) => (
                                 <p key={i} className="text-xs text-yellow-100/70 italic border-l-2 border-yellow-600 pl-2">{note.text}</p>
                             ))}
                         </div>
                     </div>
                 )}

             </div>

             {/* AI Chat Trigger */}
             <div className="p-4 border-t border-gray-800">
                 <button 
                    onClick={() => setChatOpen(true)}
                    className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white p-3 rounded-xl flex items-center justify-center gap-2 shadow-lg transition-transform hover:scale-[1.02] active:scale-95"
                 >
                     <MessageCircle className="w-5 h-5" /> Chat avec l'IA
                 </button>
             </div>
         </div>

         {/* D. AI CHAT OVERLAY */}
         {chatOpen && (
             <div className="absolute bottom-4 right-4 md:right-80 md:mr-6 w-80 md:w-96 bg-gray-800 rounded-2xl shadow-2xl border border-gray-600 flex flex-col max-h-[500px] z-50 animate-slide-up">
                 <div className="p-3 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-t-2xl flex justify-between items-center">
                     <h3 className="text-white font-bold flex items-center gap-2"><Sparkles className="w-4 h-4"/> Tuteur IA</h3>
                     <button onClick={() => setChatOpen(false)} className="text-white/80 hover:text-white"><X className="w-4 h-4"/></button>
                 </div>
                 <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-900/50 min-h-[300px]">
                     {chatMessages.length === 0 && (
                         <p className="text-center text-gray-500 text-sm italic mt-10">Posez une question sur cette section...</p>
                     )}
                     {chatMessages.map((msg, i) => (
                         <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                             <div className={`max-w-[85%] rounded-xl p-3 text-sm ${msg.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-gray-700 text-gray-200'}`}>
                                 {msg.text}
                             </div>
                         </div>
                     ))}
                     {isChatLoading && (
                         <div className="flex justify-start">
                             <div className="bg-gray-700 rounded-xl p-3 text-sm text-gray-400 flex gap-1">
                                 <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></span>
                                 <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-100"></span>
                                 <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-200"></span>
                             </div>
                         </div>
                     )}
                 </div>
                 <div className="p-3 border-t border-gray-700 bg-gray-800 rounded-b-2xl">
                     <div className="flex gap-2">
                         <input 
                            type="text" 
                            value={chatInput}
                            onChange={(e) => setChatInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleAIChat()}
                            placeholder="Votre question..." 
                            className="flex-1 bg-gray-900 border border-gray-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                         />
                         <button onClick={handleAIChat} disabled={!chatInput.trim()} className="p-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg disabled:opacity-50">
                             <ArrowUp className="w-4 h-4" />
                         </button>
                     </div>
                 </div>
             </div>
         )}

      </div>
    </div>
  );
};

export default CourseReader;