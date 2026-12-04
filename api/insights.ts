import type {IncomingMessage, ServerResponse} from 'node:http';
import {GoogleGenAI, ThinkingLevel, Type} from '@google/genai';

type VercelRequest = IncomingMessage & {method?: string; body?: unknown};
type VercelResponse = ServerResponse & {status: (code: number) => VercelResponse; json: (body: unknown) => void};

const roles = new Set(['Administrator', 'Teacher', 'Parent', 'Student']);
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const clean = (value: unknown) => typeof value === 'string' ? value.trim().slice(0, 200) : '';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (req.method !== 'POST') return res.status(405).json({error: 'Method not allowed.'});
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return res.status(503).json({error: 'Gemini API key is not configured on the server.'});

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, any>;
  const summary = body.summary;
  const valid = Boolean(summary &&
    finite(summary.totalStudents) && summary.totalStudents >= 0 && summary.totalStudents <= 100000 &&
    finite(summary.presentToday) && summary.presentToday >= 0 && summary.presentToday <= summary.totalStudents &&
    finite(summary.absentToday) && summary.absentToday >= 0 && summary.absentToday <= summary.totalStudents &&
    finite(summary.lateArrivals) && summary.lateArrivals >= 0 && summary.lateArrivals <= summary.totalStudents &&
    summary.presentToday + summary.absentToday + summary.lateArrivals <= summary.totalStudents &&
    finite(summary.attendanceRate) && summary.attendanceRate >= 0 && summary.attendanceRate <= 100 &&
    finite(summary.weeklyTrendDelta) && Math.abs(summary.weeklyTrendDelta) <= 100);
  if (!valid) return res.status(400).json({error: 'Invalid attendance summary payload.'});

  const persona = typeof body.persona === 'string' && roles.has(body.persona.trim()) ? body.persona.trim() : 'Administrator';
  const classes = Array.isArray(body.classes) ? body.classes.slice(0, 12).map((item: any) => ({
    className: clean(item?.className), grade: clean(item?.grade), teacher: clean(item?.teacher),
    total: finite(item?.total) ? Math.max(0, Math.min(100000, item.total)) : 0,
    present: finite(item?.present) ? Math.max(0, Math.min(100000, item.present)) : 0,
    absent: finite(item?.absent) ? Math.max(0, Math.min(100000, item.absent)) : 0,
    late: finite(item?.late) ? Math.max(0, Math.min(100000, item.late)) : 0,
    rate: finite(item?.rate) ? Math.max(0, Math.min(100, item.rate)) : 0,
  })).filter((item: any) => item.total > 0 && item.present + item.absent + item.late <= item.total) : [];
  const events = Array.isArray(body.events) ? body.events.slice(0, 6).map((item: any) => ({
    title: clean(item?.title), dateLabel: clean(item?.dateLabel), category: clean(item?.category),
  })).filter((item: any) => item.title.length > 0) : [];

  const prompt = [
    `Analyze today's school attendance dataset for SMARTROLL AI from the perspective of a ${persona}.`,
    `Today's Totals: ${summary.totalStudents} total students, ${summary.presentToday} present, ${summary.absentToday} absent, ${summary.lateArrivals} late arrivals (${summary.attendanceRate}% overall rate, ${summary.weeklyTrendDelta >= 0 ? '+' : ''}${summary.weeklyTrendDelta}% vs prior week).`,
    `Class Breakdown: ${JSON.stringify(classes)}`,
    `Upcoming School Events: ${JSON.stringify(events)}`,
    'Return exactly 3 concise, high-utility insights grounded strictly in the provided numbers and upcoming events.',
  ].join('\\n\\n');

  try {
    const ai = new GoogleGenAI({apiKey});
    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: 'You are an analytical school attendance strategist. Give clear, grounded observations and practical next steps based only on supplied data.',
        thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {type: Type.OBJECT, properties: {
            id: {type: Type.STRING}, category: {type: Type.STRING}, severity: {type: Type.STRING},
            title: {type: Type.STRING}, summary: {type: Type.STRING}, recommendedAction: {type: Type.STRING},
          }, required: ['id','category','severity','title','summary','recommendedAction']},
        },
      },
    });
    const parsed = JSON.parse((response.text ?? '[]').trim());
    if (!Array.isArray(parsed)) return res.status(502).json({error: 'Unexpected response format from Gemini API.'});
    const insights = parsed.filter((item: any) => item && typeof item === 'object' &&
      ['id','category','severity','title','summary','recommendedAction'].every((key) => typeof item[key] === 'string') &&
      ['positive','attention','alert'].includes(item.severity) && item.id.length <= 80 &&
      item.category.length <= 80 && item.title.length <= 120 && item.summary.length <= 500 &&
      item.recommendedAction.length <= 300).slice(0, 3);
    if (!insights.length) return res.status(502).json({error: 'Gemini returned no valid insights.'});
    return res.status(200).json({generatedAt: new Date().toISOString(), model: process.env.GEMINI_MODEL || 'gemini-2.5-flash', persona, insights});
  } catch (error) {
    console.error('Gemini insights generation failed:', error);
    return res.status(502).json({error: 'Unable to generate AI insights right now. Please try again later.'});
  }
}
