import { useEffect, useRef, useState } from 'react'
import { Accessibility, Contrast, Volume2, Pause, Play, Square, Hand, X, ChevronDown } from 'lucide-react'

const VL_SCRIPT = 'https://vlibras.gov.br/app/vlibras-plugin.js'
const supported = () => 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window
const preference = () => { try { return localStorage.getItem('questio-high-contrast') === '1' } catch { return false } }

// Read only rendered text, not input values, attributes containing credentials or hidden content.
function pageText() {
  const content = document.getElementById('questio-content')
  const main = content?.querySelector('main') || content
  return main?.innerText.trim() || ''
}
function selectedText() {
  const selection = window.getSelection()
  if (!selection || selection.isCollapsed || !selection.rangeCount) return ''
  const content = document.getElementById('questio-content')
  if (!content?.contains(selection.anchorNode) || !content.contains(selection.focusNode)) return ''
  const node = selection.getRangeAt(0).commonAncestorContainer
  if ((node.nodeType === 1 ? node : node.parentElement)?.closest('input,textarea,[contenteditable]')) return ''
  return selection.toString().trim()
}
function chunks(text, limit = 170) {
  const words = text.replace(/\s+/g, ' ').trim().split(' ')
  const result = []
  let line = ''
  for (const word of words) {
    if (line && line.length + word.length + 1 > limit) { result.push(line); line = '' }
    line += (line ? ' ' : '') + word
  }
  if (line) result.push(line)
  return result
}

export default function AccessibilityPanel() {
  const [open, setOpen] = useState(false)
  const [contrast, setContrast] = useState(preference)
  const [speech, setSpeech] = useState('idle')
  const [message, setMessage] = useState('')
  const [rate, setRate] = useState(1)
  const [vlibras, setVlibras] = useState('idle')
  const trigger = useRef(null)
  const panel = useRef(null)
  const selection = useRef('')
  const run = useRef(0)
  const current = useRef(null)
  const script = useRef(null)
  const loadTimeout = useRef(null)
  const readyPoll = useRef(null)
  const speechTimeout = useRef(null)
  const startButton = useRef(null)
  const hasSpeech = supported()

  useEffect(() => {
    document.documentElement.classList.toggle('questio-high-contrast', contrast)
    try { localStorage.setItem('questio-high-contrast', contrast ? '1' : '0') } catch {}
  }, [contrast])

  function stopSpeech(announce = true) {
    run.current++
    clearTimeout(speechTimeout.current)
    if (hasSpeech) window.speechSynthesis.cancel()
    current.current = null
    setSpeech('idle')
    if (announce) setMessage('Leitura encerrada.')
  }
  useEffect(() => {
    const handleHidden = () => { if (document.hidden) stopSpeech(false) }
    document.addEventListener('visibilitychange', handleHidden)
    return () => {
      document.removeEventListener('visibilitychange', handleHidden)
      run.current++
      if (hasSpeech) window.speechSynthesis.cancel()
      clearTimeout(loadTimeout.current)
      clearInterval(readyPoll.current)
      clearTimeout(speechTimeout.current)
    }
  }, [hasSpeech])

  function captureSelection() {
    const text = selectedText()
    if (text) selection.current = text
  }
  useEffect(() => {
    const capture = () => {
      const text = selectedText()
      if (text) selection.current = text
      else if (!panel.current?.contains(document.activeElement) && document.activeElement !== trigger.current) selection.current = ''
    }
    document.addEventListener('selectionchange', capture)
    return () => document.removeEventListener('selectionchange', capture)
  }, [])
  function closePanel() {
    setOpen(false)
    trigger.current?.focus()
  }
  useEffect(() => {
    if (open) startButton.current?.focus()
  }, [open])
  function togglePanel() {
    captureSelection()
    if (open) closePanel()
    else setOpen(true)
  }
  function read(text) {
    if (!hasSpeech) {
      setMessage('Seu navegador não oferece leitura em voz alta. Use um leitor de tela ou outro navegador.')
      return
    }
    if (!text.trim()) { setMessage('Selecione um texto visível ou escolha Ler página.'); return }
    stopSpeech(false)
    const id = run.current
    const queue = chunks(text)
    const engine = window.speechSynthesis
    const voices = engine.getVoices()
    const voice = voices.find(v => v.localService && v.lang.toLowerCase() === 'pt-br') ||
      voices.find(v => v.localService && v.lang.toLowerCase().startsWith('pt')) ||
      voices.find(v => v.lang.toLowerCase() === 'pt-br')
    let index = 0
    function next() {
      if (id !== run.current) return
      if (index >= queue.length) {
        current.current = null
        setSpeech('idle')
        setMessage('Leitura concluída.')
        return
      }
      const utterance = new SpeechSynthesisUtterance(queue[index++])
      utterance.lang = 'pt-BR'
      if (voice) utterance.voice = voice
      utterance.rate = rate
      current.current = utterance
      utterance.onstart = () => {
        if (id !== run.current) return
        clearTimeout(speechTimeout.current)
        setMessage('Leitura em andamento.')
      }
      utterance.onend = () => {
        if (id !== run.current) return
        clearTimeout(speechTimeout.current)
        next()
      }
      utterance.onerror = (event) => {
        if (id !== run.current) return
        clearTimeout(speechTimeout.current)
        current.current = null
        setSpeech('idle')
        setMessage('Não foi possível iniciar ou continuar a voz. Verifique as vozes em português e as permissões do navegador.')
      }
      speechTimeout.current = setTimeout(() => {
        if (id !== run.current || engine.speaking) return
        stopSpeech(false)
        setMessage('A voz não iniciou. Verifique a saída de áudio e as vozes disponíveis no navegador.')
      }, 8000)
      engine.speak(utterance)
    }
    setSpeech('reading')
    setMessage('Iniciando leitura em português...')
    next()
    selection.current = ''
  }

  function togglePause() {
    if (!hasSpeech) return
    if (speech === 'paused') {
      window.speechSynthesis.resume()
      setSpeech('reading')
      setMessage('Leitura retomada.')
    } else if (speech === 'reading') {
      window.speechSynthesis.pause()
      setSpeech('paused')
      setMessage('Leitura pausada.')
    }
  }

  function activateVLibras() {
    // The official script initializes its widget automatically (VLibras Widget 7).
    // Load only by explicit request; the widget remains global during SPA navigation.
    if (vlibras === 'loaded') {
      const officialButton = window.VLibrasWidget?.initBtn
      if (officialButton) {
        closePanel()
        officialButton.click()
        officialButton.focus()
      }
      return
    }
    if (vlibras === 'loading') return
    setVlibras('loading')
    script.current?.remove()
    const element = document.createElement('script')
    element.src = VL_SCRIPT
    element.async = true
    element.dataset.questioVlibras = 'true'
    script.current = element
    function fail() {
      clearTimeout(loadTimeout.current)
      clearInterval(readyPoll.current)
      element.remove()
      script.current = null
      setVlibras('error')
    }
    element.onerror = fail
    element.onload = () => {
      const verify = () => {
        if (!window.VLibrasWidget?.initBtn) return
        clearTimeout(loadTimeout.current)
        clearInterval(readyPoll.current)
        setVlibras('loaded')
      }
      readyPoll.current = setInterval(verify, 100)
      verify()
    }
    loadTimeout.current = setTimeout(fail, 20000)
    document.body.appendChild(element)
  }

  function skipToContent(event) {
    event.preventDefault()
    const content = document.querySelector('#questio-content main') || document.getElementById('questio-content')
    if (content) {
      if (!content.hasAttribute('tabindex')) content.setAttribute('tabindex', '-1')
      content.focus()
      content.scrollIntoView({ block: 'start' })
    }
  }

  return <>
    <a className="questio-skip-link" href="#questio-content" onClick={skipToContent}>Ir para o conteúdo</a>
    <div className="a11y-widget" data-no-read="true" onPointerDownCapture={captureSelection} onKeyDown={event => { if (event.key === 'Escape' && open) { event.stopPropagation(); closePanel() } }}>
      {open && <section id="questio-accessibility-panel" className="a11y-panel" ref={panel} aria-label="Recursos de acessibilidade">
        <header className="a11y-heading">
          <div><h2>Acessibilidade</h2><p>Personalize sua navegação.</p></div>
          <button className="a11y-icon" aria-label="Fechar painel de acessibilidade" onClick={closePanel}><X size={20} aria-hidden="true"/></button>
        </header>
        <button ref={startButton} className="a11y-option a11y-contrast" aria-pressed={contrast} onClick={() => setContrast(v => !v)}>
          <Contrast size={22} aria-hidden="true"/><span><strong>Alto contraste</strong><small>Fundo preto e texto de alto contraste</small></span><span className="a11y-switch" aria-hidden="true"><span/></span>
        </button>
        <div className="a11y-group">
          <h3><Volume2 size={18} aria-hidden="true"/> Leitura em voz alta</h3>
          <p>Ouça os textos da página ou selecione um trecho antes de abrir este painel.</p>
          <div className="a11y-actions">
            <button className="a11y-primary" disabled={!hasSpeech} onClick={() => read(pageText())}><Volume2 size={17} aria-hidden="true"/> Ler página</button>
            <button disabled={!hasSpeech} onClick={() => read(selectedText() || selection.current)}>Ler seleção</button>
          </div>
          <div className="a11y-actions a11y-playback">
            <button disabled={!hasSpeech || speech === 'idle'} onClick={togglePause}>{speech === 'paused' ? <Play size={17} aria-hidden="true"/> : <Pause size={17} aria-hidden="true"/>}{speech === 'paused' ? 'Retomar' : 'Pausar'}</button>
            <button disabled={!hasSpeech || speech === 'idle'} onClick={() => stopSpeech()}><Square size={16} aria-hidden="true"/> Parar</button>
            <label className="a11y-speed">Velocidade<select value={rate} disabled={speech !== 'idle' || !hasSpeech} onChange={e => setRate(Number(e.target.value))} aria-label="Velocidade da leitura"><option value=".75">0,75×</option><option value="1">1×</option><option value="1.25">1,25×</option><option value="1.5">1,5×</option></select></label>
          </div>
          {!hasSpeech && <p>Leitura em voz alta indisponível neste navegador.</p>}
          <p className="a11y-note">A voz é fornecida pelo navegador/dispositivo. Prefira vozes locais para textos privados.</p>
          <p className="a11y-status" role="status" aria-live="polite">{message}</p>
        </div>
        <div className="a11y-group">
          <h3><Hand size={18} aria-hidden="true"/> Tradução em Libras</h3>
          <p>VLibras, ferramenta oficial do Governo Federal. Ao ativar, o serviço externo será carregado.</p>
          <button className="a11y-libras" disabled={vlibras === 'loading'} onClick={activateVLibras}><Hand size={18} aria-hidden="true"/>{vlibras === 'loading' ? 'Carregando VLibras...' : vlibras === 'loaded' ? 'Abrir VLibras' : vlibras === 'error' ? 'Tentar novamente' : 'Ativar VLibras'}</button>
          <p className="a11y-status" role="status">{vlibras === 'loaded' ? 'Pronto! Abra o VLibras aqui ou pelo ícone oficial na lateral e selecione o texto que deseja traduzir.' : vlibras === 'error' ? 'Não foi possível acessar o VLibras. Verifique sua conexão e tente novamente.' : ''}</p>
          <a href="https://www.gov.br/governodigital/pt-br/acessibilidade-e-usuario/vlibras" target="_blank" rel="noreferrer">Sobre o VLibras</a>
          <p className="a11y-note">A tradução automática não substitui a interpretação humana. Evite selecionar informações pessoais ou confidenciais.</p>
        </div>
      </section>}
      <button type="button" className="a11y-launcher" aria-expanded={open} aria-controls={open ? 'questio-accessibility-panel' : undefined} aria-label={open ? 'Recolher acessibilidade' : 'Abrir acessibilidade'} ref={trigger} onClick={togglePanel}>
        <Accessibility size={24} aria-hidden="true"/><span>Acessibilidade</span>{open && <ChevronDown size={16} aria-hidden="true"/>}
      </button>
    </div>
  </>
}
