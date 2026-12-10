# Assistente acadêmico

Um assistente acadêmico com frontend HTML/CSS/JavaScript, API Express, OpenRouter com tool calling e Supabase PostgreSQL. Permite cadastrar disciplinas e organizar provas, trabalhos, exercícios e leituras.

## Funcionalidades

- Listar, cadastrar e excluir disciplinas.
- Listar atividades e filtrar por disciplina, situação e período.
- Cadastrar provas, trabalhos, exercícios e leituras com prazo.
- Atualizar atividades e marcá-las como concluídas.
- Excluir atividades após confirmação explícita.
- Manter o histórico de conversa no Supabase.\n- Gerar um resumo acadêmico com atividades atrasadas, próximas e dias sobrecarregados.\n- Criar uma lista priorizada de estudos com base na proximidade dos prazos e no tipo de atividade.\n- Identificar possíveis concentrações de entregas e sugerir reorganização.\n- Interpretar referências contextuais e datas relativas na conversa.

## Estrutura

- `backend/src/agents`: instruções do assistente e integração com OpenRouter
- `backend/src/tools`: ferramentas disponibilizadas ao modelo
- `backend/src/services`: validação e operações acadêmicas no Supabase
- `backend/src/database`: cliente Supabase
- `database/schema.sql`: tabelas e índices do sistema acadêmico
- `frontend/public`: interface web
