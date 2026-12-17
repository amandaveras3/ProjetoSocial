# Plataforma Educacional — EEEP Alfredo Nunes de Melo

## Tecnologias
React, Vite, Tailwind CSS, Supabase (Auth, PostgreSQL, RLS e Storage), Recharts, Lucide React e Netlify.

## Executar localmente
1. Instale Node.js LTS.
2. Copie `.env.example` para `.env` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (publishable/anon key; nunca use service_role no navegador).
3. No terminal, dentro desta pasta, execute `npm install` e `npm run dev`.
4. Abra a URL local impressa pelo Vite.

## Atualizar um Supabase já existente
1. Faça backup do projeto Supabase.
2. No SQL Editor, execute `supabase/versao_final.sql` uma vez. É uma migração incremental; não execute novamente `schema.sql` inteiro. Ela não remove usuários, provas ou notas.
3. A migração cria perfis faltantes para usuários já autenticados, define novos cadastros como `student`, instala RLS, classes/matrículas, estrutura de conteúdo e corrige a função de envio da prova para garantir o perfil antes de gravar a tentativa.
4. O papel de professor/admin deve ser atribuído pelo administrador no Supabase. Não exponha a chave `service_role` no frontend.

## Papéis
- `admin`: gerencia usuários e turmas, além de todo o conteúdo.
- `teacher`: cria/edita questões, atividades, olimpíadas e provas em PDF.
- `student`: visualiza as turmas às quais está vinculado e responde provas em PDF publicadas.

O cadastro público cria somente alunos. Para criar usuários, use Supabase → Authentication → Users (invite) ou a tela de cadastro. Depois, o administrador atribui o papel em `public.profiles.role`.

## Provas em PDF
O módulo lê texto de PDFs com texto selecionável via PDF.js. O professor/admin revisa as questões e o gabarito antes de publicar. PDFs escaneados precisam de OCR (não incluído). A correção é feita no banco por `submit_pdf_exam`; o gabarito não é consultável por alunos.

## Dados demonstrativos
A migração cria uma turma explicitamente marcada `is_demo=true`, editável pelo administrador. Os indicadores do painel não usam notas ou atividades fictícias.

## Publicar na Netlify
Execute `npm run build`; publique a pasta `dist`. Configure as mesmas variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` nas variáveis de ambiente do site Netlify e faça novo deploy. A configuração de SPA está em `netlify.toml`.

## Limitações que exigem evolução/validação antes de produção
- Criação de usuários via painel administrativo depende de convite seguro por Edge Function ou do painel Authentication do Supabase; não se usa service_role no navegador.
- A área de simulados/avaliações oferece cadastro e gestão de atividades; o fluxo completo de aplicação e correção dessas atividades ainda deve ser implementado se for diferente do módulo de provas em PDF.
- OCR para PDFs digitalizados não está incluído.
- Revise políticas de acesso e faça testes com contas separadas de admin, professor e aluno antes de disponibilizar publicamente.
