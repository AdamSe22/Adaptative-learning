import React, { useState } from 'react';
import { Course } from '../../types';
import { X, FlaskConical, Play, RotateCcw, Activity } from 'lucide-react';
import Button from '../Button';
import { GoogleGenAI } from "@google/genai";

interface VirtualLabModalProps {
  courses: Course[];
  onClose: () => void;
}

const EXPERIMENTS = [
  { id: 'chem_acid_base', title: 'Acid-Base Titration', subject: 'Chemistry', description: 'Mix HCl and NaOH to observe neutralization.' },
  { id: 'phys_projectile', title: 'Projectile Motion', subject: 'Physics', description: 'Launch an object with variable angle and speed.' },
  { id: 'bio_photosynthesis', title: 'Photosynthesis', subject: 'Biology', description: 'Test the effect of light on O2 production.' },
];

const VirtualLabModal: React.FC<VirtualLabModalProps> = ({ courses, onClose }) => {
  const [selectedExp, setSelectedExp] = useState<typeof EXPERIMENTS[0] | null>(null);
  
  // Simulation State
  const [param1, setParam1] = useState(50); // Generic param 1 (e.g., Volume, Angle)
  const [param2, setParam2] = useState(50); // Generic param 2 (e.g., Concentration, Speed)
  const [simulationResult, setSimulationResult] = useState<string | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  const runSimulation = async () => {
    if (!selectedExp) return;
    setIsSimulating(true);
    setSimulationResult(null);

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const prompt = `Simulate a lab experiment: "${selectedExp.title}".
        Parameter 1 (ex: Volume/Angle/Intensity): ${param1}%.
        Parameter 2 (ex: Concentration/Speed/CO2): ${param2}%.
        
        Generate a realistic scientific result.
        Response Format in English:
        1. Visual Observation (what is seen).
        2. Measured Data (simulated figures).
        3. Brief Conclusion.
        
        Be precise and use appropriate scientific jargon.`;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt
        });
        
        setSimulationResult(response.text || "Simulation error.");
    } catch (e) {
        setSimulationResult("Simulation server offline.");
    } finally {
        setIsSimulating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fade-in">
      <div className="bg-gray-900 w-full max-w-5xl h-[90vh] rounded-3xl overflow-hidden flex flex-col border border-gray-700 shadow-2xl">
        
        {/* Header */}
        <div className="h-16 bg-gray-800 border-b border-gray-700 flex items-center justify-between px-6">
            <div className="flex items-center gap-3">
                <div className="bg-emerald-500/20 p-2 rounded-lg">
                    <FlaskConical className="text-emerald-400" />
                </div>
                <h2 className="text-xl font-bold text-white">AI Virtual Lab</h2>
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-white p-2 hover:bg-gray-700 rounded-full"><X /></button>
        </div>

        <div className="flex-1 flex overflow-hidden">
            {/* Sidebar Experiments */}
            <div className="w-80 bg-gray-900 border-r border-gray-800 flex flex-col p-4 overflow-y-auto">
                <h3 className="text-gray-400 text-xs font-bold uppercase mb-4 tracking-wider">Available Experiments</h3>
                <div className="space-y-3">
                    {EXPERIMENTS.map(exp => (
                        <button 
                            key={exp.id}
                            onClick={() => { setSelectedExp(exp); setSimulationResult(null); }}
                            className={`w-full p-4 rounded-xl text-left border transition-all ${selectedExp?.id === exp.id ? 'bg-emerald-900/30 border-emerald-500/50 shadow-lg' : 'bg-gray-800 border-gray-700 hover:bg-gray-750'}`}
                        >
                            <span className="text-xs font-bold text-emerald-400">{exp.subject}</span>
                            <h4 className="text-white font-bold">{exp.title}</h4>
                            <p className="text-gray-400 text-xs mt-1 line-clamp-2">{exp.description}</p>
                        </button>
                    ))}
                </div>
            </div>

            {/* Main Lab Area */}
            <div className="flex-1 bg-gray-950 relative flex flex-col">
                {selectedExp ? (
                    <>
                        {/* Visualizer Placeholder */}
                        <div className="flex-1 flex items-center justify-center relative overflow-hidden bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-gray-800 to-gray-950">
                            {/* Grid Background */}
                            <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20"></div>
                            
                            {isSimulating ? (
                                <div className="flex flex-col items-center animate-pulse">
                                    <FlaskConical size={64} className="text-emerald-500 mb-4 animate-bounce" />
                                    <p className="text-emerald-400 font-mono">Calculating simulation...</p>
                                </div>
                            ) : simulationResult ? (
                                <div className="max-w-2xl bg-gray-900/90 border border-emerald-500/30 p-8 rounded-2xl backdrop-blur-xl shadow-2xl animate-scale-in mx-4 max-h-[400px] overflow-y-auto">
                                    <h3 className="text-emerald-400 font-bold mb-4 flex items-center gap-2"><Activity /> Analysis Results</h3>
                                    <div className="prose prose-invert prose-sm">
                                        {simulationResult.split('\n').map((line, i) => (
                                            <p key={i} className="text-gray-300 mb-2">{line}</p>
                                        ))}
                                    </div>
                                    <Button onClick={() => setSimulationResult(null)} size="sm" className="mt-6 bg-gray-700 hover:bg-gray-600">New Experiment</Button>
                                </div>
                            ) : (
                                <div className="text-center opacity-30">
                                    <FlaskConical size={100} className="mx-auto mb-4" />
                                    <h3 className="text-2xl font-bold">Ready to experiment</h3>
                                </div>
                            )}
                        </div>

                        {/* Controls Panel */}
                        <div className="h-64 bg-gray-900 border-t border-gray-800 p-6 flex gap-8">
                            <div className="flex-1 space-y-6">
                                <div>
                                    <div className="flex justify-between text-gray-400 text-sm mb-2">
                                        <span>Parameter A (ex: Quantity)</span>
                                        <span className="text-white font-mono">{param1}</span>
                                    </div>
                                    <input 
                                        type="range" min="0" max="100" value={param1} onChange={(e) => setParam1(parseInt(e.target.value))}
                                        className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                                    />
                                </div>
                                <div>
                                    <div className="flex justify-between text-gray-400 text-sm mb-2">
                                        <span>Parameter B (ex: Intensity)</span>
                                        <span className="text-white font-mono">{param2}</span>
                                    </div>
                                    <input 
                                        type="range" min="0" max="100" value={param2} onChange={(e) => setParam2(parseInt(e.target.value))}
                                        className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                                    />
                                </div>
                            </div>
                            
                            <div className="w-64 flex flex-col justify-center gap-3 border-l border-gray-800 pl-8">
                                <Button 
                                    onClick={runSimulation} 
                                    disabled={isSimulating}
                                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-4 rounded-xl font-bold text-lg shadow-lg shadow-emerald-900/20"
                                >
                                    <Play className="inline mr-2" fill="currentColor" /> Start
                                </Button>
                                <Button 
                                    onClick={() => { setParam1(50); setParam2(50); setSimulationResult(null); }}
                                    variant="secondary" 
                                    className="w-full bg-gray-800 border-gray-700 text-gray-400 hover:text-white"
                                >
                                    <RotateCcw className="inline mr-2 w-4 h-4" /> Reset
                                </Button>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-gray-500">
                        <p>Select an experiment to start</p>
                    </div>
                )}
            </div>
        </div>
      </div>
    </div>
  );
};

export default VirtualLabModal;