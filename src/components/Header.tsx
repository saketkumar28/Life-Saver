import React from 'react';
import { Sparkles, ShieldAlert, Cpu } from 'lucide-react';

interface HeaderProps {
  onCheckIn: () => void;
  isCheckingIn: boolean;
  lastCheckInTime: string | null;
}

export default function Header({ onCheckIn, isCheckingIn, lastCheckInTime }: HeaderProps) {
  return (
    <header className="bg-white border-b border-zinc-100 py-6 px-8 sticky top-0 z-10 shadow-xs" id="app-header">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="bg-red-50 text-red-600 text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1 uppercase tracking-wider animate-pulse">
              <ShieldAlert size={12} /> Procrastination Triage Active
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-zinc-900 tracking-tight font-sans">
            The Last-Minute <span className="text-red-500 font-black relative">Life Saver</span>
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            An intelligent planning agent designed to rescue your grades and career when you've waited until the absolute absolute last second.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <div className="flex items-center justify-end gap-1.5 text-xs text-zinc-400 font-mono">
              <Cpu size={12} className="text-emerald-500 animate-spin-slow" /> 
              AGENT STATE: ONLINE
            </div>
            {lastCheckInTime ? (
              <p className="text-xs text-zinc-500 mt-0.5">
                Last auto-audit: <span className="font-mono">{new Date(lastCheckInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
              </p>
            ) : (
              <p className="text-xs text-zinc-500 mt-0.5">Auto-scheduler active (5m interval)</p>
            )}
          </div>

          <button
            id="btn-trigger-checkin"
            onClick={onCheckIn}
            disabled={isCheckingIn}
            className={`cursor-pointer font-sans font-medium text-sm px-5 py-2.5 rounded-xl border flex items-center gap-2 transition-all duration-300 ${
              isCheckingIn
                ? 'bg-zinc-50 border-zinc-200 text-zinc-400 cursor-not-allowed'
                : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-900 text-white shadow-md hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0'
            }`}
          >
            <Sparkles size={15} className={isCheckingIn ? 'animate-spin' : 'animate-pulse'} />
            {isCheckingIn ? 'Audit in Progress...' : 'Check In Now'}
          </button>
        </div>
      </div>
    </header>
  );
}
