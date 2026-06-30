import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import { db } from './src/lib/firebase.js';
import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  addDoc, 
  updateDoc, 
  query, 
  where, 
  orderBy, 
  limit, 
  deleteDoc 
} from 'firebase/firestore';

const app = express();
const PORT = 3000;
const DEMO_USER_ID = 'demo_user_123';

// Initialize Gemini API
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

app.use(express.json());

// Seeding helper to make sure there is rich content for the demo
async function seedDefaultData() {
  if (!db) return;
  try {
    const userDocRef = doc(db, 'users', DEMO_USER_ID);
    const userSnapshot = await getDoc(userDocRef);
    
    const defaultPrefs = {
      workingHours: { start: '09:00', end: '18:00' },
      energyPattern: 'morning_person' as const,
      autonomyLevel: 'medium' as const
    };

    if (!userSnapshot.exists()) {
      await setDoc(userDocRef, {
        name: 'Saket Kumar',
        email: 'kumarsaket2801@gmail.com',
        preferences: defaultPrefs
      });
      console.log('Seeded default user profile');
    }

    const tasksQuery = query(collection(db, 'tasks'), where('userId', '==', DEMO_USER_ID));
    const tasksSnapshot = await getDocs(tasksQuery);
    
    if (tasksSnapshot.empty) {
      console.log('Seeding demo procrastinated tasks...');
      const now = new Date();
      
      // Calculate realistic deadlines relative to current local time
      const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      tomorrow.setHours(17, 0, 0, 0);
      
      const inFourDays = new Date(now.getTime() + 4 * 24 * 60 * 60 * 1000);
      inFourDays.setHours(12, 0, 0, 0);

      const seedTasks = [
        {
          userId: DEMO_USER_ID,
          title: 'Math Paper on Calculus',
          rawInput: 'I have a math paper due tomorrow evening and haven\'t started',
          deadline: tomorrow.toISOString(),
          priorityScore: 94,
          priorityFactors: { urgency: 10, importance: 9, effort: 5 },
          status: 'todo',
          aiGenerated: true,
          aiReasoning: 'This task is due in less than 24 hours. The urgency is maximal. Given your preference for morning focus, we scheduled high-intensity sessions first thing.',
          subtasks: [
            { title: 'Outline thesis & retrieve calculus lecture notes', estimatedMinutes: 30, order: 1, status: 'todo' },
            { title: 'Solve the main three problem proofs', estimatedMinutes: 90, order: 2, status: 'todo' },
            { title: 'Draft methodology & write explanations', estimatedMinutes: 60, order: 3, status: 'todo' },
            { title: 'Review formulas, citations & formatting', estimatedMinutes: 30, order: 4, status: 'todo' }
          ],
          progressLog: [{ timestamp: now.toISOString(), message: 'Task initialized by system auto-seed.' }]
        },
        {
          userId: DEMO_USER_ID,
          title: 'Quarterly Slide Deck Presentation',
          rawInput: 'need to build slide deck for investor pitch due in 4 days',
          deadline: inFourDays.toISOString(),
          priorityScore: 68,
          priorityFactors: { urgency: 6, importance: 8, effort: 4 },
          status: 'in_progress',
          aiGenerated: true,
          aiReasoning: 'High-stakes investor pitch with moderate time left. Safe to build incrementally over the next few working blocks.',
          subtasks: [
            { title: 'Draft narrative outline and flow', estimatedMinutes: 30, order: 1, status: 'completed' },
            { title: 'Build visual slides and insert financial tables', estimatedMinutes: 75, order: 2, status: 'todo' },
            { title: 'Dry run presentation and script notes', estimatedMinutes: 45, order: 3, status: 'todo' }
          ],
          progressLog: [
            { timestamp: now.toISOString(), message: 'Task initialized.' },
            { timestamp: now.toISOString(), message: 'Completed subtask: Draft narrative outline and flow.' }
          ]
        }
      ];

      for (const t of seedTasks) {
        const taskRef = await addDoc(collection(db, 'tasks'), t);
        const taskId = taskRef.id;

        // Add matching calendar events for seeded tasks
        if (t.title === 'Math Paper on Calculus') {
          const firstBlockStart = new Date(now.getTime() + 1 * 60 * 60 * 1000); // 1 hr from now
          const firstBlockEnd = new Date(firstBlockStart.getTime() + 90 * 60 * 1000);
          
          await addDoc(collection(db, 'events'), {
            userId: DEMO_USER_ID,
            taskId: taskId,
            title: 'Work on: Outline thesis & proofs',
            startTime: firstBlockStart.toISOString(),
            endTime: firstBlockEnd.toISOString(),
            source: 'app_generated',
            status: 'scheduled'
          });
        }
      }
      
      // Also seed an initial agent check-in log
      await addDoc(collection(db, 'agentLogs'), {
        userId: DEMO_USER_ID,
        triggerType: 'scheduled_checkin',
        inputContext: {
          currentLocalTime: now.toISOString(),
          activeTasksCount: 2
        },
        aiResponse: {
          decision: 'send_warning',
          reasoningSummary: 'Calculus Paper is due in 17 hours. Zero progress has been logged. Recommend launching immediately into the Proof Outline subtask block.',
          actionsTaken: ['Triggered warning for Calculus Paper due tomorrow']
        },
        reasoningSummary: 'Calculus Paper is due in 17 hours. Zero progress has been logged. Recommend launching immediately into the Proof Outline subtask block.',
        actionsTaken: ['Triggered warning for Calculus Paper due tomorrow'],
        timestamp: now.toISOString()
      });

      console.log('Successfully seeded demo tasks and initial logs.');
    }
  } catch (error) {
    console.error('Error seeding default data:', error);
  }
}

// Perform active check-in function used by both API and scheduled check-in
async function performAgentCheckIn() {
  if (!db) throw new Error('Database not initialized');
  const now = new Date();

  // 1. Fetch active tasks
  const tasksQuery = query(
    collection(db, 'tasks'), 
    where('userId', '==', DEMO_USER_ID),
    where('status', 'in', ['todo', 'in_progress'])
  );
  const tasksSnapshot = await getDocs(tasksQuery);
  const activeTasks = tasksSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

  // 2. Fetch user preferences
  const userDocRef = doc(db, 'users', DEMO_USER_ID);
  const userSnapshot = await getDoc(userDocRef);
  const userPrefs = userSnapshot.exists() 
    ? userSnapshot.data().preferences 
    : { workingHours: { start: '09:00', end: '18:00' }, energyPattern: 'morning_person', autonomyLevel: 'medium' };

  // 3. Ask Gemini for advice
  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash',
    contents: `Analyze the user's workload and determine the single most useful advice, warning, or intervention right now.
Current Local Time: ${now.toISOString()}
User Preferences: ${JSON.stringify(userPrefs)}
Active Tasks: ${JSON.stringify(activeTasks)}`,
    config: {
      systemInstruction: `You are 'The Last-Minute Life Saver' planning agent, designed specifically for chronic procrastinators. 
Your tone should be highly realistic, firm, practical, slightly empathetic, and free of typical robotic AI pleasantries.
Analyze their active workload and deadlines relative to the current local time.
Determine the single most urgent task and deliver immediate, actionable coaching.
Decide on a 'decision':
- 'send_warning' if a major deadline is looming and they haven't started or are falling behind.
- 'reprioritize' if they are working on something of low impact when a critical task needs attention.
- 'do_nothing' if they are on track and doing exactly what they should be.
Return your response in JSON format.`,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          decision: {
            type: Type.STRING,
            description: "Must be exactly one of: 'reprioritize', 'send_warning', 'do_nothing'"
          },
          reasoningSummary: {
            type: Type.STRING,
            description: "A direct coaching message or warning explaining the decision, addressing the user directly as a procrastinator who needs to save their skin."
          },
          actionsTaken: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "List of recommended actions (e.g., ['Triggered priority warning', 'Swapped morning focus schedule block'])"
          }
        },
        required: ['decision', 'reasoningSummary', 'actionsTaken']
      }
    }
  });

  const aiText = response.text || '{}';
  const result = JSON.parse(aiText);

  // 4. Save to AgentLog
  const agentLogData = {
    userId: DEMO_USER_ID,
    triggerType: 'scheduled_checkin' as const,
    inputContext: {
      currentLocalTime: now.toISOString(),
      activeTasksCount: activeTasks.length,
      tasksOverview: activeTasks.map((t: any) => ({
        id: t.id,
        title: t.title,
        deadline: t.deadline,
        priorityScore: t.priorityScore,
        status: t.status
      }))
    },
    aiResponse: result,
    reasoningSummary: result.reasoningSummary,
    actionsTaken: result.actionsTaken || [],
    timestamp: now.toISOString()
  };

  await addDoc(collection(db, 'agentLogs'), agentLogData);
  return agentLogData;
}

// API Routes

// User profile & preferences
app.get('/api/user', async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Database not initialized' });
  try {
    const userDocRef = doc(db, 'users', DEMO_USER_ID);
    const userSnapshot = await getDoc(userDocRef);
    if (!userSnapshot.exists()) {
      const defaultProfile = {
        name: 'Saket Kumar',
        email: 'kumarsaket2801@gmail.com',
        preferences: {
          workingHours: { start: '09:00', end: '18:00' },
          energyPattern: 'morning_person',
          autonomyLevel: 'medium'
        }
      };
      await setDoc(userDocRef, defaultProfile);
      return res.json({ id: DEMO_USER_ID, ...defaultProfile });
    }
    res.json({ id: DEMO_USER_ID, ...userSnapshot.data() });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/user/preferences', async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Database not initialized' });
  try {
    const { preferences } = req.body;
    const userDocRef = doc(db, 'users', DEMO_USER_ID);
    await updateDoc(userDocRef, { preferences });
    res.json({ success: true, preferences });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Fetch all active tasks
app.get('/api/tasks', async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Database not initialized' });
  try {
    const tasksQuery = query(
      collection(db, 'tasks'),
      where('userId', '==', DEMO_USER_ID)
    );
    const snapshot = await getDocs(tasksQuery);
    const tasks = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    // Sort client-side by priorityScore desc
    tasks.sort((a: any, b: any) => (b.priorityScore || 0) - (a.priorityScore || 0));
    res.json(tasks);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Core agentic feature: convert raw text into a detailed execution plan
app.post('/api/tasks/from-text', async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Database not initialized' });
  const { rawInput } = req.body;
  if (!rawInput || typeof rawInput !== 'string') {
    return res.status(400).json({ error: 'rawInput is required and must be a string.' });
  }

  try {
    const now = new Date();
    // 1. Fetch user profile
    const userDocRef = doc(db, 'users', DEMO_USER_ID);
    const userSnapshot = await getDoc(userDocRef);
    let userPrefs = {
      workingHours: { start: '09:00', end: '18:00' },
      energyPattern: 'morning_person',
      autonomyLevel: 'medium'
    };
    if (userSnapshot.exists()) {
      userPrefs = userSnapshot.data().preferences || userPrefs;
    }

    // 2. Fetch active tasks for context
    const tasksQuery = query(
      collection(db, 'tasks'), 
      where('userId', '==', DEMO_USER_ID),
      where('status', 'in', ['todo', 'in_progress'])
    );
    const tasksSnapshot = await getDocs(tasksQuery);
    const activeTasks = tasksSnapshot.docs.map(doc => ({
      title: doc.data().title,
      deadline: doc.data().deadline,
      priorityScore: doc.data().priorityScore,
      status: doc.data().status
    }));

    // 3. Create tool definition for forcing plan return
    const createExecutionPlanDeclaration = {
      name: 'create_execution_plan',
      description: 'Creates a hyper-focused, micro-actionable execution plan for a newly submitted task, breaking it into bite-sized steps and scheduling logical work blocks.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: 'A crisp, actionable title for the task (e.g., "Draft Biology Lab Report on Respiration")'
          },
          deadline: {
            type: Type.STRING,
            description: 'The inferred absolute deadline date/time in ISO 8601 format (e.g. 2026-07-01T23:59:00Z). Inferred relative to current local time and natural language cues (like "Friday").'
          },
          urgencyScore: {
            type: Type.NUMBER,
            description: 'Score from 1 (far away) to 10 (due today/tomorrow) describing how urgent this is.'
          },
          importanceScore: {
            type: Type.NUMBER,
            description: 'Score from 1 (minor chore) to 10 (life-critical or huge grades/impact).'
          },
          effortHours: {
            type: Type.NUMBER,
            description: 'Estimate of the total concentrated hours needed to complete this task.'
          },
          priorityScore: {
            type: Type.NUMBER,
            description: 'Calculated overall priority score (0 to 100), combining urgency, importance, and current workload.'
          },
          reasoning: {
            type: Type.STRING,
            description: 'A direct, firm, highly motivating explanation addressing the procrastinating user, explaining their priorities and schedules.'
          },
          subtasks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: {
                  type: Type.STRING,
                  description: 'Action-oriented micro-task (e.g., "Review syllabus rubric")'
                },
                estimatedMinutes: {
                  type: Type.NUMBER,
                  description: 'Estimated minutes to complete (typically 15 to 90 minutes)'
                },
                order: {
                  type: Type.INTEGER,
                  description: 'The 1-based index order of execution.'
                }
              },
              required: ['title', 'estimatedMinutes', 'order']
            },
            description: 'A list of 3 to 6 logical sequential subtasks to complete the main goal.'
          },
          suggestedScheduleBlocks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                startTime: {
                  type: Type.STRING,
                  description: 'ISO 8601 DateTime representing the scheduled start. Must fit within working hours, occur in the future relative to current time, and be highly realistic.'
                },
                endTime: {
                  type: Type.STRING,
                  description: 'ISO 8601 DateTime representing the scheduled end of this focus block.'
                },
                subtaskIndex: {
                  type: Type.INTEGER,
                  description: 'The 0-based index of the subtask in the subtasks array scheduled for this block.'
                }
              },
              required: ['startTime', 'endTime', 'subtaskIndex']
            },
            description: 'Specific scheduled focus times representing when they should act on each subtask. Must respect working hours.'
          }
        },
        required: [
          'title',
          'deadline',
          'urgencyScore',
          'importanceScore',
          'effortHours',
          'priorityScore',
          'reasoning',
          'subtasks',
          'suggestedScheduleBlocks'
        ]
      }
    };

    // 4. Call Gemini
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: `Analyze this raw input from a procrastinating user: "${rawInput}"
Current Local Time: ${now.toISOString()}
User Preferences: ${JSON.stringify(userPrefs)}
Current Workload: ${JSON.stringify(activeTasks)}`,
      config: {
        systemInstruction: `You are 'The Last-Minute Life Saver' planning agent. 
The user is highly stressed and has procrastinated until the absolute last minute. 
Analyze their prompt, infer the deadline accurately relative to the current local time, calculate a priorityScore (0-100), write a tough-love but incredibly helpful explanation, break the task into micro-subtasks, and schedule realistic focus slots within their preferred working hours.
You MUST call the create_execution_plan tool with the result.`,
        tools: [{ functionDeclarations: [createExecutionPlanDeclaration] }],
        toolConfig: {
          functionCallingConfig: {
            mode: 'ANY' as any,
            allowedFunctionNames: ['create_execution_plan']
          }
        }
      }
    });

    const calls = response.functionCalls;
    if (!calls || calls.length === 0) {
      throw new Error('Gemini failed to generate an execution plan structure.');
    }

    const args = calls[0].args as any;

    // 5. Persist as Task
    const taskData = {
      userId: DEMO_USER_ID,
      title: args.title,
      rawInput: rawInput,
      deadline: args.deadline,
      priorityScore: Number(args.priorityScore) || 50,
      priorityFactors: {
        urgency: Number(args.urgencyScore) || 5,
        importance: Number(args.importanceScore) || 5,
        effort: Number(args.effortHours) || 2
      },
      status: 'todo',
      aiGenerated: true,
      aiReasoning: args.reasoning,
      subtasks: args.subtasks.map((sub: any) => ({
        title: sub.title,
        estimatedMinutes: Number(sub.estimatedMinutes) || 30,
        order: Number(sub.order) || 1,
        status: 'todo'
      })),
      progressLog: [{ timestamp: now.toISOString(), message: 'Task and schedule generated by Last-Minute Life Saver.' }]
    };

    const taskDocRef = await addDoc(collection(db, 'tasks'), taskData);
    const taskId = taskDocRef.id;

    // 6. Persist Events
    const createdEvents = [];
    if (args.suggestedScheduleBlocks && Array.isArray(args.suggestedScheduleBlocks)) {
      for (const block of args.suggestedScheduleBlocks) {
        const subtask = args.subtasks[block.subtaskIndex];
        const eventData = {
          userId: DEMO_USER_ID,
          taskId: taskId,
          title: subtask ? `Save Skin: ${subtask.title}` : `Save Skin: ${args.title}`,
          startTime: block.startTime,
          endTime: block.endTime,
          source: 'app_generated' as const,
          status: 'scheduled' as const
        };
        const eventDocRef = await addDoc(collection(db, 'events'), eventData);
        createdEvents.push({ id: eventDocRef.id, ...eventData });
      }
    }

    // 7. Write AgentLog
    const agentLogData = {
      userId: DEMO_USER_ID,
      triggerType: 'user_request' as const,
      inputContext: {
        rawInput,
        currentLocalTime: now.toISOString(),
        userPreferences: userPrefs,
        activeTasksCount: activeTasks.length
      },
      aiResponse: args,
      reasoningSummary: args.reasoning,
      actionsTaken: [
        `Created emergency plan for: "${args.title}"`,
        `Generated ${args.subtasks.length} subtask checklists`,
        `Scheduled ${createdEvents.length} rescue calendar events`
      ],
      timestamp: now.toISOString()
    };
    await addDoc(collection(db, 'agentLogs'), agentLogData);

    res.json({
      success: true,
      task: { id: taskId, ...taskData },
      events: createdEvents,
      log: agentLogData
    });

  } catch (error: any) {
    console.error('Error generating execution plan:', error);
    res.status(500).json({ error: error.message });
  }
});

// Proactive agent check-in triggered on-demand or by interval
app.post('/api/agent/check-in', async (req, res) => {
  try {
    const logEntry = await performAgentCheckIn();
    res.json({ success: true, log: logEntry });
  } catch (error: any) {
    console.error('Error performing agent check-in:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update a task (e.g. status or subtasks toggle)
app.post('/api/tasks/:id/toggle-subtask', async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Database not initialized' });
  const { id } = req.params;
  const { subtaskTitle, status } = req.body; // status is 'todo' or 'completed'
  try {
    const taskDocRef = doc(db, 'tasks', id);
    const taskSnapshot = await getDoc(taskDocRef);
    if (!taskSnapshot.exists()) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const taskData = taskSnapshot.data();
    const updatedSubtasks = taskData.subtasks.map((sub: any) => {
      if (sub.title === subtaskTitle) {
        return { ...sub, status };
      }
      return sub;
    });

    const isAllCompleted = updatedSubtasks.every((sub: any) => sub.status === 'completed');
    const newStatus = isAllCompleted ? 'completed' : taskData.status === 'completed' ? 'in_progress' : taskData.status;

    const logMsg = {
      timestamp: new Date().toISOString(),
      message: `Subtask "${subtaskTitle}" marked as ${status}.`
    };

    await updateDoc(taskDocRef, {
      subtasks: updatedSubtasks,
      status: newStatus,
      progressLog: [...(taskData.progressLog || []), logMsg]
    });

    res.json({ success: true, subtasks: updatedSubtasks, status: newStatus });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/tasks/:id/status', async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Database not initialized' });
  const { id } = req.params;
  const { status } = req.body;
  try {
    const taskDocRef = doc(db, 'tasks', id);
    const taskSnapshot = await getDoc(taskDocRef);
    if (!taskSnapshot.exists()) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const taskData = taskSnapshot.data();
    const logMsg = {
      timestamp: new Date().toISOString(),
      message: `Task status updated from "${taskData.status}" to "${status}".`
    };

    // If marked completed, we can also auto-complete all subtasks
    let updatedSubtasks = taskData.subtasks;
    if (status === 'completed') {
      updatedSubtasks = taskData.subtasks.map((sub: any) => ({ ...sub, status: 'completed' }));
    }

    await updateDoc(taskDocRef, {
      status,
      subtasks: updatedSubtasks,
      progressLog: [...(taskData.progressLog || []), logMsg]
    });

    res.json({ success: true, status, subtasks: updatedSubtasks });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Delete a task
app.delete('/api/tasks/:id', async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Database not initialized' });
  const { id } = req.params;
  try {
    const taskDocRef = doc(db, 'tasks', id);
    await deleteDoc(taskDocRef);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Fetch all calendar events
app.get('/api/events', async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Database not initialized' });
  try {
    const eventsQuery = query(
      collection(db, 'events'),
      where('userId', '==', DEMO_USER_ID)
    );
    const snapshot = await getDocs(eventsQuery);
    const events = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json(events);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Fetch all agent logs
app.get('/api/agent/logs', async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Database not initialized' });
  try {
    const logsQuery = query(
      collection(db, 'agentLogs'),
      where('userId', '==', DEMO_USER_ID)
    );
    const snapshot = await getDocs(logsQuery);
    const logs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    // Sort client side by timestamp desc
    logs.sort((a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    res.json(logs);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Create Goals
app.post('/api/goals', async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Database not initialized' });
  const { title, type, targetDate, habitConfig } = req.body;
  try {
    const goalData = {
      userId: DEMO_USER_ID,
      title,
      type,
      targetDate: targetDate || null,
      habitConfig: habitConfig || null,
      linkedTasks: [],
      progressPercent: 0
    };
    const goalDocRef = await addDoc(collection(db, 'goals'), goalData);
    res.json({ id: goalDocRef.id, ...goalData });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/goals', async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Database not initialized' });
  try {
    const goalsQuery = query(
      collection(db, 'goals'),
      where('userId', '==', DEMO_USER_ID)
    );
    const snapshot = await getDocs(goalsQuery);
    const goals = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json(goals);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Vite + Static serving logic
async function startServer() {
  // Seed initial procrastinator-themed data so the UI loads beautifully
  await seedDefaultData();

  // Wire automatic interval check-in every 5 minutes
  setInterval(async () => {
    console.log('[AGENT] Running auto-scheduled check-in...');
    try {
      await performAgentCheckIn();
      console.log('[AGENT] Auto-scheduled check-in complete.');
    } catch (error) {
      console.error('[AGENT] Failed auto-scheduled check-in:', error);
    }
  }, 5 * 60 * 1000);

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`The Last-Minute Life Saver running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(console.error);
