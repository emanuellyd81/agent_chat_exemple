import { complete } from './openrouter.js';
import { definitions, execute } from '../tools/index.js';

export async function respond(history, _sessionId, userText) {
  const now = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  const messages = [
    { role: 'system', content: `Você é o Study Assistant, um assistente acadêmico pessoal. Data/hora de São Paulo: ${now}. Converse sempre em português brasileiro, com clareza, cordialidade e objetividade. Ajude a organizar disciplinas, provas, trabalhos, exercícios, leituras e prazos. Use as ferramentas para consultar ou alterar dados; nunca invente disciplinas, atividades, UUIDs, prazos ou resultados. Para cadastrar uma atividade, confirme com o estudante título, tipo, prazo e disciplina (se houver) antes de chamar a ferramenta. Para excluir disciplina ou atividade, mostre o item identificado e peça confirmação explícita antes de excluir. Ao marcar como concluída, use atualizar_atividade com status completed. Para listar prazos próximos, use listar_atividades e informe TODAS as datas no formato DD-MM-YYYY (dia-mês-ano), por exemplo 20-03-2027. Nunca exiba datas no formato ISO YYYY-MM-DD ao estudante; esse formato é apenas interno para as ferramentas. Se uma ferramenta retornar erro, explique que a operação não foi concluída. Nunca diga que salvou algo sem retorno positivo da ferramenta. Se a disciplina não existir, ofereça cadastrá-la primeiro.` },
    ...history,
    { role: 'user', content: userText }
  ];
  for (let round = 0; round < 6; round++) {
    const reply = await complete(messages, definitions);
    messages.push(reply);
    if (!reply.tool_calls?.length) return { text: reply.content || 'Não consegui concluir a solicitação.', events: [] };
    for (const call of reply.tool_calls) {
      let result;
      try {
        result = await execute(call.function.name, JSON.parse(call.function.arguments || '{}'));
      } catch (error) {
        result = { error: error.message };
      }
      messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(result) });
    }
  }
  return { text: 'Não consegui concluir a solicitação agora. Tente novamente.', events: [] };
}
