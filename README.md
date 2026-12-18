# Questio: Ressignificando a Gestão Acadêmica e os Processos de Aprendizagem na Era Digital

> Desenvolvimento de uma plataforma educacional voltada à integração de recursos pedagógicos, tecnológicos e avaliativos.

![Versão](https://img.shields.io/badge/Versão-2.1.0-008241)
![React](https://img.shields.io/badge/React-18-087ea4)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ecf8e)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06b6d4)
![Licença](https://img.shields.io/badge/Licença-MIT-green)

**Projeto Social dos Estagiários — 2026**  
**EEEP Alfredo Nunes de Melo** | CREDE 16 | Ceará

## Sobre o projeto

O **Portal Questio** é uma plataforma educacional desenvolvida por estudantes da EEEP Alfredo Nunes de Melo, no contexto do Projeto Social dos Estagiários. A proposta é aproximar tecnologia e educação pública, reunindo ferramentas de avaliação, organização acadêmica, acompanhamento pedagógico e acessibilidade em um único ambiente digital.

A plataforma oferece experiências específicas para alunos, professores e administradores, com recursos que favorecem a organização das atividades escolares, a prática de conteúdos e o acompanhamento do desempenho acadêmico.

O Questio é um projeto estudantil independente, desenvolvido com perspectiva de aplicação no contexto das escolas públicas e de evolução contínua a partir das necessidades da comunidade escolar.

## Problema norteador

**De que maneira o desenvolvimento de uma plataforma educacional integrada, acessível e interativa pode contribuir para a gestão acadêmica, a autonomia dos estudantes e a melhoria do processo de ensino-aprendizagem nas escolas públicas?**

## Justificativa

A utilização de recursos digitais no ambiente escolar pode facilitar a organização das atividades, a consulta de informações acadêmicas e o acompanhamento da aprendizagem. Entretanto, quando esses recursos estão dispersos entre diferentes ferramentas, estudantes e professores podem encontrar dificuldades para acessar informações e acompanhar o desenvolvimento pedagógico de forma integrada.

Diante desse cenário, o Questio propõe um ambiente que reúne funcionalidades educacionais e administrativas, priorizando a facilidade de uso, a autonomia estudantil e a inclusão digital. A proposta não substitui os sistemas oficiais da rede de ensino, mas busca complementar as práticas pedagógicas e contribuir para o aproveitamento das tecnologias no cotidiano escolar.

## Objetivos

### Objetivo geral

Desenvolver uma plataforma educacional integrada, acessível e interativa que contribua para a gestão acadêmica, o acompanhamento do desempenho escolar e o fortalecimento da autonomia dos estudantes nas escolas públicas.

### Objetivos específicos

- Integrar recursos pedagógicos, tecnológicos e avaliativos em um único ambiente digital.
- Facilitar o gerenciamento de turmas, usuários, avaliações, simulados e olimpíadas.
- Possibilitar a realização de avaliações de múltipla escolha com correção automática e feedback imediato.
- Apresentar informações acadêmicas e indicadores de desempenho de forma clara e acessível.
- Estimular a autonomia estudantil por meio de ferramentas de acompanhamento e prática de aprendizagem.
- Incorporar recursos de acessibilidade e personalização da interface.
- Proteger informações acadêmicas por meio de autenticação, controle de acesso e políticas de segurança.
- Preparar a plataforma para futuras integrações autorizadas com sistemas educacionais.

## Funcionalidades

| Funcionalidade | Descrição |
| --- | --- |
| Gestão acadêmica | Organização de turmas, perfis e vínculos de alunos. |
| Avaliações e provas em PDF | Envio de documentos, extração de questões de múltipla escolha e revisão de alternativas e gabaritos. |
| Correção automática | Processamento de respostas no banco de dados, com registro de tentativas e apresentação imediata de resultados. |
| Simulados e olimpíadas | Cadastro, gerenciamento e realização de atividades avaliativas. |
| Acompanhamento estudantil | Boletim, frequência, horário e indicadores de desempenho no módulo acadêmico. |
| Painéis e relatórios | Consulta de registros e visualização de indicadores com gráficos. |
| Perfil personalizável | Atualização de informações e foto, conforme permissões e modo de acesso. |
| Interface responsiva | Adaptação a computadores, tablets e celulares, com temas claro e escuro, animações e menu lateral recolhível. |

### Perfis de acesso

| Aluno | Professor | Administrador |
| --- | --- | --- |
| Consultar dados acadêmicos e turma vinculada | Consultar turmas e informações pedagógicas autorizadas | Gerenciar perfis e papéis de acesso |
| Responder avaliações e simulados publicados | Criar, revisar, editar e publicar provas e simulados | Gerenciar turmas e vínculos de alunos |
| Acompanhar notas e resultados | Informar gabaritos e acompanhar tentativas | Administrar conteúdos, avaliações e olimpíadas |
| Personalizar o perfil | Consultar relatórios | Consultar relatórios administrativos |

## Acessibilidade e inclusão digital

O Portal Questio disponibiliza um painel de acessibilidade global, inclusive na tela de autenticação.

- **Alto contraste:** melhora a distinção visual dos elementos e mantém a preferência no navegador.
- **VLibras:** integração sob demanda com o widget oficial do Governo Federal para tradução de textos em Língua Brasileira de Sinais (Libras).
- **Leitura em voz alta:** recurso de síntese de voz em português brasileiro, com controles de pausa, retomada, velocidade e parada.
- **Navegação por teclado:** foco visível, atalhos e identificação de controles.
- **Temas claro e escuro:** adaptação da interface às preferências do usuário.
- **Movimento reduzido:** respeito às preferências de redução de animações do dispositivo.

VLibras requer acesso à internet e a leitura em voz alta depende do suporte do navegador e das vozes instaladas. A presença desses recursos não equivale a uma certificação integral de conformidade com WCAG ou eMAG.

## Tecnologias utilizadas

| Tecnologia | Finalidade |
| --- | --- |
| React | Desenvolvimento da interface e dos componentes. |
| Vite | Ambiente de desenvolvimento e compilação. |
| JavaScript (JSX) | Implementação da lógica e das interações. |
| Tailwind CSS | Estilização e responsividade. |
| Supabase | Autenticação, PostgreSQL, armazenamento e políticas de acesso (RLS). |
| PDF.js | Extração de texto de provas em PDF. |
| Recharts | Gráficos e indicadores acadêmicos. |
| Lucide React | Iconografia. |
| VLibras | Tradução de conteúdo textual para Libras. |
| Web Speech API | Síntese de voz para leitura de conteúdo. |
| Git e GitHub | Versionamento do código-fonte. |
| Netlify | Compilação e hospedagem da aplicação. |

## Arquitetura

```mermaid
flowchart TD
    U["Alunos, professores e administradores"] --> F["Portal Questio — React e Tailwind CSS"]
    F --> A["Supabase Auth"]
    F --> D["PostgreSQL e RLS"]
    F --> S["Supabase Storage"]
    F --> P["PDF.js"]
    F --> R["Recharts"]
    F --> V["VLibras e síntese de voz"]
    D --> C["RPC de correção automática"]
```

## Estrutura do projeto

```text
ProjetoSocial/
├── public/
│   ├── institucional/
│   ├── favicon.svg
│   └── boletim-demonstrativo.pdf
├── src/
│   ├── lib/
│   │   └── supabase.js
│   ├── App.jsx
│   ├── Academic.jsx
│   ├── Accessibility.jsx
│   ├── accessibility.css
│   ├── academics.js
│   ├── Brand.jsx
│   ├── PdfExams.jsx
│   ├── index.css
│   └── main.jsx
├── supabase/
│   ├── migracao_questio.sql
│   ├── schema.sql
│   ├── provas_pdf.sql
│   └── versao_final.sql
├── .env.example
├── .gitignore
├── index.html
├── netlify.toml
├── package.json
├── package-lock.json
├── LICENSE
└── README.md
```

## Como executar localmente

### Pré-requisitos

- Node.js 22 (versão utilizada na configuração de hospedagem).
- npm e Git.
- Projeto Supabase para utilizar autenticação e operações reais.

### Instalação

```powershell
git clone https://github.com/amandaveras3/ProjetoSocial.git
cd ProjetoSocial
npm.cmd ci
Copy-Item .env.example .env
npm.cmd run dev
```

Abra no navegador o endereço exibido no terminal, geralmente `http://localhost:5173`.

A opção **Explorar demonstração acadêmica** permite conhecer a interface sem configurar uma conta no Supabase. Para utilizar dados persistentes e autenticação, configure a conexão abaixo.

### Configuração do Supabase

Preencha o arquivo `.env` com a URL e a chave pública do projeto:

```dotenv
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=SUA_CHAVE_PUBLICA
```

1. Faça backup do banco e das políticas existentes.
2. No Supabase SQL Editor, execute o arquivo `supabase/migracao_questio.sql`, preferencialmente primeiro em um ambiente de teste.
3. Cadastre ou convide usuários no Supabase Authentication.
4. Atribua os papéis `admin`, `teacher` e `student` aos perfis autorizados. O cadastro público cria contas de aluno por padrão.
5. Reinicie o servidor Vite após configurar as variáveis.

Os demais arquivos SQL são históricos. Não os reaplique indiscriminadamente a um banco existente. Se a migração Questio 2.0 já foi aplicada, a atualização de acessibilidade 2.1 não exige nova migração.

### Compilação

```powershell
npm.cmd run build
npm.cmd run preview
```

## Publicação na Netlify

O repositório possui um arquivo `netlify.toml` com a configuração de publicação da aplicação.

| Configuração | Valor |
| --- | --- |
| Branch | `main` |
| Build command | `npm run build` |
| Publish directory | `dist` |
| Node.js | `22` |

Conecte o repositório à Netlify, configure as mesmas variáveis públicas do Supabase no ambiente de build e realize a publicação. Se o painel não disponibilizar esse recurso, o bloco `[build.environment]` do `netlify.toml` pode receber a URL e a chave **pública** necessárias ao frontend.

## Segurança e privacidade

O Questio utiliza autenticação Supabase, políticas Row Level Security (RLS) e funções de correção no banco para controlar o acesso aos registros e impedir a consulta direta de gabaritos por alunos.

- A chave `service_role`, senhas e tokens privados nunca devem ser inseridos no frontend ou publicados no repositório.
- Dados pessoais e acadêmicos privados devem permanecer fora do GitHub.
- O boletim de demonstração contém dados de exemplo, não documentos escolares oficiais.
- A integração com o Aluno Online da SEDUC Ceará é uma perspectiva futura, dependente de autorização institucional e de acesso a uma API oficial documentada.
- Antes do uso escolar, as permissões, a visibilidade dos registros e o tratamento dos dados devem ser revisados com a instituição responsável.

## Estado do desenvolvimento e perspectivas futuras

A versão 2.1 dispõe de interface responsiva, mecanismos de acessibilidade e módulos acadêmicos e avaliativos. A compilação, os principais fluxos demonstrativos e a correção automática foram testados localmente na etapa de desenvolvimento.

O uso institucional depende da validação de autenticação, permissões, publicação e correção no ambiente real do Supabase. A extração de questões funciona com PDFs de texto selecionável; documentos digitalizados podem exigir OCR externo e revisão manual. O VLibras e a leitura em voz alta também devem ser testados nos dispositivos de utilização.

Perspectivas de evolução:

- Integração autorizada com sistemas oficiais de informação acadêmica.
- Aprimoramento da extração de questões com OCR.
- Ampliação de relatórios e indicadores pedagógicos.
- Avaliação de usabilidade e acessibilidade com a comunidade escolar.
- Validação do impacto pedagógico e aperfeiçoamento contínuo da solução.

## Desenvolvimento

**Portal Questio — Projeto Social dos Estagiários de 2026**  
**EEEP Alfredo Nunes de Melo — Desenvolvimento de Sistemas**

Desenvolvido por estudantes, com o propósito de aproximar tecnologia, educação e inclusão digital.

## Licença

O código-fonte utiliza a licença MIT, conforme o arquivo [LICENSE](LICENSE). As marcas institucionais e os dados pessoais não são abrangidos pela licença do software.

---

**Questio — Tecnologia a serviço da educação pública.**
