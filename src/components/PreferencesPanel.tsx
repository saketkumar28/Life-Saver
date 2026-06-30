import React, { useState } from 'react';
import { UserPreferences } from '../types';
import { Sliders, Check, Clock, Zap, Target } from 'lucide-react';

interface PreferencesPanelProps {
  preferences: UserPreferences;
  onUpdatePreferences: (prefs: UserPreferences) => Promise<void>;
}

export default function PreferencesPanel({ preferences, onUpdatePreferences }: PreferencesPanelProps) {
  const [start, setStart] = useState(preferences.workingHours?.start || '09:00');
  const [end, setEnd] = useState(preferences.workingHours?.end || '18:00');
  const [energyPattern, setEnergyPattern] = useState<UserPreferences['energyPattern']>(preferences.energyPattern || 'morning_person');
  const [autonomyLevel, setAutonomyLevel] = useState<UserPreferences['autonomyLevel']>(preferences.autonomyLevel || 'medium');
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSavedSuccess(false);
    try {
      await onUpdatePreferences({
        workingHours: { start, end },
        energyPattern,
        autonomyLevel
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to save preferences:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white border border-zinc-100 rounded-2xl p-6 shadow-xs" id="preferences-panel">
      <div className="flex items-center gap-2 mb-4">
        <span className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
          <Sliders size={18} />
        </span>
        <div>
          <h2 className="text-lg font-bold text-zinc-900 tracking-tight">Agent Personalization</h2>
          <p className="text-xs text-zinc-500">Custom settings which shape how the AI splits tasks and schedules time blocks.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Working Hours */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider font-mono flex items-center gap-1">
            <Clock size={11} /> Shift Working Hours
          </label>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="text-[10px] text-zinc-500">Start Time</span>
              <input
                type="time"
                id="input-pref-start"
                value={start}
                onChange={(e) => setStart(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs focus:outline-hidden focus:ring-1 focus:ring-indigo-500 mt-1 font-mono"
              />
            </div>
            <div>
              <span className="text-[10px] text-zinc-500">End Time</span>
              <input
                type="time"
                id="input-pref-end"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs focus:outline-hidden focus:ring-1 focus:ring-indigo-500 mt-1 font-mono"
              />
            </div>
          </div>
        </div>

        {/* Energy Pattern */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider font-mono flex items-center gap-1">
            <Zap size={11} /> Diurnal Energy Curve
          </label>
          <select
            id="select-pref-energy"
            value={energyPattern}
            onChange={(e) => setEnergyPattern(e.target.value as UserPreferences['energyPattern'])}
            className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2.5 text-xs focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
          >
            <option value="morning_person">Morning Peak Focus (09:00 - 13:00)</option>
            <option value="night_owl">Night Owl Surge (21:00 - 02:00)</option>
            <option value="afternoon_dip">Balanced Focus Flow (Symmetric Distribution)</option>
            <option value="balanced">Dynamic Adaptation</option>
          </select>
        </div>

        {/* Autonomy Level */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider font-mono flex items-center gap-1">
            <Target size={11} /> Autonomy & Guidance
          </label>
          <select
            id="select-pref-autonomy"
            value={autonomyLevel}
            onChange={(e) => setAutonomyLevel(e.target.value as UserPreferences['autonomyLevel'])}
            className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2.5 text-xs focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
          >
            <option value="low">Max Accountability (Firm coaching, dense blocks)</option>
            <option value="medium">Adaptive Co-pilot (Moderate warnings & advice)</option>
            <option value="high">Laissez-faire Planner (Simple schedule suggest only)</option>
          </select>
        </div>

        {/* Action Button */}
        <div className="pt-2 flex items-center justify-between">
          <div>
            {savedSuccess && (
              <span className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                <Check size={12} /> Preferences saved!
              </span>
            )}
          </div>
          <button
            type="submit"
            id="btn-save-pref"
            disabled={isSaving}
            className={`cursor-pointer font-sans font-semibold text-xs py-2 px-4 rounded-xl flex items-center gap-1.5 transition-all ${
              isSaving
                ? 'bg-zinc-50 text-zinc-400 cursor-not-allowed border border-zinc-200'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
            }`}
          >
            {isSaving ? 'Updating...' : 'Save Configuration'}
          </button>
        </div>
      </form>
    </div>
  );
}
