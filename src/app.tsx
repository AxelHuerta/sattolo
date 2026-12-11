import { useEffect, useState } from 'preact/hooks'
import { sattolo } from './lib/sattolo'
import './app.css'

const STORAGE_KEY = 'sattolo.grupo.v1'
const MIN_PEOPLE = 2
const MAX_PEOPLE = 50
const MAX_NAME = 32

type Pair = { giver: string; receiver: string }

type Notice = { tone: 'info' | 'error'; text: string }

function normalize(name: string): string {
  return name.replace(/\s+/g, ' ').trim()
}

function nameKey(name: string): string {
  return normalize(name).normalize('NFC').toLocaleLowerCase('es')
}

function loadNames(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []

    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []

    const names: string[] = []
    const seen = new Set<string>()

    for (const item of parsed) {
      if (typeof item !== 'string') continue
      const name = normalize(item).slice(0, MAX_NAME)
      const key = nameKey(name)
      if (!name || seen.has(key)) continue
      seen.add(key)
      names.push(name)
      if (names.length >= MAX_PEOPLE) break
    }

    return names
  } catch {
    return []
  }
}

export function App() {
  const [names, setNames] = useState<string[]>(loadNames)
  const [draft, setDraft] = useState('')
  const [notice, setNotice] = useState<Notice | null>(null)
  const [pairs, setPairs] = useState<Pair[] | null>(null)
  const [revealed, setRevealed] = useState<Set<string>>(() => new Set())
  const [copied, setCopied] = useState(false)
  const [celebrate, setCelebrate] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(names))
    } catch {
      // Almacenamiento bloqueado: la página sigue funcionando en memoria.
    }
  }, [names])

  useEffect(() => {
    if (!celebrate) return
    const timer = window.setTimeout(() => setCelebrate(false), 1400)
    return () => window.clearTimeout(timer)
  }, [celebrate])

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 2200)
    return () => window.clearTimeout(timer)
  }, [copied])

  function updateNames(next: string[]) {
    setNames(next)
    setPairs(null)
    setRevealed(new Set())
    setCopied(false)
  }

  function addEntries(raw: string) {
    const tokens = raw
      .split(/[,;\n]+/)
      .map(normalize)
      .filter(Boolean)

    if (tokens.length === 0) {
      setNotice({ tone: 'error', text: 'Escribe al menos un nombre válido.' })
      return
    }

    const next = [...names]
    const seen = new Set(next.map(nameKey))
    let added = 0
    let duplicates = 0
    let tooLong = 0
    let overflow = 0

    for (const token of tokens) {
      if (token.length > MAX_NAME) {
        tooLong += 1
        continue
      }
      if (next.length >= MAX_PEOPLE) {
        overflow += 1
        continue
      }

      const key = nameKey(token)
      if (seen.has(key)) {
        duplicates += 1
        continue
      }

      seen.add(key)
      next.push(token)
      added += 1
    }

    if (added > 0) {
      updateNames(next)
      setDraft('')
    }

    const parts: string[] = []
    if (added > 0) {
      parts.push(added === 1 ? '1 nombre añadido' : `${added} nombres añadidos`)
    }
    if (duplicates > 0) {
      parts.push(duplicates === 1 ? '1 repetido ignorado' : `${duplicates} repetidos ignorados`)
    }
    if (tooLong > 0) {
      parts.push(`máximo ${MAX_NAME} caracteres por nombre`)
    }
    if (overflow > 0) {
      parts.push(`el grupo admite hasta ${MAX_PEOPLE} personas`)
    }

    setNotice(
      parts.length > 0
        ? { tone: added > 0 ? 'info' : 'error', text: `${parts.join(' · ')}.` }
        : null,
    )
  }

  function handleAdd(event: Event) {
    event.preventDefault()
    if (!draft.trim()) return
    addEntries(draft)
  }

  function handlePaste(event: ClipboardEvent) {
    const text = event.clipboardData?.getData('text') ?? ''
    if (!/[\n,;]/.test(text)) return

    event.preventDefault()
    addEntries(text)
  }

  function removeName(name: string) {
    updateNames(names.filter((item) => item !== name))
    setNotice(null)
  }

  function clearNames() {
    updateNames([])
    setNotice(null)
    setDraft('')
  }

  function handleDraw() {
    if (names.length < MIN_PEOPLE) return

    const receivers = sattolo(names)
    setPairs(names.map((giver, index) => ({ giver, receiver: receivers[index] })))
    setRevealed(new Set())
    setCopied(false)
    setNotice(null)
    setCelebrate(true)
  }

  function toggleReveal(giver: string) {
    setRevealed((previous) => {
      const next = new Set(previous)
      if (next.has(giver)) {
        next.delete(giver)
      } else {
        next.add(giver)
      }
      return next
    })
  }

  const allRevealed = pairs !== null && pairs.every((pair) => revealed.has(pair.giver))

  function toggleAll() {
    if (!pairs) return
    setRevealed(allRevealed ? new Set() : new Set(pairs.map((pair) => pair.giver)))
  }

  async function copyResult() {
    if (!pairs) return

    const text = [
      'Intercambio navideño · reparto (método de Sattolo)',
      '',
      ...pairs.map((pair) => `${pair.giver} → ${pair.receiver}`),
    ].join('\n')

    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      setNotice({
        tone: 'error',
        text: 'No se pudo copiar. Selecciona el reparto manualmente.',
      })
    }
  }

  return (
    <div class="page">
      <header class="masthead">
        <Snowflake class="snowflake snowflake-a" />
        <Snowflake class="snowflake snowflake-b" />
        <span class="tagline">
          <Snowflake />
          Amigo invisible · método de Sattolo
        </span>
        <h1>
          Intercambio <em>navideño</em>
        </h1>
        <p class="lede">
          Reparte los regalos sin que nadie se saque a sí mismo. Escribe el grupo, sortea y
          deja que cada persona descubra su nombre en privado.
        </p>
      </header>

      <main class="layout">
        <section class="panel" aria-labelledby="group-title">
          <div class="panel-head">
            <div>
              <span class="step">Paso 1</span>
              <h2 id="group-title">El grupo</h2>
            </div>
            <span class="pill">
              {names.length} {names.length === 1 ? 'persona' : 'personas'}
            </span>
          </div>

          <form class="add-form" onSubmit={handleAdd}>
            <label class="sr-only" for="name-input">
              Nombre de la persona
            </label>
            <input
              id="name-input"
              type="text"
              value={draft}
              onInput={(event) => setDraft(event.currentTarget.value)}
              onPaste={handlePaste}
              placeholder="Ana, Beto, Carla…"
              autocomplete="off"
              spellcheck={false}
              maxLength={2000}
              aria-describedby="add-hint"
            />
            <button class="btn btn-primary" type="submit" disabled={draft.trim() === ''}>
              <Icon name="plus" />
              Añadir
            </button>
          </form>

          <p class="hint" id="add-hint">
            Pulsa Enter, separa con comas o pega la lista completa.
          </p>

          <p class={`notice${notice?.tone === 'error' ? ' is-error' : ''}`} aria-live="polite">
            {notice?.text ?? ''}
          </p>

          {names.length > 0 ? (
            <ul class="people">
              {names.map((name, index) => (
                <li class="person" key={name}>
                  <span class="person-index">{String(index + 1).padStart(2, '0')}</span>
                  <span class="person-name">{name}</span>
                  <button
                    type="button"
                    class="person-remove"
                    onClick={() => removeName(name)}
                    aria-label={`Quitar a ${name}`}
                  >
                    <Icon name="close" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p class="empty-list">Todavía no hay nadie. Empieza escribiendo un nombre.</p>
          )}

          <div class="panel-foot">
            <button
              type="button"
              class="btn btn-ghost"
              onClick={clearNames}
              disabled={names.length === 0}
            >
              Vaciar lista
            </button>
            <span class="fineprint">Guardado aquí · editar reinicia el sorteo</span>
          </div>
        </section>

        <section class="panel" aria-labelledby="draw-title">
          <div class="panel-head">
            <div>
              <span class="step">Paso 2</span>
              <h2 id="draw-title">El sorteo</h2>
            </div>
            {pairs && <span class="pill pill-ok">Repartido</span>}
          </div>

          <p class="sr-only" aria-live="polite">
            {pairs
              ? `Sorteo listo entre ${pairs.length} personas. Toca cada nombre para revelar su regalo.`
              : ''}
          </p>

          {pairs ? (
            <div class="results">
              <p class="results-summary">
                <strong>
                  {pairs.length} {pairs.length === 1 ? 'persona' : 'personas'}
                </strong>{' '}
                · cada una regala y recibe exactamente una vez.
              </p>

              <div class="tickets">
                {pairs.map((pair) => {
                  const open = revealed.has(pair.giver)

                  return (
                    <button
                      type="button"
                      key={pair.giver}
                      class={`ticket${open ? ' is-open' : ''}`}
                      onClick={() => toggleReveal(pair.giver)}
                      aria-pressed={open}
                      aria-label={
                        open
                          ? `${pair.giver} le regala a ${pair.receiver}. Toca para ocultar.`
                          : `${pair.giver}: toca para revelar a quién le regala.`
                      }
                    >
                      <span class="ticket-giver">{pair.giver}</span>
                      <span class="ticket-line">
                        <span class="ticket-label">
                          {open ? 'le regala a' : 'toca para revelar'}
                        </span>
                        {open ? (
                          <span class="ticket-recipient">{pair.receiver}</span>
                        ) : (
                          <span class="ticket-hidden" aria-hidden="true">
                            ¿?
                          </span>
                        )}
                      </span>
                    </button>
                  )
                })}
              </div>

              <div class="actions">
                <button type="button" class="btn btn-primary" onClick={handleDraw}>
                  <Icon name="shuffle" />
                  Volver a sortear
                </button>
                <button type="button" class="btn btn-ghost" onClick={toggleAll}>
                  <Icon name={allRevealed ? 'eye-off' : 'eye'} />
                  {allRevealed ? 'Ocultar todo' : 'Revelar todo'}
                </button>
                <button type="button" class="btn btn-ghost" onClick={copyResult}>
                  <Icon name={copied ? 'check' : 'copy'} />
                  {copied ? 'Copiado' : 'Copiar reparto'}
                </button>
              </div>

              <p class="fineprint">
                Copiar muestra el reparto completo: úsalo solo si organizas el intercambio.
              </p>
            </div>
          ) : (
            <div class="empty">
              <span class="ornament">
                <Icon name="gift" />
              </span>
              <p class="empty-title">Listo para el sorteo</p>
              <p class="empty-text">
                {names.length < MIN_PEOPLE
                  ? 'Escribe al menos dos nombres para poder repartir los regalos.'
                  : `${names.length} personas en el grupo. El método de Sattolo creará un único círculo de regalos.`}
              </p>
              <button
                type="button"
                class="btn btn-primary btn-lg"
                onClick={handleDraw}
                disabled={names.length < MIN_PEOPLE}
              >
                <Icon name="shuffle" />
                Sortear los regalos
              </button>
              <p class="fineprint">El sorteo ocurre en tu navegador: nada sale de aquí.</p>
            </div>
          )}
        </section>
      </main>

      <footer class="colophon">
        <div class="method">
          <h2>¿Cómo funciona el método de Sattolo?</h2>
          <p>
            Sattolo recorre la lista desde el final hasta el principio y cambia cada nombre por
            otro anterior elegido al azar. El resultado siempre es un ciclo único: si sigues la
            cadena «le regalo a…», pasas por todas las personas antes de volver al principio. Así
            nadie se saca a sí mismo y no se forman subgrupos que se regalan solo entre ellos.
          </p>
        </div>
        <dl class="facts">
          <div class="fact">
            <dt>Sin autoregalos</dt>
            <dd>El algoritmo nunca deja un nombre en su propia casilla.</dd>
          </div>
          <div class="fact">
            <dt>Ciclo único</dt>
            <dd>Todo el grupo queda conectado en la misma cadena de regalos.</dd>
          </div>
          <div class="fact">
            <dt>Azar justo y local</dt>
            <dd>Usa el generador criptográfico del navegador y no envía nada a ningún sitio.</dd>
          </div>
        </dl>
      </footer>

      <div class={`sparkles${celebrate ? ' is-on' : ''}`} aria-hidden="true">
        <span></span>
        <span></span>
        <span></span>
        <span></span>
        <span></span>
        <span></span>
        <span></span>
        <span></span>
      </div>
    </div>
  )
}

const iconPaths = {
  plus: <path d="M12 5v14M5 12h14" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  check: <path d="m5 12.5 4.5 4.5L19 7" />,
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M15 5.5A1.5 1.5 0 0 0 13.5 4H5.5A1.5 1.5 0 0 0 4 5.5v8A1.5 1.5 0 0 0 5.5 15" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  'eye-off': (
    <>
      <path d="M4 4l16 16" />
      <path d="M9.9 5.9A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3.3 4.1M6.2 8.2A17 17 0 0 0 2.5 12S6 18.5 12 18.5c1.4 0 2.6-.3 3.8-.9" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </>
  ),
  shuffle: (
    <>
      <path d="M3 7h3.5c1.4 0 2.6.7 3.4 1.8l4.2 6.4c.8 1.1 2 1.8 3.4 1.8H21" />
      <path d="m18 4 3 3-3 3" />
      <path d="M3 17h3.5c1.4 0 2.6-.7 3.4-1.8l.6-.9" />
      <path d="m18 14 3 3-3 3" />
      <path d="M14.5 9.5l.6-.9A4.2 4.2 0 0 1 18.5 7H21" />
    </>
  ),
  gift: (
    <>
      <rect x="3" y="8" width="18" height="4.2" rx="1.2" />
      <path d="M4.8 12.2V20a1 1 0 0 0 1 1h12.4a1 1 0 0 0 1-1v-7.8" />
      <path d="M12 8v13" />
      <path d="M12 8S9.8 3.2 7.5 3.2a2.4 2.4 0 0 0 0 4.8H12Zm0 0s2.2-4.8 4.5-4.8a2.4 2.4 0 0 1 0 4.8H12Z" />
    </>
  ),
} as const

type IconName = keyof typeof iconPaths

function Icon({ name }: { name: IconName }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.7"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {iconPaths[name]}
    </svg>
  )
}

function Snowflake({ class: className }: { class?: string }) {
  return (
    <svg
      class={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.1"
      stroke-linecap="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 2.2v19.6M3.5 7.1l17 9.8M20.5 7.1l-17 9.8" />
      <path d="M12 5.4 9.5 3M12 5.4 14.5 3M12 18.6 9.5 21M12 18.6l2.5 2.4" />
      <path d="M5.6 8.2 4.9 5M5.6 8.2 2.3 7.5M18.4 15.8l.7 3.2M18.4 15.8l3.3.7" />
      <path d="M18.4 8.2l.7-3.2M18.4 8.2l3.3-.7M5.6 15.8l-.7 3.2M5.6 15.8l-3.3.7" />
    </svg>
  )
}
