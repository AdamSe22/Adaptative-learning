import React, { useState, useRef } from 'react';
import { Course, User, Question, Flashcard, MatchPair, TrueFalseQuestion, FillBlankQuestion, CourseStructure } from '../types';
import { Plus, Trash2, Edit2, Upload, File, X, Book, Sparkles, BrainCircuit, Layers, LayoutGrid, BarChart3, CheckCircle, RefreshCw, Eye, ArrowLeft, Gamepad2, Zap, FileText, Printer, AlertTriangle } from 'lucide-react';
import Button from '../components/Button';
import Input from '../components/Input';
import AnalyticsView from '../components/AnalyticsView';
import { GoogleGenAI } from "@google/genai";

interface TeacherDashboardProps {
  user: User;
  courses: Course[];
  setCourses: React.Dispatch<React.SetStateAction<Course[]>>;
  onLogout: () => void;
}

// Helper to safely parse JSON from AI response
const cleanAndParseJson = (text: string | undefined) => {
  if (!text) return {};
  try {
    // Remove markdown code blocks if present
    let cleaned = text.trim();
    if (cleaned.startsWith('```json')) {
      cleaned = cleaned.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    } else if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }
    return JSON.parse(cleaned);
  } catch (e) {
    console.error("JSON Parsing Error:", e);
    return {};
  }
};

const TeacherDashboard: React.FC<TeacherDashboardProps> = ({ user, courses, setCourses, onLogout }) => {
  const [activeTab, setActiveTab] = useState<'courses' | 'analytics'>('courses');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentCourse, setCurrentCourse] = useState<Partial<Course>>({});
  const [isEditing, setIsEditing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form State
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formCategory, setFormCategory] = useState('');
  const [formFile, setFormFile] = useState<File | null>(null);
  
  // Content Generation State
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStatus, setGenerationStatus] = useState<string>("");
  const [generationError, setGenerationError] = useState<string | null>(null);
  
  // Generated Data Holders
  const [genQuiz, setGenQuiz] = useState<Question[]>([]);
  const [genFlashcards, setGenFlashcards] = useState<Flashcard[]>([]);
  const [genMatch, setGenMatch] = useState<MatchPair[]>([]);
  const [genTrueFalse, setGenTrueFalse] = useState<TrueFalseQuestion[]>([]);
  const [genFillBlank, setGenFillBlank] = useState<FillBlankQuestion[]>([]);
  const [genStructure, setGenStructure] = useState<CourseStructure | null>(null);

  const openModal = (course?: Course) => {
    if (course) {
      setIsEditing(true);
      setCurrentCourse(course);
      setFormTitle(course.title);
      setFormDesc(course.description);
      setFormCategory(course.category);
      setFormFile(null);
      // Load existing content
      setGenQuiz(course.quiz || []);
      setGenFlashcards(course.flashcards || []);
      setGenMatch(course.matchPairs || []);
      setGenTrueFalse(course.trueFalseQuestions || []);
      setGenFillBlank(course.fillBlankQuestions || []);
      setGenStructure(course.structuredContent || null);
    } else {
      setIsEditing(false);
      setCurrentCourse({});
      setFormTitle('');
      setFormDesc('');
      setFormCategory('');
      setFormFile(null);
      setGenQuiz([]);
      setGenFlashcards([]);
      setGenMatch([]);
      setGenTrueFalse([]);
      setGenFillBlank([]);
      setGenStructure(null);
    }
    setGenerationStatus("");
    setGenerationError(null);
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure you want to delete this course?')) {
      setCourses(prev => prev.filter(c => c.id !== id));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFormFile(e.target.files[0]);
    }
  };

  // Convert File to Base64 for Gemini
  const fileToGenerativePart = async (file: File) => {
    const base64EncodedDataPromise = new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
      reader.readAsDataURL(file);
    });
    return {
      inlineData: { data: await base64EncodedDataPromise, mimeType: file.type },
    };
  };

  const handleGenerateFullContent = async () => {
    if (!formFile && !formDesc) {
      alert("Please upload a PDF or provide a description.");
      return;
    }
    setIsGenerating(true);
    setGenerationError(null);
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      // Prepare Base Context (File or Text)
      let baseContextPart: any;
      if (formFile) {
          baseContextPart = await fileToGenerativePart(formFile);
      } else {
          baseContextPart = { text: `Course Context: Title: ${formTitle}, Description: ${formDesc}` };
      }

      // --- STEP 1: STRUCTURE (Heavy Text) ---
      setGenerationStatus("1/2 : Analyzing Structure...");
      
      const structurePrompt = { text: `
        Act as an expert instructional designer.
        Analyze this content deeply.
        
        Generate a strict JSON containing the COURSE STRUCTURE:
        {
          "structuredContent": {
              "title": "Optimized Title",
              "description": "Engaging Summary",
              "estimatedTime": "ex: 2h 30min",
              "summary": "Global Synthesis",
              "glossary": [{ "term": "...", "definition": "..." }],
              "chapters": [
                 {
                   "id": 1, "title": "...", 
                   "sections": [
                      {
                         "id": "1.1", "title": "...", 
                         "content": "COMPLETE EXPLANATORY CONTENT in Markdown format. Use headings, lists, bold. Min 300 words per section.",
                         "keyPoints": ["point 1", "point 2"],
                         "difficulty": "easy"
                      }
                   ]
                 }
              ]
          }
        }
        Ensure all content is in ENGLISH and valid JSON.
      `};

      const structureResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [baseContextPart, structurePrompt] },
        config: { responseMimeType: 'application/json' }
      });

      const structureData = cleanAndParseJson(structureResponse.text);
      if (structureData.structuredContent) {
          setGenStructure(structureData.structuredContent);
          // Auto-fill title/desc if empty
          if (!formTitle) setFormTitle(structureData.structuredContent.title);
          if (!formDesc) setFormDesc(structureData.structuredContent.description);
      } else {
          throw new Error("Invalid structure format received");
      }

      // --- STEP 2: ACTIVITIES (Data Oriented) ---
      setGenerationStatus("2/2 : Generating Games & Quiz...");

      const activitiesPrompt = { text: `
        Based on the SAME content, generate gamified activities.
        Return a strict JSON with these keys:
        {
          "quiz": [{"question": "...", "options": ["A","B","C","D"], "correctAnswer": "A", "difficulty": "medium", "concept": "...", "explanation": "..."}],
          "flashcards": [{"front": "...", "back": "..."}],
          "matchPairs": [{"term": "...", "definition": "..."}],
          "trueFalseQuestions": [{"statement": "...", "isTrue": true}],
          "fillBlankQuestions": [{"sentence": "The ___ is blue.", "missingWord": "sky", "distractors": ["sea", "grass"]}]
        }
        Generate at least: 5 quiz questions, 5 flashcards, 4 match pairs.
      `};

      const activitiesResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [baseContextPart, activitiesPrompt] },
        config: { responseMimeType: 'application/json' }
      });

      const activitiesData = cleanAndParseJson(activitiesResponse.text);

      if (activitiesData.quiz) setGenQuiz(activitiesData.quiz);
      if (activitiesData.flashcards) setGenFlashcards(activitiesData.flashcards);
      if (activitiesData.matchPairs) setGenMatch(activitiesData.matchPairs);
      if (activitiesData.trueFalseQuestions) setGenTrueFalse(activitiesData.trueFalseQuestions);
      if (activitiesData.fillBlankQuestions) setGenFillBlank(activitiesData.fillBlankQuestions);

    } catch (error: any) {
      console.error(error);
      setGenerationError("Generation failed. Try a smaller PDF or check your connection.");
    } finally {
      setIsGenerating(false);
      setGenerationStatus("");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const colors = ['bg-indigo-600', 'bg-emerald-600', 'bg-rose-600', 'bg-amber-600', 'bg-cyan-600'];
    const randomColor = colors[Math.floor(Math.random() * colors.length)];
    
    // Use generated title/desc if form is empty but generation succeeded
    const finalTitle = formTitle || (genStructure?.title) || "Untitled Course";
    const finalDesc = formDesc || (genStructure?.description) || "No description";

    const courseData: Course = {
        id: isEditing && currentCourse.id ? currentCourse.id : Date.now().toString(),
        title: finalTitle,
        description: finalDesc,
        category: formCategory || 'General',
        progress: isEditing && currentCourse.progress ? currentCourse.progress : 0,
        color: isEditing && currentCourse.color ? currentCourse.color : randomColor,
        iconName: 'Book',
        resources: isEditing && currentCourse.resources ? [...currentCourse.resources, ...(formFile ? [formFile.name] : [])] : (formFile ? [formFile.name] : []),
        
        // Content - Ensure we use the state that was populated by generation
        quiz: genQuiz.length > 0 ? genQuiz : (isEditing ? currentCourse.quiz : []),
        flashcards: genFlashcards.length > 0 ? genFlashcards : (isEditing ? currentCourse.flashcards : []),
        matchPairs: genMatch.length > 0 ? genMatch : (isEditing ? currentCourse.matchPairs : []),
        trueFalseQuestions: genTrueFalse.length > 0 ? genTrueFalse : (isEditing ? currentCourse.trueFalseQuestions : []),
        fillBlankQuestions: genFillBlank.length > 0 ? genFillBlank : (isEditing ? currentCourse.fillBlankQuestions : []),
        structuredContent: genStructure || (isEditing ? currentCourse.structuredContent : undefined)
    };

    if (isEditing) {
      setCourses(prev => prev.map(c => c.id === courseData.id ? courseData : c));
    } else {
      setCourses(prev => [...prev, courseData]);
    }
    setIsModalOpen(false);
  };

  const generatePDFReport = () => {
    // ... (Existing report code remains unchanged, omitted for brevity but logic is preserved if not modified)
    const reportContent = `
      <html>
        <head>
          <title>Functional Report - AdaptLearn</title>
          <style>
             body { font-family: sans-serif; padding: 20px; }
             h1 { border-bottom: 2px solid #333; }
             .card { border: 1px solid #ccc; padding: 10px; margin-bottom: 10px; border-radius: 5px; }
          </style>
        </head>
        <body>
          <h1>AdaptLearn Report</h1>
          <p>Teacher: ${user.name}</p>
          <p>Courses: ${courses.length}</p>
          ${courses.map(c => `<div class="card"><h3>${c.title}</h3><p>${c.description}</p></div>`).join('')}
          <script>window.print();</script>
        </body>
      </html>
    `;
    const newWindow = window.open('', '_blank');
    if (newWindow) {
      newWindow.document.write(reportContent);
      newWindow.document.close();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Teacher Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-amber-500 p-1.5 rounded-lg">
                <Book className="text-white w-5 h-5" />
            </div>
            <span className="font-bold text-xl text-gray-900">AdaptLearn <span className="text-amber-500 text-sm font-normal ml-1">Teacher</span></span>
          </div>
          
          <div className="flex items-center gap-4">
             <div className="flex items-center gap-3 pl-4 border-l border-gray-200">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-gray-900">{user.name}</p>
                <p className="text-xs text-gray-500">Administrator</p>
              </div>
              <img
                className="h-9 w-9 rounded-full object-cover border-2 border-amber-100"
                src={user.avatar}
                alt={user.name}
              />
              <Button variant="ghost" size="sm" onClick={onLogout}>
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Navigation Tabs */}
        <div className="flex justify-between items-center border-b border-gray-200 mb-8">
            <div className="flex space-x-4">
            <button
                onClick={() => setActiveTab('courses')}
                className={`pb-3 px-1 flex items-center gap-2 font-medium text-sm transition-colors border-b-2 ${activeTab === 'courses' ? 'border-amber-500 text-amber-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            >
                <LayoutGrid className="w-4 h-4" />
                My Courses
            </button>
            <button
                onClick={() => setActiveTab('analytics')}
                className={`pb-3 px-1 flex items-center gap-2 font-medium text-sm transition-colors border-b-2 ${activeTab === 'analytics' ? 'border-amber-500 text-amber-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
            >
                <BarChart3 className="w-4 h-4" />
                Analytics & AI
            </button>
            </div>
            
            <button 
                onClick={generatePDFReport}
                className="mb-2 text-sm flex items-center gap-2 text-gray-500 hover:text-indigo-600 transition-colors px-3 py-1 rounded hover:bg-indigo-50"
            >
                <Printer className="w-4 h-4" />
                Download Report
            </button>
        </div>

        {activeTab === 'courses' ? (
          <>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Course Catalog</h1>
                <p className="text-gray-500 mt-1">Manage educational content and resources.</p>
              </div>
              <Button onClick={() => openModal()} className="flex items-center gap-2 shadow-amber-200">
                <Plus className="w-5 h-5" />
                New Course
              </Button>
            </div>

            {/* Courses List Table */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Course</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">Category</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden sm:table-cell">Content</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Resources</th>
                      <th className="px-6 py-3"></th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {courses.map((course) => (
                      <tr key={course.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className={`flex-shrink-0 h-10 w-10 rounded-lg ${course.color} flex items-center justify-center text-white font-bold`}>
                              {course.title.charAt(0)}
                            </div>
                            <div className="ml-4">
                              <div className="text-sm font-medium text-gray-900">{course.title}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap hidden md:table-cell">
                          <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">{course.category}</span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap hidden sm:table-cell">
                          <div className="flex gap-2">
                             {course.structuredContent && <span title="Structured Course" className="bg-blue-100 text-blue-700 p-1 rounded"><FileText className="w-3 h-3"/></span>}
                             {course.quiz && course.quiz.length > 0 && <span title="Quiz" className="bg-green-100 text-green-700 p-1 rounded"><Sparkles className="w-3 h-3"/></span>}
                             {course.flashcards && course.flashcards.length > 0 && <span title="Flashcards" className="bg-purple-100 text-purple-700 p-1 rounded"><Layers className="w-3 h-3"/></span>}
                             {course.matchPairs && course.matchPairs.length > 0 && <span title="Games" className="bg-orange-100 text-orange-700 p-1 rounded"><Gamepad2 className="w-3 h-3"/></span>}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {course.resources.length} files
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex items-center justify-end gap-2">
                            <button onClick={() => openModal(course)} className="text-indigo-600 hover:bg-indigo-50 p-1 rounded"><Edit2 className="w-4 h-4" /></button>
                            <button onClick={() => handleDelete(course.id)} className="text-red-600 hover:bg-red-50 p-1 rounded"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          <AnalyticsView courses={courses} />
        )}
      </main>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:p-0">
            <div className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75" onClick={() => setIsModalOpen(false)}></div>
            <div className="relative inline-block w-full max-w-3xl overflow-hidden text-left align-middle transition-all transform bg-white shadow-xl rounded-xl h-[85vh] flex flex-col">
              <div className="bg-white px-4 pt-5 pb-4 sm:p-6 flex-1 overflow-hidden flex flex-col">
                
                <div className="flex justify-between items-center mb-5 shrink-0">
                    <h3 className="text-lg font-medium text-gray-900">{isEditing ? 'Edit Course' : 'New Course'}</h3>
                    <button onClick={() => setIsModalOpen(false)}><X className="w-6 h-6 text-gray-400" /></button>
                </div>
                
                <form id="courseForm" onSubmit={handleSubmit} className="space-y-6 overflow-y-auto pr-2">
                    <div className="grid grid-cols-2 gap-4">
                        <Input label="Title" value={formTitle} onChange={e => setFormTitle(e.target.value)} placeholder="Auto-filled by AI if empty" />
                        <Input label="Category" value={formCategory} onChange={e => setFormCategory(e.target.value)} required />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                        <textarea rows={3} className="w-full px-3 py-2 border border-gray-300 rounded-lg" value={formDesc} onChange={e => setFormDesc(e.target.value)} placeholder="Auto-filled by AI if empty"></textarea>
                    </div>

                    {/* Generation Section */}
                    <div className="bg-gray-50 rounded-lg p-5 border border-gray-200">
                        <div className="flex items-center justify-between mb-4">
                             <h4 className="font-medium text-gray-800 flex items-center gap-2"><BrainCircuit className="w-5 h-5 text-indigo-600" /> AI Educational Assistant</h4>
                             {isGenerating && (
                                 <span className="text-xs text-indigo-600 animate-pulse flex items-center gap-1">
                                     <RefreshCw className="w-3 h-3 animate-spin"/> {generationStatus}
                                 </span>
                             )}
                        </div>
                        
                        {generationError && (
                            <div className="mb-4 p-3 bg-red-50 text-red-600 text-sm rounded border border-red-100 flex items-center gap-2">
                                <AlertTriangle className="w-4 h-4" /> {generationError}
                            </div>
                        )}
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Upload */}
                            <div className="col-span-1">
                                <label className="block text-xs font-semibold text-gray-500 uppercase mb-2">Source (PDF)</label>
                                <div onClick={() => fileInputRef.current?.click()} className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-300 rounded-lg hover:bg-white cursor-pointer text-center h-32 transition-colors group">
                                    {formFile ? (
                                        <File className="h-8 w-8 text-indigo-500 mb-2 group-hover:scale-110 transition-transform" />
                                    ) : (
                                        <Upload className="h-6 w-6 text-gray-400 mb-2 group-hover:text-indigo-500" />
                                    )}
                                    <span className="text-xs text-gray-600 line-clamp-2 px-2">{formFile ? formFile.name : "Upload PDF for full structuring"}</span>
                                    <input ref={fileInputRef} type="file" className="sr-only" accept=".pdf" onChange={handleFileChange} />
                                </div>
                            </div>

                            {/* Generator Action */}
                            <div className="col-span-1 flex flex-col justify-between">
                                <div className="space-y-2">
                                    <div className="flex justify-between items-center text-sm p-2 bg-white rounded border border-gray-100">
                                        <span className="flex items-center gap-2 text-gray-600"><FileText className="w-4 h-4 text-blue-500"/> Structured Course</span>
                                        <span className={`font-bold ${genStructure ? 'text-green-600' : 'text-gray-300'}`}>{genStructure ? '✓' : '-'}</span>
                                    </div>
                                    <div className="flex justify-between items-center text-sm p-2 bg-white rounded border border-gray-100">
                                        <span className="flex items-center gap-2 text-gray-600"><Sparkles className="w-4 h-4 text-green-500"/> Quiz & Flashcards</span>
                                        <span className={`font-bold ${genQuiz.length > 0 ? 'text-green-600' : 'text-gray-300'}`}>{genQuiz.length > 0 ? '✓' : '-'}</span>
                                    </div>
                                    <div className="flex justify-between items-center text-sm p-2 bg-white rounded border border-gray-100">
                                        <span className="flex items-center gap-2 text-gray-600"><Gamepad2 className="w-4 h-4 text-orange-500"/> Arcade Games</span>
                                        <span className={`font-bold ${genMatch.length > 0 ? 'text-green-600' : 'text-gray-300'}`}>{genMatch.length > 0 ? '✓' : '-'}</span>
                                    </div>
                                </div>
                                <Button 
                                    type="button" 
                                    onClick={handleGenerateFullContent} 
                                    isLoading={isGenerating} 
                                    disabled={isGenerating || (!formFile && !formDesc)} 
                                    className="w-full mt-4 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 border-none"
                                >
                                    <Zap className="w-4 h-4 mr-2" fill="currentColor" /> Analyze & Generate
                                </Button>
                            </div>
                        </div>
                    </div>
                </form>
              </div>
              
              <div className="bg-gray-50 px-4 py-3 sm:flex sm:flex-row-reverse shrink-0">
                <Button type="submit" form="courseForm" className="w-full sm:w-auto sm:ml-3">Save</Button>
                <Button variant="secondary" onClick={() => setIsModalOpen(false)} className="mt-3 w-full sm:mt-0 sm:w-auto">Cancel</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherDashboard;