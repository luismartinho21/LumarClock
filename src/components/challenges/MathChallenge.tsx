import { useState, useEffect } from 'react';
import type { ChallengeDifficulty } from '../../types';
import { audioEngine } from '../../services/audioEngine';
import { Check, Delete, Sparkles } from 'lucide-react';

interface MathChallengeProps {
  difficulty: ChallengeDifficulty;
  requiredCount: number;
  onSuccess: () => void;
}

interface Question {
  expression: string;
  answer: number;
}

function generateQuestion(difficulty: ChallengeDifficulty): Question {
  if (difficulty === 'easy') {
    const a = Math.floor(Math.random() * 40) + 10;
    const b = Math.floor(Math.random() * 40) + 10;
    const isPlus = Math.random() > 0.4;
    return {
      expression: isPlus ? `${a} + ${b}` : `${a + b} - ${b}`,
      answer: isPlus ? a + b : a,
    };
  } else if (difficulty === 'medium') {
    const type = Math.floor(Math.random() * 3);
    if (type === 0) {
      const a = Math.floor(Math.random() * 12) + 4;
      const b = Math.floor(Math.random() * 12) + 4;
      const c = Math.floor(Math.random() * 30) + 5;
      return {
        expression: `${a} × ${b} + ${c}`,
        answer: a * b + c,
      };
    } else {
      const a = Math.floor(Math.random() * 15) + 6;
      const b = Math.floor(Math.random() * 9) + 3;
      const c = Math.floor(Math.random() * 20) + 5;
      return {
        expression: `${a} × ${b} - ${c}`,
        answer: a * b - c,
      };
    }
  } else {
    // Hard / Insane
    const a = Math.floor(Math.random() * 25) + 12;
    const b = Math.floor(Math.random() * 15) + 6;
    const c = Math.floor(Math.random() * 70) + 20;
    const isAdd = Math.random() > 0.5;
    return {
      expression: isAdd ? `(${a} × ${b}) + ${c}` : `(${a} × ${b}) - ${c}`,
      answer: isAdd ? a * b + c : a * b - c,
    };
  }
}

export const MathChallenge: React.FC<MathChallengeProps> = ({ difficulty, requiredCount, onSuccess }) => {
  const [solvedCount, setSolvedCount] = useState(0);
  const [question, setQuestion] = useState<Question>(() => generateQuestion(difficulty));
  const [userInput, setUserInput] = useState('');
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        setUserInput((prev) => (prev.length < 5 ? prev + e.key : prev));
        audioEngine.playFeedback('click');
      } else if (e.key === 'Backspace') {
        setUserInput((prev) => prev.slice(0, -1));
        audioEngine.playFeedback('click');
      } else if (e.key === 'Enter') {
        checkAnswer();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [userInput, question, solvedCount]);

  const handleNumClick = (num: string) => {
    audioEngine.playFeedback('click');
    if (userInput.length < 5) {
      setUserInput((prev) => prev + num);
    }
  };

  const handleBackspace = () => {
    audioEngine.playFeedback('click');
    setUserInput((prev) => prev.slice(0, -1));
  };

  const checkAnswer = () => {
    const num = parseInt(userInput, 10);
    if (isNaN(num)) return;

    if (num === question.answer) {
      audioEngine.playFeedback('correct');
      const nextCount = solvedCount + 1;
      setSolvedCount(nextCount);
      setUserInput('');
      setIsError(false);

      if (nextCount >= requiredCount) {
        onSuccess();
      } else {
        setQuestion(generateQuestion(difficulty));
      }
    } else {
      audioEngine.playFeedback('wrong');
      setIsError(true);
      setUserInput('');
      setTimeout(() => setIsError(false), 600);
    }
  };

  return (
    <div className="flex flex-col items-center max-w-sm w-full mx-auto p-4 bg-slate-900/90 backdrop-blur-md rounded-3xl border border-red-500/40 shadow-2xl shadow-red-950/50">
      <div className="flex items-center gap-2 mb-2 text-rose-400 text-xs font-bold uppercase tracking-widest">
        <Sparkles className="w-4 h-4 animate-spin text-rose-400" />
        Desafio Mental Anti-Sono
      </div>

      {/* Progress dots */}
      <div className="flex gap-2 mb-4">
        {Array.from({ length: requiredCount }).map((_, i) => (
          <div
            key={i}
            className={`h-2.5 rounded-full transition-all duration-300 ${
              i < solvedCount ? 'w-8 bg-emerald-400 shadow-md shadow-emerald-500/50' : 'w-2.5 bg-slate-700'
            }`}
          />
        ))}
      </div>

      <p className="text-slate-400 text-xs mb-1">
        Resolva {requiredCount} contas para calar o despertador ({solvedCount}/{requiredCount})
      </p>

      {/* Expression display */}
      <div className="w-full bg-slate-950/80 rounded-2xl p-4 my-2 border border-slate-800 text-center">
        <span className="font-digital text-4xl sm:text-5xl font-bold tracking-wider text-white">
          {question.expression}
        </span>
      </div>

      {/* Input Display */}
      <div
        className={`w-full min-h-[60px] flex items-center justify-center rounded-2xl border-2 transition-colors duration-200 px-4 mb-4 ${
          isError
            ? 'bg-red-950/60 border-red-500 text-red-300 animate-shake'
            : 'bg-slate-800/80 border-slate-700 text-emerald-400'
        }`}
      >
        <span className="font-digital text-4xl font-bold tracking-widest">
          {userInput || <span className="text-slate-600 animate-pulse">?</span>}
        </span>
      </div>

      {/* Keypad */}
      <div className="grid grid-cols-3 gap-2.5 w-full">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
          <button
            key={n}
            onClick={() => handleNumClick(n)}
            className="h-14 rounded-2xl bg-slate-800/90 active:bg-slate-700 hover:bg-slate-700/80 text-2xl font-bold text-white transition active:scale-95 border border-slate-700/60 shadow"
          >
            {n}
          </button>
        ))}
        <button
          onClick={handleBackspace}
          className="h-14 rounded-2xl bg-rose-950/60 active:bg-rose-900 text-rose-300 flex items-center justify-center transition active:scale-95 border border-rose-800/40"
        >
          <Delete className="w-6 h-6" />
        </button>
        <button
          onClick={() => handleNumClick('0')}
          className="h-14 rounded-2xl bg-slate-800/90 active:bg-slate-700 text-2xl font-bold text-white transition active:scale-95 border border-slate-700/60"
        >
          0
        </button>
        <button
          onClick={checkAnswer}
          className="h-14 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-bold flex items-center justify-center transition active:scale-95 shadow-lg shadow-emerald-900/50"
        >
          <Check className="w-7 h-7 stroke-[3]" />
        </button>
      </div>
    </div>
  );
};
