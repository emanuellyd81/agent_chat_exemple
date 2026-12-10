import { config } from '../config.js';

export async function complete(messages, tools) {
  const c = config();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST', signal: controller.signal,
      headers: { Authorization: `Bearer ${c.openrouterKey}`, 'Content-Type': 'application/json', 'HTTP-Referer': c.origin, 'X-Title': 'Study Assistant' },
      body: JSON.stringify({ model: c.model, messages, tools, tool_choice: 'auto', temperature: 0.2 })
    });
    if (!response.ok) throw new Error(`OpenRouter HTTP ${response.status}`);
    const json = await response.json();
    const message = json.choices?.[0]?.message;
    if (!message || (!message.content && !message.tool_calls?.length)) throw new Error('Resposta inválida do OpenRouter');
    return message;
  } finally { clearTimeout(timer); }
}
