import { useEffect, useState } from 'react'
import { FileUp, FileText, Plus, Trash2, CheckCircle2, Send, RefreshCw, Save } from 'lucide-react'
import * as pdfjsLib from 'pdfjs-dist'
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { supabase } from './lib/supabase'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker
const letters = ['A', 'B', 'C', 'D', 'E']

async function readPdf(file) {
  const bytes = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: bytes }).promise
  const pages = []
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n)
    const content = await page.getTextContent()
    const rows = new Map()
    for (const item of content.items) {
      const y = Math.round(item.transform?.[5] ?? 0)
      rows.set(y, [...(rows.get(y) || []), item.str])
    }
    pages.push([...rows.entries()].sort((a,b)=>b[0]-a[0]).map(([,parts])=>parts.join(' ')).join('\n'))
  }
  return pages.join('\n')
}

function parsePdf(text) {
  const examText = text.split(/(?:^|\n)\s*(?:gabarito|respostas? corretas?)\b/i)[0]
  const lines = examText.replace(/\r/g, '').split(/\n|(?<=\.)\s+(?=\d{1,3}[.)-]\s)/).map(x => x.trim()).filter(Boolean)
  const found = []
  let current = null
  for (const line of lines) {
    const q = line.match(/^(?:quest[aã]o\s*)?(\d{1,3})[.)-]?\s+(.+)$/i)
    const opt = line.match(/^([A-E])[).:-]\s*(.+)$/i)
    if (q) {
      if (current && current.options.length >= 2) found.push(current)
      current = { number: Number(q[1]), statement: q[2], options: [] }
    } else if (opt && current) {
      current.options.push({ label: opt[1].toUpperCase(), text: opt[2] })
    } else if (current) {
      if (current.options.length) current.options[current.options.length - 1].text += ` ${line}`
      else current.statement += ` ${line}`
    }
  }
  if (current && current.options.length >= 2) found.push(current)
  const keySection = text.match(/(?:gabarito|respostas? corretas?)[\s\S]{0,5000}/i)?.[0] || ''
  const keys = {}
  for (const m of keySection.matchAll(/(?:^|\s)(\d{1,3})\s*[-.:)]?\s*([A-E])\b/gi)) keys[Number(m[1])] = m[2].toUpperCase()
  return { questions: found, keys }
}

export default function PdfExams({ user, category='pdf' }) {
  const [role, setRole] = useState('student')
  const [exams, setExams] = useState([])
  const [attempts,setAttempts]=useState([])
  const categoryName=({pdf:'prova em PDF',simulado:'simulado',avaliacao:'avaliação',olimpiada:'prova de olimpíada'})[category]
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [file, setFile] = useState(null)
  const [questions, setQuestions] = useState([])
  const [keys, setKeys] = useState({})
  const [saving, setSaving] = useState(false)
  const [activeExam, setActiveExam] = useState(null)
  const [activeQuestions, setActiveQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)
  const [editingId, setEditingId] = useState(null)

  useEffect(() => { load() }, [user?.id,category])
  async function load() {
    if (!supabase || !user) { setLoading(false); return }
    setLoading(true); setError('')
    const [profile, list] = await Promise.all([
      supabase.from('profiles').select('role').eq('id', user.id).maybeSingle(),
      supabase.from('pdf_exams').select('id,title,description,status,created_at,pdf_path,category').eq('category',category).order('created_at', { ascending: false })
    ])
    if (profile.data?.role) setRole(profile.data.role)
    if (list.error) setError(list.error.message)
    else setExams(list.data || [])
    const {data:history,error:historyError}=await supabase.from('pdf_exam_attempts').select('id,exam_id,score,correct_count,total_count,submitted_at').eq('student_id',user.id).order('submitted_at',{ascending:false});if(historyError)setError(historyError.message);else setAttempts(history||[]);
    setLoading(false)
  }
  const isTeacher = role === 'admin' || role === 'teacher'

  async function processFile(selected) {
    setError(''); setNotice(''); setFile(null)
    if (!selected) return
    if (selected.type !== 'application/pdf' || selected.size > 31457280) { setError('Selecione um arquivo PDF de até 30 MB.'); return }
    try {
      const text = await readPdf(selected)
      setFile(selected)
      const parsed = parsePdf(text)
      setQuestions(parsed.questions.map(q => ({ ...q, options: q.options.length ? q.options : letters.map(label => ({ label, text: '' })) })))
      setKeys(parsed.keys)
      setNotice(parsed.questions.length ? `${parsed.questions.length} questão(ões) identificada(s). Revise o texto e o gabarito antes de salvar.` : 'Não encontrei questões automaticamente. Você pode cadastrá-las manualmente abaixo.')
    } catch (e) { setError(`Não foi possível ler o PDF: ${e.message}. Se for digitalizado como imagem, será necessário OCR ou cadastro manual.`) }
  }
  function addQuestion() { setQuestions(q => [...q, { number: Math.max(0, ...q.map(item => Number(item.number) || 0)) + 1, statement: '', options: letters.map(label => ({ label, text: '' })) }]) }
  function updateQuestion(index, patch) { setQuestions(q => q.map((item, i) => i === index ? { ...item, ...patch } : item)) }
  function updateOption(qi, oi, value) { setQuestions(q => q.map((item, i) => i === qi ? { ...item, options: item.options.map((o, j) => j === oi ? { ...o, text: value } : o) } : item)) }

  async function saveExam(publish) {
    setError(''); setNotice('')
    if (!title.trim() || !questions.length) { setError('Informe o título e cadastre pelo menos uma questão.'); return }
    if (questions.some(q => !q.statement.trim() || q.options.filter(o => o.text.trim()).length < 2)) { setError('Todas as questões precisam de enunciado e pelo menos duas alternativas.'); return }
    const normalizedKeys = {}
    for (let i = 0; i < questions.length; i++) {
      const k = (keys[questions[i].number] || '').toUpperCase()
      if (!letters.includes(k) || !questions[i].options.some(o => o.label === k && o.text.trim())) { setError(`Defina uma alternativa correta válida para a questão ${questions[i].number}.`); return }
      normalizedKeys[i] = k
    }
    setSaving(true)
    try {
      let pdfPath = null
      if(file) {
        pdfPath = `${user.id}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g,'_')}`
        const {error:uploadError}=await supabase.storage.from('exam-pdfs').upload(pdfPath,file,{contentType:'application/pdf',upsert:false})
        if(uploadError)throw uploadError
      }
      const rows=questions.map((q,i)=>({statement:q.statement.trim(),alternatives:q.options.filter(o=>o.text.trim()).map(o=>({label:o.label,text:o.text.trim()})),correct_answer:normalizedKeys[i]}))
      const {error:saveError}=await supabase.rpc('save_questio_exam',{p_id:editingId,p_title:title.trim(),p_description:description.trim(),p_category:category,p_publish:publish,p_pdf_path:pdfPath,p_questions:rows})
      if(saveError){if(pdfPath)await supabase.storage.from('exam-pdfs').remove([pdfPath]);throw saveError}
      setTitle(''); setDescription(''); setFile(null); setQuestions([]); setKeys({}); setEditingId(null)
      setNotice(publish ? 'Prova publicada com sucesso!' : 'Rascunho salvo com sucesso!')
      await load()
    } catch (e) { setError(`Não foi possível salvar: ${e.message}`) }
    setSaving(false)
  }

  async function editExam(exam) {
    setError(''); setNotice(''); setResult(null)
    const [{ data: qs, error: qe }, { data: ks, error: ke }] = await Promise.all([
      supabase.from('pdf_exam_questions').select('position,statement,alternatives').eq('exam_id', exam.id).order('position'),
      supabase.from('pdf_exam_answer_keys').select('question_position,correct_answer').eq('exam_id', exam.id)
    ])
    if (qe || ke) { setError((qe || ke).message); return }
    const keyMap = {}; (ks || []).forEach(k => { keyMap[k.question_position] = k.correct_answer })
    setFile(null); setEditingId(exam.id); setTitle(exam.title); setDescription(exam.description || '')
    setQuestions((qs || []).map(q => ({ number:q.position, statement:q.statement, options:q.alternatives })))
    setKeys(keyMap); window.scrollTo({top:0,behavior:'smooth'})
  }
  async function deleteExam(exam) {
    if (!window.confirm(`Excluir a prova “${exam.title}” e suas questões?`)) return
    const { error } = await supabase.rpc('delete_questio_exam',{p_id:exam.id})
    if (error) setError(error.message); else { setNotice('Prova excluída.'); await load() }
  }
  async function togglePublish(exam) {
    const { error } = await supabase.rpc('set_questio_exam_status',{p_id:exam.id,p_publish:exam.status!=='published'})
    if (error) setError(error.message); else await load()
  }

  async function startExam(exam) {
    setError(''); setResult(null); setAnswers({})
    const { data, error: qError } = await supabase.from('pdf_exam_questions').select('id,position,statement,alternatives').eq('exam_id', exam.id).order('position')
    if (qError) { setError(qError.message); return }
    if(!data?.length){setError('Esta atividade ainda não possui questões.');return} setActiveExam(exam); setActiveQuestions(data)
  }
  async function submitExam() {
    if (activeQuestions.some(q => !answers[q.id])) { setError('Responda todas as questões antes de enviar.'); return }
    setSaving(true); setError('')
    const { data, error: submitError } = await supabase.rpc('submit_pdf_exam', { p_exam_id: activeExam.id, p_answers: answers })
    if (submitError) setError(`Não foi possível corrigir a prova: ${submitError.message}`)
    else { setResult(data); setActiveExam(null); setActiveQuestions([]); await load() }
    setSaving(false)
  }

  if (loading) return <div className="rounded-2xl bg-white p-8 text-slate-500">Carregando provas...</div>
  if (!supabase) return <div className="rounded-2xl bg-amber-50 p-6 text-amber-900">Configure o Supabase no arquivo .env para utilizar as provas.</div>
  return <div className="space-y-6">
    {notice && <div className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</div>}
    {error && <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}
    {result && <section className="rounded-2xl border border-emerald-100 bg-white p-7 shadow-sm"><div className="flex items-center gap-3 text-emerald-700"><CheckCircle2 size={26}/><h2 className="text-xl font-black">Prova corrigida!</h2></div><p className="mt-4 text-4xl font-black text-slate-900">{Number(result.score).toFixed(1)}%</p><p className="mt-1 text-sm text-slate-500">{result.correct_count} de {result.total_count} questões corretas.</p><button onClick={()=>setResult(null)} className="mt-5 rounded-xl bg-ce-green px-4 py-2 text-sm font-bold text-white">Voltar às provas</button></section>}

    {activeExam && !result ? <section className="rounded-2xl bg-white p-6 shadow-sm"><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-ce-green">Realização de prova</p><h2 className="mt-1 text-2xl font-black">{activeExam.title}</h2></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs">{activeQuestions.length} questões</span></div><div className="space-y-5">{activeQuestions.map((q,i)=><article key={q.id} className="rounded-xl border border-slate-100 p-5"><p className="font-bold">{i+1}. {q.statement}</p><div className="mt-4 grid gap-2">{q.alternatives.map(o=><label key={o.label} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm ${answers[q.id]===o.label?'border-emerald-500 bg-emerald-50':'border-slate-200 hover:bg-slate-50'}`}><input type="radio" name={q.id} value={o.label} checked={answers[q.id]===o.label} onChange={()=>setAnswers(a=>({...a,[q.id]:o.label}))} className="mt-1 accent-emerald-700"/><span><b>{o.label})</b> {o.text}</span></label>)}</div></article>)}</div><div className="mt-6 flex flex-wrap gap-3"><button disabled={saving} onClick={submitExam} className="flex items-center gap-2 rounded-xl bg-ce-green px-5 py-3 font-bold text-white disabled:opacity-60"><Send size={17}/> {saving?'Corrigindo...':'Enviar respostas'}</button><button onClick={()=>setActiveExam(null)} className="rounded-xl border px-5 py-3 font-semibold">Cancelar</button></div></section> : null}

    {!activeExam && !result && isTeacher && <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"><div className="mb-5 flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-50 text-ce-green"><FileUp/></div><div><h2 className="text-xl font-black">{editingId?'Editar '+categoryName:'Adicionar '+categoryName}</h2><p className="text-sm text-slate-500">Envie o arquivo e revise as questões detectadas.</p></div></div><div className="grid gap-4 md:grid-cols-2"><label className="text-sm font-semibold">Título da prova<input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Ex.: Simulado de Matemática" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 font-normal"/></label><label className="text-sm font-semibold">Descrição (opcional)<input value={description} onChange={e=>setDescription(e.target.value)} placeholder="Orientações para os alunos" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 font-normal"/></label></div><label className="mt-4 flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-emerald-300 bg-emerald-50/50 p-5"><FileText className="text-ce-green"/><span className="flex-1 text-sm"><b>Selecionar arquivo PDF</b><span className="block text-xs text-slate-500">PDF com texto selecionável; documentos digitalizados exigem OCR ou cadastro manual.</span></span><input type="file" accept="application/pdf,.pdf" onChange={e=>processFile(e.target.files?.[0])} className="max-w-44 text-xs"/></label>
      <div className="mt-6 space-y-5"><div className="flex items-center justify-between"><h3 className="font-extrabold">Revisar questões ({questions.length})</h3><button onClick={addQuestion} className="flex items-center gap-1 text-sm font-bold text-ce-green"><Plus size={16}/> Adicionar questão</button></div>{questions.length>0 && <>{questions.map((q,qi)=><article key={qi} className="rounded-xl border border-slate-200 p-4"><div className="mb-3 flex items-center justify-between"><b className="text-sm">Questão {q.number}</b><button onClick={()=>setQuestions(all=>all.filter((_,i)=>i!==qi))} className="text-red-500" aria-label="Remover questão"><Trash2 size={17}/></button></div><textarea value={q.statement} onChange={e=>updateQuestion(qi,{statement:e.target.value})} rows={3} placeholder="Enunciado da questão" className="w-full rounded-lg border border-slate-200 p-3 text-sm"/><div className="mt-3 grid gap-2 md:grid-cols-2">{q.options.map((o,oi)=><label key={o.label} className="text-xs font-bold text-slate-500">Alternativa {o.label}<input value={o.text} onChange={e=>updateOption(qi,oi,e.target.value)} placeholder={`Texto da alternativa ${o.label}`} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-800"/></label>)}</div><label className="mt-3 block text-xs font-bold text-slate-600">Gabarito correto<select value={keys[q.number]||''} onChange={e=>setKeys(k=>({...k,[q.number]:e.target.value}))} className="ml-2 rounded-lg border border-slate-200 px-3 py-2"><option value="">Selecione</option>{letters.filter(l=>q.options.some(o=>o.label===l&&o.text.trim())).map(l=><option key={l}>{l}</option>)}</select></label></article>)}</>} </div>
      {questions.length===0 && <div className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">Após selecionar o PDF, as questões detectadas aparecerão aqui. Se a leitura automática não funcionar, adicione as questões manualmente.</div>}
      <div className="mt-5 flex flex-wrap gap-3"><button disabled={saving||!questions.length} onClick={()=>saveExam(false)} className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold disabled:opacity-50"><Save size={16}/> Salvar rascunho</button><button disabled={saving||!questions.length} onClick={()=>saveExam(true)} className="rounded-xl bg-ce-green px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{saving?'Salvando...':editingId?'Salvar e publicar':'Publicar prova'}</button>{editingId&&<button onClick={()=>{setEditingId(null);setTitle('');setDescription('');setQuestions([]);setKeys({});setFile(null)}} className="rounded-xl border px-4 py-3 text-sm font-bold">Cancelar edição</button>}</div></section>}

    {!activeExam && !result && <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm"><div className="mb-5 flex items-center justify-between"><div><h2 className="text-xl font-black">{isTeacher?'Provas cadastradas':'Provas disponíveis'}</h2><p className="mt-1 text-sm text-slate-500">{isTeacher?'Gerencie os rascunhos e publicações.':'Selecione uma prova para começar.'}</p></div><button onClick={load} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" title="Atualizar"><RefreshCw size={17}/></button></div>{exams.filter(e=>isTeacher||e.status==='published').length===0?<div className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">Nenhuma prova disponível no momento.</div>:<div className="divide-y divide-slate-100">{exams.filter(e=>isTeacher||e.status==='published').map(exam=><div key={exam.id} className="flex flex-wrap items-center gap-4 py-4"><div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-ce-green"><FileText/></div><div className="min-w-0 flex-1"><p className="font-bold">{exam.title}</p><p className="text-xs text-slate-500">{exam.description||'Sem descrição'}</p></div><span className={`rounded-full px-3 py-1 text-xs font-bold ${exam.status==='published'?'bg-emerald-50 text-emerald-700':'bg-amber-50 text-amber-700'}`}>{exam.status==='published'?'Publicada':'Rascunho'}</span>{exam.status==='published'&&!isTeacher&&!attempts.some(a=>a.exam_id===exam.id)&&<button onClick={()=>startExam(exam)} className="rounded-xl bg-ce-green px-4 py-2 text-sm font-bold text-white">Responder</button>}{!isTeacher&&attempts.filter(a=>a.exam_id===exam.id).slice(0,1).map(a=><span key={a.id} className="text-sm font-bold text-ce-green">Concluída · {a.score}% ({a.correct_count}/{a.total_count})</span>)}{isTeacher&&<div className="flex flex-wrap gap-2"><button onClick={()=>editExam(exam)} className="rounded-lg border px-3 py-2 text-xs font-bold">Editar</button>{exam.pdf_path&&<button onClick={async()=>{const {data,error}=await supabase.storage.from('exam-pdfs').createSignedUrl(exam.pdf_path,60);if(error)setError(error.message);else window.location.assign(data.signedUrl)}} className="rounded-lg border px-3 py-2 text-xs font-bold">Abrir PDF</button>}<button onClick={()=>togglePublish(exam)} className="rounded-lg border px-3 py-2 text-xs font-bold">{exam.status==='published'?'Despublicar':'Publicar'}</button><button onClick={()=>deleteExam(exam)} className="rounded-lg border px-3 py-2 text-xs font-bold text-red-600">Excluir</button></div>}</div>)}</div>}</section>}
  </div>
}
