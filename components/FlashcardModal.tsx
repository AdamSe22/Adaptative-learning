import React, { useState } from 'react';
import { Flashcard } from '../types';
import Button from './Button';
import { X, RotateCw, Check, X as XIcon, Trophy, Award } from 'lucide-react';

interface FlashcardModalProps {
  title: string;
  flashcards: Flashcard[];
  onClose: () => void;
  onComplete: (xpEarned: number) => void;
}

const FlashcardModal: React.FC<FlashcardModalProps> = ({ title, flashcards, onClose, onComplete }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [knownCount, setKnownCount] = useState(0);

  // Simple Spaced Repetition Logic (In-session only for demo)
  // We maintain a queue. If "Review", card goes to back of queue.
  const [queue, setQueue] = useState<number[]>(flashcards.map((_, i) => i));

  const currentCardIndex = queue[0];
  const currentCard = flashcards[currentCardIndex];

  const handleFlip = () => {
    setIsFlipped(!isFlipped);
  };

  const handleResponse = (known: boolean) => {
    setIsFlipped(false); // Reset flip
    
    setTimeout(() => {
        if (known) {
            setKnownCount(prev => prev + 1);
            // Remove from queue
            const newQueue = queue.slice(1);
            if (newQueue.length === 0) {
                finishSession();
            } else {
                setQueue(newQueue);
            }
        } else {
            // Move to end of queue for review
            const newQueue = [...queue.slice(1), currentCardIndex];
            setQueue(newQueue);
        }
    }, 300); // Wait for flip back animation start
  };

  const finishSession = () => {
      setCompleted(true);
      onComplete(20); // 20 XP for completing session
  };

  if (completed) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/80 backdrop-blur-sm">
            <div className="bg-white rounded-2xl p-8 text-center max-w-md w-full animate-scale-in relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-400 to-indigo-500"></div>
                <div className="w-20 h-20 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4 text-purple-600">
                    <Award className="w-10 h-10" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Session Terminée !</h2>
                <p className="text-gray-500 mb-6">Vous avez révisé toutes les cartes de ce paquet.</p>
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-yellow-100 text-yellow-700 rounded-full font-bold text-lg mb-8">
                    <Trophy className="w-5 h-5" /> +20 XP
                </div>
                <Button onClick={onClose} className="w-full">Retour au Dashboard</Button>
            </div>
        </div>
      );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/80 backdrop-blur-sm">
      <div className="w-full max-w-2xl flex flex-col h-[80vh]">
        {/* Header */}
        <div className="flex justify-between items-center text-white mb-6">
            <div>
                <h2 className="text-xl font-bold">{title}</h2>
                <p className="text-white/70 text-sm">Flashcards • {queue.length} restante(s)</p>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                <X className="w-6 h-6" />
            </button>
        </div>

        {/* Card Container */}
        <div className="flex-1 perspective-1000 mb-8 relative">
            <div 
                className={`relative w-full h-full transition-transform duration-500 transform-style-3d cursor-pointer ${isFlipped ? 'rotate-y-180' : ''}`}
                onClick={handleFlip}
            >
                {/* Front */}
                <div className="absolute w-full h-full bg-white rounded-3xl shadow-2xl p-8 flex flex-col items-center justify-center text-center backface-hidden border-b-4 border-gray-200">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Question</span>
                    <p className="text-2xl md:text-3xl font-medium text-gray-800">{currentCard.front}</p>
                    <div className="absolute bottom-6 text-gray-400 text-sm flex items-center gap-2 animate-bounce">
                        <RotateCw className="w-4 h-4" /> Cliquer pour retourner
                    </div>
                </div>

                {/* Back */}
                <div className="absolute w-full h-full bg-indigo-600 rounded-3xl shadow-2xl p-8 flex flex-col items-center justify-center text-center backface-hidden rotate-y-180 border-b-4 border-indigo-800">
                    <span className="text-xs font-bold text-indigo-200 uppercase tracking-widest mb-4">Réponse</span>
                    <p className="text-xl md:text-2xl font-medium text-white">{currentCard.back}</p>
                </div>
            </div>
        </div>

        {/* Controls */}
        <div className="grid grid-cols-2 gap-4">
            <button 
                onClick={() => handleResponse(false)}
                className="bg-white text-red-500 hover:bg-red-50 font-bold py-4 rounded-xl shadow-lg border-b-4 border-red-100 active:border-b-0 active:translate-y-1 transition-all flex items-center justify-center gap-2"
            >
                <XIcon className="w-5 h-5" /> À revoir
            </button>
            <button 
                onClick={() => handleResponse(true)}
                className="bg-indigo-600 text-white hover:bg-indigo-700 font-bold py-4 rounded-xl shadow-lg border-b-4 border-indigo-800 active:border-b-0 active:translate-y-1 transition-all flex items-center justify-center gap-2"
            >
                <Check className="w-5 h-5" /> Je sais
            </button>
        </div>
      </div>

      <style>{`
        .perspective-1000 { perspective: 1000px; }
        .transform-style-3d { transform-style: preserve-3d; }
        .backface-hidden { backface-visibility: hidden; }
        .rotate-y-180 { transform: rotateY(180deg); }
      `}</style>
    </div>
  );
};

export default FlashcardModal;