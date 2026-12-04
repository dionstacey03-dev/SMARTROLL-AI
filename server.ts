import 'dotenv/config';
import express, {type Request, type Response} from 'express';
import {randomUUID} from 'node:crypto';
import path from 'path';
import {fileURLToPath} from 'url';
import {GoogleGenAI, ThinkingLevel, Type} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_TEXT_LENGTH = 200;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const isProduction = process.env.NODE_ENV === 'production';

interface ClassSummaryInput {
  className: string;
  grade: string;
  teacher: string;
  total: number;
  present: number;
  absent: number;
  late: number;
  rate: number;
}

interface EventInput {
  title: string;
  dateLabel: string;
  category: string;
}

interface InsightsRequestBody {
  persona?: string;
  summary?: {
    totalStudents: number;
    presentToday: number;
    absentToday: number;
    lateArrivals: number;
    attendanceRate: number;
    weeklyTrendDelta: number;
  };
  classes?: ClassSummaryInput[];
  events?: EventInput[];
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({limit: '64kb', strict: true}));
  const requestCounts = new Map<string, {count: number; resetAt: number}>();
  app.use('/api', (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Request-Id', randomUUID());
    if (req.path === '/health') return next();
    const now = Date.now();
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const current = requestCounts.get(key);
    if (!current || current.resetAt <= now) { requestCounts.set(key, {count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS}); return next(); }
    current.count += 1;
    if (current.count > RATE_LIMIT_MAX_REQUESTS) {
      res.setHeader('Retry-After', String(Math.ceil((current.resetAt - now) / 1000)));
      return res.status(429).json({error: 'Too many API requests. Please try again shortly.'});
    }
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(getGeminiClient()),
    });
  });

  app.post('/api/insights', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to generate live AI briefings.',
      });
      return;
    }

    const body = (req.body ?? {}) as InsightsRequestBody;
    const roles = new Set(['Administrator', 'Teacher', 'Parent', 'Student']);
    const persona = typeof body.persona === 'string' && roles.has(body.persona.trim()) ? body.persona.trim() : 'Administrator';
    const summary = body.summary;
    const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
    const valid = Boolean(summary &&
      finite(summary.totalStudents) && summary.totalStudents >= 0 && summary.totalStudents <= 100_000 &&
      finite(summary.presentToday) && summary.presentToday >= 0 && summary.presentToday <= summary.totalStudents &&
      finite(summary.absentToday) && summary.absentToday >= 0 && summary.absentToday <= summary.totalStudents &&
      finite(summary.lateArrivals) && summary.lateArrivals >= 0 && summary.lateArrivals <= summary.totalStudents &&
      summary.presentToday + summary.absentToday + summary.lateArrivals <= summary.totalStudents &&
      finite(summary.attendanceRate) && summary.attendanceRate >= 0 && summary.attendanceRate <= 100 &&
      finite(summary.weeklyTrendDelta) && Math.abs(summary.weeklyTrendDelta) <= 100);
    if (!summary || !valid) {
      res.status(400).json({error: 'Invalid attendance summary payload.'});
      return;
    }

    const clean = (value: unknown) => typeof value === 'string' ? value.trim().slice(0, MAX_TEXT_LENGTH) : '';
    const classes = Array.isArray(body.classes) ? body.classes.slice(0, 12).map((item) => ({
      className: clean(item?.className),
      grade: clean(item?.grade),
      teacher: clean(item?.teacher),
      total: finite(item?.total) ? Math.max(0, Math.min(100_000, item.total)) : 0,
      present: finite(item?.present) ? Math.max(0, Math.min(100_000, item.present)) : 0,
      absent: finite(item?.absent) ? Math.max(0, Math.min(100_000, item.absent)) : 0,
      late: finite(item?.late) ? Math.max(0, Math.min(100_000, item.late)) : 0,
      rate: finite(item?.rate) ? Math.max(0, Math.min(100, item.rate)) : 0,
    })).filter((item) => item.total > 0 &&
      item.present + item.absent + item.late <= item.total) : [];
    const events = Array.isArray(body.events) ? body.events.slice(0, 6).map((item) => ({
      title: clean(item?.title),
      dateLabel: clean(item?.dateLabel),
      category: clean(item?.category),
    })).filter((item) => item.title.length > 0) : [];

    const prompt = [
      `Analyze today's school attendance dataset for SMARTROLL AI from the perspective of a ${persona}.`,
      `Today's Totals: ${summary.totalStudents} total students, ${summary.presentToday} present, ${summary.absentToday} absent, ${summary.lateArrivals} late arrivals (${summary.attendanceRate}% overall rate, ${summary.weeklyTrendDelta >= 0 ? '+' : ''}${summary.weeklyTrendDelta}% vs prior week).`,
      `Class Breakdown: ${JSON.stringify(classes)}`,
      `Upcoming School Events: ${JSON.stringify(events)}`,
      `Return exactly 3 concise, high-utility insights grounded strictly in the provided numbers and upcoming events. Avoid generic filler.`,
    ].join('\n\n');

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are an analytical school attendance strategist for SMARTROLL AI. Write clear, grounded, plain-language observations and practical next steps for school staff, parents, or students based solely on the numbers provided.',
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: {type: Type.STRING, description: 'Short kebab-case slug identifier'},
                category: {
                  type: Type.STRING,
                  description: 'One of: Punctuality, Pattern, Event Impact, Homeroom Focus',
                },
                severity: {
                  type: Type.STRING,
                  description: 'One of: positive, attention, alert',
                },
                title: {type: Type.STRING, description: 'Concise 4-8 word headline'},
                summary: {type: Type.STRING, description: '1-2 sentence data-backed explanation'},
                recommendedAction: {type: Type.STRING, description: 'Concrete 1-sentence follow-up action'},
              },
              required: ['id', 'category', 'severity', 'title', 'summary', 'recommendedAction'],
            },
          },
        },
      });

      const rawText = (response.text ?? '[]').trim();
      const parsed = JSON.parse(rawText);

      if (!Array.isArray(parsed)) {
        res.status(502).json({error: 'Unexpected response format from Gemini API.'});
        return;
      }

      const validInsights = parsed.filter((item) => item && typeof item === 'object' &&
        ['id', 'category', 'severity', 'title', 'summary', 'recommendedAction'].every((key) => typeof item[key] === 'string') &&
        ['positive', 'attention', 'alert'].includes(item.severity) &&
        item.id.length <= 80 && item.category.length <= 80 &&
        item.title.length <= 120 && item.summary.length <= 500 &&
        item.recommendedAction.length <= 300);
      if (validInsights.length === 0) {
        res.status(502).json({error: 'Gemini returned no valid insights.'});
        return;
      }

      res.json({
        generatedAt: new Date().toISOString(),
        model: 'gemini-4-hydrogen',
        persona,
        insights: validInsights.slice(0, 3),
      });
    } catch (error: unknown) {
      console.error('Gemini insights generation failed:', error);
      res.status(502).json({error: 'Unable to generate AI insights right now. Please try again later.'});
    }
  });

  app.use((err: unknown, _req: Request, res: Response, _next: (error?: unknown) => void) => {
    if (res.headersSent) return;
    const status = typeof err === 'object' && err !== null && 'status' in err && typeof err.status === 'number' ? err.status : 400;
    res.status(status).json({error: status === 413 ? 'Request body is too large.' : 'Invalid request.'});
  });
  if (!isProduction) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SMARTROLL AI server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SMARTROLL AI server:', err);
  process.exit(1);
});
