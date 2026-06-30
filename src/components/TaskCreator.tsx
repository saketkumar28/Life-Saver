import React, { useState } from 'react';
import { Send, Sparkles, Terminal, Flame, Info } from 'lucide-react';

interface TaskCreatorProps {
  onSubmit: (rawInput: string) => Promise<void>;
  isGenerating: boolean;
}

const SAMPLE_PROMPTS = [
  {
    label: "Calculus Crisis 📐",
    text: "I have a math paper on calculus due tomorrow evening and haven't started. It is worth 20% of my grade."
  },
  {
    label: "Pitch Slide Emergency 📊",
    text: "I need to build a clean investor slide deck by Friday afternoon. 8 slides detailing market validation, product roadmap, and finances. I only have raw bullet notes."
  },
  {
    label: "Exam Cram 📚",
    text: "I have a biochemistry final exam in 36 hours. I need to study 6 massive chapters and I have serious brain fog."
  }
];

const LOADING_STEPS = [
  "Parsing raw input for deadline cues...",
  "Evaluating existing workloads and scheduled events...",
  "Running priority risk modeling...",
  "Assembling tough-love coaching rationale...",
  "Drafting micro-actionable subtask checklist...",
  "Allocating specific focus schedule blocks...",
  "Committing rescue plan to secure vault..."
];

export default function TaskCreator({ onSubmit, isGenerating }: TaskCreatorProps) {
  const [rawInput, setRawInput] = useState('');
  const [loadingStepIndex, setLoadingStepIndex] = useState(0);

  // Cycle loading steps
  React.useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isGenerating) {
      setLoadingStepIndex(0);
      interval = setInterval(() => {
        setLoadingStepIndex((prev) => (prev + 1) % LOADING_STEPS.length);
      }, 1500);
    }
    return () => clearInterval(interval);
  }, [isGenerating]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawInput.trim() || isGenerating) return;
    onSubmit(rawInput);
    setRawInput('');
  };

  return (
    <div className="bg-white border border-zinc-100 rounded-2xl p-6 shadow-xs" id="task-creator-panel">
      <div className="flex items-center gap-2 mb-4">
        <span className="p-2 bg-amber-50 text-amber-600 rounded-xl">
          <Flame size={18} />
        </span>
        <div>
          <h2 className="text-lg font-bold text-zinc-900 tracking-tight">Emergency Intake</h2>
          <p className="text-xs text-zinc-500">Dump your chaotic deadline stress. Our AI agent will organize it instantly.</p>
        </div>
      </div>

      {isGenerating ? (
        <div className="py-8 px-4 border border-zinc-100 bg-zinc-50/50 rounded-xl flex flex-col items-center justify-center text-center animate-pulse">
          <div className="w-10 h-10 rounded-full border-2 border-red-500 border-t-transparent animate-spin mb-4" />
          <h3 className="text-sm font-semibold text-zinc-800">Generating Rescue Plan...</h3>
          <p className="text-xs text-red-500 font-mono mt-1.5 max-w-md h-4">
            {LOADING_STEPS[loadingStepIndex]}
          </p>
          <div className="w-48 bg-zinc-200 h-1 rounded-full overflow-hidden mt-4">
            <div 
              className="bg-red-500 h-full transition-all duration-500" 
              style={{ width: `${((loadingStepIndex + 1) / LOADING_STEPS.length) * 100}%` }}
            />
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <textarea
              id="textarea-raw-input"
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              placeholder="e.g. 'I have a 10-page history paper due tomorrow at noon and I haven't even chosen a topic yet. I'm completely panicking.'"
              className="w-full h-28 px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl text-sm text-zinc-800 placeholder-zinc-400 focus:outline-hidden focus:ring-1 focus:ring-red-500 focus:bg-white transition-all resize-none"
              required
            />
            <div className="absolute bottom-3 right-3 text-[10px] text-zinc-400 font-mono flex items-center gap-1 bg-white px-2 py-1 rounded-md border border-zinc-100">
              <Terminal size={10} /> Shift + Enter to draft
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              <span className="text-xs text-zinc-400 self-center mr-1 hidden md:inline">Suggestions:</span>
              {SAMPLE_PROMPTS.map((prompt, i) => (
                <button
                  key={i}
                  type="button"
                  id={`btn-suggestion-${i}`}
                  onClick={() => setRawInput(prompt.text)}
                  className="cursor-pointer text-xs bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 text-zinc-600 px-2.5 py-1.5 rounded-lg transition-colors font-sans"
                >
                  {prompt.label}
                </button>
              ))}
            </div>

            <button
              type="submit"
              id="btn-submit-task"
              disabled={!rawInput.trim()}
              className={`cursor-pointer font-sans font-medium text-sm py-2.5 px-5 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
                rawInput.trim()
                  ? 'bg-red-500 text-white hover:bg-red-600 shadow-md hover:shadow-lg hover:-translate-y-0.5'
                  : 'bg-zinc-100 border border-zinc-200 text-zinc-400 cursor-not-allowed'
              }`}
            >
              Deploy Agent <Send size={14} />
            </button>
          </div>
        </form>
      )}

      <div className="mt-4 p-3 bg-blue-50/50 border border-blue-100 rounded-xl flex gap-2">
        <Info size={14} className="text-blue-500 shrink-0 mt-0.5" />
        <p className="text-[11px] text-blue-700 leading-relaxed">
          <strong>Procrastination Theory:</strong> Breaking massive tasks into atomic blocks prevents decision paralysis. The agent isolates <strong>the single next action</strong> to bypass your biological friction loop.
        </p>
      </div>
    </div>
  );
}
