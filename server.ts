import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const BUDDY_TOOLS = [
  {
    type: 'function' as const,
    name: 'addWater',
    description: 'Log glasses/cups of water drunk today. Use when the user says they drank water.',
    parameters: {
      type: 'object',
      properties: {
        glasses: {
          type: 'number',
          description: 'Number of glasses/cups of water to add (positive integer, max 12).',
        },
      },
      required: ['glasses'],
    },
  },
  {
    type: 'function' as const,
    name: 'addTask',
    description: 'Create a new task or reminder for today.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Short task title.' },
        hour: { type: 'number', description: 'Optional 24-hour time (e.g. 18 for 6pm, 9.5 for 9:30am).' },
        priority: { type: 'string', enum: ['low', 'medium', 'high'] },
      },
      required: ['title'],
    },
  },
  {
    type: 'function' as const,
    name: 'logExpense',
    description: 'Log an expense or purchase the user made today.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Item or merchant name.' },
        amount: { type: 'number', description: 'Amount spent in dollars.' },
        category: { type: 'string', enum: ['Food', 'Transport', 'Fun', 'Home', 'Health', 'Shopping'] },
      },
      required: ['title', 'amount'],
    },
  },
  {
    type: 'function' as const,
    name: 'setMood',
    description: "Update the user's mood for today.",
    parameters: {
      type: 'object',
      properties: {
        mood: {
          type: 'string',
          enum: ['low', 'tired', 'steady', 'calm', 'radiant'],
          description: 'low=Rough/sad, tired=Low/down, steady=Okay/neutral, calm=Good/peaceful, radiant=Great/happy.',
        },
      },
      required: ['mood'],
    },
  },
  {
    type: 'function' as const,
    name: 'logReadingPages',
    description: 'Add pages read today to the currently active book in Library.',
    parameters: {
      type: 'object',
      properties: {
        pages: { type: 'number', description: 'Number of pages read (1..300).' },
      },
      required: ['pages'],
    },
  },
  {
    type: 'function' as const,
    name: 'logStudyHours',
    description: 'Add focused study hours to the Study Garden today.',
    parameters: {
      type: 'object',
      properties: {
        hours: { type: 'number', description: 'Hours studied (e.g. 0.5, 1, 2).' },
      },
      required: ['hours'],
    },
  },
  {
    type: 'function' as const,
    name: 'addSavings',
    description: 'Log money saved toward a savings jar or goal.',
    parameters: {
      type: 'object',
      properties: {
        amount: { type: 'number', description: 'Dollar amount saved.' },
        label: { type: 'string', description: 'Goal or jar name.' },
      },
      required: ['amount'],
    },
  },
  {
    type: 'function' as const,
    name: 'addJournalEntry',
    description: 'Save a new journal note for today.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        body: { type: 'string' },
        mood: { type: 'string', enum: ['low', 'tired', 'steady', 'calm', 'radiant'] },
      },
      required: ['body'],
    },
  },
  {
    type: 'function' as const,
    name: 'addGroceryItem',
    description: 'Add an item to the shared shopping/grocery list.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string' },
      },
      required: ['title'],
    },
  },
  {
    type: 'function' as const,
    name: 'addAssignment',
    description: 'Add a study assignment or exam quest to Study Helper.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        subject: { type: 'string' },
        dueDate: { type: 'string', description: 'Optional YYYY-MM-DD due date.' },
      },
      required: ['title'],
    },
  },
  {
    type: 'function' as const,
    name: 'toggleHabit',
    description: 'Mark a habit complete for today by matching its name.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Habit name or keyword.' },
      },
      required: ['title'],
    },
  },
  {
    type: 'function' as const,
    name: 'scheduleStudyBlock',
    description:
      'Schedule a study block or planned event onto the Calendar. ALWAYS check todayEvents/upcomingEvents in the live planner JSON for overlaps first! If there is a conflict, warn the user clearly and suggest an open slot.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Study block title (e.g. Calculus Exam Prep).' },
        date: { type: 'string', description: 'YYYY-MM-DD date.' },
        startHour: { type: 'number', description: '24-hour start time (e.g. 16 for 4pm, 14.5 for 2:30pm).' },
        durationHours: { type: 'number', description: 'Duration in hours (0.5 to 6).' },
      },
      required: ['title', 'startHour'],
    },
  },
  {
    type: 'function' as const,
    name: 'navigateTo',
    description: 'Navigate the app to a specific page when the user asks to open or view it.',
    parameters: {
      type: 'object',
      properties: {
        page: {
          type: 'string',
          enum: ['today', 'calendar', 'plans', 'health', 'money', 'family', 'library', 'journal', 'study', 'archive', 'helper', 'year'],
        },
      },
      required: ['page'],
    },
  },
];

interface BuddyAction {
  type: string;
  args: Record<string, unknown>;
}

function sanitizeAction(name: string, rawArgs: unknown): BuddyAction | null {
  if (!rawArgs || typeof rawArgs !== 'object') return null;
  const args = rawArgs as Record<string, unknown>;
  const clampNum = (v: unknown, min: number, max: number, fallback: number) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  };
  const str = (v: unknown, max = 180) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

  switch (name) {
    case 'addWater':
      return { type: 'addWater', args: { glasses: Math.round(clampNum(args.glasses, 1, 12, 1)) } };
    case 'addTask': {
      const title = str(args.title, 140);
      if (!title) return null;
      return {
        type: 'addTask',
        args: {
          title,
          hour: args.hour !== undefined ? clampNum(args.hour, 0, 23.75, 14) : undefined,
          priority: ['low', 'medium', 'high'].includes(String(args.priority)) ? String(args.priority) : 'medium',
        },
      };
    }
    case 'logExpense': {
      const title = str(args.title, 100);
      const amount = clampNum(args.amount, 0.01, 100000, 0);
      if (!title || amount <= 0) return null;
      const cats = ['Food', 'Transport', 'Fun', 'Home', 'Health', 'Shopping'];
      const category = cats.includes(String(args.category)) ? String(args.category) : 'Food';
      return { type: 'logExpense', args: { title, amount, category } };
    }
    case 'setMood': {
      const valid = ['low', 'tired', 'steady', 'calm', 'radiant'];
      const mood = valid.includes(String(args.mood)) ? String(args.mood) : 'calm';
      return { type: 'setMood', args: { mood } };
    }
    case 'logReadingPages':
      return { type: 'logReadingPages', args: { pages: Math.round(clampNum(args.pages, 1, 300, 10)) } };
    case 'logStudyHours':
      return { type: 'logStudyHours', args: { hours: clampNum(args.hours, 0.25, 10, 1) } };
    case 'addSavings': {
      const amount = clampNum(args.amount, 0.5, 100000, 0);
      if (amount <= 0) return null;
      return { type: 'addSavings', args: { amount, label: str(args.label, 80) || 'Savings' } };
    }
    case 'addJournalEntry': {
      const body = str(args.body, 2000);
      if (!body) return null;
      const valid = ['low', 'tired', 'steady', 'calm', 'radiant'];
      return {
        type: 'addJournalEntry',
        args: {
          title: str(args.title, 100) || 'Buddy note',
          body,
          mood: valid.includes(String(args.mood)) ? String(args.mood) : 'calm',
        },
      };
    }
    case 'addGroceryItem': {
      const title = str(args.title, 100);
      if (!title) return null;
      return { type: 'addGroceryItem', args: { title } };
    }
    case 'addAssignment': {
      const title = str(args.title, 140);
      if (!title) return null;
      return {
        type: 'addAssignment',
        args: {
          title,
          subject: str(args.subject, 60) || 'General',
          dueDate: /^\d{4}-\d{2}-\d{2}$/.test(String(args.dueDate || '')) ? String(args.dueDate) : '',
        },
      };
    }
    case 'toggleHabit': {
      const title = str(args.title, 80);
      if (!title) return null;
      return { type: 'toggleHabit', args: { title } };
    }
    case 'scheduleStudyBlock': {
      const title = str(args.title, 120);
      if (!title) return null;
      return {
        type: 'scheduleStudyBlock',
        args: {
          title,
          date: /^\d{4}-\d{2}-\d{2}$/.test(String(args.date || '')) ? String(args.date) : '',
          startHour: clampNum(args.startHour, 0, 23.5, 16),
          durationHours: clampNum(args.durationHours, 0.5, 6, 1),
        },
      };
    }
    case 'navigateTo': {
      const pages = ['today', 'calendar', 'plans', 'health', 'money', 'family', 'library', 'journal', 'study', 'archive', 'helper', 'year'];
      const page = String(args.page || '');
      if (!pages.includes(page)) return null;
      return { type: 'navigateTo', args: { page } };
    }
    default:
      return null;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/buddy', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        message?: string;
        history?: { role: 'user' | 'model'; text: string }[];
        context?: Record<string, unknown>;
        persona?: 'buddy' | 'tutor';
        tutorName?: string;
        tutorTone?: string;
      };

      const message = typeof body?.message === 'string' ? body.message.trim().slice(0, 2000) : '';
      if (!message) {
        res.status(400).json({ error: 'Message is required.' });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured yet. Add it in Settings > Secrets to enable live AI replies.',
        });
        return;
      }

      const safeContext = body.context && typeof body.context === 'object' ? JSON.stringify(body.context).slice(0, 3500) : '{}';
      const personaLine =
        body.persona === 'tutor'
          ? `You are ${String(body.tutorName || 'Professor Pip').slice(0, 32)}, a warm, clever AI study helper inside Grolan. Tone: ${String(body.tutorTone || 'coach')}. Help the user answer ANY question clearly, quiz them, explain concepts, automatically identify any mentioned deadlines and track them via addAssignment, and when creating a study plan call scheduleStudyBlock to add sessions directly to the Calendar. ALWAYS inspect existing events in the live planner state JSON first — if a planned time conflicts with an existing event, inform the user clearly about the overlap and suggest a free slot!`
          : `You are Grolan Buddy, a playful, warm, super helpful AI companion inside the Grolan life planner. Answer ANY question freely, thoughtfully, and concisely (2–4 sentences unless the user asks for detail). Do NOT repeat fixed canned scripts. Whenever the user mentions an action they did or wants logged (e.g. "I drank 2 cups of water", "spent $5 on coffee", "I'm feeling great", "add task", "read 20 pages", "studied 1 hour", "save $10", "buy milk", "open money"), OR mentions a deadline (call addAssignment) OR asks to schedule/plan a study block (call scheduleStudyBlock and WARN if anything conflicts in upcomingEvents!), ALWAYS call the matching tool(s)! Avoid markdown asterisks since your reply is often read aloud by text-to-speech.`;

      const systemInstruction = `${personaLine}\nLive planner state JSON:\n${safeContext}`;

      const historyItems = Array.isArray(body.history)
        ? body.history
            .slice(-8)
            .filter((h) => h && typeof h.text === 'string' && h.text.trim())
            .map((h) => ({
              type: (h.role === 'model' ? 'model_output' : 'user_input') as 'model_output' | 'user_input',
              content: [{ type: 'text' as const, text: h.text.trim().slice(0, 1000) }],
            }))
        : [];

      const turn1Input =
        historyItems.length > 0
          ? [...historyItems, { type: 'user_input' as const, content: [{ type: 'text' as const, text: message }] }]
          : message;

      const BUDDY_MODEL = 'gemini-3.5-flash-lite';
      const withTimeout = <T,>(promise: Promise<T>, ms = 20000): Promise<T> =>
        Promise.race([
          promise,
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('Buddy took too long to respond. Please try again.')), ms)
          ),
        ]);

      const extractText = (interaction: { output_text?: string; steps?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }> }) => {
        if (interaction.output_text && interaction.output_text.trim()) {
          return interaction.output_text.trim();
        }
        const parts: string[] = [];
        for (const step of interaction.steps ?? []) {
          if (step.type === 'model_output' && Array.isArray(step.content)) {
            for (const c of step.content) {
              if (c && c.type === 'text' && typeof c.text === 'string' && c.text.trim()) {
                parts.push(c.text.trim());
              }
            }
          }
        }
        return parts.join('\n').trim();
      };

      const interaction1 = await withTimeout(
        ai.interactions.create({
          model: BUDDY_MODEL,
          input: turn1Input,
          system_instruction: systemInstruction,
          tools: BUDDY_TOOLS,
          store: false,
        }),
        20000
      );

      const functionCalls = (interaction1.steps ?? []).filter(
        (step): step is Extract<typeof step, { type: 'function_call' }> => step.type === 'function_call'
      );

      const actions: BuddyAction[] = [];
      let reply = extractText(interaction1);

      if (functionCalls.length > 0) {
        const resultSteps = functionCalls.map((call) => {
          const sanitized = sanitizeAction(call.name, call.arguments);
          if (sanitized) actions.push(sanitized);
          return {
            type: 'function_result' as const,
            call_id: call.id,
            name: call.name,
            result: JSON.stringify(sanitized ? { status: 'done', action: sanitized } : { status: 'ignored' }),
          };
        });

        const baseUserSteps = Array.isArray(turn1Input)
          ? turn1Input
          : [{ type: 'user_input' as const, content: [{ type: 'text' as const, text: message }] }];

        const interaction2 = await withTimeout(
          ai.interactions.create({
            model: BUDDY_MODEL,
            input: [...baseUserSteps, ...(interaction1.steps ?? []), ...resultSteps],
            system_instruction: systemInstruction,
            tools: BUDDY_TOOLS,
            store: false,
          }),
          20000
        );

        reply = extractText(interaction2) || reply || 'All done — I updated your planner!';
      }

      if (!reply) {
        reply = 'Done! Let me know what you would like to work on next.';
      }

      res.json({ reply, actions });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to reach AI buddy right now.';
      console.error('/api/buddy error:', msg);
      res.status(msg.includes('took too long') ? 504 : 500).json({ error: msg });
    }
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Grolan server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
