import { useState, useEffect, useRef } from 'react';
import type { FC } from 'react';
import { audioEngine } from '../../services/audioEngine';
import { Type, CheckCircle } from 'lucide-react';

interface TypingChallengeProps {
  requiredCount?: number;
  onSuccess: () => void;
}

const PHRASES = [
  'Eu acordo agora porque o meu futuro depende da minha disciplina hoje.',
  'Chega de desculpas, a minha vida comeca quando eu saio da cama.',
  'A disciplina constroi o que a motivacao apenas promete.',
  'Hoje eu escolho vencer a preguica e dominar o meu dia com energia.',
  'O sono acabou, o meu momento de crescer e conquistar e agora.',
];

export const TypingChallenge: FC<TypingChallengeProps> = ({ requiredCount = 1, onSuccess }) => {
  const [completedCount, setCompletedCount] = useState(0);
  const [phraseIndex, setPhraseIndex] = useState(() => Math.floor(Math.random() * PHRASES.length));
  const [inputText, setInputText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const targetPhrase = PHRASES[phraseIndex % PHRASES.length];

  useEffect(() => {
    setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
  }, [completedCount]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputText(val);

    if (val === targetPhrase) {
      audioEngine.playFeedback('correct');
      const nextCount = completedCount + 1;
      setCompletedCount(nextCount);
      setInputText('');

      if (nextCount >= requiredCount) {
        audioEngine.playFeedback('victory');
        setTimeout(onSuccess, 400);
      } else {
        setPhraseIndex((prev) => prev + 1);
      }
    } else {
      audioEngine.playFeedback('click');
    }
  };

  return (
    <div className="flex flex-col items-center max-w-md w-full mx-auto p-5 bg-slate-900/90 backdrop-blur-md rounded-3xl border border-purple-500/40 shadow-2xl">
      <div className="flex items-center gap-2 mb-1 text-purple-400 text-xs font-bold uppercase tracking-widest">
        <Type className="w-4 h-4 text-purple-400" />
        Desafio de Digitação e Foco Ativo
      </div>

      {/* Progress */}
      <div className="flex gap-2 my-2">
        {Array.from({ length: requiredCount }).map((_, i) => (
          <div
            key={i}
            className={`h-2 rounded-full transition-all duration-300 ${
              i < completedCount ? 'w-8 bg-purple-400 shadow-md shadow-purple-500/50' : 'w-2.5 bg-slate-700'
            }`}
          />
        ))}
      </div>

      <p className="text-slate-300 text-xs text-center mb-3">
        Digite com precisão para silenciar o despertador ({completedCount}/{requiredCount}):
      </p>

      {/* Target Phrase Box */}
      <div className="w-full bg-slate-950 p-4 rounded-2xl border border-slate-800 mb-4 text-left">
        <p className="text-sm font-medium leading-relaxed select-none">
          {targetPhrase.split('').map((char, index) => {
            let color = 'text-slate-400';
            if (index < inputText.length) {
              color = inputText[index] === char ? 'text-emerald-400 font-bold bg-emerald-950/40' : 'text-rose-400 font-bold bg-rose-950/40 underline';
            }
            return (
              <span key={index} className={color}>
                {char}
              </span>
            );
          })}
        </p>
      </div>

      {/* Input */}
      <div className="w-full relative mb-3">
        <input
          ref={inputRef}
          type="text"
          value={inputText}
          onChange={handleChange}
          placeholder="Comece a digitar aqui..."
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck="false"
          className="w-full bg-slate-800 text-white px-4 py-3 rounded-2xl border border-purple-500/50 focus:border-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-400/30 text-sm"
        />
        {inputText === targetPhrase && (
          <CheckCircle className="absolute right-3 top-3 text-emerald-400 w-5 h-5 animate-bounce" />
        )}
      </div>

      {/* Progress */}
      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
        <div
          className="bg-purple-500 h-full transition-all duration-150"
          style={{ width: `${Math.min(100, (inputText.length / targetPhrase.length) * 100)}%` }}
        />
      </div>
      <span className="text-[11px] text-slate-400 mt-2">
        {inputText.length} / {targetPhrase.length} caracteres
      </span>
    </div>
  );
};
