import React, { useState } from 'react';
import { Course, StudentGroup } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Users, BrainCircuit, TrendingUp, AlertTriangle, Sparkles } from 'lucide-react';
import Button from './Button';
import { GoogleGenAI } from "@google/genai";

interface AnalyticsViewProps {
  courses: Course[];
}

// Données mockées pour simuler une base de données d'étudiants
const MOCK_STUDENT_DATA = [
  { name: "Alex", math_score: 45, history_score: 80, physics_score: 60, weak_concepts: ["Matrices", "Vectors"] },
  { name: "Sophie", math_score: 90, history_score: 85, physics_score: 95, weak_concepts: [] },
  { name: "Thomas", math_score: 30, history_score: 40, physics_score: 55, weak_concepts: ["Integrals", "Cold War", "Mechanics"] },
  { name: "Julie", math_score: 65, history_score: 70, physics_score: 40, weak_concepts: ["Relativity", "Matrices"] },
  { name: "Karim", math_score: 50, history_score: 60, physics_score: 50, weak_concepts: ["Vectors", "Key Dates"] },
  { name: "Lea", math_score: 85, history_score: 90, physics_score: 75, weak_concepts: ["Quantum"] },
];

const AnalyticsView: React.FC<AnalyticsViewProps> = ({ courses }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [studentGroups, setStudentGroups] = useState<StudentGroup[]>([]);

  // Préparation des données pour le graphique
  const chartData = courses.map(course => {
    // Simuler des taux de réussite variables basés sur le titre (pour que ce soit cohérent)
    let successRate = 0;
    if (course.title.includes("Math")) successRate = 58;
    else if (course.title.includes("Physics")) successRate = 65;
    else if (course.title.includes("History")) successRate = 82;
    else successRate = Math.floor(Math.random() * 40) + 50;

    return {
      name: course.title.length > 15 ? course.title.substring(0, 12) + '...' : course.title,
      fullTitle: course.title,
      successRate: successRate,
      students: Math.floor(Math.random() * 20) + 10
    };
  });

  const getBarColor = (rate: number) => {
    if (rate >= 80) return '#10b981'; // emerald-500
    if (rate >= 60) return '#f59e0b'; // amber-500
    return '#ef4444'; // red-500
  };

  const handleGenerateGroups = async () => {
    setIsGenerating(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const prompt = `Act as a pedagogical expert. Here is recent student data: 
      ${JSON.stringify(MOCK_STUDENT_DATA)}.
      
      Analyze these results and suggest 3 study groups for targeted review sessions.
      Groups must bring together students with similar difficulties.
      
      Expected JSON format:
      {
        "groups": [
          {
            "name": "Creative Group Name",
            "focus": "Concepts to review (ex: Linear Algebra)",
            "students": ["Name 1", "Name 2"],
            "reason": "Why these students are together (max 10 words)",
            "color": "bg-red-100 text-red-700" (choose between red/amber/blue/green based on urgency)
          }
        ]
      }
      Respond in English.`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: { responseMimeType: 'application/json' }
      });

      const text = response.text;
      if (text) {
        const result = JSON.parse(text);
        if (result.groups) {
          setStudentGroups(result.groups);
        }
      }
    } catch (error) {
      console.error("Error generating groups", error);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
           <div>
             <p className="text-gray-500 text-sm font-medium">Global Success Rate</p>
             <h3 className="text-3xl font-bold text-gray-900 mt-1">68%</h3>
             <p className="text-green-600 text-xs flex items-center mt-2"><TrendingUp className="w-3 h-3 mr-1"/> +4% this month</p>
           </div>
           <div className="bg-blue-50 p-3 rounded-full">
             <TrendingUp className="w-6 h-6 text-blue-600" />
           </div>
        </div>
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
           <div>
             <p className="text-gray-500 text-sm font-medium">Students at Risk</p>
             <h3 className="text-3xl font-bold text-gray-900 mt-1">5</h3>
             <p className="text-red-500 text-xs mt-2">Need intervention</p>
           </div>
           <div className="bg-red-50 p-3 rounded-full">
             <AlertTriangle className="w-6 h-6 text-red-600" />
           </div>
        </div>
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
           <div>
             <p className="text-gray-500 text-sm font-medium">Hardest Concept</p>
             <h3 className="text-xl font-bold text-gray-900 mt-1">Matrices</h3>
             <p className="text-gray-400 text-xs mt-2">Error rate: 65%</p>
           </div>
           <div className="bg-amber-50 p-3 rounded-full">
             <BrainCircuit className="w-6 h-6 text-amber-600" />
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Chart Section */}
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <h3 className="text-lg font-bold text-gray-900 mb-6">Success by Course</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fill: '#6b7280', fontSize: 12}} 
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fill: '#6b7280', fontSize: 12}} 
                />
                <Tooltip 
                  cursor={{fill: '#f9fafb'}}
                  contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'}}
                />
                <Bar dataKey="successRate" radius={[4, 4, 0, 0]} barSize={40}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={getBarColor(entry.successRate)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI Grouping Section */}
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col">
          <div className="flex justify-between items-start mb-6">
             <div>
               <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                 <Sparkles className="w-5 h-5 text-purple-600" />
                 AI Suggested Groups
               </h3>
               <p className="text-sm text-gray-500 mt-1">Analyzing errors to create review groups.</p>
             </div>
             <Button 
                onClick={handleGenerateGroups} 
                isLoading={isGenerating} 
                size="sm"
                className="bg-purple-600 hover:bg-purple-700"
              >
                {studentGroups.length > 0 ? 'Refresh' : 'Generate Groups'}
             </Button>
          </div>

          <div className="flex-1 overflow-y-auto pr-2 space-y-4 max-h-[300px]">
            {studentGroups.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 bg-gray-50 rounded-lg border border-dashed border-gray-300">
                <Users className="w-10 h-10 text-gray-300 mb-3" />
                <p className="text-gray-500 text-sm">Click generate to analyze student results and form groups.</p>
              </div>
            ) : (
              studentGroups.map((group, idx) => (
                <div key={idx} className="border border-gray-100 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-2">
                    <span className={`px-2 py-1 rounded text-xs font-bold ${group.color.includes('red') ? 'bg-red-100 text-red-700' : group.color.includes('amber') ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'}`}>
                      {group.name}
                    </span>
                    <span className="text-xs text-gray-400">{group.students.length} students</span>
                  </div>
                  <p className="text-sm font-semibold text-gray-800 mb-1">Focus: {group.focus}</p>
                  <p className="text-xs text-gray-500 mb-3 italic">"{group.reason}"</p>
                  <div className="flex flex-wrap gap-2">
                    {group.students.map((student, i) => (
                      <span key={i} className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        {student}
                      </span>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsView;