import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Course, VideoProject, VideoScene } from '../../types';
import { X, Play, Pause, Settings, Video, Sparkles, Film, Download, User, Mic, Type, MonitorPlay, Subtitles, Volume2 } from 'lucide-react';
import Button from '../Button';
import { GoogleGenAI } from "@google/genai";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Cell } from 'recharts';

interface VideoGenModalProps {
  courses: Course[];
  onClose: () => void;
}

// --- AVATAR COMPONENT (SVG ENGINE) ---
const AnimatedAvatar: React.FC<{ 
    expression: string, 
    gesture: string, 
    isTalking: boolean,
    color: string 
}> = ({ expression, gesture, isTalking, color }) => {
    
    // Determine mouth shape based on talking state
    const mouthD = isTalking 
        ? "M35 65 Q50 75 65 65 Q50 80 35 65" // Open/Moving (Simulated by CSS anim)
        : expression === 'happy' ? "M35 65 Q50 75 65 65" 
        : expression === 'serious' ? "M35 68 Q50 68 65 68"
        : expression === 'curious' ? "M40 68 Q50 70 60 68"
        : "M35 65 Q50 70 65 65"; // Neutral

    // Eye shape
    const eyeD = expression === 'happy' ? "M 10 0 Q 20 -10 30 0" // Closed happy
        : "M 0 0 A 10 10 0 1 1 0.1 0"; // Open circle
    
    // Arm Rotation logic based on gesture
    const leftArmRot = gesture === 'wave' ? -45 : gesture === 'point' ? -20 : 0;
    const rightArmRot = gesture === 'explain' ? -30 : 0;

    return (
        <svg viewBox="0 0 100 200" className="w-full h-full drop-shadow-2xl filter">
            <defs>
                <filter id="glow"><feGaussianBlur stdDeviation="2.5" result="coloredBlur"/><feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
            </defs>
            
            {/* BODY */}
            <g transform="translate(50, 140)">
                {/* Torso */}
                <path d="M-25 0 L25 0 L30 60 L-30 60 Z" fill={color} stroke="#333" strokeWidth="2" />
                <path d="M-5 0 L5 0 L5 60 L-5 60 Z" fill="rgba(0,0,0,0.1)" /> {/* Tie/Detail */}
            </g>

            {/* ARMS (Behind Body) */}
            <g transform={`translate(20, 145) rotate(${rightArmRot})`} className="transition-transform duration-500 origin-top">
                <rect x="-5" y="0" width="10" height="45" rx="5" fill={color} stroke="#333" strokeWidth="2" />
                <circle cx="0" cy="45" r="6" fill="#fca5a5" /> {/* Hand */}
            </g>

             <g transform={`translate(80, 145) rotate(${leftArmRot})`} className={`transition-transform duration-500 origin-top ${gesture === 'wave' ? 'animate-wave' : ''}`}>
                <rect x="-5" y="0" width="10" height="45" rx="5" fill={color} stroke="#333" strokeWidth="2" />
                <circle cx="0" cy="45" r="6" fill="#fca5a5" /> {/* Hand */}
                {gesture === 'point' && <rect x="-2" y="45" width="4" height="15" fill="#fca5a5" transform="rotate(-90 0 45)" />}
            </g>

            {/* HEAD */}
            <g transform="translate(50, 100)" className={`transition-transform duration-500 ${isTalking ? 'animate-head-bob' : ''}`}>
                <rect x="-3" y="30" width="6" height="15" fill="#fca5a5" /> {/* Neck */}
                <circle cx="0" cy="0" r="35" fill="#fca5a5" stroke="#333" strokeWidth="2" />
                
                {/* Hair */}
                <path d="M-35 -10 Q0 -50 35 -10 L35 0 Q0 -20 -35 0 Z" fill="#4b5563" />

                {/* Eyes */}
                <g transform="translate(-15, -5)">
                    <path d={eyeD} fill={expression === 'happy' ? 'transparent' : 'white'} stroke="#333" strokeWidth="2" />
                     {expression !== 'happy' && <circle cx="5" cy="5" r="2" fill="#333" className="animate-blink" />}
                </g>
                <g transform="translate(15, -5)">
                    <path d={eyeD} fill={expression === 'happy' ? 'transparent' : 'white'} stroke="#333" strokeWidth="2" />
                    {expression !== 'happy' && <circle cx="-5" cy="5" r="2" fill="#333" className="animate-blink" />}
                </g>

                {/* Glasses (if expert) */}
                <g opacity="0.8">
                     <circle cx="-15" cy="-5" r="11" fill="none" stroke="#333" strokeWidth="1" />
                     <circle cx="15" cy="-5" r="11" fill="none" stroke="#333" strokeWidth="1" />
                     <line x1="-4" y1="-5" x2="4" y2="-5" stroke="#333" strokeWidth="1" />
                </g>

                {/* Mouth */}
                <path d={mouthD} fill={isTalking ? "#333" : "transparent"} stroke="#333" strokeWidth="2" className="transition-all duration-200">
                    {isTalking && <animate attributeName="d" values="M-10 20 Q0 30 10 20 Q0 35 -10 20; M-10 20 Q0 25 10 20 Q0 22 -10 20; M-10 20 Q0 30 10 20 Q0 35 -10 20" dur="0.3s" repeatCount="indefinite" />}
                </path>
            </g>
        </svg>
    );
};

// --- VIDEO ENGINE ---

const VideoGenModal: React.FC<VideoGenModalProps> = ({ courses, onClose }) => {
  // --- STATE ---
  const [concept, setConcept] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [project, setProject] = useState<VideoProject | null>(null);
  
  // Player State
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0); 
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [showSubtitles, setShowSubtitles] = useState(true);
  
  // Derived Player State
  const [currentSceneIndex, setCurrentSceneIndex] = useState(0);
  const [isTalking, setIsTalking] = useState(false);

  // Mock Charts
  const CHART_DATA = [{name:'A',val:30},{name:'B',val:80},{name:'C',val:50},{name:'D',val:90}];

  // --- GENERATION LOGIC ---
  const generateVideo = async () => {
    if (!concept.trim()) return;
    setIsGenerating(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      // PROMPT EXACT FROM SPECIFICATION
      const prompt = `Create a COMPLETE EDUCATIONAL VIDEO SCRIPT with an animated character for: "${concept}"
      
      CONSTRAINTS:
      - Duration: 60-90 seconds (demo version)
      - Audience: Beginner
      - Style: Educational and engaging
      
      Return ONLY the following JSON, without markdown:
      {
        "title": "Title",
        "character": {
          "name": "Prof. Nova",
          "role": "Guide",
          "appearance": { "style": "cartoon", "mainColor": "#4f46e5", "outfit": "lab coat" }
        },
        "scenes": [
          {
            "id": 1,
            "title": "Hook",
            "duration": 10,
            "character": { "position": "center", "animation": "wave", "expression": "excited", "gesture": "wave" },
            "narration": { "text": "Hi! Did you know that ${concept} changes our world?" },
            "subtitles": { 
               "text": "Hi! Did you know that ${concept} changes our world?",
               "timing": [[0, 3, "Hi!"], [3, 10, "Did you know that ${concept} changes our world?"]]
            },
            "background": { "type": "gradient", "colors": ["#4f46e5", "#ec4899"] },
            "visual": { "type": "question", "content": "?" }
          },
          {
            "id": 2,
            "title": "Explanation",
            "duration": 20,
            "character": { "position": "left", "animation": "explain", "expression": "serious", "gesture": "point" },
            "narration": { "text": "Actually, it's very simple. Imagine a box..." },
            "subtitles": { 
               "text": "Actually, it's very simple. Imagine a box...",
               "timing": [[0, 5, "Actually, it's very simple."], [5, 20, "Imagine a box..."]]
            },
            "background": { "type": "whiteboard" },
            "visual": { "type": "diagram", "content": "Diagram" }
          },
          {
            "id": 3,
            "title": "Example",
            "duration": 15,
            "character": { "position": "right", "animation": "show", "expression": "happy", "gesture": "explain" },
            "narration": { "text": "Look at these impressive results!" },
             "subtitles": { 
               "text": "Look at these impressive results!",
               "timing": [[0, 15, "Look at these impressive results!"]]
            },
            "background": { "type": "scene" },
            "visual": { "type": "chart", "content": "Chart" }
          },
          {
            "id": 4,
            "title": "Conclusion",
            "duration": 10,
            "character": { "position": "center", "animation": "celebrate", "expression": "excited", "gesture": "wave" },
            "narration": { "text": "You understood everything! See you soon!" },
            "subtitles": { 
               "text": "You understood everything! See you soon!",
               "timing": [[0, 10, "You understood everything! See you soon!"]]
            },
            "background": { "type": "celebration", "colors": ["#FCD34D", "#F59E0B"] },
            "visual": { "type": "text", "content": "Bravo!" }
          }
        ]
      }`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: { responseMimeType: 'application/json' }
      });

      const data = JSON.parse(response.text || '{}');
      
      // Calculate start times
      let cursor = 0;
      const scenesWithTime = data.scenes.map((s: any) => {
          const scene = { ...s, startTime: cursor };
          cursor += s.duration;
          return scene;
      });

      setProject({
          title: data.title,
          character: data.character,
          scenes: scenesWithTime,
          totalDuration: cursor
      });
      setCurrentTime(0);

    } catch (e) {
      console.error(e);
      alert("Generation error. Please retry.");
    } finally {
      setIsGenerating(false);
    }
  };

  // --- ENGINE LOOP ---
  useEffect(() => {
    let interval: any;
    if (isPlaying && project) {
      interval = setInterval(() => {
        setCurrentTime(prev => {
          if (prev >= project.totalDuration) {
            setIsPlaying(false);
            setIsTalking(false);
            window.speechSynthesis.cancel();
            return project.totalDuration;
          }
          return prev + (0.1 * playbackSpeed);
        });
      }, 100);
    }
    return () => clearInterval(interval);
  }, [isPlaying, project, playbackSpeed]);

  // Sync Loop (Scene & Speech)
  useEffect(() => {
    if (!project) return;
    
    // Find current scene
    const sceneIdx = project.scenes.findIndex(s => currentTime >= s.startTime && currentTime < s.startTime + s.duration);
    
    if (sceneIdx !== -1 && sceneIdx !== currentSceneIndex) {
        setCurrentSceneIndex(sceneIdx);
        
        // Trigger TTS
        if (isPlaying) {
             window.speechSynthesis.cancel();
             const utterance = new SpeechSynthesisUtterance(project.scenes[sceneIdx].narration.text);
             utterance.lang = 'en-US';
             utterance.rate = playbackSpeed;
             
             utterance.onstart = () => setIsTalking(true);
             utterance.onend = () => setIsTalking(false);
             
             window.speechSynthesis.speak(utterance);
        }
    } else if (sceneIdx === -1 && currentTime >= project.totalDuration) {
        setIsTalking(false);
    }
  }, [currentTime, project, isPlaying]);

  // --- RENDER HELPERS ---
  const currentScene = project?.scenes[currentSceneIndex];
  
  const getSubtitles = () => {
      if (!currentScene) return null;
      const sceneTime = currentTime - currentScene.startTime;
      
      // Find active segment in subtitle timing
      const activeSeg = currentScene.subtitles.timing.find(t => sceneTime >= t[0] && sceneTime < t[1]);
      
      return (
          <div className="text-center px-4">
               {/* Full Sentence Context */}
               <p className="text-white/60 text-sm mb-1">{currentScene.subtitles.text}</p>
               {/* Highlighted Karaoke */}
               <p className="text-xl md:text-2xl font-bold text-yellow-400 drop-shadow-md bg-black/60 inline-block px-4 py-2 rounded-xl transition-all">
                   {activeSeg ? activeSeg[2] : "..."}
               </p>
          </div>
      );
  };

  const getBackgroundClass = () => {
      if (!currentScene) return 'bg-gray-900';
      const type = currentScene.background.type;
      if (type === 'whiteboard') return 'bg-gray-100';
      if (type === 'gradient' && currentScene.background.colors) {
          return `bg-gradient-to-br from-[${currentScene.background.colors[0]}] to-[${currentScene.background.colors[1]}]`;
      }
      if (type === 'celebration') return 'bg-gradient-to-r from-yellow-600 to-orange-600';
      return 'bg-gradient-to-br from-indigo-900 to-gray-900';
  };

  const renderVisuals = () => {
      if (!currentScene) return null;
      
      // Dynamic entrance animation
      const animClass = "animate-scale-in";

      if (currentScene.visual.type === 'chart') {
          return (
              <div className={`w-3/4 h-3/4 bg-white/90 rounded-xl p-4 shadow-2xl ${animClass}`}>
                  <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={CHART_DATA}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="name" />
                          <YAxis />
                          <Bar dataKey="val" fill="#4f46e5">
                            {CHART_DATA.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#4f46e5' : '#818cf8'} />
                            ))}
                          </Bar>
                      </BarChart>
                  </ResponsiveContainer>
              </div>
          );
      }
      
      if (currentScene.visual.type === 'diagram') {
          return (
              <div className={`bg-white border-2 border-gray-300 p-8 rounded-lg shadow-xl ${animClass} transform rotate-1`}>
                   <div className="flex gap-4 items-center">
                       <div className="w-20 h-20 bg-blue-100 rounded-full border-4 border-blue-500 flex items-center justify-center font-bold text-blue-700">A</div>
                       <div className="h-1 w-10 bg-gray-400"></div>
                       <div className="w-20 h-20 bg-green-100 rounded-lg border-4 border-green-500 flex items-center justify-center font-bold text-green-700">B</div>
                   </div>
                   <p className="text-center mt-4 font-mono text-sm text-gray-500">Logic Diagram</p>
              </div>
          );
      }

      // Default text/question
      return (
          <h1 className={`text-6xl font-black text-white drop-shadow-lg ${animClass}`}>
              {currentScene.visual.content}
          </h1>
      );
  };

  // --- CONTROLS ---
  const togglePlay = () => {
     if (currentTime >= (project?.totalDuration || 0)) setCurrentTime(0);
     const nextState = !isPlaying;
     setIsPlaying(nextState);
     if (!nextState) {
         window.speechSynthesis.cancel();
         setIsTalking(false);
     }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/95 backdrop-blur-xl animate-fade-in">
      <div className="w-full max-w-7xl h-[90vh] flex flex-col md:flex-row bg-gray-900 rounded-3xl overflow-hidden shadow-2xl border border-gray-800">
        
        {/* PLAYER CANVAS */}
        <div className="flex-1 flex flex-col relative bg-black overflow-hidden">
             
             {/* 1. SCENE RENDERER */}
             {project && currentScene ? (
                 <div className={`absolute inset-0 transition-colors duration-1000 ${getBackgroundClass()} flex items-center justify-center overflow-hidden`}>
                     
                     {/* Dynamic Background Elements */}
                     <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
                     {currentScene.background.type === 'celebration' && (
                         <div className="absolute inset-0 animate-pulse bg-yellow-500/20"></div>
                     )}

                     {/* Visuals Layer (Behind or Next to character) */}
                     <div className={`absolute transition-all duration-700 ${
                         currentScene.character.position === 'left' ? 'right-20 top-1/2 -translate-y-1/2' :
                         currentScene.character.position === 'right' ? 'left-20 top-1/2 -translate-y-1/2' :
                         'top-20'
                     }`}>
                         {renderVisuals()}
                     </div>

                     {/* Character Layer */}
                     <div className={`absolute bottom-0 h-[60%] w-auto aspect-[1/2] transition-all duration-1000 ${
                         currentScene.character.position === 'left' ? 'left-20' :
                         currentScene.character.position === 'right' ? 'right-20' :
                         'left-1/2 -translate-x-1/2'
                     }`}>
                         <AnimatedAvatar 
                            expression={currentScene.character.expression}
                            gesture={currentScene.character.gesture}
                            isTalking={isTalking}
                            color={project.character.appearance.mainColor}
                         />
                     </div>

                     {/* Subtitles Overlay */}
                     {showSubtitles && (
                         <div className="absolute bottom-10 left-0 w-full z-20">
                             {getSubtitles()}
                         </div>
                     )}
                 </div>
             ) : (
                 <div className="w-full h-full flex flex-col items-center justify-center text-gray-600 bg-gray-950">
                     <MonitorPlay size={64} className="mb-4 opacity-20" />
                     <p>Generate a script to preview</p>
                 </div>
             )}

             {/* 2. OVERLAY CONTROLS */}
             <div className="absolute top-0 w-full p-4 flex justify-between items-start bg-gradient-to-b from-black/80 to-transparent z-30">
                 <div className="flex items-center gap-3">
                     <div className="bg-rose-600 p-2 rounded-lg text-white font-bold text-xs">REC</div>
                     <span className="text-white font-bold">{project?.title || "Video Studio"}</span>
                 </div>
                 <button onClick={() => { window.speechSynthesis.cancel(); onClose(); }} className="text-white/70 hover:text-white"><X/></button>
             </div>

             {/* 3. BOTTOM CONTROLS */}
             <div className="absolute bottom-0 w-full bg-black/80 backdrop-blur-md p-4 z-30 border-t border-gray-800">
                 {/* Timeline */}
                 <div className="w-full h-1.5 bg-gray-700 rounded-full mb-4 cursor-pointer relative group"
                      onClick={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          const p = (e.clientX - rect.left) / rect.width;
                          if (project) {
                              setCurrentTime(p * project.totalDuration);
                              setIsPlaying(true); // Auto play on seek
                          }
                      }}
                 >
                     <div className="h-full bg-rose-500 rounded-full relative" style={{width: `${project ? (currentTime/project.totalDuration)*100 : 0}%`}}>
                         <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full shadow opacity-0 group-hover:opacity-100"></div>
                     </div>
                     {/* Scene Markers */}
                     {project?.scenes.map(s => (
                         <div key={s.id} className="absolute top-0 h-full w-0.5 bg-white/30" style={{left: `${(s.startTime/project.totalDuration)*100}%`}}></div>
                     ))}
                 </div>

                 <div className="flex justify-between items-center">
                     <div className="flex items-center gap-4">
                         <button onClick={togglePlay} className="w-10 h-10 bg-white text-black rounded-full flex items-center justify-center hover:scale-105 transition-transform">
                             {isPlaying ? <Pause size={18} fill="currentColor"/> : <Play size={18} fill="currentColor" className="ml-0.5"/>}
                         </button>
                         <span className="text-xs font-mono text-gray-400">
                             {Math.floor(currentTime)}s / {Math.floor(project?.totalDuration || 0)}s
                         </span>
                     </div>
                     
                     <div className="flex items-center gap-2">
                         <button onClick={() => setShowSubtitles(!showSubtitles)} className={`p-2 rounded hover:bg-gray-800 ${showSubtitles ? 'text-white' : 'text-gray-500'}`}>
                             <Subtitles size={20}/>
                         </button>
                         <div className="h-4 w-px bg-gray-700 mx-2"></div>
                         <button onClick={() => setPlaybackSpeed(1)} className={`text-xs font-bold px-2 py-1 rounded ${playbackSpeed===1?'bg-gray-700 text-white':'text-gray-500'}`}>1x</button>
                         <button onClick={() => setPlaybackSpeed(1.25)} className={`text-xs font-bold px-2 py-1 rounded ${playbackSpeed===1.25?'bg-gray-700 text-white':'text-gray-500'}`}>1.25x</button>
                     </div>
                 </div>
             </div>
        </div>

        {/* SIDEBAR: GENERATOR & SCRIPT */}
        <div className="w-full md:w-80 bg-gray-900 border-l border-gray-800 flex flex-col">
             <div className="p-5 border-b border-gray-800">
                 <h3 className="text-white font-bold mb-4 flex items-center gap-2 text-sm uppercase">
                     <Sparkles className="text-rose-500 w-4 h-4" /> AI Studio
                 </h3>
                 <div className="space-y-4">
                     <div>
                         <label className="block text-[10px] font-bold text-gray-500 mb-2 uppercase">Topic</label>
                         <textarea 
                             value={concept}
                             onChange={(e) => setConcept(e.target.value)}
                             placeholder="Ex: Gravity explained to a child..."
                             className="w-full bg-gray-700 border border-gray-600 rounded-xl p-3 text-white placeholder-gray-400 text-sm focus:ring-2 focus:ring-rose-500 focus:outline-none resize-none h-24 shadow-inner"
                         />
                     </div>
                     <Button 
                         onClick={generateVideo} 
                         isLoading={isGenerating} 
                         className="w-full bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white border-none shadow-lg shadow-rose-900/20"
                     >
                         <Film className="w-4 h-4 mr-2" /> Generate
                     </Button>
                 </div>
             </div>

             <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-black/20">
                 {project ? (
                     <>
                        <div className="flex items-center gap-2 mb-4 p-2 bg-gray-800 rounded-lg">
                            <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-white font-bold text-xs border-2 border-white">PN</div>
                            <div>
                                <p className="text-xs text-white font-bold">{project.character.name}</p>
                                <p className="text-[10px] text-gray-400">{project.character.role}</p>
                            </div>
                        </div>

                        {project.scenes.map((scene, idx) => (
                            <div 
                                key={scene.id}
                                onClick={() => { setCurrentTime(scene.startTime); setIsPlaying(true); }}
                                className={`p-3 rounded-xl border cursor-pointer transition-all ${
                                    currentSceneIndex === idx 
                                        ? 'bg-rose-900/20 border-rose-500/50' 
                                        : 'bg-gray-800 border-gray-700 hover:border-gray-500'
                                }`}
                            >
                                <div className="flex justify-between items-center mb-1">
                                    <span className="text-[10px] font-bold uppercase text-gray-400">{scene.title}</span>
                                    <span className="text-[10px] text-gray-500 font-mono">{scene.duration}s</span>
                                </div>
                                <p className="text-xs text-gray-300 line-clamp-2 italic border-l-2 border-rose-500 pl-2">
                                    "{scene.narration.text}"
                                </p>
                            </div>
                        ))}
                     </>
                 ) : (
                     <div className="text-center text-gray-600 mt-10 p-4">
                         <Type size={24} className="mx-auto mb-2 opacity-20"/>
                         <p className="text-xs">Script will appear here</p>
                     </div>
                 )}
             </div>

             {project && (
                 <div className="p-4 border-t border-gray-800 bg-gray-900">
                     <Button variant="secondary" className="w-full text-xs flex items-center justify-center gap-2">
                         <Download className="w-3 h-3"/> Export .MP4
                     </Button>
                 </div>
             )}
        </div>

      </div>

      <style>{`
          @keyframes wave { 0%,100% { transform: rotate(-45deg); } 50% { transform: rotate(-10deg); } }
          .animate-wave { animation: wave 2s ease-in-out infinite; }
          @keyframes head-bob { 0%,100% { transform: translate(50px, 100px); } 50% { transform: translate(50px, 102px); } }
          .animate-head-bob { animation: head-bob 0.5s ease-in-out infinite; }
          @keyframes blink { 0%,90%,100% { opacity: 1; } 95% { opacity: 0; } }
          .animate-blink { animation: blink 3s infinite; }
      `}</style>
    </div>
  );
};

export default VideoGenModal;