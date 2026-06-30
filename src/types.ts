export interface UserPreferences {
  workingHours: {
    start: string; // e.g., "09:00"
    end: string;   // e.g., "17:00"
  };
  energyPattern: 'morning_person' | 'night_owl' | 'afternoon_dip' | 'balanced';
  autonomyLevel: 'high' | 'medium' | 'low';
}

export interface User {
  id: string;
  name: string;
  email: string;
  preferences: UserPreferences;
}

export interface Subtask {
  id?: string;
  title: string;
  estimatedMinutes: number;
  order: number;
  status: 'todo' | 'completed';
}

export interface Task {
  id?: string;
  userId: string;
  title: string;
  rawInput: string;
  deadline: string; // ISO DateTime
  priorityScore: number; // 0 to 100
  priorityFactors: {
    urgency: number; // 1-10
    importance: number; // 1-10
    effort: number; // 1-10 (higher effort can adjust priority)
  };
  status: 'todo' | 'in_progress' | 'completed' | 'abandoned';
  aiGenerated: boolean;
  aiReasoning: string;
  subtasks: Subtask[];
  progressLog: { timestamp: string; message: string }[];
  createdAt?: string;
}

export interface Event {
  id?: string;
  userId: string;
  taskId: string;
  title: string;
  startTime: string; // ISO DateTime
  endTime: string;   // ISO DateTime
  source: 'google_calendar' | 'app_generated';
  status: 'scheduled' | 'completed' | 'cancelled';
}

export interface Goal {
  id?: string;
  userId: string;
  title: string;
  type: 'outcome_goal' | 'habit';
  targetDate?: string; // ISO DateTime
  habitConfig?: {
    frequency: 'daily' | 'weekly';
    currentStreak: number;
  };
  linkedTasks: string[]; // task IDs
  progressPercent: number; // 0 to 100
}

export interface AgentLog {
  id?: string;
  userId: string;
  triggerType: 'user_request' | 'scheduled_checkin';
  inputContext: Record<string, any>;
  aiResponse: Record<string, any>;
  reasoningSummary: string;
  actionsTaken: string[];
  timestamp: string; // ISO DateTime
}
