import express from 'express';
import rateLimit from 'express-rate-limit';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { z } from 'zod';
import { config } from './config.js';
import { db, unwrap } from './database/client.js';
import { respond } from './agents/assistant.js';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '32kb' }));
app.use('/api', rateLimit({ windowMs: 60000, limit: 25, standardHeaders: 'draft-8', legacyHeaders: false }));
const publicDir = join(dirname(fileURLToPath(import.meta.url)), '../../frontend/public');
app.use(express.static(publicDir));
app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.get('/api/conversations/:id/messages', async (req, res) => {
  try {
    const sessionId = z.uuid().parse(req.params.id);
    const rows = unwrap(await db.from('messages').select('role,content,created_at').eq('conversation_id', sessionId).order('created_at', { ascending: false }).limit(50));
    res.json({ messages: rows.reverse() });
  } catch { res.status(400).json({ error: 'Não foi possível carregar o histórico.' }); }
});
app.post('/api/chat', async (req, res) => {
  try {
    const input = z.object({ sessionId: z.uuid().optional(), message: z.string().trim().min(1).max(2000) }).parse(req.body);
    let sessionId = input.sessionId;
    if (sessionId) {
      const session = unwrap(await db.from('conversations').select('id').eq('id', sessionId).maybeSingle());
      if (!session) return res.status(404).json({ error: 'Conversa não encontrada.' });
    } else {
      sessionId = randomUUID();
      unwrap(await db.from('conversations').insert({ id: sessionId }));
    }
    const rows = unwrap(await db.from('messages').select('role,content').eq('conversation_id', sessionId).order('created_at', { ascending: false }).limit(30));
    const history = rows.reverse().map(({ role, content }) => ({ role, content }));
    const response = await respond(history, sessionId, input.message);
    unwrap(await db.from('messages').insert([{ conversation_id: sessionId, role: 'user', content: input.message }, { conversation_id: sessionId, role: 'assistant', content: response.text }]));
    res.json({ sessionId, reply: response.text, events: response.events });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(error instanceof z.ZodError ? 400 : 502).json({ error: error instanceof z.ZodError ? 'Mensagem inválida.' : 'Não foi possível processar sua solicitação agora.' });
  }
});
app.get('/{*splat}', (_req, res) => res.sendFile(join(publicDir, 'index.html')));
app.listen(config().port, () => console.log(`Study Assistant em http://localhost:${config().port}`));
