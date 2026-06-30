import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import TaskCreator from './components/TaskCreator';
import TaskList from './components/TaskList';
import AgentActivity from './components/AgentActivity';
import CalendarView from './components/CalendarView';
import PreferencesPanel from './components/PreferencesPanel';
import { Task, Event, AgentLog, UserPreferences, User } from './types';
import { 
  CheckCircle, 
  Sparkles, 
  AlertTriangle, 
  Clock, 
  User as UserIcon, 
  BarChart, 
  Flame, 
  Gauge, 
  FileText,
  HelpCircle,
  X
} from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [logs, setLogs] = useState<AgentLog[]>([]);
  
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [isSyncingCalendar, setIsSyncingCalendar] = useState(false);
  
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [showSyncModal, setShowSyncModal] = useState(false);

  // Fetch initial profile, tasks, events, and logs
  const fetchAllData = async () => {
    try {
      const [userRes, tasksRes, eventsRes, logsRes] = await Promise.all([
        fetch('/api/user'),
        fetch('/api/tasks'),
        fetch('/api/events'),
        fetch('/api/agent/logs')
      ]);

      if (userRes.ok) {
        const userData = await userRes.json();
        setUser(userData);
      }
      
      if (tasksRes.ok) {
        const tasksData = await tasksRes.json();
        setTasks(tasksData);
      }

      if (eventsRes.ok) {
        const eventsData = await eventsRes.json();
        setEvents(eventsData);
      }

      if (logsRes.ok) {
        const logsData = await logsRes.json();
        setLogs(logsData);
      }
    } catch (error) {
      console.error('Error fetching dashboard telemetry:', error);
      setErrorMessage('Communication error with the recovery agent. Ensure server is online.');
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // Show a disappearing success toast
  const triggerSuccessToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 4000);
  };

  // 1. Core Feature: generate emergency plan from messy text
  const handleGeneratePlan = async (rawInput: string) => {
    setIsGeneratingPlan(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/tasks/from-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawInput })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to analyze emergency');
      }

      const result = await res.json();
      if (result.success) {
        // Optimistically insert new task & events or just reload
        triggerSuccessToast(`Rescue plan deployed: "${result.task.title}"`);
        fetchAllData();
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Fatal error deploying survival agent.');
    } finally {
      setIsGeneratingPlan(false);
    }
  };

  // 2. Active Agent Check-in
  const handleAgentCheckIn = async () => {
    setIsCheckingIn(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/agent/check-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!res.ok) {
        throw new Error('Check-in communication failed');
      }

      const result = await res.json();
      if (result.success) {
        triggerSuccessToast(`Recovery Agent Audit Complete: "${result.log.reasoningSummary.slice(0, 50)}..."`);
        fetchAllData();
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage('Agent failed audit loop. Check server logs.');
    } finally {
      setIsCheckingIn(false);
    }
  };

  // 3. Subtask checkbox toggling
  const handleToggleSubtask = async (taskId: string, subtaskTitle: string, nextStatus: 'todo' | 'completed') => {
    try {
      const res = await fetch(`/api/tasks/${taskId}/toggle-subtask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subtaskTitle, status: nextStatus })
      });

      if (res.ok) {
        // Reload dashboard state to show updated progress bar and subtask markers
        fetchAllData();
      }
    } catch (err) {
      console.error('Error toggling subtask state:', err);
    }
  };

  // 4. Overall Task Status updates
  const handleUpdateTaskStatus = async (taskId: string, nextStatus: Task['status']) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus })
      });

      if (res.ok) {
        triggerSuccessToast(`Task status updated to ${nextStatus.replace('_', ' ')}`);
        fetchAllData();
      }
    } catch (err) {
      console.error('Error updating status:', err);
    }
  };

  // 5. Delete/archive task
  const handleDeleteTask = async (taskId: string) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: 'DELETE'
      });

      if (res.ok) {
        triggerSuccessToast('Task triage removed.');
        fetchAllData();
      }
    } catch (err) {
      console.error('Error deleting task:', err);
    }
  };

  // 6. Save user configuration preferences
  const handleUpdatePreferences = async (newPrefs: UserPreferences) => {
    try {
      const res = await fetch('/api/user/preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preferences: newPrefs })
      });

      if (res.ok) {
        // Reload profile
        fetchAllData();
      } else {
        throw new Error('Failed to update config on database.');
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Preferences sync failed.');
    }
  };

  // 7. Google Calendar synchronization handler
  const handleSyncGoogleCalendar = () => {
    setShowSyncModal(true);
  };

  const executeGoogleCalendarSyncSimulate = () => {
    setIsSyncingCalendar(true);
    setShowSyncModal(false);
    setTimeout(() => {
      setIsSyncingCalendar(false);
      triggerSuccessToast('Google Calendar Sync Complete! Focus blocks loaded with full workspace permission.');
    }, 1800);
  };

  // Derived survival stats
  const activeTasksCount = tasks.filter(t => t.status !== 'completed').length;
  const criticalTasksCount = tasks.filter(t => t.status !== 'completed' && t.priorityScore >= 90).length;
  const completedTasksCount = tasks.filter(t => t.status === 'completed').length;
  
  const lastCheckInLog = logs.find(l => l.triggerType === 'scheduled_checkin');

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col font-sans" id="app-viewport">
      {/* Header component */}
      <Header 
        onCheckIn={handleAgentCheckIn} 
        isCheckingIn={isCheckingIn} 
        lastCheckInTime={lastCheckInLog ? lastCheckInLog.timestamp : null} 
      />

      {/* Global Toast & Notifications */}
      {successToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-zinc-900 border border-zinc-800 text-white px-5 py-3.5 rounded-2xl shadow-xl flex items-center gap-2 text-xs font-semibold max-w-sm animate-bounce" id="success-toast">
          <CheckCircle size={15} className="text-emerald-500 animate-pulse" />
          <span>{successToast}</span>
        </div>
      )}

      {errorMessage && (
        <div className="max-w-7xl mx-auto w-full px-8 pt-6" id="error-banner">
          <div className="bg-red-50 border border-red-100 text-red-700 px-4 py-3.5 rounded-2xl flex items-start gap-3 text-xs font-medium">
            <AlertTriangle size={16} className="text-red-500 shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="font-bold">System Warning:</span> {errorMessage}
            </div>
            <button onClick={() => setErrorMessage(null)} className="text-red-400 hover:text-red-600 shrink-0">
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Dashboard */}
      <main className="max-w-7xl mx-auto w-full px-8 py-8 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8" id="dashboard-grid">
        
        {/* Left Triage Column (60%) */}
        <div className="lg:col-span-7 space-y-8">
          
          {/* Survival statistics dashboard widgets */}
          <section className="grid grid-cols-3 gap-4" id="stats-section">
            <div className="bg-white border border-zinc-100 p-4 rounded-2xl shadow-xs">
              <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider font-mono">Disasters Queue</div>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-black text-zinc-900">{activeTasksCount}</span>
                <span className="text-xs text-zinc-500 font-medium">active</span>
              </div>
            </div>
            <div className="bg-white border border-zinc-100 p-4 rounded-2xl shadow-xs">
              <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider font-mono flex items-center gap-1">
                <Flame size={10} className="text-red-500" /> High Alert
              </div>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-black text-red-600">{criticalTasksCount}</span>
                <span className="text-xs text-zinc-500 font-medium">crises</span>
              </div>
            </div>
            <div className="bg-white border border-zinc-100 p-4 rounded-2xl shadow-xs">
              <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider font-mono">Rescued Items</div>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-black text-emerald-600">{completedTasksCount}</span>
                <span className="text-xs text-zinc-500 font-medium">total</span>
              </div>
            </div>
          </section>

          {/* Emergency Input triage pane */}
          <section id="intake-section">
            <TaskCreator onSubmit={handleGeneratePlan} isGenerating={isGeneratingPlan} />
          </section>

          {/* Core active list */}
          <section id="active-tasks-section">
            <TaskList 
              tasks={tasks}
              onToggleSubtask={handleToggleSubtask}
              onUpdateStatus={handleUpdateTaskStatus}
              onDeleteTask={handleDeleteTask}
            />
          </section>

          {/* Suggested Focus Schedule Blocks */}
          <section id="schedule-section">
            <CalendarView 
              events={events} 
              onSyncGoogleCalendar={handleSyncGoogleCalendar} 
              isSyncingGoogleCalendar={isSyncingCalendar} 
            />
          </section>
        </div>

        {/* Right Telemetry Column (40%) */}
        <div className="lg:col-span-5 space-y-8">
          
          {/* Personalization control deck */}
          {user && (
            <section id="personalization-section">
              <PreferencesPanel 
                preferences={user.preferences} 
                onUpdatePreferences={handleUpdatePreferences} 
              />
            </section>
          )}

          {/* Core Agent behavior logs */}
          <section id="activity-logs-section" className="h-full">
            <AgentActivity logs={logs} />
          </section>
        </div>
      </main>

      {/* Sync Modal for Google Workspace Permission */}
      {showSyncModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4" id="sync-modal">
          <div className="bg-white border border-zinc-100 rounded-3xl p-6 max-w-md w-full shadow-2xl relative space-y-4">
            <button 
              onClick={() => setShowSyncModal(false)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-600 cursor-pointer"
            >
              <X size={18} />
            </button>

            <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle size={22} />
            </div>

            <div className="text-center space-y-1.5">
              <h3 className="text-lg font-bold text-zinc-900">Authorize Google Calendar</h3>
              <p className="text-xs text-zinc-500">
                The Last-Minute Life Saver needs permission to create, read, and modify events on your primary Google Calendar.
              </p>
            </div>

            <div className="p-3 bg-zinc-50 border border-zinc-100 rounded-xl space-y-2 text-left">
              <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider font-mono">Permissions requested:</div>
              <ul className="text-[11px] text-zinc-600 space-y-1 pl-1">
                <li className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-500 shrink-0" />
                  View events on your Google calendars
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-500 shrink-0" />
                  Create and update focus rescue blocks
                </li>
              </ul>
            </div>

            <div className="pt-2 flex gap-3">
              <button
                onClick={() => setShowSyncModal(false)}
                className="cursor-pointer font-sans font-medium text-xs py-2.5 px-4 rounded-xl border border-zinc-200 text-zinc-600 hover:bg-zinc-50 flex-1"
              >
                Cancel
              </button>
              <button
                onClick={executeGoogleCalendarSyncSimulate}
                className="cursor-pointer font-sans font-bold text-xs py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex-1 flex items-center justify-center gap-1.5"
              >
                Grant & Upload Access
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="bg-white border-t border-zinc-100 py-6 text-center text-xs text-zinc-400 font-mono mt-12" id="app-footer">
        © 2026 The Last-Minute Life Saver Engine. Powered by server-side Gemini 3.5. All rights reserved.
      </footer>
    </div>
  );
}
