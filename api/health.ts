import type {IncomingMessage, ServerResponse} from 'node:http';

type VercelRequest = IncomingMessage & {method?: string};
type VercelResponse = ServerResponse & {status: (code: number) => VercelResponse; json: (body: unknown) => void};

export default function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (req.method !== 'GET') return res.status(405).json({error: 'Method not allowed.'});
  return res.status(200).json({
    ok: true,
    service: 'smartroll-ai',
    databaseConfigured: Boolean(process.env.DATABASE_URL),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
}
