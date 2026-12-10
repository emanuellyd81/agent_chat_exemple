import { academic } from '../services/clinic.js';

const fn = (name, description, properties, required = []) => ({ type: 'function', function: { name, description, parameters: { type: 'object', properties, required, additionalProperties: false } } });
const str = description => ({ type: 'string', description });
export const definitions = [
  fn('listar_disciplinas', 'Lista as disciplinas cadastradas.', {}),
  fn('resumo_academico', 'Gera um painel com contagens, atividades atrasadas, vencimentos em sete dias e dias sobrecarregados.', {}),
  fn('planejar_estudos', 'Analisa atividades pendentes e retorna uma ordem de estudo priorizada por urgência e tipo.', {}),
  fn('cadastrar_disciplina', 'Cadastra uma disciplina.', { name: str('Nome da disciplina'), code: str('Código opcional'), teacher: str('Professor opcional') }, ['name']),
  fn('excluir_disciplina', 'Exclui uma disciplina pelo UUID. Use somente após confirmação explícita.', { subject_id: str('UUID da disciplina') }, ['subject_id']),
  fn('listar_atividades', 'Lista provas, trabalhos e tarefas. Pode filtrar por disciplina, status e período.', { subject_id: str('UUID da disciplina'), status: str('pending ou completed'), from: str('Data inicial YYYY-MM-DD'), to: str('Data final YYYY-MM-DD') }),
  fn('cadastrar_atividade', 'Cadastra uma prova, trabalho, exercício ou tarefa com prazo.', { title: str('Título'), description: str('Detalhes opcionais'), type: str('prova, trabalho, exercicio, leitura ou outro'), due_date: str('Prazo YYYY-MM-DD'), subject_id: str('UUID da disciplina, se conhecida') }, ['title','due_date']),
  fn('atualizar_atividade', 'Atualiza atividade ou marca como concluída. Use somente após confirmação explícita para exclusão; atualização pode ser feita mediante pedido.', { activity_id: str('UUID da atividade'), title: str('Novo título'), description: str('Descrição'), type: str('Tipo'), due_date: str('Prazo YYYY-MM-DD'), subject_id: str('UUID da disciplina'), status: str('pending ou completed') }, ['activity_id']),
  fn('excluir_atividade', 'Exclui atividade pelo UUID. Use somente após confirmação explícita.', { activity_id: str('UUID da atividade') }, ['activity_id'])
];
const handlers = {
  listar_disciplinas: () => academic.subjects(),
  resumo_academico: () => academic.overview(),
  planejar_estudos: () => academic.studyPlan(),
  cadastrar_disciplina: args => academic.createSubject(args),
  excluir_disciplina: args => academic.deleteSubject(args),
  listar_atividades: args => academic.activities(args),
  cadastrar_atividade: args => academic.createActivity(args),
  atualizar_atividade: args => academic.updateActivity(args),
  excluir_atividade: args => academic.deleteActivity(args)
};
export async function execute(name, args) {
  if (!Object.hasOwn(handlers, name)) throw new Error('Ferramenta desconhecida');
  return handlers[name](args);
}
