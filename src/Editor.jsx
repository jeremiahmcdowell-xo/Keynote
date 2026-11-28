import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { FaLock, FaPen } from 'react-icons/fa'
import limits from './content-fields.json'
import './editor.css'

const base = import.meta.env.BASE_URL
const api = base + 'api/'
const publicContentUrl = import.meta.env.VITE_KEYNOTE_PUBLIC_CONTENT_URL
const editorRoute = location.pathname.replace(/\/$/, '') === base + 'edit'
const publicSite = location.hostname.endsWith('.workers.dev') ? 'https://jeremiahmcdowell-xo.github.io/Keynote/' : base
const Edit = createContext({ copy: {} })
const pencilId = field => 'ke-pencil-' + field

async function request(path, method = 'GET', data) {
  const res = await fetch(!editorRoute && path === 'content' && publicContentUrl ? publicContentUrl : api + path, {
    method, cache: 'no-store', credentials: 'same-origin',
    ...(data !== undefined && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
  })
  if (!res.headers.get('content-type')?.includes('application/json')) throw Error('The editor needs its server to save changes.')
  const result = await res.json()
  if (!res.ok) throw Object.assign(Error(result.error || 'Could not complete that action.'), { status: res.status, approvalRequired: result.approvalRequired })
  return result
}

export function Editor({ children }) {
  const [copy, setCopy] = useState({})
  const [revision, setRevision] = useState('')
  const [unlocked, setUnlocked] = useState(false)
  const [configured, setConfigured] = useState(null)
  const [approvalRequired, setApprovalRequired] = useState(false)
  const [localPin, setLocalPin] = useState(false)
  const [confirmPin, setConfirmPin] = useState('')
  const [pin, setPin] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(null)
  const [draft, setDraft] = useState('')
  const pinInput = useRef(null)
  const preview = useRef(null)

  function acceptContent(r) { setCopy(r.copy); setRevision(r.revision) }
  useEffect(() => {
    if (!editorRoute && !publicContentUrl && !import.meta.env.VITE_KEYNOTE_SERVER) return
    request('content').then(acceptContent).catch(e => { if (editorRoute && !e.approvalRequired) setStatus(e.message) })
    if (editorRoute) request('session').then(r => {
      setUnlocked(r.unlocked)
      setLocalPin(r.configured === undefined)
      setConfigured(r.configured ?? true)
    }).catch(e => { setApprovalRequired(Boolean(e.approvalRequired)); setStatus(e.message) })
  }, [])
  useEffect(() => {
    if (preview.current) preview.current.inert = !unlocked
    if (!unlocked && configured !== null) pinInput.current?.focus({ preventScroll: true })
  }, [unlocked, configured])

  function close(restoreFocus = true) {
    const key = editing?.key
    setEditing(null)
    setDraft('')
    if (key && restoreFocus) requestAnimationFrame(() => document.getElementById(pencilId(key))?.focus({ preventScroll: true }))
  }
  async function perform(action) {
    setBusy(true)
    setStatus('')
    try { await action() } catch (e) {
      if (e.status === 401 && unlocked || e.approvalRequired) { setUnlocked(false); close(false) }
      if (e.approvalRequired) setApprovalRequired(true)
      setStatus(e.message === 'Failed to fetch' ? 'The editor server could not be reached.' : e.message)
    } finally { setBusy(false) }
  }

  const active = editorRoute && unlocked
  return <Edit.Provider value={{
    copy, active, editing, draft, busy, status, setDraft,
    open(key, fallback) {
      if (!active || editing || busy || !Object.hasOwn(limits, key)) return
      const original = copy[key] ?? fallback
      setEditing({ key, original })
      setDraft(original)
      setStatus('')
    },
    cancel() { if (!busy) { close(); setStatus('') } },
    save() {
      if (!editing || busy || !draft.trim() || draft.trim() === editing.original.trim()) return
      perform(async () => {
        acceptContent(await request('content', 'PATCH', { key: editing.key, value: draft, revision }))
        close()
        setStatus('Change saved.')
      })
    },
  }}>
    {editorRoute && (unlocked ? <aside className="ke-dock" aria-label="Keynote editor">
      <span role="status">{!editing && status ? status : 'Editing'}</span>
      <button type="button" aria-label="Lock editor" title="Lock editor" disabled={busy || Boolean(editing)} onClick={() => perform(async () => {
        await request('session', 'DELETE'); setUnlocked(false); close(false)
      })}><FaLock size={13} aria-hidden="true" /></button>
    </aside> : <aside className="ke-entry" aria-label="Keynote editor">
      <div className="ke-gate">
        <div className="ke-gate-icon"><FaLock size={16} aria-hidden="true" /></div>
        <h2>{approvalRequired ? 'Approve this browser' : configured === false ? 'Set your editor PIN' : 'Unlock Keynote'}</h2>
        {approvalRequired ? <p>This is a one-time step. After approval, use just your PIN in this browser. <a className="ke-approve" href={base + 'approve'}>Approve browser</a></p> : configured === null ? <p role="status">{status || 'Checking editor access.'}</p> : <form onSubmit={e => { e.preventDefault(); perform(async () => {
          if (!configured) {
            if (pin !== confirmPin) throw Error('The PINs do not match.')
            await request('session', 'POST', { pin, setup: true }); setConfigured(true); setConfirmPin('')
          }
          await request('session', 'POST', { pin }); setPin(''); setUnlocked(true)
          acceptContent(await request('content'))
        }); }}>
          <label htmlFor="ke-pin">{configured ? 'Editor PIN' : 'Choose four digits'}</label>
          <input id="ke-pin" ref={pinInput} type="password" inputMode="numeric" autoComplete={configured ? 'current-password' : 'new-password'} value={pin} onChange={e => setPin(e.target.value)} required pattern={localPin ? '[0-9]{10,32}' : '[0-9]{4}'} maxLength={localPin ? 32 : 4} />
          {!configured && <><label htmlFor="ke-pin-confirm">Confirm PIN</label><input id="ke-pin-confirm" type="password" inputMode="numeric" autoComplete="new-password" value={confirmPin} onChange={e => setConfirmPin(e.target.value)} required pattern="[0-9]{4}" maxLength={4} /></>}
          {status && <p className="ke-error" role="alert">{status}</p>}
          <button className="ke-primary" disabled={busy}>{configured ? 'Unlock' : 'Set PIN'}</button>
        </form>}
        <a href={publicSite}>View public site</a>
      </div>
    </aside>)}
    {editorRoute ? <div ref={preview}>{children}</div> : children}
  </Edit.Provider>
}

function Lines({ text }) {
  return text.split('\n').map((line, i) => <span key={i}>{i > 0 && <br />}{line}</span>)
}

function InlineField({ field, label }) {
  const { draft, editing, busy, status, setDraft, save, cancel } = useContext(Edit)
  const input = useRef(null)
  const singleLine = field.startsWith('home.') && field !== 'home.summary' ||
    ['about.age', 'about.status', 'about.location', 'vision.signature'].includes(field)
  useLayoutEffect(() => {
    input.current?.focus({ preventScroll: true })
    input.current?.setSelectionRange(input.current.value.length, input.current.value.length)
  }, [])
  useLayoutEffect(() => {
    const el = input.current
    if (singleLine || !el || CSS.supports('field-sizing', 'content')) return
    const fit = () => {
      el.style.height = 'auto'
      el.style.height = Math.min(el.scrollHeight + 2, window.innerHeight * 0.5) + 'px'
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [draft, singleLine])
  const props = {
    ref: input, 'aria-label': 'Edit ' + label, value: draft, readOnly: busy, maxLength: limits[field],
    onChange: e => setDraft(e.target.value),
  }
  return <span className="ke-inline" onKeyDown={e => {
    if (e.key === 'Escape') { e.preventDefault(); cancel() }
    if (e.key === 'Enter' && !e.nativeEvent.isComposing && (e.ctrlKey || e.metaKey || (singleLine && e.target === input.current))) {
      e.preventDefault(); save()
    }
  }}>
    {singleLine ? <input className="ke-value" type="text" {...props} /> : <textarea className="ke-value" rows={2} {...props} />}
    {status && <span role="alert" className="ke-error">{status}</span>}
    <span className="ke-actions">
      <button type="button" onClick={cancel} disabled={busy}>Cancel</button>
      <button type="button" className="ke-primary" onClick={save} disabled={busy || !draft.trim() || draft.trim() === editing.original.trim()}>{busy ? 'Saving...' : 'Save'}</button>
    </span>
  </span>
}

export function Copy({ field, label, children }) {
  const { copy, active, open, editing, busy } = useContext(Edit)
  const original = String(children)
  const value = copy[field] ?? original
  if (!active) return <Lines text={value} />
  if (editing?.key === field) return <InlineField field={field} label={label} />
  // Bind the icon to the final word without putting a separate button on a new line.
  const tail = value.match(/\S{1,22}(?=\s*$)/)?.[0] || ''
  const index = tail ? value.lastIndexOf(tail) : value.length
  return <span className="ke-editable"><Lines text={value.slice(0, index)} /><span className="ke-tail">{value.slice(index)}<button
    id={pencilId(field)} type="button" className="ke-pencil"
    aria-label={'Edit ' + label} title={'Edit ' + label} disabled={Boolean(editing) || busy}
    onClick={() => open(field, original)}><FaPen size={11} aria-hidden="true" /></button></span></span>
}
