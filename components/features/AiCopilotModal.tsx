import React, { useState, useRef, useEffect } from 'react';
import { Course } from '../../types';
import { X, Send, Bot, HelpCircle, ChevronRight, Lightbulb, Eraser, BookOpen, AlertTriangle, Sparkles, BrainCircuit } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import Button from '../Button';

interface AiCopilotModalProps {
  courses: Course[];
  onClose: () => void;
}

const AiCopilotModal: React.FC<AiCopilotModalProps> = ({ courses, onClose }) => {
  // Chat State
  const [messages, setMessages] = useState<{role: 'user' | 'model', text: string, type?: 'hint' | 'normal'}[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Workspace State
  const [problemStatement, setProblemStatement] = useState('');
  const [studentDraft, setStudentDraft] = useState('');
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2 | 3>(0); // 0: None, 1: Direction, 2: Method, 3: First Step

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Initial greeting
  useEffect(() => {
     setMessages([{ 
       role: 'model', 
       text: "Hello! I am your Socratic Tutor. Copy your exercise problem on the right to start. I won't give you the answer, but I'll help you find it yourself! 🧠",
       type: 'normal'
     }]);
  }, []);

  const generateResponse = async (userMessage: string, specificLevel?: number) => {
    setIsLoading(true);
    const currentLevel = specificLevel !== undefined ? specificLevel : hintLevel;

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        
        // Build robust context
        const historyText = messages.slice(-6).map(m => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.text}`).join('\n');
        
        const systemPrompt = `
        ROLE: You are a benevolent and expert Socratic Tutor.
        GOAL: Guide the student towards the solution WITHOUT EVER giving the final answer.

        EXERCISE CONTEXT:
        "${problemStatement || "The student has not provided a problem statement yet."}"

        STUDENT DRAFT:
        "${studentDraft}"

        RECENT HISTORY:
        ${historyText}

        LAST STUDENT ACTION: "${userMessage}"

        HELP LEVEL REQUESTED: ${currentLevel} (0=Normal conversation, 1=Vague hint/direction, 2=Method/Formula, 3=Unblock/First step)

        STRICT RULES:
        1. ❌ NEVER GIVE THE FINAL ANSWER.
        2. ✅ If the student is stuck, ask a question that breaks down the problem.
        3. ✅ If the draft contains an error, ask: "Why did you write that?" or "Are you sure about this step?".
        4. ✅ If Help Level = 1: Give a general direction.
        5. ✅ If Help Level = 2: Remind of the concept or formula to use.
        6. ✅ If Help Level = 3: Show only the very first step of calculation/reasoning, then ask to continue.
        7. Tone: Encouraging, patient, curious.
        Respond in English.
        `;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: systemPrompt
        });
        
        const text = response.text || "Thinking...";
        setMessages(prev => [...prev, { role: 'model', text: text, type: currentLevel > 0 ? 'hint' : 'normal' }]);
        
        // Reset hint request after processing
        if (specificLevel !== undefined) setHintLevel(0);

    } catch (e) {
        setMessages(prev => [...prev, { role: 'model', text: "I lost my train of thought (Network Error). Can you repeat?", type: 'normal' }]);
    } finally {
        setIsLoading(false);
    }
  };

  const handleSendMessage = () => {
    if (!input.trim()) return;
    setMessages(prev => [...prev, { role: 'user', text: input, type: 'normal' }]);
    const userInput = input;
    setInput('');
    generateResponse(userInput);
  };

  const requestHint = (level: 1 | 2 | 3) => {
    const hintRequest = level === 1 ? "I need a small hint." 
                      : level === 2 ? "Which method should I use?" 
                      : "I'm really stuck, help me start.";
    
    setMessages(prev => [...prev, { role: 'user', text: hintRequest, type: 'normal' }]);
    generateResponse(hintRequest, level);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fade-in">
      <div className="bg-gray-50 w-full max-w-6xl h-[90vh] rounded-3xl overflow-hidden flex flex-col md:flex-row shadow-2xl relative">
        
        {/* LEFT COLUMN: CHAT INTERFACE (40%) */}
        <div className="w-full md:w-[40%] flex flex-col border-r border-gray-200 bg-white">
            {/* Header */}
            <div className="bg-violet-600 p-4 text-white flex justify-between items-center shadow-md z-10">
                <div className="flex items-center gap-3">
                    <div className="bg-white/20 p-2 rounded-full">
                        <Bot size={24} />
                    </div>
                    <div>
                        <h2 className="font-bold">Socratic Co-Pilot</h2>
                        <div className="flex items-center gap-1 text-xs text-violet-200">
                             <BrainCircuit size={12} /> Thinking Mode
                        </div>
                    </div>
                </div>
                <button onClick={onClose} className="hover:bg-white/20 p-2 rounded-full transition-colors"><X size={20} /></button>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/50">
                {messages.map((msg, idx) => (
                    <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[90%] rounded-2xl p-3 text-sm shadow-sm ${
                            msg.role === 'user' 
                                ? 'bg-violet-600 text-white rounded-tr-none' 
                                : msg.type === 'hint'
                                    ? 'bg-amber-50 text-amber-900 border border-amber-200 rounded-tl-none'
                                    : 'bg-white text-gray-800 border border-gray-200 rounded-tl-none'
                        }`}>
                            {msg.type === 'hint' && (
                                <div className="flex items-center gap-1 text-xs font-bold text-amber-600 mb-1 uppercase tracking-wide">
                                    <Lightbulb size={12} /> Hint
                                </div>
                            )}
                            <div className="whitespace-pre-wrap leading-relaxed">{msg.text}</div>
                        </div>
                    </div>
                ))}
                {isLoading && (
                    <div className="flex justify-start">
                        <div className="bg-white rounded-2xl p-3 border border-gray-200 flex items-center gap-2 text-gray-400">
                            <span className="w-1.5 h-1.5 bg-violet-400 rounded-full animate-bounce"></span>
                            <span className="w-1.5 h-1.5 bg-violet-400 rounded-full animate-bounce delay-100"></span>
                            <span className="w-1.5 h-1.5 bg-violet-400 rounded-full animate-bounce delay-200"></span>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input & Hints */}
            <div className="p-4 bg-white border-t border-gray-100">
                <div className="flex justify-between gap-2 mb-3">
                    <button onClick={() => requestHint(1)} disabled={isLoading} className="flex-1 py-1.5 px-2 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg text-xs font-bold border border-blue-100 flex items-center justify-center gap-1 transition-colors">
                        <Lightbulb size={12} /> Hint
                    </button>
                    <button onClick={() => requestHint(2)} disabled={isLoading} className="flex-1 py-1.5 px-2 bg-purple-50 text-purple-600 hover:bg-purple-100 rounded-lg text-xs font-bold border border-purple-100 flex items-center justify-center gap-1 transition-colors">
                        <BookOpen size={12} /> Method
                    </button>
                    <button onClick={() => requestHint(3)} disabled={isLoading} className="flex-1 py-1.5 px-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg text-xs font-bold border border-red-100 flex items-center justify-center gap-1 transition-colors">
                        <AlertTriangle size={12} /> Stuck
                    </button>
                </div>

                <div className="flex gap-2">
                    <input 
                        type="text" 
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                        placeholder="Ask your question..."
                        className="flex-1 bg-white border border-gray-300 focus:bg-white focus:border-violet-500 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-500 text-sm focus:ring-2 focus:ring-violet-200 transition-all outline-none"
                    />
                    <button onClick={handleSendMessage} disabled={isLoading || !input} className="bg-violet-600 hover:bg-violet-700 text-white p-3 rounded-xl transition-colors shadow-md disabled:opacity-50">
                        <Send size={18} />
                    </button>
                </div>
            </div>
        </div>

        {/* RIGHT COLUMN: WORKSPACE (60%) */}
        <div className="w-full md:w-[60%] flex flex-col bg-gray-50 h-full">
            {/* Context Header */}
            <div className="bg-white border-b border-gray-200 p-4 flex justify-between items-center">
                <h3 className="font-bold text-gray-700 flex items-center gap-2">
                    <Sparkles className="text-amber-500" size={18} /> Workspace
                </h3>
                <div className="flex gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setStudentDraft('')} className="text-gray-400 hover:text-red-500 h-8 text-xs">
                        <Eraser size={14} className="mr-1" /> Clear
                    </Button>
                </div>
            </div>

            <div className="flex-1 flex flex-col overflow-hidden p-6 gap-6">
                {/* 1. Problem Statement Input */}
                <div className="flex flex-col gap-2 h-1/3 min-h-[150px]">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Problem Statement (Context for AI)</label>
                    <textarea 
                        value={problemStatement}
                        onChange={(e) => setProblemStatement(e.target.value)}
                        placeholder="Paste your math, physics, or history problem here..."
                        className="w-full h-full p-4 rounded-xl border border-gray-300 shadow-sm focus:ring-2 focus:ring-violet-500 focus:border-transparent resize-none text-sm text-gray-900 placeholder-gray-500 leading-relaxed"
                    />
                </div>

                {/* 2. Draft Area */}
                <div className="flex flex-col gap-2 flex-1 min-h-[200px]">
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider flex justify-between">
                        <span>Your Draft / Reasoning</span>
                        <span className="text-violet-500 text-[10px] normal-case bg-violet-50 px-2 py-0.5 rounded-full">Analyzed by AI in real-time</span>
                    </label>
                    <textarea 
                        value={studentDraft}
                        onChange={(e) => setStudentDraft(e.target.value)}
                        placeholder="Write your calculations, ideas, or starting answer here..."
                        className="w-full h-full p-4 rounded-xl border-2 border-dashed border-gray-300 bg-white focus:border-violet-500 focus:ring-0 resize-none font-mono text-sm text-gray-900 placeholder-gray-500"
                    />
                </div>
            </div>
            
            <div className="p-2 text-center text-[10px] text-gray-400 bg-gray-100 border-t border-gray-200">
                AI uses your draft to understand where you are.
            </div>
        </div>

      </div>
    </div>
  );
};

export default AiCopilotModal;