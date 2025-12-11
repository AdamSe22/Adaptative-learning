import React, { useState, useEffect, useRef } from 'react';
import { Course } from '../../types';
import { X, Send, User, Sparkles, History, Mic, Volume2, VolumeX } from 'lucide-react';
import Button from '../Button';
import { GoogleGenAI } from "@google/genai";

interface RoleplayModalProps {
  courses: Course[];
  onClose: () => void;
}

const CHARACTERS = [
  { id: 'einstein', name: 'Albert Einstein', role: 'Physicist', context: 'Relativity & Quantum Physics', avatar: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Einstein_1921_by_F_Schmutzer_-_restoration.jpg/440px-Einstein_1921_by_F_Schmutzer_-_restoration.jpg', voice: 'Fenrir' },
  { id: 'napoleon', name: 'Napoleon Bonaparte', role: 'Emperor', context: 'Strategy & History of France', avatar: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/50/Jacques-Louis_David_-_The_Emperor_Napoleon_in_His_Study_at_the_Tuileries_-_Google_Art_Project.jpg/440px-Jacques-Louis_David_-_The_Emperor_Napoleon_in_His_Study_at_the_Tuileries_-_Google_Art_Project.jpg', voice: 'Charon' },
  { id: 'marie_curie', name: 'Marie Curie', role: 'Chemist', context: 'Radioactivity & Science', avatar: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7e/Marie_Curie_c1920.jpg/440px-Marie_Curie_c1920.jpg', voice: 'Kore' },
  { id: 'shakespeare', name: 'William Shakespeare', role: 'Playwright', context: 'Literature & Theater', avatar: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a2/Shakespeare.jpg/440px-Shakespeare.jpg', voice: 'Puck' },
];

// Audio Helpers
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

const RoleplayModal: React.FC<RoleplayModalProps> = ({ courses, onClose }) => {
  const [selectedChar, setSelectedChar] = useState<typeof CHARACTERS[0] | null>(null);
  const [messages, setMessages] = useState<{role: 'user' | 'model', text: string}[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const audioContextRef = useRef<AudioContext | null>(null);

  // Initialize Audio Context on user interaction (to adhere to browser policies)
  const initAudioContext = () => {
      if (!audioContextRef.current) {
          audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      if (audioContextRef.current.state === 'suspended') {
          audioContextRef.current.resume();
      }
  };

  const playResponseAudio = async (text: string, voiceName: string) => {
      if (!isAudioEnabled) return;
      initAudioContext(); // Ensure context is ready

      try {
          const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
          const response = await ai.models.generateContent({
              model: "gemini-2.5-flash-preview-tts",
              contents: [{ parts: [{ text: text }] }],
              config: {
                  responseModalities: ['AUDIO'],
                  speechConfig: {
                      voiceConfig: {
                          prebuiltVoiceConfig: { voiceName: voiceName },
                      },
                  },
              },
          });

          const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
          if (base64Audio && audioContextRef.current) {
              const audioBuffer = await decodeAudioData(
                  decode(base64Audio),
                  audioContextRef.current,
                  24000,
                  1
              );
              const source = audioContextRef.current.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(audioContextRef.current.destination);
              source.start();
          }
      } catch (e) {
          console.error("Audio generation failed", e);
      }
  };

  const startRoleplay = async (char: typeof CHARACTERS[0]) => {
    setSelectedChar(char);
    setMessages([]);
    setIsLoading(true);
    initAudioContext();
    
    // Initial greeting
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const prompt = `You are playing the role of ${char.name}. 
        Context: ${char.context}.
        Stay strictly in character (tone, vocabulary, knowledge of the era).
        Greet the student and invite them to ask a question about your field.
        Be brief and engaging. Respond in English.`;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt
        });
        
        const responseText = response.text || `Hello, I am ${char.name}.`;
        setMessages([{ role: 'model', text: responseText }]);
        playResponseAudio(responseText, char.voice);

    } catch (e) {
        setMessages([{ role: 'model', text: `Hello, I am ${char.name}. Ready to discuss!` }]);
    } finally {
        setIsLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || !selectedChar) return;
    
    const userMsg = input;
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setInput('');
    setIsLoading(true);
    initAudioContext();

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        
        // Build history context
        const historyText = messages.slice(-5).map(m => `${m.role === 'user' ? 'Student' : selectedChar.name}: ${m.text}`).join('\n');
        
        const prompt = `You are ${selectedChar.name}.
        Conversation context:
        ${historyText}
        
        Student: ${userMsg}
        
        Answer as ${selectedChar.name}. Teach through your experiences. 
        If the student asks an anachronistic question, respond with astonishment or curiosity adapted to your era.
        Respond in English.`;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt
        });
        
        const responseText = response.text || "...";
        setMessages(prev => [...prev, { role: 'model', text: responseText }]);
        playResponseAudio(responseText, selectedChar.voice);

    } catch (e) {
        setMessages(prev => [...prev, { role: 'model', text: "A temporal disturbance prevents me from answering..." }]);
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fade-in">
      <div className="bg-gray-900 w-full max-w-4xl h-[85vh] rounded-3xl overflow-hidden flex shadow-2xl border border-gray-700">
        
        {/* Sidebar Selection */}
        <div className={`w-full md:w-80 bg-gray-800 border-r border-gray-700 flex flex-col ${selectedChar ? 'hidden md:flex' : 'flex'}`}>
            <div className="p-6 border-b border-gray-700">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <History className="text-indigo-400" /> Historical Gallery
                </h2>
                <p className="text-gray-400 text-sm mt-1">Choose your mentor</p>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {CHARACTERS.map(char => (
                    <button 
                        key={char.id}
                        onClick={() => startRoleplay(char)}
                        className={`w-full p-3 rounded-xl flex items-center gap-4 transition-all ${selectedChar?.id === char.id ? 'bg-indigo-600 shadow-lg scale-105' : 'bg-gray-700/50 hover:bg-gray-700'}`}
                    >
                        <img src={char.avatar} alt={char.name} className="w-12 h-12 rounded-full object-cover border-2 border-white/20" />
                        <div className="text-left">
                            <h3 className="font-bold text-white text-sm">{char.name}</h3>
                            <p className="text-gray-400 text-xs">{char.role}</p>
                        </div>
                    </button>
                ))}
            </div>
            <div className="p-4 border-t border-gray-700 bg-gray-800">
                 <Button onClick={onClose} variant="secondary" className="w-full border-gray-600 bg-transparent text-gray-300 hover:bg-gray-700 hover:text-white">Exit</Button>
            </div>
        </div>

        {/* Chat Area */}
        <div className={`flex-1 flex flex-col bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')] ${!selectedChar ? 'hidden md:flex' : 'flex'}`}>
            {selectedChar ? (
                <>
                    {/* Chat Header */}
                    <div className="h-16 bg-gray-900/80 backdrop-blur border-b border-gray-700 flex items-center justify-between px-6">
                        <div className="flex items-center gap-3">
                            <button onClick={() => setSelectedChar(null)} className="md:hidden text-gray-400"><X /></button>
                            <img src={selectedChar.avatar} className="w-10 h-10 rounded-full border border-indigo-500" />
                            <div>
                                <h3 className="font-bold text-white">{selectedChar.name}</h3>
                                <p className="text-indigo-400 text-xs flex items-center gap-1"><Sparkles size={10} /> Online (AI)</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <button 
                                onClick={() => setIsAudioEnabled(!isAudioEnabled)} 
                                className={`p-2 rounded-full transition-colors ${isAudioEnabled ? 'text-green-400 bg-green-400/10' : 'text-gray-500 bg-gray-800'}`}
                                title={isAudioEnabled ? "Voice On" : "Voice Off"}
                            >
                                {isAudioEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
                            </button>
                            <button onClick={onClose} className="text-gray-400 hover:text-white"><X /></button>
                        </div>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto p-6 space-y-6">
                        {messages.map((msg, idx) => (
                            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[80%] rounded-2xl p-4 ${
                                    msg.role === 'user' 
                                        ? 'bg-indigo-600 text-white rounded-tr-none shadow-lg' 
                                        : 'bg-gray-800 text-gray-100 border border-gray-700 rounded-tl-none shadow-md font-serif italic'
                                }`}>
                                    {msg.text}
                                    {msg.role === 'model' && (
                                        <button 
                                            onClick={() => playResponseAudio(msg.text, selectedChar.voice)}
                                            className="ml-2 inline-block align-middle p-1 text-gray-400 hover:text-white"
                                            title="Replay Audio"
                                        >
                                            <Volume2 size={12} />
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                        {isLoading && (
                            <div className="flex justify-start">
                                <div className="bg-gray-800 rounded-2xl p-4 border border-gray-700 flex items-center gap-2 text-gray-400">
                                    <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></span>
                                    <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce delay-100"></span>
                                    <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce delay-200"></span>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Input */}
                    <div className="p-4 bg-gray-900 border-t border-gray-700">
                        <div className="flex gap-2">
                            <input 
                                type="text" 
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                                placeholder={`Ask ${selectedChar.name} a question...`}
                                className="flex-1 bg-gray-700 border-gray-600 rounded-xl px-4 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                            />
                            <button onClick={sendMessage} disabled={isLoading || !input} className="bg-indigo-600 hover:bg-indigo-500 text-white p-3 rounded-xl transition-colors disabled:opacity-50">
                                <Send className="w-5 h-5" />
                            </button>
                        </div>
                    </div>
                </>
            ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-gray-500">
                    <Drama size={64} className="mb-4 opacity-20" />
                    <h3 className="text-xl font-bold text-gray-300">Select a character</h3>
                    <p>To start the immersive experience</p>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

// Icon helper
function Drama(props: any) {
    return <User {...props} /> 
}

export default RoleplayModal;