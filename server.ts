import 'dotenv/config';
import express, {type Request, type Response} from 'express';
import path from 'path';
import {fileURLToPath} from 'url';
import {GoogleGenAI, ThinkingLevel, Type} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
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
  app.use(express.json({limit: '1mb'}));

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
    const persona = typeof body.persona === 'string' && body.persona.trim() ? body.persona.trim() : 'Administrator';
    const summary = body.summary;
    const classes = Array.isArray(body.classes) ? body.classes.slice(0, 12) : [];
    const events = Array.isArray(body.events) ? body.events.slice(0, 6) : [];

    if (!summary || typeof summary.totalStudents !== 'number') {
      res.status(400).json({error: 'Invalid attendance summary payload.'});
      return;
    }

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

      res.json({
        generatedAt: new Date().toISOString(),
        model: 'gemini-4-hydrogen',
        persona,
        insights: parsed.slice(0, 4),
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Unable to generate attendance insights at this time.';
      console.error('Gemini insights generation error:', error);
      res.status(502).json({error: message});
    }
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
