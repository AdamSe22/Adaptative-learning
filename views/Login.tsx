import React from 'react';
import { UserRole } from '../types';
import Button from '../components/Button';
import { BookOpen, GraduationCap, Users } from 'lucide-react';

interface LoginProps {
  onLogin: (role: UserRole) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-4xl w-full overflow-hidden flex flex-col md:flex-row">
        
        {/* Left Side - Visual */}
        <div className="md:w-1/2 bg-indigo-600 p-8 md:p-12 text-white flex flex-col justify-center items-center text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
          <BookOpen size={64} className="mb-6 animate-bounce-slow" />
          <h1 className="text-4xl font-bold mb-4">AdaptLearn</h1>
          <p className="text-indigo-100 text-lg">
            La plateforme d'apprentissage qui s'adapte à vos besoins. Connectez-vous pour commencer votre voyage.
          </p>
        </div>

        {/* Right Side - Controls */}
        <div className="md:w-1/2 p-8 md:p-12 flex flex-col justify-center bg-white">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Bienvenue</h2>
          <p className="text-gray-500 mb-8">Sélectionnez votre espace pour continuer.</p>

          <div className="space-y-4">
            <button
              onClick={() => onLogin('student')}
              className="group w-full flex items-center p-4 border-2 border-gray-100 rounded-xl hover:border-indigo-500 hover:bg-indigo-50 transition-all duration-200"
            >
              <div className="bg-indigo-100 text-indigo-600 p-3 rounded-full group-hover:bg-indigo-200 transition-colors">
                <GraduationCap size={24} />
              </div>
              <div className="ml-4 text-left">
                <h3 className="font-semibold text-gray-900 group-hover:text-indigo-700">Espace Étudiant</h3>
                <p className="text-sm text-gray-500">Accéder à mes cours et suivre ma progression</p>
              </div>
            </button>

            <button
              onClick={() => onLogin('teacher')}
              className="group w-full flex items-center p-4 border-2 border-gray-100 rounded-xl hover:border-amber-500 hover:bg-amber-50 transition-all duration-200"
            >
              <div className="bg-amber-100 text-amber-600 p-3 rounded-full group-hover:bg-amber-200 transition-colors">
                <Users size={24} />
              </div>
              <div className="ml-4 text-left">
                <h3 className="font-semibold text-gray-900 group-hover:text-amber-700">Espace Professeur</h3>
                <p className="text-sm text-gray-500">Gérer les cours, les étudiants et les contenus</p>
              </div>
            </button>
          </div>

          <div className="mt-8 text-center">
            <p className="text-xs text-gray-400">
              Ceci est une version démo. Aucune authentification réelle requise.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;