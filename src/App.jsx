import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  BookOpen,
  ClipboardList,
  Trophy,
  Users,
  GraduationCap,
  Settings,
  LogOut,
  Menu,
  X,
  Search,
  Bell,
  ChevronLeft,
  ChevronRight,
  Plus,
  FileText,
  ChartNoAxesCombined,
  ShieldCheck,
  UserCircle,
  School,
  Pencil,
  Trash2,
  Save,
  RefreshCw,
  Upload,
  ExternalLink,
  CalendarDays,
  CheckCircle2,
} from "lucide-react";
import { isSupabaseConfigured, supabase } from "./lib/supabase";
import PdfExams from "./PdfExams";
import Academic, {DemoPortal} from "./Academic";
import {Brand, Footer, ThemeButton} from "./Brand";

const navigation = [
  {
    label: "Visão geral",
    icon: LayoutDashboard,
    roles: ["admin", "teacher", "student"],
  },
  { label: "Boletim", icon: BookOpen, roles: ["student"] },
  { label: "Frequência", icon: ChartNoAxesCombined, roles: ["student"] },
  { label: "Horário", icon: CalendarDays, roles: ["student"] },
  { label: "Turmas", icon: School, roles: ["admin", "teacher", "student"] },
  { label: "Alunos", icon: Users, roles: ["admin", "teacher"] },
  { label: "Professores", icon: GraduationCap, roles: ["admin"] },
  { label: "Banco de questões", icon: BookOpen, roles: ["admin", "teacher"] },
  {
    label: "Simulados",
    icon: ClipboardList,
    roles: ["admin", "teacher", "student"],
  },
  {
    label: "Avaliações",
    icon: FileText,
    roles: ["admin", "teacher", "student"],
  },
  {
    label: "Provas em PDF",
    icon: FileText,
    roles: ["admin", "teacher", "student"],
  },
  { label: "Olimpíadas", icon: Trophy, roles: ["admin", "teacher", "student"] },
  {
    label: "Relatórios",
    icon: ChartNoAxesCombined,
    roles: ["admin", "teacher"],
  },
  {
    label: "Meu perfil",
    icon: UserCircle,
    roles: ["admin", "teacher", "student"],
  },
];
const tableConfig = {
  Turmas: {
    table: "classes",
    title: "Turma",
    fields: [
      ["name", "Nome da turma", "text"],
      ["school_year", "Ano letivo", "number"],
    ],
    columns: ["name", "school_year"],
    student: true,
  },
  "Banco de questões": {
    table: "questions",
    title: "Questão",
    fields: [
      ["statement", "Enunciado", "textarea"],
      ["alternatives", "Alternativas (JSON)", "json"],
      ["correct_answer", "Gabarito (A, B, C...)", "text"],
      ["source", "Origem", "text"],
      ["exam_year", "Ano", "number"],
      ["explanation", "Resolução/comentário", "textarea"],
    ],
    columns: ["statement", "source", "exam_year"],
  },
  Simulados: {
    table: "assessments",
    title: "Simulado",
    fields: [
      ["title", "Título", "text"],
      ["description", "Descrição", "textarea"],
      ["starts_at", "Início", "datetime-local"],
      ["ends_at", "Encerramento", "datetime-local"],
    ],
    columns: ["title", "description", "starts_at"],
    type: "simulado",
  },
  Avaliações: {
    table: "assessments",
    title: "Avaliação",
    fields: [
      ["title", "Título", "text"],
      ["description", "Descrição", "textarea"],
      ["starts_at", "Início", "datetime-local"],
      ["ends_at", "Encerramento", "datetime-local"],
    ],
    columns: ["title", "description", "starts_at"],
    type: "avaliacao",
  },
  Olimpíadas: {
    table: "olympiads",
    title: "Olimpíada",
    fields: [
      ["title", "Nome da olimpíada", "text"],
      ["description", "Descrição", "textarea"],
      ["registration_deadline", "Prazo de inscrição", "date"],
      ["resource_url", "Link/material de apoio", "url"],
    ],
    columns: ["title", "registration_deadline", "resource_url"],
  },
};
const emptyMessage =
  "Nenhum registro cadastrado. Use “Adicionar” para começar.";

function App() {
  const [dark,setDark]=useState(()=>localStorage.getItem('questio-theme')==='dark');
  const [demo,setDemo]=useState(false);
  const [authLoading,setAuthLoading]=useState(Boolean(supabase));
  const [profileLoading,setProfileLoading]=useState(false);
  useEffect(()=>{document.documentElement.classList.toggle('dark',dark);localStorage.setItem('questio-theme',dark?'dark':'light')},[dark]);
  const toggleTheme=()=>setDark(v=>!v);

  const [page, setPage] = useState("Visão geral"),
    [mobileOpen, setMobileOpen] = useState(false),
    [collapsed, setCollapsed] = useState(false);
  const [user, setUser] = useState(null),
    [profile, setProfile] = useState(null),
    [authMode, setAuthMode] = useState("login");
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [authError, setAuthError] = useState(""),
    [busy, setBusy] = useState(false);
  const [query, setQuery] = useState(""),
    [refresh, setRefresh] = useState(0);
  useEffect(() => {
    if (!supabase) return;
    supabase.auth
      .getSession()
      .then(({ data, error }) => {setUser(data.session?.user ?? null);if(error)setAuthError(error.message);setAuthLoading(false)}).catch(e=>{setAuthError(e.message);setAuthLoading(false)});
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {setUser(session?.user ?? null);setAuthLoading(false);if(!session)setProfile(null);},
    );
    return () => subscription.unsubscribe();
  }, []);
  useEffect(() => {
    setProfile(null); if (user) loadProfile();
  }, [user?.id]);
  async function loadProfile() {
    setProfileLoading(true); setAuthError("");
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();
    if (error) {
      setAuthError(error.message); setProfileLoading(false);
      return;
    }
    if (!data) {
      setProfile(null); setProfileLoading(false);
      return;
    }
    setProfile(data); setProfileLoading(false);
  }
  async function authenticate(e) {
    e.preventDefault();
    setBusy(true);
    setAuthError("");
    if (!isSupabaseConfigured) {
      setAuthError(
        "Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo .env.",
      );
      setBusy(false);
      return;
    }
    try {
    const result =
      authMode === "login"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({
            email,
            password,
            options: { data: { full_name: email.split("@")[0] } },
          });
    if (result.error) setAuthError(result.error.message);
    else if (authMode === "signup" && !result.data.session)
      setAuthError(
        "Cadastro criado. Confirme seu e-mail e depois entre na plataforma.",
      );
    } catch(e){setAuthError(e.message || "Falha de conexão.");} finally {setBusy(false);}
  }
  async function logout() {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setPage("Visão geral");
  }
  if(demo)return <DemoPortal dark={dark} onToggle={toggleTheme} onExit={()=>setDemo(false)}/>;
  if(authLoading || (user && (profileLoading || (profile && profile.id!==user.id))))return <div className="min-h-screen grid place-items-center bg-ce-paper"><div className="questio-panel"><Brand/><p className="mt-4">Carregando sua sessão...</p></div></div>;
  if (!user)
    return (
      <AuthScreen
        {...{
          authMode,
          setAuthMode,
          email,
          setEmail,
          password,
          setPassword,
          authenticate,
          authError,
          busy, dark, toggleTheme, onDemo:()=>setDemo(true),
        }}
      />
    );
  if (!profile)
    return (
      <div className="min-h-screen grid place-items-center bg-ce-paper p-6">
        <div className="max-w-lg rounded-2xl bg-white p-7 shadow-soft">
          <ShieldCheck className="mb-3 text-ce-green" size={32} />
          <h1 className="text-xl font-black">Perfil ainda não configurado</h1>
          {authError&&<ErrorBox text={authError}/>} 
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Sua conta autenticou, mas não encontramos um registro em{" "}
            <code>profiles</code>. Execute a migração{" "}
            <code>supabase/migracao_questio.sql</code> no SQL Editor e atualize a
            página. Não crie outro usuário.
          </p>
          <button
            onClick={loadProfile}
            className="mt-4 rounded-xl bg-ce-green px-4 py-2 text-white"
          >
            Verificar novamente
          </button>
          <button onClick={logout} className="ml-2 rounded-xl border px-4 py-2">
            Sair
          </button>
        </div>
      </div>
    );
  const role = profile.role || "student",
    allowed = navigation.filter((n) => n.roles.includes(role));
  const current = allowed.some((n) => n.label === page) ? page : "Visão geral";
  return (
    <div className="min-h-screen bg-ce-paper text-slate-800">
      {mobileOpen && (
        <button
          aria-label="Fechar menu"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col bg-white shadow-soft transition-all duration-300 ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"} ${collapsed ? "w-20" : "w-72"}`}
      >
        <div
          className={`flex h-20 items-center gap-3 border-b border-slate-100 px-5 ${collapsed ? "justify-center" : ""}`}
        >
          {collapsed?<img src="/favicon.svg" alt="Questio" width="42"/>:<Brand/>}
          <button
            onClick={() => setMobileOpen(false)}
            className="ml-auto lg:hidden"
          >
            <X />
          </button>
        </div>
        <div className="px-3 py-5 flex-1 overflow-y-auto min-h-0">
          <p
            className={`px-3 pb-3 text-[10px] font-bold uppercase tracking-[.18em] text-slate-400 ${collapsed ? "text-center" : ""}`}
          >
            {collapsed ? "Menu" : "Menu principal"}
          </p>
          <nav className="space-y-1">
            {allowed.map((item) => (
              <button
                key={item.label}
                title={collapsed ? item.label : ""}
                onClick={() => {
                  setPage(item.label); setQuery("");
                  setMobileOpen(false);
                }}
                className={`nav-item ${current === item.label ? "nav-active" : ""} ${collapsed ? "justify-center px-0" : ""}`}
              >
                <item.icon size={19} />
                {!collapsed && <span>{item.label}</span>}
                {current === item.label && !collapsed && (
                  <ChevronRight className="ml-auto" size={16} />
                )}
              </button>
            ))}
          </nav>
        </div>
        <div className="mt-auto p-3 shrink-0">
          <div
            className={`rounded-2xl bg-emerald-50 p-3 ${collapsed ? "flex justify-center" : ""}`}
            title={collapsed ? "Ambiente educacional" : ""}
          >
            <ShieldCheck size={18} className="text-ce-green" />
            {!collapsed && (
              <>
                <p className="mt-2 text-xs font-bold text-ce-green">
                  {roleLabel(role)}
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-600">
                  Acesso conforme seu perfil.
                </p>
              </>
            )}
          </div>
          <button
            onClick={logout}
            title="Sair"
            className={`mt-3 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-500 hover:bg-slate-50 ${collapsed ? "justify-center" : ""}`}
          >
            <LogOut size={18} />
            {!collapsed && "Sair da plataforma"}
          </button>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="mt-1 hidden w-full items-center justify-center rounded-lg p-2 text-slate-400 hover:bg-slate-50 lg:flex"
            title={collapsed ? "Expandir menu" : "Recolher menu"}
          >
            {collapsed ? (
              <ChevronRight size={18} />
            ) : (
              <>
                <ChevronLeft size={18} />
                <span className="ml-2 text-xs">Recolher menu</span>
              </>
            )}
          </button>
        </div>
      </aside>
      <main
        className={`min-h-screen transition-all duration-300 ${collapsed ? "lg:pl-20" : "lg:pl-72"}`}
      >
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-slate-100 bg-white/90 px-5 backdrop-blur md:px-9">
          <div className="flex items-center gap-3">
            <button className="lg:hidden" onClick={() => setMobileOpen(true)}>
              <Menu />
            </button>
            <div>
              <p className="text-xs font-semibold text-slate-400">
                Ambiente educacional · 2026
              </p>
              <h1 className="text-lg font-extrabold">{current}</h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ThemeButton dark={dark} onToggle={toggleTheme}/>
            {tableConfig[current]||["Alunos","Professores"].includes(current)?<label className="hidden items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 md:flex">
              <Search size={16} className="text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Pesquisar nesta página"
                className="w-44 bg-transparent text-sm outline-none"
              />
            </label>:null}
            <div className="hidden text-right sm:block">
              <p className="text-sm font-bold">
                {profile.full_name || user.email}
              </p>
              <p className="text-xs text-slate-400">{roleLabel(role)}</p>
            </div>
            <div className="grid h-10 w-10 place-items-center rounded-full bg-ce-green font-bold text-white">
              {(profile.full_name || user.email || "U")[0].toUpperCase()}
            </div>
          </div>
        </header>
        <div
          className="mx-auto max-w-7xl space-y-7 p-4 md:p-9 animate-page"
          key={current}
        >
          {current === "Visão geral" ? (
            <Dashboard
              user={user}
              profile={profile}
              role={role}
              onNavigate={setPage}
              refresh={refresh}
            />
          ) : ["Provas em PDF","Simulados","Avaliações"].includes(current) ? (
            <><PdfExams user={user} category={current==="Simulados"?"simulado":current==="Avaliações"?"avaliacao":"pdf"} />{current!=="Provas em PDF"&&<DataModule page={current} role={role} user={user} query="" refresh={refresh} legacy onRefresh={()=>setRefresh(v=>v+1)}/>}</>
          ) : current === "Olimpíadas" ? (<><DataModule page={current} role={role} user={user} query={query} refresh={refresh} onRefresh={()=>setRefresh(v=>v+1)}/><PdfExams user={user} category="olimpiada"/></>)
          : ["Boletim","Frequência","Horário"].includes(current)? <Academic user={user} section={current} onNavigate={setPage}/>
          : current === "Meu perfil" ? (
            <><ProfilePage user={user} profile={profile} onSaved={loadProfile}/>{role==="student"&&<Academic user={user} section="Meu perfil"/>}</>
          ) : current === "Alunos" || current === "Professores" ? (
            <PeoplePage
              page={current}
              role={role}
              query={query}
              refresh={refresh}
            />
          ) : current === "Relatórios" ? (
            <ReportsPage role={role} />
          ) : (
            <DataModule
              page={current}
              role={role}
              user={user}
              query={query}
              refresh={refresh}
              onRefresh={() => setRefresh((v) => v + 1)}
            />
          )}
          <Footer/>
        </div>
      </main>
    </div>
  );
}
function roleLabel(role) {
  return (
    { admin: "Administrador", teacher: "Professor", student: "Aluno" }[role] ||
    "Usuário"
  );
}

function AuthScreen({
  authMode,
  setAuthMode,
  email,
  setEmail,
  password,
  setPassword,
  authenticate,
  authError,
  busy,
  dark,
  toggleTheme,
}) {
  return (
    <div className="questio-login flex min-h-screen bg-white">

      {/* LADO ESQUERDO */}
      <section className="relative hidden w-1/2 overflow-hidden bg-ce-green p-14 text-white lg:flex lg:flex-col lg:justify-between">

        <div className="absolute -right-24 -top-20 h-96 w-96 rounded-full border-[50px] border-white/10" />

        <div className="absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-ce-orange/90" />

        <div className="relative flex items-center gap-3">
          <Brand />
        </div>

        <div className="relative max-w-xl">
          <p className="mb-4 text-xs font-bold uppercase tracking-[.25em] text-emerald-100">
            Plataforma Educacional
          </p>

          <h1 className="text-5xl font-black leading-tight">
            Aprender, praticar e evoluir.
          </h1>

          <p className="mt-5 max-w-md text-lg leading-8 text-white/80">
            Um ambiente para organizar turmas, avaliações,
            simulados e olimpíadas.
          </p>
        </div>

        <p className="relative text-sm text-white/70">
          Tecnologia a serviço da educação.
        </p>
      </section>

      {/* LADO DIREITO */}

<section className="relative flex min-w-0 flex-1 flex-col items-center justify-center px-6 pt-20 pb-4 sm:px-10">

        {/* MODO CLARO E ESCURO */}
        <div className="absolute right-5 top-5">
          <ThemeButton
            dark={dark}
            onToggle={toggleTheme}
          />
        </div>

        <form
          onSubmit={authenticate}
          className="w-full max-w-md"
        >
          <div className="mb-9">
            <Brand />

            <h2 className="mt-2 text-3xl font-black">
              {authMode === "login"
                ? "Bem-vindo de volta!"
                : "Crie sua conta"}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Acesse o ambiente da EEEP Alfredo Nunes de Melo.
            </p>
          </div>

          {/* E-MAIL */}
          <label
            htmlFor="login-email"
            className="mb-2 block text-sm font-semibold"
          >
            E-mail
          </label>

          <input
            required
            type="email"
            id="login-email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mb-5 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-ce-green"
          />

          {/* SENHA */}
          <label
            htmlFor="login-password"
            className="mb-2 block text-sm font-semibold"
          >
            Senha
          </label>

          <input
            required
            minLength={6}
            type="password"
            id="login-password"
            autoComplete={
              authMode === "login"
                ? "current-password"
                : "new-password"
            }
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mb-4 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-ce-green"
          />

          {/* MENSAGEM DE ERRO */}
          {authError && (
            <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
              {authError}
            </p>
          )}

          {/* BOTÃO DE LOGIN */}
          <button
            disabled={busy}
            className="w-full rounded-xl bg-ce-green px-4 py-3.5 font-bold text-white disabled:opacity-60"
          >
            {busy
              ? "Aguarde..."
              : authMode === "login"
                ? "Entrar na plataforma"
                : "Criar conta de aluno"}
          </button>

          {/* CADASTRO */}
          <p className="mt-6 text-center text-sm text-slate-500">
            {authMode === "login"
              ? "Ainda não tem acesso?"
              : "Já possui uma conta?"}{" "}

            <button
              type="button"
              onClick={() =>
                setAuthMode(
                  authMode === "login" ? "signup" : "login"
                )
              }
              className="font-bold text-ce-green"
            >
              {authMode === "login"
                ? "Criar conta"
                : "Fazer login"}
            </button>
          </p>

          {!isSupabaseConfigured && (
            <p className="mt-3 text-sm text-amber-700">
              Login indisponível. Configure o Supabase para continuar.
            </p>
          )}

        </form>

        {/* RODAPÉ INSTITUCIONAL */}
        <Footer />

      </section>
    </div>
  );
}
function Dashboard({ user, profile, role, onNavigate, refresh }) {
  const [stats, setStats] = useState({
    students: 0,
    classes: 0,
    assessments: 0,
    attempts: 0,
  });
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let live = true;
    (async () => {
      const [s, c, a, t] = await Promise.all([
        supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("role", "student"),
        role==="student"?supabase.from("class_members").select("class_id",{count:"exact",head:true}).eq("student_id",user.id):supabase.from("classes").select("id", { count: "exact", head: true }),
        supabase
          .from("pdf_exams")
          .select("id", { count: "exact", head: true }),
        supabase
          .from("pdf_exam_attempts")
          .select("id", { count: "exact", head: true }),
      ]);
      if (live) {
        setStats({
          students: s.count || 0,
          classes: c.count || 0,
          assessments: a.count || 0,
          attempts: t.count || 0,
        });
        setLoading(false);
      }
    })();
    return () => {
      live = false;
    };
  }, [refresh]);
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-ce-green">
            PAINEL DE CONTROLE
          </p>
          <h2 className="mt-2 text-3xl font-black">
            Olá, {profile.full_name || "bem-vindo(a)"}!
          </h2>
          <p className="mt-2 text-slate-500">
            Resumo dos dados registrados na plataforma.
          </p>
        </div>
        {role !== "student" && (
          <button
            onClick={() => onNavigate("Provas em PDF")}
            className="flex items-center gap-2 rounded-xl bg-ce-green px-4 py-3 text-sm font-bold text-white"
          >
            <Plus size={17} /> Adicionar prova
          </button>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {(role === "student"
          ? [
              ["Minhas turmas", stats.classes, School],
              ["Avaliações", stats.assessments, FileText],
              ["Provas respondidas", stats.attempts, CheckCircle2],
              ["Meu perfil", "Ativo", UserCircle],
            ]
          : [
              ["Alunos cadastrados", stats.students, Users],
              ["Turmas", stats.classes, School],
              ["Atividades", stats.assessments, ClipboardList],
              ["Tentativas de prova", stats.attempts, CheckCircle2],
            ]
        ).map(([label, value, Icon]) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-100 bg-white p-5 shadow-soft"
          >
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-50 text-ce-green">
              <Icon size={21} />
            </span>
            <p className="mt-5 text-sm text-slate-500">{label}</p>
            <p className="mt-1 text-3xl font-black">{loading ? "—" : value}</p>
          </div>
        ))}
      </div>
      {role==="student"&&<Academic user={user} section="Visão geral" onNavigate={onNavigate}/>}
      <div className="grid gap-5 lg:grid-cols-2">
        <QuickCard
          title="Acesso rápido"
          items={
            role === "student"
              ? [
                  "Turmas",
                  "Simulados",
                  "Avaliações",
                  "Provas em PDF",
                  "Olimpíadas",
                  "Meu perfil", "Boletim", "Frequência", "Horário",
                ]
              : [
                  "Turmas",
                  "Alunos",
                  "Banco de questões",
                  "Simulados",
                  "Avaliações",
                  "Provas em PDF",
                  "Olimpíadas",
                  "Relatórios",
                ]
          }
          onNavigate={onNavigate}
        />
        <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-soft">
          <h3 className="font-extrabold">Dados acadêmicos</h3>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Os indicadores de atividades são calculados a partir do banco. Os dados de boletim demonstrativo ficam separados.
          </p>
          {role==="student"&&<button className="questio-button mt-4" onClick={()=>onNavigate("Boletim")}>Abrir boletim demonstrativo</button>}
          <div className="mt-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
            <ShieldCheck className="mr-2 inline" size={17} /> Perfil atual:{" "}
            <b>{roleLabel(role)}</b>
          </div>
        </section>
      </div>
    </>
  );
}
function QuickCard({ title, items, onNavigate }) {
  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-soft">
      <h3 className="font-extrabold">{title}</h3>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {items.map((x) => (
          <button
            key={x}
            onClick={() => onNavigate(x)}
            className="rounded-xl border border-slate-100 p-3 text-left text-sm font-semibold transition hover:-translate-y-0.5 hover:border-emerald-200 hover:bg-emerald-50"
          >
            {x}
            <ChevronRight className="float-right" size={16} />
          </button>
        ))}
      </div>
    </section>
  );
}
function ProfilePage({ user, profile, onSaved }) {
  const [name, setName] = useState(profile.full_name || "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: name.trim() })
      .eq("id", user.id);
    setMessage(error ? error.message : "Perfil atualizado.");
    if (!error) onSaved();
    setSaving(false);
  }
  return (
    <section className="max-w-2xl rounded-2xl border border-slate-100 bg-white p-7 shadow-soft">
      <div className="mb-6 flex items-center gap-3">
        <UserCircle className="text-ce-green" size={34} />
        <div>
          <h2 className="text-xl font-black">Meu perfil</h2>
          <p className="text-sm text-slate-500">
            Atualize seus dados pessoais.
          </p>
        </div>
      </div>
      <form onSubmit={save} className="space-y-4">
        <label className="block text-sm font-semibold">
          Nome completo
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="mt-2 w-full rounded-xl border p-3 font-normal"
          />
        </label>
        <label className="block text-sm font-semibold">
          E-mail
          <input
            value={user.email || ""}
            disabled
            className="mt-2 w-full rounded-xl border bg-slate-50 p-3 font-normal text-slate-500"
          />
        </label>
        <label className="block text-sm font-semibold">
          Tipo de acesso
          <input
            value={roleLabel(profile.role)}
            disabled
            className="mt-2 w-full rounded-xl border bg-slate-50 p-3 font-normal text-slate-500"
          />
        </label>
        {message && <p className="text-sm text-ce-green">{message}</p>}
        <button
          disabled={saving}
          className="flex items-center gap-2 rounded-xl bg-ce-green px-5 py-3 font-bold text-white"
        >
          <Save size={17} />
          {saving ? "Salvando..." : "Salvar alterações"}
        </button>
      </form>
    </section>
  );
}
function DataModule({ page, role, user, query, refresh, onRefresh, legacy=false }) {
  const cfg = tableConfig[page];
  const [rows, setRows] = useState([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [editing, setEditing] = useState(null),
    [form, setForm] = useState({}),
    [saving, setSaving] = useState(false),
    [members, setMembers] = useState([]);
  const canEdit =
    (role === "admin" || role === "teacher") &&
    (page !== "Turmas" || role === "admin");
  useEffect(() => {
    load();
  }, [page, refresh]);
  async function load() {
    setLoading(true);
    setError("");
    if (!cfg) {
      setRows([]);
      setLoading(false);
      return;
    }
    let req = supabase
      .from(cfg.table)
      .select("*")
      .order("created_at", { ascending: false });
    if (cfg.type) req = req.eq("assessment_type", cfg.type);
    if (page === "Turmas" && role === "student") {
      const { data: links } = await supabase
        .from("class_members")
        .select("class_id")
        .eq("student_id", user.id);
      const ids = (links || []).map((x) => x.class_id);
      req = ids.length ? req.or(`is_demo.eq.true,id.in.(${ids.join(",")})`) : req.eq("is_demo",true);
    }
    const { data, error } = await req;
    if (error) setError(error.message);
    else setRows(data || []);
    if (page === "Turmas") {
      const { data: m } = await supabase
        .from("class_members")
        .select("class_id,student_id");
      setMembers(m || []);
    }
    setLoading(false);
  }
  function begin(row = null) {
    setEditing(row?.id || "new");
    setForm(
      row
        ? Object.fromEntries(
            cfg.fields.map(([k, , type]) => [
              k,
              type === "datetime-local" && row[k]
                ? new Date(
                    new Date(row[k]).getTime() -
                      new Date(row[k]).getTimezoneOffset() * 60000,
                  )
                    .toISOString()
                    .slice(0, 16)
                : (row[k] ?? ""),
            ]),
          )
        : {},
    );
  }
  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const payload = { ...form };
    if(editing==="new")payload.created_by=user.id;
    for (const [k,,type] of cfg.fields) if((type==="date"||type==="datetime-local")&&!form[k])payload[k]=null;
    if (cfg.type) payload.assessment_type = cfg.type;
    for (const [k, , type] of cfg.fields)
      if (type === "number")
        payload[k] = !form[k] ? null : Number(form[k]);
    for (const [k, , type] of cfg.fields)
      if (type === "json") {
        try {
          payload[k] = form[k] ? (typeof form[k] === "string" ? JSON.parse(form[k]) : form[k]) : [];
        } catch {
          setError(
            'Alternativas devem estar em JSON válido. Ex.: [{\"label\":\"A\",\"text\":\"Opção\"}]',
          );
          setSaving(false);
          return;
        }
      }
    for (const [k, , type] of cfg.fields)
      if (type === "datetime-local" && form[k])
        payload[k] = new Date(form[k]).toISOString();
    const result =
      editing === "new"
        ? await supabase.from(cfg.table).insert(payload)
        : await supabase.from(cfg.table).update(payload).eq("id", editing);
    if (result.error) setError(result.error.message);
    else {
      setEditing(null);
      await load();
      onRefresh();
    }
    setSaving(false);
  }
  async function remove(id) {
    if (!confirm("Confirma excluir este registro?")) return;
    const { error } = await supabase.from(cfg.table).delete().eq("id", id);
    if (error) setError(error.message);
    else await load();
  }
  const filtered = rows.filter((r) =>
    JSON.stringify(r).toLowerCase().includes(query.toLowerCase()),
  );
  if (page === "Turmas")
    return (
      <section className="rounded-2xl bg-white p-6 shadow-soft">
        <ModuleHeader page={legacy?"Registros anteriores · "+page:page} canEdit={canEdit&&!legacy} onAdd={() => begin()} />{legacy&&<p className="mt-2 text-sm text-slate-500">Atividades cadastradas antes da atualização. Para criar uma prova interativa, use o módulo acima.</p>}
        {error && <ErrorBox text={error} />}
        {editing && (
          <Editor
            cfg={cfg}
            form={form}
            setForm={setForm}
            saving={saving}
            onSave={save}
            onCancel={() => setEditing(null)}
          />
        )}
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {loading ? (
            <p>Carregando...</p>
          ) : filtered.length === 0 ? (
            <p className="text-sm text-slate-500">{canEdit?emptyMessage:"Nenhum registro disponível."}</p>
          ) : (
            filtered.map((r) => (
              <article key={r.id} className="rounded-xl border p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-extrabold">{r.name}</h3>
                    <p className="text-sm text-slate-500">
                      Ano letivo: {r.school_year || "—"}
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs text-emerald-700">
                    {members.filter((m) => m.class_id === r.id).length} alunos
                  </span>
                </div>
                {r.is_demo && (
                  <p className="mt-2 text-xs font-bold text-amber-700">
                    Turma fictícia · demonstração
                  </p>
                )}
                {canEdit && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      onClick={() => begin(r)}
                      className="rounded-lg border p-2"
                      title="Editar turma"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      onClick={() => remove(r.id)}
                      className="rounded-lg border p-2 text-red-600"
                      title="Excluir turma"
                    >
                      <Trash2 size={16} />
                    </button>
                    {role === "admin" && (
                      <ClassEnroll classId={r.id} onDone={load} />
                    )}
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      </section>
    );
  if (!cfg)
    return (
      <div className="rounded-2xl bg-white p-8">Módulo não encontrado.</div>
    );
  return (
    <section className="rounded-2xl bg-white p-6 shadow-soft">
      <ModuleHeader page={legacy?"Registros anteriores · "+page:page} canEdit={canEdit&&!legacy} onAdd={() => begin()} />{legacy&&<p className="mt-2 text-sm text-slate-500">Atividades cadastradas antes da atualização. Para criar uma prova interativa, use o módulo acima.</p>}
      {error && <ErrorBox text={error} />}
      {editing && (
        <Editor
          cfg={cfg}
          form={form}
          setForm={setForm}
          saving={saving}
          onSave={save}
          onCancel={() => setEditing(null)}
        />
      )}
      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b text-xs uppercase text-slate-400">
              {cfg.columns.map((c) => (
                <th key={c} className="p-3">
                  {fieldLabel(cfg, c)}
                </th>
              ))}
              {canEdit && <th className="p-3">Ações</th>}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td className="p-4" colSpan={cfg.columns.length + 1}>
                  Carregando...
                </td>
              </tr>
            ) : (
              filtered.map((r) => (
                <tr key={r.id} className="border-b last:border-0">
                  <td className="max-w-md p-3">
                    {String(r[cfg.columns[0]] || "").slice(0, 140)}
                  </td>
                  {cfg.columns.slice(1).map((c) => (
                    <td key={c} className="p-3 text-slate-500">
                      {r[c] || "—"}
                    </td>
                  ))}
                  {canEdit && (
                    <td className="p-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => begin(r)}
                          className="rounded-lg border p-2"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => remove(r.id)}
                          className="rounded-lg border p-2 text-red-600"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
        {!loading && filtered.length === 0 && (
          <p className="p-6 text-center text-sm text-slate-500">
            {canEdit?emptyMessage:"Nenhum registro disponível."}
          </p>
        )}
      </div>
    </section>
  );
}
function ModuleHeader({ page, canEdit, onAdd }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-xl font-black">{page}</h2>
        <p className="mt-1 text-sm text-slate-500">
          Cadastros vinculados ao banco de dados.
        </p>
      </div>
      {canEdit && (
        <button
          onClick={onAdd}
          className="flex items-center gap-2 rounded-xl bg-ce-green px-4 py-3 text-sm font-bold text-white"
        >
          <Plus size={17} /> Adicionar
        </button>
      )}
    </div>
  );
}
function Editor({ cfg, form, setForm, saving, onSave, onCancel }) {
  return (
    <form
      onSubmit={onSave}
      className="mt-5 grid gap-3 rounded-xl border bg-slate-50 p-4 md:grid-cols-2"
    >
      {cfg.fields.map(([key, label, type]) => (
        <label
          key={key}
          className={`text-sm font-semibold ${type === "textarea" ? "md:col-span-2" : ""}`}
        >
          {label}
          {type === "textarea" || type === "json" ? (
            <textarea
              required={key === "statement"}
              rows={3}
              placeholder={
                type === "json"
                  ? '[{"label":"A","text":"Alternativa A"},{"label":"B","text":"Alternativa B"}]'
                  : ""
              }
              value={
                form[key]
                  ? type === "json" && typeof form[key] !== "string"
                    ? JSON.stringify(form[key], null, 2)
                    : form[key]
                  : ""
              }
              onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              className="mt-1 w-full rounded-lg border bg-white p-3 font-normal"
            />
          ) : (
            <input
              required={key === "name" || key === "title"}
              type={type}
              value={form[key] || ""}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              className="mt-1 w-full rounded-lg border bg-white p-3 font-normal"
            />
          )}
        </label>
      ))}
      <div className="flex gap-2 md:col-span-2">
        <button
          disabled={saving}
          className="flex items-center gap-2 rounded-lg bg-ce-green px-4 py-2 font-bold text-white"
        >
          <Save size={16} />
          {saving ? "Salvando..." : "Salvar"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border px-4 py-2"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}
function fieldLabel(cfg, key) {
  return cfg.fields.find((f) => f[0] === key)?.[1] || key;
}
function ErrorBox({ text }) {
  return (
    <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{text}</p>
  );
}
function PeoplePage({ page, role, query, refresh }) {
  const [rows, setRows] = useState([]),
    [error, setError] = useState("");
  useEffect(() => {
    (async () => {
      const wanted = page === "Alunos" ? "student" : "teacher";
      const { data, error } = await supabase
        .from("profiles")
        .select("id,full_name,role,created_at")
        .eq("role", wanted)
        .order("full_name");
      if (error) setError(error.message);
      else setRows(data || []);
    })();
  }, [page, refresh]);
  const filtered = rows.filter((r) =>
    (r.full_name || "").toLowerCase().includes(query.toLowerCase()),
  );
  async function changeRole(id, next) {
    const { error } = await supabase
      .from("profiles")
      .update({ role: next })
      .eq("id", id);
    if (error) setError(error.message);
    else setRows((old) => old.filter((x) => x.id !== id));
  }
  return (
    <section className="rounded-2xl bg-white p-6 shadow-soft">
      <h2 className="text-xl font-black">{page}</h2>
      <p className="mt-1 text-sm text-slate-500">
        Usuários com perfil de {page.toLowerCase()} cadastrados no Supabase.
      </p>
      {error && <ErrorBox text={error} />}
      <div className="mt-5 divide-y">
        {filtered.map((p) => (
          <div key={p.id} className="flex flex-wrap items-center gap-3 py-3">
            <div className="grid h-10 w-10 place-items-center rounded-full bg-emerald-50 text-ce-green">
              <UserCircle />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-bold">{p.full_name || "Nome não informado"}</p>
              <p className="text-xs text-slate-400">
                {roleLabel(p.role)} · {p.id}
              </p>
            </div>
            {role === "admin" && (
              <select
                defaultValue={p.role}
                onChange={(e) => changeRole(p.id, e.target.value)}
                className="rounded-lg border p-2 text-xs"
              >
                <option value="student">Aluno</option>
                <option value="teacher">Professor</option>
                <option value="admin">Administrador</option>
              </select>
            )}
          </div>
        ))}
        {!filtered.length && !error && (
          <p className="py-6 text-sm text-slate-500">
            Nenhum perfil encontrado.
          </p>
        )}
      </div>
      {role === "admin" && (
        <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">
          Para criar uma conta nova, cadastre/convidе o usuário em Supabase →
          Authentication → Users ou use o cadastro público. Depois ele aparecerá
          aqui e você poderá atribuir o papel. A chave service_role nunca deve
          ser usada no navegador.
        </p>
      )}
    </section>
  );
}
function ClassEnroll({ classId, onDone }) {
  const [open, setOpen] = useState(false),
    [students, setStudents] = useState([]),
    [selected, setSelected] = useState(""),
    [busy, setBusy] = useState(false),
    [msg, setMsg] = useState("");
  async function show() {
    setOpen(!open);
    if (!open) {
      const { data } = await supabase
        .from("profiles")
        .select("id,full_name")
        .eq("role", "student")
        .order("full_name");
      setStudents(data || []);
    }
  }
  async function add() {
    if (!selected) return;
    setBusy(true);
    const { error } = await supabase
      .from("class_members")
      .upsert({ class_id: classId, student_id: selected });
    setMsg(error?.message || "Aluno vinculado à turma.");
    if (!error) onDone();
    setBusy(false);
  }
  return (
    <div>
      <button
        onClick={show}
        className="rounded-lg border px-3 py-2 text-xs font-bold"
      >
        Gerenciar alunos
      </button>
      {open && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <select
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            className="max-w-56 rounded-lg border p-2 text-xs"
          >
            <option value="">Selecione um aluno</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.full_name || s.id.slice(0, 8)}
              </option>
            ))}
          </select>
          <button
            disabled={busy || !selected}
            onClick={add}
            className="rounded-lg bg-ce-green px-3 py-2 text-xs font-bold text-white"
          >
            Vincular
          </button>
          {msg && <span className="text-xs text-slate-500">{msg}</span>}
        </div>
      )}
    </div>
  );
}
function ReportsPage() {
  const [rows, setRows] = useState([]),
    [error, setError] = useState("");
  useEffect(() => {
    supabase
      .from("pdf_exam_attempts")
      .select(
        "id,exam_id,student_id,score,correct_count,total_count,submitted_at",
      )
      .order("submitted_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setRows(data || []);
      });
  }, []);
  return (
    <section className="rounded-2xl bg-white p-6 shadow-soft">
      <h2 className="text-xl font-black">Relatórios de provas</h2>
      <p className="mt-1 text-sm text-slate-500">
        Resultados reais registrados no Supabase.
      </p>
      {error && <ErrorBox text={error} />}
      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs uppercase text-slate-400">
              <th className="p-3">Aluno (ID)</th>
              <th className="p-3">Prova (ID)</th>
              <th className="p-3">Nota</th>
              <th className="p-3">Acertos</th>
              <th className="p-3">Enviada em</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b">
                <td className="p-3">{r.student_id.slice(0, 8)}…</td>
                <td className="p-3">{r.exam_id.slice(0, 8)}…</td>
                <td className="p-3 font-bold">{r.score}%</td>
                <td className="p-3">
                  {r.correct_count}/{r.total_count}
                </td>
                <td className="p-3">
                  {new Date(r.submitted_at).toLocaleString("pt-BR")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && !error && (
          <p className="p-5 text-center text-sm text-slate-500">
            Ainda não há resultados registrados.
          </p>
        )}
      </div>
    </section>
  );
}
export default App;
