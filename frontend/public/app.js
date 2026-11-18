const messages = document.querySelector('#messages');
const form = document.querySelector('#form');
const input = document.querySelector('#message');
const send = document.querySelector('#send');
const error = document.querySelector('#error');
let sessionId = sessionStorage.getItem('auroraSession');
let busy = false;

function addMessage(content, kind) {
  const item = document.createElement('div'); item.className = `message ${kind}`;
  const bubble = document.createElement('div'); bubble.className = 'bubble'; bubble.textContent = content;
  const time = document.createElement('time'); time.textContent = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  item.append(bubble, time); messages.append(item); messages.scrollTop = messages.scrollHeight;
  return item;
}
function addEvent(event) {
  const card = document.createElement('div'); card.className = 'appointment';
  const title = document.createElement('strong'); title.textContent = event.type === 'booked' ? '✓ Consulta confirmada' : '✓ Consulta cancelada';
  const detail = document.createElement('span'); detail.textContent = event.appointment?.starts_at ? new Date(event.appointment.starts_at).toLocaleString('pt-BR', { dateStyle: 'full', timeStyle: 'short', timeZone: 'America/Sao_Paulo' }) : 'Operação registrada no sistema.';
  card.append(title, detail); messages.append(card); messages.scrollTop = messages.scrollHeight;
}
async function submit(text) {
  if (busy || !text.trim()) return;
  busy = true; send.disabled = true; input.disabled = true; error.hidden = true;
  addMessage(text.trim(), 'user'); input.value = '';
  const loading = addMessage('Consultando...', 'bot');
  try {
    const response = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId, message: text.trim() }) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Falha de comunicação.');
    sessionId = data.sessionId; sessionStorage.setItem('auroraSession', sessionId);
    loading.remove(); addMessage(data.reply, 'bot'); (data.events || []).forEach(addEvent);
  } catch (e) { loading.remove(); error.textContent = e.message; error.hidden = false; }
  finally { busy = false; send.disabled = false; input.disabled = false; input.focus(); }
}
form.addEventListener('submit', e => { e.preventDefault(); submit(input.value); });
document.querySelectorAll('[data-prompt]').forEach(button => button.addEventListener('click', () => submit(button.dataset.prompt)));
if (sessionId) fetch(`/api/conversations/${encodeURIComponent(sessionId)}/messages`).then(r => r.ok ? r.json() : Promise.reject()).then(data => data.messages.forEach(m => addMessage(m.content, m.role === 'user' ? 'user' : 'bot'))).catch(() => { sessionStorage.removeItem('auroraSession'); sessionId = null; });
