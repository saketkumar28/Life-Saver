import React, { useState } from 'react';
import { Task, Subtask } from '../types';
import { 
  AlertTriangle, 
  ChevronDown, 
  ChevronUp, 
  CheckCircle, 
  Circle, 
  Trash, 
  TrendingUp, 
  Calendar, 
  Clock,
  Sparkles,
  Award
} from 'lucide-react';

interface TaskListProps {
  tasks: Task[];
  onToggleSubtask: (taskId: string, subtaskTitle: string, status: 'todo' | 'completed') => void;
  onUpdateStatus: (taskId: string, status: Task['status']) => void;
  onDeleteTask: (taskId: string) => void;
}

export default function TaskList({ tasks, onToggleSubtask, onUpdateStatus, onDeleteTask }: TaskListProps) {
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedTaskId(expandedTaskId === id ? null : id);
  };

  // Helper to get priority badge styles
  const getPriorityBadge = (score: number) => {
    if (score >= 90) {
      return {
        bg: 'bg-red-50 text-red-600 border-red-200',
        label: 'CRITICAL',
        ring: 'border-red-500'
      };
    } else if (score >= 70) {
      return {
        bg: 'bg-amber-50 text-amber-600 border-amber-200',
        label: 'WARNING',
        ring: 'border-amber-400'
      };
    } else {
      return {
        bg: 'bg-zinc-100 text-zinc-600 border-zinc-200',
        label: 'STABLE',
        ring: 'border-zinc-300'
      };
    }
  };

  // Format deadline date
  const formatDeadline = (isoString: string) => {
    try {
      const date = new Date(isoString);
      const now = new Date();
      const diffMs = date.getTime() - now.getTime();
      const diffHours = Math.round(diffMs / (1000 * 60 * 60));
      
      if (diffHours < 0) {
        return { text: `Overdue by ${Math.abs(diffHours)}h`, color: 'text-red-600 font-bold' };
      }
      if (diffHours === 0) {
        return { text: "Due now!", color: 'text-red-500 font-bold animate-pulse' };
      }
      if (diffHours < 24) {
        return { text: `Due in ${diffHours} hours`, color: 'text-red-500 font-semibold' };
      }
      const days = Math.round(diffHours / 24);
      return { text: `Due in ${days} days (${date.toLocaleDateString([], { month: 'short', day: 'numeric' })})`, color: 'text-zinc-600' };
    } catch {
      return { text: isoString, color: 'text-zinc-500' };
    }
  };

  if (tasks.length === 0) {
    return (
      <div className="bg-white border border-dashed border-zinc-200 rounded-2xl p-8 text-center" id="empty-task-state">
        <div className="mx-auto w-12 h-12 rounded-full bg-zinc-50 border border-zinc-100 flex items-center justify-center text-zinc-400 mb-3">
          <CheckCircle size={20} />
        </div>
        <h3 className="text-sm font-semibold text-zinc-800">No Active Disasters</h3>
        <p className="text-xs text-zinc-400 mt-1 max-w-xs mx-auto">
          Your plate is currently clear. Submit a chaotic task in the intake above if you need a skin-saving plan!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4" id="task-list-panel">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-lg font-bold text-zinc-900 tracking-tight">Active Recovery Queue</h2>
        <span className="text-xs text-zinc-400 font-mono">{tasks.length} active triage items</span>
      </div>

      <div className="space-y-3">
        {tasks.map((task) => {
          if (!task.id) return null;
          const isExpanded = expandedTaskId === task.id;
          const badge = getPriorityBadge(task.priorityScore);
          const deadlineInfo = formatDeadline(task.deadline);
          
          // Calculate subtask completion progress
          const totalSubtasks = task.subtasks.length;
          const completedSubtasks = task.subtasks.filter(sub => sub.status === 'completed').length;
          const progressPercent = totalSubtasks > 0 ? Math.round((completedSubtasks / totalSubtasks) * 100) : 0;

          return (
            <div 
              key={task.id}
              id={`task-card-${task.id}`}
              className={`bg-white border rounded-2xl transition-all duration-300 overflow-hidden ${
                isExpanded ? 'border-zinc-300 shadow-md ring-1 ring-zinc-100' : 'border-zinc-100 shadow-xs hover:border-zinc-300'
              }`}
            >
              {/* Header block (Clickable to expand) */}
              <div 
                onClick={() => toggleExpand(task.id!)}
                className="p-5 flex items-start gap-4 cursor-pointer select-none"
              >
                {/* Score Gauge */}
                <div className={`w-14 h-14 rounded-xl border flex flex-col items-center justify-center shrink-0 font-mono ${badge.bg}`}>
                  <span className="text-[10px] uppercase font-bold tracking-wider leading-none text-center opacity-70">Priority</span>
                  <span className="text-xl font-extrabold leading-none mt-1">{task.priorityScore}</span>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className={`text-base font-bold tracking-tight text-zinc-950 truncate ${task.status === 'completed' ? 'line-through text-zinc-400' : ''}`}>
                      {task.title}
                    </h3>
                    <span className={`text-[10px] font-bold px-2 py-0.5 border rounded-full font-mono ${badge.bg}`}>
                      {badge.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-zinc-500 mt-2 flex-wrap">
                    <span className="flex items-center gap-1">
                      <Calendar size={13} />
                      <span className={deadlineInfo.color}>{deadlineInfo.text}</span>
                    </span>

                    {totalSubtasks > 0 && (
                      <span className="flex items-center gap-1.5 bg-zinc-50 border border-zinc-100 px-2 py-0.5 rounded-md font-mono text-zinc-600">
                        <CheckCircle size={12} className="text-emerald-500" />
                        {completedSubtasks}/{totalSubtasks} steps ({progressPercent}%)
                      </span>
                    )}

                    <span className="flex items-center gap-1 capitalize font-mono text-[11px] bg-zinc-100 px-1.5 py-0.5 rounded">
                      {task.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0" onClick={e => e.stopPropagation()}>
                  {/* Quick status cycle button */}
                  {task.status !== 'completed' ? (
                    <button
                      id={`btn-complete-task-${task.id}`}
                      onClick={() => onUpdateStatus(task.id!, 'completed')}
                      className="cursor-pointer p-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border border-emerald-100 rounded-xl transition-colors"
                      title="Quick Mark Complete"
                    >
                      <CheckCircle size={15} />
                    </button>
                  ) : (
                    <button
                      id={`btn-todo-task-${task.id}`}
                      onClick={() => onUpdateStatus(task.id!, 'todo')}
                      className="cursor-pointer p-2 bg-amber-50 hover:bg-amber-100 text-amber-600 border border-amber-100 rounded-xl transition-colors"
                      title="Mark as Todo"
                    >
                      <Clock size={15} />
                    </button>
                  )}

                  <button
                    id={`btn-delete-task-${task.id}`}
                    onClick={() => onDeleteTask(task.id!)}
                    className="cursor-pointer p-2 bg-red-50 hover:bg-red-100 text-red-500 border border-red-100 rounded-xl transition-colors"
                    title="Trash Task"
                  >
                    <Trash size={15} />
                  </button>

                  <div className="text-zinc-400 p-1">
                    {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </div>
                </div>
              </div>

              {/* Progress bar under header */}
              <div className="h-1 bg-zinc-50 w-full">
                <div 
                  className="bg-emerald-500 h-full transition-all duration-500" 
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              {/* Expanded details */}
              {isExpanded && (
                <div className="p-6 bg-zinc-50/50 border-t border-zinc-100 space-y-5">
                  
                  {/* Tough Love Coaching Advice */}
                  {task.aiReasoning && (
                    <div className="p-4 bg-amber-50/60 border border-amber-100 rounded-xl">
                      <div className="flex items-center gap-1.5 text-amber-800 font-bold text-xs uppercase tracking-wider mb-1 font-sans">
                        <Sparkles size={13} className="text-amber-500" /> Life Saver Coaching
                      </div>
                      <p className="text-sm text-amber-950 font-medium leading-relaxed font-sans italic">
                        "{task.aiReasoning}"
                      </p>
                    </div>
                  )}

                  {/* Subtask checklist */}
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider font-sans">Execution Roadmap</h4>
                    <div className="space-y-2">
                      {task.subtasks.map((sub, idx) => (
                        <div 
                          key={idx}
                          id={`subtask-${task.id}-${idx}`}
                          onClick={() => onToggleSubtask(
                            task.id!, 
                            sub.title, 
                            sub.status === 'completed' ? 'todo' : 'completed'
                          )}
                          className={`flex items-center justify-between p-3.5 border rounded-xl cursor-pointer select-none transition-all ${
                            sub.status === 'completed' 
                              ? 'bg-zinc-50 border-zinc-200/80 text-zinc-400' 
                              : 'bg-white border-zinc-200/60 hover:border-zinc-300 text-zinc-800 hover:-translate-y-0.5'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {sub.status === 'completed' ? (
                              <CheckCircle size={18} className="text-emerald-500 shrink-0" />
                            ) : (
                              <Circle size={18} className="text-zinc-400 shrink-0 hover:text-red-400" />
                            )}
                            <span className={`text-sm font-semibold truncate ${sub.status === 'completed' ? 'line-through text-zinc-400' : ''}`}>
                              {sub.title}
                            </span>
                          </div>
                          <span className="text-[10px] font-bold font-mono px-2 py-0.5 bg-zinc-100 border border-zinc-100 text-zinc-500 rounded shrink-0">
                            {sub.estimatedMinutes} mins
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Task Metadata & Priority factors */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white p-4 border border-zinc-200/60 rounded-xl font-mono text-xs text-zinc-500">
                    <div>
                      <div className="text-[10px] text-zinc-400 font-bold uppercase">Urgency Score</div>
                      <div className="text-zinc-800 font-bold text-sm mt-0.5">{task.priorityFactors?.urgency || 'N/A'}/10</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-zinc-400 font-bold uppercase">Importance</div>
                      <div className="text-zinc-800 font-bold text-sm mt-0.5">{task.priorityFactors?.importance || 'N/A'}/10</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-zinc-400 font-bold uppercase">Effort Hours</div>
                      <div className="text-zinc-800 font-bold text-sm mt-0.5">{task.priorityFactors?.effort || 'N/A'} hrs</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-zinc-400 font-bold uppercase">Status Tracker</div>
                      <select
                        id={`select-status-${task.id}`}
                        value={task.status}
                        onChange={(e) => onUpdateStatus(task.id!, e.target.value as Task['status'])}
                        className="cursor-pointer bg-zinc-50 border border-zinc-200 rounded px-1 py-0.5 mt-0.5 font-sans font-medium text-xs focus:ring-1 focus:ring-red-500"
                        onClick={e => e.stopPropagation()}
                      >
                        <option value="todo">To Do</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                        <option value="abandoned">Abandoned</option>
                      </select>
                    </div>
                  </div>

                  {/* Progress Logs */}
                  {task.progressLog && task.progressLog.length > 0 && (
                    <div className="space-y-1.5">
                      <h5 className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider font-mono">Agent Action Log</h5>
                      <div className="bg-zinc-100 border border-zinc-200/60 rounded-xl p-3 font-mono text-[10px] text-zinc-500 max-h-24 overflow-y-auto space-y-1">
                        {task.progressLog.map((log, lIdx) => (
                          <div key={lIdx} className="flex justify-between gap-4 border-b border-zinc-200/30 pb-0.5 last:border-none">
                            <span className="text-zinc-700 font-medium">{log.message}</span>
                            <span className="text-zinc-400 shrink-0">{new Date(log.timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
