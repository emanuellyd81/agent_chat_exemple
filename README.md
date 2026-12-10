# Study Assistant — assistente acadêmico

Aplicação didática de um assistente acadêmico com frontend HTML/CSS/JavaScript, API Express, OpenRouter com tool calling e Supabase PostgreSQL. Permite cadastrar disciplinas e organizar provas, trabalhos, exercícios e leituras. A chave de serviço do Supabase e a chave do OpenRouter ficam exclusivamente no backend.

## Pré-requisitos

- Node.js 22 ou superior
- Conta no [OpenRouter](https://openrouter.ai/) com uma chave de API
- Projeto no [Supabase](https://supabase.com/) com acesso ao SQL Editor e às chaves em Project Settings → API

## Configuração

1. No Supabase, faça backup do banco antes de migrar. O arquivo [database/schema.sql](database/schema.sql) cria as tabelas acadêmicas `subjects` e `activities` sem remover as tabelas antigas. Execute-o no SQL Editor para configurar um banco novo.
2. Copie `.env.example` para `.env` e preencha `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`. Nunca publique nem compartilhe o arquivo `.env`.
3. Escolha em `OPENROUTER_MODEL` um modelo da sua conta que aceite tool calling.
4. No terminal do Codespaces, instale as dependências e inicie:

```bash
npm install
npm run dev
```

Abra a URL encaminhada pela aba Ports do Codespaces (porta 3000).

## Funcionalidades

- Listar, cadastrar e excluir disciplinas.
- Listar atividades e filtrar por disciplina, situação e período.
- Cadastrar provas, trabalhos, exercícios e leituras com prazo.
- Atualizar atividades e marcá-las como concluídas.
- Excluir atividades após confirmação explícita.
- Manter o histórico de conversa no Supabase.\n- Gerar um resumo acadêmico com atividades atrasadas, próximas e dias sobrecarregados.\n- Criar uma lista priorizada de estudos com base na proximidade dos prazos e no tipo de atividade.\n- Identificar possíveis concentrações de entregas e sugerir reorganização.\n- Interpretar referências contextuais e datas relativas na conversa.

O assistente deve confirmar os dados antes de cadastrar uma atividade e pedir confirmação explícita antes de excluir registros. As operações são executadas por funções do backend; o modelo não recebe acesso direto ao SQL.

## Testes manuais

Depois de configurar o banco e iniciar o servidor:

1. Pergunte: “Quais disciplinas estão cadastradas?”
2. Cadastre uma disciplina, informando nome e, se desejar, código e professor.
3. Peça para listar as disciplinas e confira se a nova disciplina aparece.
4. Solicite o cadastro de uma prova. Informe disciplina e prazo e confirme o resumo antes do cadastro.
5. Pergunte quais atividades estão pendentes e confira se a prova aparece.
6. Peça para marcar a atividade como concluída e depois consulte as atividades concluídas.
7. Peça um resumo acadêmico e confira as contagens e os alertas.\n8. Peça um plano de estudos e confira a ordem de prioridade.\n9. Cadastre atividades com prazos próximos e no mesmo dia para demonstrar alertas de urgência e sobrecarga.\n10. Teste a exclusão de uma atividade ou disciplina, verificando que o assistente pede confirmação antes de executar.

## Estrutura

- `backend/src/agents`: instruções do assistente e integração com OpenRouter
- `backend/src/tools`: ferramentas disponibilizadas ao modelo
- `backend/src/services`: validação e operações acadêmicas no Supabase
- `backend/src/database`: cliente Supabase
- `database/schema.sql`: tabelas e índices do sistema acadêmico
- `frontend/public`: interface web

## Limitações da demonstração

Esta versão não possui autenticação de usuários. Não a publique como serviço multiusuário nem armazene dados pessoais ou acadêmicos sensíveis sem implementar autenticação, autorização por usuário e políticas adequadas de segurança. O backend utiliza a chave `SUPABASE_SERVICE_ROLE_KEY`, que deve permanecer somente no servidor.
