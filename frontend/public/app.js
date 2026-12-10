const messages = document.querySelector('#messages');
const form = document.querySelector('#form');
const input = document.querySelector('#message');
const send = document.querySelector('#send');
const error = document.querySelector('#error');
let sessionId = sessionStorage.getItem('studyAssistantSession');
let busy = false;

function renderMessage(bubble, content) {
  // Renderiza negrito Markdown sem inserir HTML não confiável na página.
  const parts = String(content).split(/(\\*\\*[^*]+\\*\\*)/g);
  for (const part of parts) {
    if (part.startsWith('**') && part.endsWith('**')) {
      const strong = document.createElement('strong');
      strong.textContent = part.slice(2, -2);
      bubble.append(strong);
    } else {
      bubble.append(document.createTextNode(part));
    }
  }
}

function addMessage(content, kind) {
  const item = document.createElement('div'); item.className = `message ${kind}`;
  const bubble = document.createElement('div'); bubble.className = 'bubble';
  renderMessage(bubble, content);
  const time = document.createElement('time'); time.textContent = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  item.append(bubble, time); messages.append(item); messages.scrollTop = messages.scrollHeight;
  return item;
}
async function submit(text) {
  if (busy || !text.trim()) return;
  busy = true; send.disabled = true; input.disabled = true; error.hidden = true;
  addMessage(text.trim(), 'user'); input.value = '';
  const loading = addMessage('Consultando...', 'bot');
  try {
    const payload = { message: text.trim() };
    if (sessionId) payload.sessionId = sessionId;
    const response = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Falha de comunicação.');
    sessionId = data.sessionId; sessionStorage.setItem('studyAssistantSession', sessionId);
    loading.remove(); addMessage(data.reply, 'bot');
  } catch (e) { loading.remove(); error.textContent = e.message; error.hidden = false; }
  finally { busy = false; send.disabled = false; input.disabled = false; input.focus(); }
}
form.addEventListener('submit', e => { e.preventDefault(); submit(input.value); });
document.querySelectorAll('[data-prompt]').forEach(button => button.addEventListener('click', () => submit(button.dataset.prompt)));
if (sessionId) fetch(`/api/conversations/${encodeURIComponent(sessionId)}/messages`).then(r => r.ok ? r.json() : Promise.reject()).then(data => data.messages.forEach(m => addMessage(m.content, m.role === 'user' ? 'user' : 'bot'))).catch(() => { sessionStorage.removeItem('studyAssistantSession'); sessionId = null; });
