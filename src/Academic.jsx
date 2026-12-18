import { useEffect, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  Download,
  ImagePlus,
  Search,
  Upload,
  Trash2,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  UserRound,
  GraduationCap,
  Clock,
  BarChart3,
  FileText,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";
import { supabase } from "./lib/supabase";
import { demoData, validateAcademic, format, sum, mean } from "./academics";
import { Brand, Footer, ThemeButton } from "./Brand";
const btn = "questio-button",
  outline = "questio-outline";
const tabs = ["Visão geral", "Boletim", "Frequência", "Horário", "Meu perfil"];
const notice = "Ambiente de demonstração · Dados acadêmicos importados do Aluno Online.";
const readFile = (f) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(f);
  });
export default function Academic({
  user,
  section = "Boletim",
  demo = false,
  onNavigate,
}) {
  const [data, setData] = useState(demo ? demoData : null),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [period, setPeriod] = useState("all"),
    [query, setQuery] = useState("");
  const [loading, setLoading] = useState(!demo);
  useEffect(() => {
    let live = true;
    if (demo) return;
    setLoading(true);
    supabase
      .from("questio_academic_demo")
      .select("payload")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!live) return;
        if (error) setMessage(error.message);
        else if (data)
          try {
            setData(validateAcademic(data.payload));
          } catch (e) {
            setMessage(e.message);
          }
        setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [demo, user?.id]);
  async function persist(next) {
    if (demo) {
      setData(next);
      return;
    }
    const { error } = await supabase
      .from("questio_academic_demo")
      .upsert({
        user_id: user.id,
        payload: next,
        updated_at: new Date().toISOString(),
      });
    if (error) throw error;
    setData(next);
  }
  async function importFile(e) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setBusy(true);
    setMessage("");
    try {
      if (f.size > 2500000) throw new Error("Arquivo maior que 2,5 MB.");
      const next = validateAcademic(JSON.parse(await f.text()));
      await persist(next);
      setMessage("Dados de demonstração importados.");
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }
  async function photo(e) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setBusy(true);
    try {
      if (
        !["image/png", "image/jpeg", "image/webp"].includes(f.type) ||
        f.size > 1300000
      )
        throw new Error("Selecione PNG, JPG ou WebP de até 1,3 MB.");
      await persist({ ...data, avatar: await readFile(f) });
      setMessage("Foto atualizada.");
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    if (!confirm("Remover os dados de demonstração e a foto?")) return;
    setBusy(true);
    try {
      if (!demo) {
        const { error } = await supabase
          .from("questio_academic_demo")
          .delete()
          .eq("user_id", user.id);
        if (error) throw error;
      }
      setData(demo ? demoData : null);
      setMessage("Dados removidos.");
    } catch (e) {
      setMessage(e.message);
    } finally {
      setBusy(false);
    }
  }
  function download() {
    const a = document.createElement("a");
    a.href = "/boletim-demonstrativo.pdf";
    a.download = "Questio_boletim_demonstrativo_v2_1.pdf";
    a.click();
  }
  const searchRows = (data?.rows || []).filter((r) =>
    r.subject
      .toLocaleLowerCase("pt-BR")
      .includes(query.toLocaleLowerCase("pt-BR")),
  );
  const average = data ? mean(data.rows.flatMap((r) => r.grades)) : null;
  const totalAbsences = data?.rows.reduce((s, r) => s + r.absences, 0) || 0;
  const chart = [0, 1, 2].map((i) => ({
    period: i + 1 + "º bim.",
    media: mean((data?.rows || []).map((r) => r.grades[i])),
  }));
  return (
    <div className="space-y-5 academic">
      <div className="questio-academic-hero">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="questio-avatar">
            {data?.avatar ? (
              <img src={data.avatar} alt="Foto pessoal" />
            ) : (
              <UserRound size={35} />
            )}
          </div>
          <div>
            <p className="questio-eyebrow">PORTAL DO ESTUDANTE</p>
            <h2>{data?.name || "Meu acompanhamento acadêmico"}</h2>
            <p>
              {data?.course || "Importe seu arquivo de demonstração"}
              {data?.className ? " · " + data.className : ""}
            </p>
          </div>
        </div>
        <p className="questio-demo-label">
          <AlertCircle size={16} /> {notice}
        </p>
      </div>
      {loading ? <p>Carregando...</p> : null}
      {message && (
        <p role="status" className="questio-message">
          {message}
        </p>
      )}
      <div className="flex flex-wrap gap-2 no-print">
        <label className={outline}>
          <Upload size={17} />{" "}
          {busy ? "Aguarde..." : "Importar dados privados (.json)"}
          <input
            className="sr-only"
            aria-label="Importar dados privados"
            disabled={busy}
            type="file"
            accept=".json,application/json"
            onChange={importFile}
          />
        </label>
        {data && (
          <>
            <label className={outline}>
              <ImagePlus size={17} /> Alterar foto
              <input
                className="sr-only"
                aria-label="Alterar foto"
                disabled={busy}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={photo}
              />
            </label>
            <button
              type="button"
              disabled={busy}
              className={outline}
              onClick={remove}
            >
              <Trash2 size={17} /> Remover dados
            </button>
          </>
        )}
      </div>
      {!data && !loading ? (
        <section className="questio-panel">
          <h3>Nenhum boletim importado</h3>
          <p className="text-slate-500">
            Use o arquivo privado entregue separadamente. Não é necessário
            informar sua senha do Aluno Online.
          </p>
        </section>
      ) : null}
      {data && section === "Visão geral" && (
        <>
          <div className="questio-stats">
            <div>
              <span>Média das notas lançadas</span>
              <strong>{format(average)}</strong>
            </div>
            <div>
              <span>Disciplinas</span>
              <strong>{data.rows.length}</strong>
            </div>
            <div>
              <span>Faltas simuladas</span>
              <strong>{totalAbsences}</strong>
            </div>
            <div>
              <span>Períodos informados</span>
              <strong>3</strong>
            </div>
          </div>
          <section className="questio-panel">
            <h3>Evolução por bimestre · simulação</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chart}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="period" />
                  <YAxis domain={[0, 10]} />
                  <Tooltip formatter={(v) => format(v)} />
                  <Bar dataKey="media" fill="#2da568" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <button className={btn} onClick={() => onNavigate?.("Boletim")}>
              Consultar boletim
            </button>
          </section>
        </>
      )}
      {data && section === "Boletim" && (
        <section className="questio-panel">
          <div className="flex flex-wrap justify-between gap-3 items-center">
            <div>
              <h3>Boletim demonstrativo · {data.year}</h3>
              <p className="text-sm text-slate-500">
                Soma dos três bimestres demonstrativos; sem fechamento anual.
              </p>
            </div>
            <button className={btn} onClick={download}>
              <Download size={17} /> PDF de demonstração
            </button>
          </div>
          <div className="questio-filter">
            <label>
              <Search size={17} />
              <input
                aria-label="Buscar disciplina"
                placeholder="Buscar disciplina"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <select
              aria-label="Bimestre"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
            >
              <option value="all">Todos os bimestres</option>
              {[0, 1, 2].map((i) => (
                <option key={i} value={i}>
                  {i + 1}º Bimestre
                </option>
              ))}
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="questio-table">
              <thead>
                <tr>
                  <th>Disciplina</th>
                  {period === "all" ? (
                    <>
                      <th>1º</th>
                      <th>2º</th>
                      <th>3º</th>
                      <th>Soma lançada</th>
                      <th>Média</th>
                    </>
                  ) : (
                    <th>{Number(period) + 1}º bimestre</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {searchRows.map((r) => (
                  <tr key={r.subject}>
                    <td>{r.subject}</td>
                    {period === "all" ? (
                      <>
                        {r.grades.map((n, i) => (
                          <td key={i}>
                            <span className="questio-grade">{format(n)}</span>
                          </td>
                        ))}
                        <td>
                          <b>{format(sum(r.grades))}</b>
                        </td>
                        <td>{format(mean(r.grades))}</td>
                      </>
                    ) : (
                      <td>
                        <span className="questio-grade">
                          {format(r.grades[Number(period)])}
                        </span>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            {!searchRows.length && <p>Nenhuma disciplina encontrada.</p>}
          </div>
          <p className="text-xs text-slate-500 mt-4">
            Soma e média dos valores exibidos. PDF de demonstração anônimo, sem
            validade oficial.
          </p>
        </section>
      )}
      {data && section === "Frequência" && (
        <section className="questio-panel">
          <h3>Frequência · faltas simuladas</h3>
          <p className="text-sm text-slate-500 mb-4">
            Total simulado: {totalAbsences}. Sem dados de carga horária, não
            calculamos percentual de presença.
          </p>
          <div className="overflow-x-auto">
            <table className="questio-table">
              <thead>
                <tr>
                  <th>Disciplina</th>
                  <th>Faltas (simulação)</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={r.subject}>
                    <td>{r.subject}</td>
                    <td>{r.absences}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {data && section === "Horário" && (
        <section className="questio-panel">
          <h3>Horário de referência · quinta-feira</h3>
          <p className="text-sm text-slate-500 mb-4">
            Exemplo informado. Não é uma agenda sincronizada.
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              "Estágio curricular",
              "Estágio curricular",
              "Estágio curricular",
              "Estágio curricular",
              "Estágio curricular",
              "Espanhol",
              "Biologia",
              "Horário de estudo I",
              "Língua portuguesa",
            ].map((s, i) => (
              <div key={i} className="questio-timetable">
                <Clock size={16} />
                <small>{i + 1}º tempo</small>
                <b>{s}</b>
              </div>
            ))}
          </div>
        </section>
      )}
      {data && section === "Meu perfil" && (
        <section className="questio-panel">
          <h3>Informações pessoais da demonstração</h3>
          <dl className="questio-profile-grid">
            {[
              ["Nome", data.name],
              ["Matrícula", data.registration],
              ["Curso", data.course],
              ["Turma", data.className],
              ["Ano", data.year],
              ["Escola", "EEEP Alfredo Nunes de Melo"],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v || "Não informado"}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-slate-500">
            Os dados importados pertencem apenas à sua conta (ou à sessão local
            no modo demo). Não são publicados no repositório.
          </p>
        </section>
      )}
    </div>
  );
}
export function DemoPortal({ dark, onToggle, onExit }) {
  const [section, setSection] = useState("Visão geral");
  // Preserve the imported data when navigating; use one mounted component.
  return (
    <div className="demo-shell">
      <header className="demo-header">
        <Brand />
        <div className="flex items-center gap-3">
          <ThemeButton dark={dark} onToggle={onToggle} />
          <button className={outline} onClick={onExit}>
            <ArrowLeft size={17} /> Login
          </button>
        </div>
      </header>
      <main className="demo-main">
        <nav className="demo-nav" aria-label="Navegação de demonstração">
          {tabs.map((t, i) => {
            const Icon = [
              GraduationCap,
              BookOpen,
              BarChart3,
              CalendarDays,
              UserRound,
            ][i];
            return (
              <button
                key={t}
                className={section === t ? "selected" : ""}
                onClick={() => setSection(t)}
              >
                <Icon size={17} />
                {t}
              </button>
            );
          })}
        </nav>
        <Academic demo section={section} onNavigate={setSection} />
        <Footer />
      </main>
    </div>
  );
}
