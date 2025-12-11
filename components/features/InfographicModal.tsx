import React, { useState, useRef } from 'react';
import { Course } from '../../types';
import { Download, Palette, Layout, Sparkles, Image as ImageIcon, Zap, BookOpen, Target, ArrowRight, CheckCircle, Lightbulb, Activity, Globe, Heart, Shield, Award } from 'lucide-react';
import Button from '../Button';
import { GoogleGenAI } from "@google/genai";

interface InfographicModalProps {
  courses: Course[];
  onClose: () => void;
}

interface InfographicSection {
  title: string;
  content: string;
  icon: string;
  data?: string;
}

interface InfographicData {
  title: string;
  subtitle?: string;
  sections: InfographicSection[];
  layout: 'vertical' | 'grid' | 'timeline';
  colorScheme: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    text: string;
  };
  callToAction: string;
}

// Helper to map string icon names to Lucide components
const getIconComponent = (iconName: string, className: string) => {
  const name = iconName.toLowerCase();
  if (name.includes('bulb') || name.includes('idea')) return <Lightbulb className={className} />;
  if (name.includes('target') || name.includes('goal')) return <Target className={className} />;
  if (name.includes('check') || name.includes('success')) return <CheckCircle className={className} />;
  if (name.includes('chart') || name.includes('graph') || name.includes('data')) return <Activity className={className} />;
  if (name.includes('world') || name.includes('globe')) return <Globe className={className} />;
  if (name.includes('heart') || name.includes('health')) return <Heart className={className} />;
  if (name.includes('shield') || name.includes('security')) return <Shield className={className} />;
  if (name.includes('award') || name.includes('trophy')) return <Award className={className} />;
  if (name.includes('book')) return <BookOpen className={className} />;
  if (name.includes('zap') || name.includes('energy')) return <Zap className={className} />;
  // Default
  return <Sparkles className={className} />;
};

const InfographicModal: React.FC<InfographicModalProps> = ({ courses, onClose }) => {
  const [topic, setTopic] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [data, setData] = useState<InfographicData | null>(null);
  const [selectedLayout, setSelectedLayout] = useState<'vertical' | 'grid' | 'timeline'>('vertical');

  const canvasRef = useRef<HTMLDivElement>(null);

  const generateInfographic = async () => {
    if (!topic.trim()) return;
    setIsGenerating(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `Create an EDUCATIONAL INFOGRAPHIC for the topic: "${topic}".
      
      Generate a strict JSON with this structure:
      {
        "title": "Short and impactful title",
        "subtitle": "Explanatory subtitle in one sentence",
        "sections": [
          {
            "title": "Section title",
            "content": "Summarized content (max 20 words)",
            "icon": "keyword for icon (ex: target, bulb, chart, globe, shield)",
            "data": "key figure if relevant (ex: '85%')"
          }
        ],
        "layout": "vertical", 
        "colorScheme": {
          "primary": "#HexCode (Dominant)",
          "secondary": "#HexCode (Secondary)",
          "accent": "#HexCode (Accent/Buttons)",
          "background": "#HexCode (Often light or very dark)",
          "text": "#HexCode (Strong contrast)"
        },
        "callToAction": "Conclusion phrase"
      }
      
      Create between 4 and 6 sections. Choose harmonious and modern colors adapted to the topic.
      Respond in English.`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: { responseMimeType: 'application/json' }
      });

      const result = JSON.parse(response.text || '{}');
      if (result.title) {
        setData({
             ...result,
             layout: selectedLayout // Override AI layout with user selection initially if needed, or stick to AI
        });
      }

    } catch (e) {
      console.error(e);
      alert("Error during generation. Please retry.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExport = () => {
      alert("Downloading high-resolution image (Simulation)...");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fade-in">
      <div className="bg-gray-50 w-full max-w-6xl h-[90vh] rounded-3xl overflow-hidden flex flex-col md:flex-row shadow-2xl border border-gray-700">
        
        {/* LEFT SIDEBAR: CONTROLS */}
        <div className="w-full md:w-80 bg-white border-r border-gray-200 flex flex-col p-6 z-10 shadow-lg">
            <div className="mb-8">
                <h2 className="text-xl font-bold flex items-center gap-2 text-indigo-600 mb-1">
                    <Palette className="w-5 h-5" /> Infographic AI
                </h2>
                <p className="text-gray-400 text-xs">Turn concepts into visuals</p>
            </div>

            <div className="space-y-6 flex-1">
                <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Topic</label>
                    <textarea 
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        placeholder="Ex: Photosynthesis process, French Revolution timeline, Newton's Laws..."
                        className="w-full bg-white border border-gray-300 rounded-xl p-3 text-gray-900 placeholder-gray-500 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none resize-none h-24"
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Layout</label>
                    <div className="grid grid-cols-3 gap-2">
                        <button 
                            onClick={() => setSelectedLayout('vertical')}
                            className={`p-2 rounded-lg border flex flex-col items-center gap-1 transition-all ${selectedLayout === 'vertical' ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-gray-200 text-gray-400 hover:bg-gray-50'}`}
                        >
                            <Layout className="w-4 h-4 rotate-90" />
                            <span className="text-[10px] font-bold">List</span>
                        </button>
                        <button 
                            onClick={() => setSelectedLayout('grid')}
                            className={`p-2 rounded-lg border flex flex-col items-center gap-1 transition-all ${selectedLayout === 'grid' ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-gray-200 text-gray-400 hover:bg-gray-50'}`}
                        >
                            <Layout className="w-4 h-4" />
                            <span className="text-[10px] font-bold">Grid</span>
                        </button>
                        <button 
                            onClick={() => setSelectedLayout('timeline')}
                            className={`p-2 rounded-lg border flex flex-col items-center gap-1 transition-all ${selectedLayout === 'timeline' ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-gray-200 text-gray-400 hover:bg-gray-50'}`}
                        >
                            <ArrowRight className="w-4 h-4" />
                            <span className="text-[10px] font-bold">Time</span>
                        </button>
                    </div>
                </div>

                <Button 
                    onClick={generateInfographic} 
                    isLoading={isGenerating} 
                    className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 shadow-lg shadow-indigo-200"
                >
                    <Sparkles className="w-4 h-4 mr-2" /> Generate
                </Button>
            </div>

            <div className="mt-auto pt-6 border-t border-gray-100">
                <Button variant="secondary" onClick={onClose} className="w-full">Close</Button>
            </div>
        </div>

        {/* RIGHT PREVIEW AREA */}
        <div className="flex-1 bg-gray-100 relative overflow-hidden flex flex-col">
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/graphy.png')] opacity-50 pointer-events-none"></div>

            {/* Toolbar */}
            <div className="h-16 border-b border-gray-200 bg-white/80 backdrop-blur px-6 flex justify-between items-center z-10">
                 <div className="flex items-center gap-2">
                     <ImageIcon className="text-gray-400 w-5 h-5" />
                     <span className="text-sm font-bold text-gray-600">Preview</span>
                 </div>
                 {data && (
                     <div className="flex gap-2">
                         <Button size="sm" onClick={handleExport} className="bg-gray-800 text-white hover:bg-gray-700">
                             <Download className="w-4 h-4 mr-2" /> Export
                         </Button>
                     </div>
                 )}
            </div>

            {/* Canvas */}
            <div className="flex-1 overflow-y-auto p-8 flex justify-center">
                {data ? (
                    <div 
                        ref={canvasRef}
                        className="w-full max-w-2xl bg-white shadow-2xl rounded-none overflow-hidden transition-all duration-500 animate-scale-in"
                        style={{ backgroundColor: data.colorScheme.background }}
                    >
                        {/* Header */}
                        <div 
                            className="p-12 text-center"
                            style={{ backgroundColor: data.colorScheme.primary, color: data.colorScheme.background }}
                        >
                            <h1 className="text-4xl font-black mb-4 uppercase tracking-tight leading-none">{data.title}</h1>
                            <p className="text-lg opacity-90 font-medium max-w-lg mx-auto border-t border-white/30 pt-4">{data.subtitle}</p>
                        </div>

                        {/* Content Body */}
                        <div className={`p-12 ${
                            selectedLayout === 'grid' ? 'grid grid-cols-2 gap-8' : 
                            selectedLayout === 'timeline' ? 'space-y-0' : 
                            'space-y-8' // vertical
                        }`}>
                            {data.sections.map((section, idx) => (
                                <div 
                                    key={idx} 
                                    className={`relative flex ${selectedLayout === 'timeline' ? 'pb-8 last:pb-0' : 'flex-col items-center text-center'}`}
                                >
                                    {/* Timeline Connector */}
                                    {selectedLayout === 'timeline' && (
                                        <div className="absolute left-[27px] top-10 bottom-0 w-1 bg-gray-200 last:hidden"></div>
                                    )}

                                    {/* Icon */}
                                    <div 
                                        className={`w-14 h-14 rounded-full flex items-center justify-center shrink-0 shadow-lg mb-4 ${selectedLayout === 'timeline' ? 'mr-6 mb-0 z-10' : ''}`}
                                        style={{ backgroundColor: data.colorScheme.secondary, color: data.colorScheme.background }}
                                    >
                                        {getIconComponent(section.icon, "w-7 h-7")}
                                    </div>

                                    {/* Text Content */}
                                    <div className={`bg-white/50 p-6 rounded-xl border border-black/5 w-full ${selectedLayout !== 'timeline' ? 'shadow-sm' : ''}`}>
                                        <h3 
                                            className="font-bold text-xl mb-2"
                                            style={{ color: data.colorScheme.text }}
                                        >
                                            {section.title}
                                        </h3>
                                        <p className="text-sm opacity-70 leading-relaxed mb-3" style={{ color: data.colorScheme.text }}>
                                            {section.content}
                                        </p>
                                        {section.data && (
                                            <div 
                                                className="inline-block px-3 py-1 rounded font-mono font-bold text-sm"
                                                style={{ backgroundColor: data.colorScheme.accent, color: data.colorScheme.background }}
                                            >
                                                {section.data}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Footer */}
                        <div 
                            className="p-8 text-center"
                            style={{ backgroundColor: data.colorScheme.secondary, color: data.colorScheme.background }}
                        >
                            <h4 className="font-bold text-xl uppercase tracking-widest">{data.callToAction}</h4>
                            <div className="mt-4 flex justify-center items-center gap-2 opacity-60 text-xs">
                                <Sparkles className="w-3 h-3" /> Generated by AdaptLearn AI
                            </div>
                        </div>

                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center h-full text-gray-400">
                        <Palette className="w-16 h-16 mb-4 opacity-20" />
                        <p className="text-lg font-medium">Enter a topic to generate</p>
                    </div>
                )}
            </div>

        </div>
      </div>
    </div>
  );
};

export default InfographicModal;