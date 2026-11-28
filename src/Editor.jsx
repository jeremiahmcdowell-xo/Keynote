import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { FaPen } from 'react-icons/fa'
import limits from './content-fields.json'
import './editor.css'

const base = import.meta.env.BASE_URL
const api = base + 'api/'
const publicContentUrl = import.meta.env.VITE_KEYNOTE_PUBLIC_CONTENT_URL
const editorRoute = location.pathname.replace(/\/$/, '') === base + 'edit'
const Edit = createContext({ copy: {} })

async function request(path, method = 'GET', data) {
  const res = await fetch(!editorRoute && path === 'content' && publicContentUrl ? publicContentUrl : api + path, {
    method, cache: 'no-store', credentials: 'same-origin',
    ...(data !== undefined && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
  })
  if (!res.headers.get('content-type')?.includes('application/json')) throw Error('The editor needs its server to save changes.')
  const result = await res.json()
  if (!res.ok) throw Object.assign(Error(result.error || 'Could not complete that action.'), { status: res.status })
  return result
}

export function Editor({ children }) {
  const [copy, setCopy] = useState({})
  const [revision, setRevision] = useState('')
  const [unlocked, setUnlocked] = useState(false)
  const [configured, setConfigured] = useState(null)
  const [confirmPin, setConfirmPin] = useState('')
  const [pin, setPin] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(null)
  const [draft, setDraft] = useState('')
  const input = useRef(null)
  const activator = useRef(null)
  useEffect(() => {
    if (!editorRoute && !publicContentUrl && !import.meta.env.VITE_KEYNOTE_SERVER) return
    request('content').then(r => { setCopy(r.copy); setRevision(r.revision) })
      .catch(e => { if (editorRoute) setStatus(e.message) })
    if (editorRoute) request('session').then(r => { setUnlocked(r.unlocked); setConfigured(r.configured ?? true) }).catch(e => setStatus(e.message))
  }, [])
  useEffect(() => { if (editing) input.current?.focus() }, [editing])
  function close() {
    setEditing(null)
    setDraft('')
    activator.current?.focus()
  }
  async function perform(action) {
    setBusy(true)
    setStatus('')
    try { await action() } catch (e) {
      if (e.status === 401 && unlocked) { setUnlocked(false); close() }
      setStatus(e.message === 'Failed to fetch' ? 'The editor server could not be reached.' : e.message)
    } finally { setBusy(false) }
  }
  return <Edit.Provider value={{ copy, active: editorRoute && unlocked, open(key, label, fallback, target) {
    if (!Object.hasOwn(limits, key)) return
    activator.current = target
    setEditing({ key, label })
    setDraft(copy[key] ?? fallback)
    setStatus('')
  } }}>
    {editorRoute && <aside className="ke-toolbar" aria-label="Keynote editor">
      <a href={base}>View site</a>
      {unlocked ? <>
        <span>Edit mode: hover, tap or tab to a pencil.</span>
        <button type="button" disabled={busy} onClick={() => perform(async () => {
          await request('session', 'DELETE'); setUnlocked(false); close()
        })}>Lock editor</button>
      </> : configured === null ? <span>Checking editor access…</span> : <form onSubmit={e => { e.preventDefault(); perform(async () => {
        if (!configured) {
          if (pin !== confirmPin) throw Error('The PINs do not match.')
          await request('session', 'POST', { pin, setup: true }); setConfigured(true); setConfirmPin('')
        }
        await request('session', 'POST', { pin }); setPin(''); setUnlocked(true)
        const r = await request('content'); setCopy(r.copy); setRevision(r.revision)
      }); }}>
        <label htmlFor="ke-pin">{configured ? 'Editor PIN' : 'Choose your four-digit PIN'}</label>
        <input id="ke-pin" type="password" inputMode="numeric" autoComplete="current-password" value={pin} onChange={e => setPin(e.target.value)} required pattern="[0-9]{4}" maxLength={4} />
        {!configured && <><label htmlFor="ke-pin-confirm">Confirm PIN</label><input id="ke-pin-confirm" type="password" inputMode="numeric" autoComplete="new-password" value={confirmPin} onChange={e => setConfirmPin(e.target.value)} required pattern="[0-9]{4}" maxLength={4} /></>}
        <button disabled={busy}>{configured ? 'Unlock' : 'Set PIN'}</button>
      </form>}
      {!editing && <span role="status">{status}</span>}
    </aside>}
    {children}
    {editing && <div className="ke-overlay">
      <dialog open aria-modal="true" aria-labelledby="ke-edit-label" onKeyDown={e => {
        if (e.key === 'Escape' && !busy) { e.preventDefault(); close() }
        if (e.key === 'Tab') {
          const focusable = [...e.currentTarget.querySelectorAll('textarea,button:not([disabled])')]
          if (e.shiftKey && e.target === focusable[0]) { e.preventDefault(); focusable.at(-1)?.focus() }
          else if (!e.shiftKey && e.target === focusable.at(-1)) { e.preventDefault(); focusable[0]?.focus() }
        }
      }}>
        <form onSubmit={e => { e.preventDefault(); perform(async () => {
          const r = await request('content', 'PATCH', { key: editing.key, value: draft, revision })
          setCopy(r.copy); setRevision(r.revision); close(); setStatus('Saved to the site.')
        }); }}>
          <label id="ke-edit-label" htmlFor="ke-value">Edit {editing.label}</label>
          <textarea id="ke-value" ref={input} rows={5} value={draft} onChange={e => setDraft(e.target.value)} maxLength={limits[editing.key]} required />
          <p role="status">{status}</p>
          <div className="ke-actions">
            <button type="button" onClick={close} disabled={busy}>Cancel</button>
            <button disabled={busy || !draft.trim()}>Save to site</button>
          </div>
        </form>
      </dialog>
    </div>}
  </Edit.Provider>
}

export function Copy({ field, label, children }) {
  const { copy, active, open } = useContext(Edit)
  const original = String(children)
  return <>{(copy[field] ?? original).split('\n').map((line, i) => <span key={i}>{i > 0 && <br />}{line}</span>)}{active && <button type="button" className="ke-pencil"
    aria-label={'Edit ' + label} title={'Edit ' + label}
    onClick={e => open(field, label, original, e.currentTarget)}><FaPen size={12} aria-hidden="true" /></button>}</>
}
