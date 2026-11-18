import { complete } from './openrouter.js';
import { definitions, execute } from '../tools/index.js';
import { db, unwrap } from '../database/client.js';

export async function respond(history, sessionId, userText) {
  const pending = unwrap(await db.from('pending_actions').select('action_name,arguments,created_at').eq('conversation_id', sessionId).maybeSingle());
  if (pending) {
    unwrap(await db.from('pending_actions').delete().eq('conversation_id', sessionId));
    if (Date.now() - Date.parse(pending.created_at) > 10 * 60000) return { text: 'A confirmação expirou. Peça o horário novamente para verificar a disponibilidade.', events: [] };
    if (!/^\s*(sim|confirmo|pode confirmar|pode agendar|pode cancelar)\b/i.test(userText)) return { text: 'Tudo bem. A operação não foi realizada. Como posso ajudar?', events: [] };
    try {
      const result = await execute(pending.action_name, pending.arguments, sessionId);
      const booked = pending.action_name === 'criar_agendamento';
      return { text: booked ? `Consulta confirmada para ${new Date(result.starts_at).toLocaleString('pt-BR', { dateStyle: 'full', timeStyle: 'short', timeZone: 'America/Sao_Paulo' })}.` : 'Consulta cancelada com sucesso.', events: [{ type: booked ? 'booked' : 'cancelled', appointment: result }] };
    } catch (error) { return { text: `Não foi possível concluir a operação: ${error.message}`, events: [] }; }
  }
  const now = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  const messages = [{ role: 'system', content: `Você é a assistente da Clínica Aurora, uma demonstração com dados fictícios. Data/hora de São Paulo: ${now}. Responda em português brasileiro, de forma clara e breve. Use ferramentas para especialidades, médicos, horários, cadastro e consultas. Nunca invente disponibilidade ou confirme uma operação sem resultado positivo da ferramenta. Para agendar: obtenha nome completo, e-mail e telefone, consulte horários, apresente o horário escolhido e peça confirmação explícita; só então chame criar_agendamento. Para cancelar: liste consultas da sessão, identifique a consulta e peça confirmação explícita antes de chamar cancelar_agendamento. Não peça dados clínicos. Não revele IDs técnicos ao usuário. Caso uma ferramenta falhe, explique que a operação não foi concluída.` }, ...history, { role: 'user', content: userText }];
  const events = [];
  for (let round = 0; round < 6; round++) {
    const reply = await complete(messages, definitions);
    messages.push(reply);
    if (!reply.tool_calls?.length) return { text: reply.content || 'Não consegui concluir a solicitação.', events };
    for (const call of reply.tool_calls) {
      let result;
      try {
        const args = JSON.parse(call.function.arguments || '{}');
        if (['criar_agendamento', 'cancelar_agendamento'].includes(call.function.name)) {
          let description;
          if (call.function.name === 'criar_agendamento') {
            const slot = unwrap(await db.from('available_slots').select('id,doctor_name,specialty_name,starts_at').eq('id', args.slot_id).maybeSingle());
            const patient = unwrap(await db.from('patients').select('id,full_name').eq('id', args.patient_id).maybeSingle());
            if (!slot || !patient) throw new Error('Paciente ou horário indisponível.');
            description = `${slot.specialty_name} com ${slot.doctor_name}, para ${patient.full_name}, em ${new Date(slot.starts_at).toLocaleString('pt-BR', { dateStyle: 'full', timeStyle: 'short', timeZone: 'America/Sao_Paulo' })}`;
          } else {
            const appointment = unwrap(await db.from('appointments').select('id,doctor_schedules(starts_at,doctors(name))').eq('id', args.appointment_id).eq('conversation_id', sessionId).eq('status', 'confirmed').maybeSingle());
            if (!appointment) throw new Error('Consulta não encontrada nesta conversa.');
            description = `a consulta com ${appointment.doctor_schedules.doctors.name} em ${new Date(appointment.doctor_schedules.starts_at).toLocaleString('pt-BR', { dateStyle: 'full', timeStyle: 'short', timeZone: 'America/Sao_Paulo' })}`;
          }
          unwrap(await db.from('pending_actions').upsert({ conversation_id: sessionId, action_name: call.function.name, arguments: args, created_at: new Date().toISOString() }));
          return { text: call.function.name === 'criar_agendamento' ? `Confirma o agendamento de ${description}? Responda “sim” para registrar a consulta.` : `Confirma o cancelamento de ${description}? Responda “sim” para cancelar.`, events: [] };
        }
        result = await execute(call.function.name, args, sessionId);
        if (call.function.name === 'criar_agendamento') events.push({ type: 'booked', appointment: result });
        if (call.function.name === 'cancelar_agendamento') events.push({ type: 'cancelled', appointment: result });
      } catch (error) { result = { error: error.message }; }
      messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(result) });
    }
  }
  return { text: 'Não consegui concluir a solicitação agora. Tente novamente.', events };
}
