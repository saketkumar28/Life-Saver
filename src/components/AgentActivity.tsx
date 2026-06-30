import React, { useState } from 'react';
import { AgentLog } from '../types';
import { 
  Terminal, 
  User, 
  Clock, 
  ChevronDown, 
  ChevronUp, 
  Activity,
  Flame,
  ShieldCheck,
  CheckCircle,
  AlertOctagon
} from 'lucide-react';

interface AgentActivityProps {
  logs: AgentLog[];
}

export default function AgentActivity({ logs }: AgentActivityProps) {
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    setExpandedLogId(expandedLogId === id ? null : id);
  };

  const getTriggerBadge = (type: AgentLog['triggerType']) => {
    if (type === 'user_request') {
      return {
        bg: 'bg-indigo-50 text-indigo-700 border-indigo-100',
        icon: <User size={12} />,
        label: 'User Request'
      };
    } else {
      return {
        bg: 'bg-emerald-50 text-emerald-700 border-emerald-100',
        icon: <Clock size={12} className="animate-pulse" />,
        label: 'Auto Audit'
      };
    }
  };

  const getDecisionIcon = (decision?: string) => {
    switch (decision) {
      case 'send_warning':
        return <AlertOctagon size={14} className="text-red-500" />;
      case 'reprioritize':
        return <Flame size={14} className="text-amber-500 animate-bounce" />;
      case 'do_nothing':
        return <ShieldCheck size={14} className="text-emerald-500" />;
      default:
        return <Activity size={14} className="text-zinc-400" />;
    }
  };

  return (
    <div className="bg-white border border-zinc-100 rounded-2xl p-6 shadow-xs h-full" id="agent-activity-panel">
      <div className="flex items-center justify-between mb-4 border-b border-zinc-50 pb-3">
        <div className="flex items-center gap-2">
          <span className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
            <Activity size={18} />
          </span>
          <div>
            <h2 className="text-lg font-bold text-zinc-900 tracking-tight">Agent Decision Log</h2>
            <p className="text-xs text-zinc-500">Live feed of the agent's calculations, warnings, and schedules.</p>
          </div>
        </div>
        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
      </div>

      {logs.length === 0 ? (
        <div className="text-center py-10 border border-dashed border-zinc-100 rounded-xl" id="empty-logs-state">
          <p className="text-xs text-zinc-400 font-mono">No telemetry data recorded yet.</p>
        </div>
      ) : (
        <div className="space-y-3.5 max-h-[600px] overflow-y-auto pr-1">
          {logs.map((log) => {
            if (!log.id) return null;
            const badge = getTriggerBadge(log.triggerType);
            const isExpanded = expandedLogId === log.id;
            const decision = log.aiResponse?.decision || 'unknown';

            return (
              <div 
                key={log.id} 
                id={`log-entry-${log.id}`}
                className="border border-zinc-100/80 rounded-xl hover:border-zinc-200 transition-all text-xs overflow-hidden"
              >
                {/* Header Block */}
                <div 
                  onClick={() => toggleExpand(log.id!)}
                  className="p-3.5 flex items-start gap-3 cursor-pointer select-none bg-zinc-50/50 hover:bg-zinc-50"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`font-semibold border rounded-md px-1.5 py-0.5 flex items-center gap-1 text-[10px] uppercase font-mono ${badge.bg}`}>
                        {badge.icon} {badge.label}
                      </span>
                      <span className="text-[10px] text-zinc-400 font-mono">
                        {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                    </div>

                    <p className="font-semibold text-zinc-800 line-clamp-2">
                      {log.reasoningSummary}
                    </p>
                  </div>
                  
                  <div className="shrink-0 flex items-center gap-1.5">
                    {getDecisionIcon(decision)}
                    {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </div>
                </div>

                {/* Expanded telemetry panel */}
                {isExpanded && (
                  <div className="p-4 bg-white border-t border-zinc-100 space-y-3 font-sans">
                    {/* Decision Summary */}
                    <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 uppercase font-mono font-bold tracking-wider">
                      Decision Action: <span className="text-zinc-800 underline font-extrabold capitalize">{decision.replace('_', ' ')}</span>
                    </div>

                    {/* Actions Taken bullets */}
                    {log.actionsTaken && log.actionsTaken.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider font-mono">Executed Safeguards:</div>
                        <ul className="space-y-1 pl-1">
                          {log.actionsTaken.map((act, aIdx) => (
                            <li key={aIdx} className="flex items-center gap-1.5 text-zinc-700 text-xs font-semibold">
                              <CheckCircle size={12} className="text-emerald-500 shrink-0" />
                              {act}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Raw telemetry debugger */}
                    <div className="space-y-1">
                      <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider font-mono flex items-center gap-1">
                        <Terminal size={10} /> Active Agent Telemetry
                      </div>
                      <pre className="p-3 bg-zinc-900 text-zinc-300 rounded-lg text-[9px] font-mono overflow-x-auto max-h-40 leading-normal scrollbar-thin">
                        {JSON.stringify({
                          inputContext: log.inputContext,
                          aiResponse: log.aiResponse
                        }, null, 2)}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
