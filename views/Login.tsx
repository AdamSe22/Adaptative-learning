import React, { useEffect, useState } from 'react';
import { UserRole } from '../types';
import { BookOpen, GraduationCap, Users, ArrowRight, Zap, Cpu, Terminal, ShieldCheck, ChevronRight } from 'lucide-react';

interface LoginProps {
  onLogin: (role: UserRole) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="min-h-screen bg-[#050505] text-white flex items-center justify-center p-4 relative overflow-hidden font-sans selection:bg-cyan-500 selection:text-black">
      
      {/* --- CSS ANIMATIONS --- */}
      <style>{`
        @keyframes grid-move {
          0% { transform: perspective(500px) rotateX(60deg) translateY(0) translateZ(-200px); }
          100% { transform: perspective(500px) rotateX(60deg) translateY(60px) translateZ(-200px); }
        }
        .animate-grid {
          animation: grid-move 3s linear infinite;
        }
        @keyframes scanline {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100%); }
        }
        .animate-scanline {
          animation: scanline 8s linear infinite;
        }
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        .animate-float {
          animation: float 6s ease-in-out infinite;
        }
        .clip-corner {
          clip-path: polygon(0 0, 100% 0, 100% 85%, 90% 100%, 0 100%);
        }
      `}</style>

      {/* --- BACKGROUND LAYERS --- */}
      
      {/* 1. Deep Space Noise */}
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 pointer-events-none"></div>
      
      {/* 2. Cyberpunk Grid Floor */}
      <div className="absolute bottom-0 left-[-50%] right-[-50%] h-[60vh] overflow-hidden pointer-events-none opacity-40">
        <div className="w-full h-[200%] bg-[linear-gradient(to_right,rgba(6,182,212,0.3)_1px,transparent_1px),linear-gradient(to_bottom,rgba(6,182,212,0.3)_1px,transparent_1px)] bg-[size:60px_60px] animate-grid origin-top"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-transparent to-transparent"></div>
      </div>

      {/* 3. Ambient Glows */}
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-purple-600/20 rounded-full blur-[120px] animate-pulse"></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-cyan-600/20 rounded-full blur-[120px] animate-pulse delay-700"></div>

      {/* --- MAIN CARD CONTAINER --- */}
      <div className={`max-w-6xl w-full grid grid-cols-1 lg:grid-cols-2 gap-0 z-10 bg-[#0a0a0a]/80 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden shadow-[0_0_100px_-30px_rgba(6,182,212,0.3)] transition-all duration-1000 transform ${mounted ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
        
        {/* --- LEFT PANEL: BRANDING --- */}
        <div className="relative p-10 lg:p-16 flex flex-col justify-between overflow-hidden group border-b lg:border-b-0 lg:border-r border-white/5 bg-gradient-to-br from-gray-900/50 to-black/50">
          
          {/* Decorative Scanline */}
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-cyan-500/5 to-transparent h-[20%] w-full animate-scanline pointer-events-none"></div>
          
          <div className="relative z-10">
             <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/30 border border-cyan-500/30 text-cyan-400 text-xs font-mono tracking-widest mb-8">
                <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse"></div>
                SYSTEM ONLINE
             </div>

             <div className="mb-8 animate-float">
                <div className="w-20 h-20 bg-gradient-to-tr from-cyan-500 to-blue-600 rounded-2xl flex items-center justify-center shadow-[0_0_40px_-10px_rgba(6,182,212,0.6)] relative">
                    <BookOpen size={40} className="text-white relative z-10" />
                    <div className="absolute inset-0 bg-cyan-400/30 blur-lg rounded-2xl animate-pulse"></div>
                </div>
             </div>

             <h1 className="text-5xl lg:text-7xl font-black text-white mb-6 tracking-tighter leading-none">
               ADAPT<br />
               <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500 animate-gradient-x">LEARN</span>
             </h1>
             
             <p className="text-lg text-gray-400 max-w-sm leading-relaxed border-l-2 border-cyan-500/30 pl-4">
               The next-generation learning interface. Adaptive. Intelligent. Limitless.
             </p>
          </div>

          <div className="relative z-10 mt-12 flex items-center gap-4 text-xs font-mono text-gray-500">
             <div className="flex items-center gap-1">
                <Cpu size={14} />
                <span>AI CORE: ACTIVE</span>
             </div>
             <div className="h-3 w-px bg-gray-700"></div>
             <div className="flex items-center gap-1">
                <ShieldCheck size={14} />
                <span>SECURE CONN</span>
             </div>
          </div>

          {/* Background Tech Circle */}
          <div className="absolute -bottom-24 -left-24 w-96 h-96 border border-white/5 rounded-full flex items-center justify-center opacity-30 animate-[spin_10s_linear_infinite]">
             <div className="w-[90%] h-[90%] border border-white/5 rounded-full border-dashed"></div>
          </div>
        </div>

        {/* --- RIGHT PANEL: LOGIN CONTROLS --- */}
        <div className="relative p-10 lg:p-16 flex flex-col justify-center bg-[#050505]">
          
          <div className="mb-10">
            <h2 className="text-2xl font-bold text-white mb-2 flex items-center gap-2">
              <Terminal className="text-purple-500" size={24} />
              <span className="tracking-tight">Identity Verification</span>
            </h2>
            <p className="text-gray-500 text-sm">Select your access protocol level.</p>
          </div>

          <div className="space-y-6">
            
            {/* Student Button */}
            <button
              onClick={() => onLogin('student')}
              className="group w-full relative h-32 perspective-1000 focus:outline-none"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-cyan-900/20 to-blue-900/20 rounded-2xl transform transition-transform duration-300 group-hover:scale-[1.02] group-hover:shadow-[0_0_30px_-5px_rgba(6,182,212,0.3)] border border-cyan-500/20 group-hover:border-cyan-400 clip-corner"></div>
              <div className="relative h-full flex items-center p-6 text-left">
                 <div className="w-16 h-16 rounded-xl bg-cyan-950/50 border border-cyan-500/30 flex items-center justify-center mr-6 group-hover:bg-cyan-500 group-hover:text-black transition-colors duration-300 shadow-inner">
                    <GraduationCap size={32} className="text-cyan-400 group-hover:text-black transition-colors" />
                 </div>
                 <div className="flex-1">
                    <h3 className="text-xl font-bold text-white group-hover:text-cyan-300 transition-colors flex items-center gap-2">
                        STUDENT_ACCESS
                        <ArrowRight size={16} className="opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300 text-cyan-400" />
                    </h3>
                    <p className="text-cyan-200/50 text-xs font-mono mt-1 group-hover:text-cyan-100/80">
                        View courses • Track XP • Engage
                    </p>
                 </div>
                 <div className="absolute top-4 right-4">
                    <div className="w-2 h-2 bg-cyan-500 rounded-full opacity-50 group-hover:opacity-100 group-hover:animate-ping"></div>
                 </div>
              </div>
            </button>

            {/* Teacher Button */}
            <button
              onClick={() => onLogin('teacher')}
              className="group w-full relative h-32 perspective-1000 focus:outline-none"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-purple-900/20 to-pink-900/20 rounded-2xl transform transition-transform duration-300 group-hover:scale-[1.02] group-hover:shadow-[0_0_30px_-5px_rgba(236,72,153,0.3)] border border-purple-500/20 group-hover:border-purple-400 clip-corner"></div>
              <div className="relative h-full flex items-center p-6 text-left">
                 <div className="w-16 h-16 rounded-xl bg-purple-950/50 border border-purple-500/30 flex items-center justify-center mr-6 group-hover:bg-purple-500 group-hover:text-black transition-colors duration-300 shadow-inner">
                    <Users size={32} className="text-purple-400 group-hover:text-black transition-colors" />
                 </div>
                 <div className="flex-1">
                    <h3 className="text-xl font-bold text-white group-hover:text-purple-300 transition-colors flex items-center gap-2">
                        TEACHER_ADMIN
                        <ArrowRight size={16} className="opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300 text-purple-400" />
                    </h3>
                    <p className="text-purple-200/50 text-xs font-mono mt-1 group-hover:text-purple-100/80">
                        Manage content • Analytics • AI Tools
                    </p>
                 </div>
                 <div className="absolute top-4 right-4">
                    <div className="w-2 h-2 bg-purple-500 rounded-full opacity-50 group-hover:opacity-100 group-hover:animate-ping"></div>
                 </div>
              </div>
            </button>

          </div>

          <div className="mt-10 flex items-center justify-between pt-6 border-t border-gray-800">
             <div className="text-xs text-gray-600 font-mono">
                <span className="text-gray-400">SESSION ID:</span> {Math.random().toString(36).substring(7).toUpperCase()}
             </div>
             <div className="flex gap-2">
                <div className="w-1 h-4 bg-gray-800 rounded-full"></div>
                <div className="w-1 h-4 bg-gray-800 rounded-full"></div>
                <div className="w-1 h-4 bg-cyan-500 rounded-full animate-pulse"></div>
             </div>
          </div>

        </div>
      </div>
      
      {/* Bottom Footer Info */}
      <div className="absolute bottom-4 text-[10px] text-gray-600 font-mono flex items-center gap-4">
         <span>ADAPTLEARN v4.0.2</span>
         <span>•</span>
         <span>POWERED BY GEMINI AI</span>
      </div>

    </div>
  );
};

export default Login;