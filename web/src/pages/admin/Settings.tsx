import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useAuth } from '../../auth/AuthProvider'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { TextField } from '../../components/ui/Field'
import { PageHeader } from '../../components/ui/PageHeader'
import { useToast } from '../../components/ui/Toast'
import { ApiError, api, setCsrfToken, type FieldErrors } from '../../lib/api'
import { useApi } from '../../lib/useApi'

interface SettingsData {
  institution: { name: string; short_name: string; motto: string; address: string; phone: string; email: string; logo_url: string }
  security: { session_idle_minutes: number; session_absolute_hours: number; lockout_threshold: number; lockout_minutes: number }
}

export function Settings() {
  const { can, refresh } = useAuth()
  const canManage = can('settings.manage')
  const { data, error, reload } = useApi<SettingsData>('/settings')

  return (
    <div className="max-w-[45rem]">
      <PageHeader title="Settings" description="Institution details appear on the sign-in page, receipts, invoices and statements." />
      {error && <Alert tone="danger" className="mt-6">{error}</Alert>}
      {!canManage && data && (
        <Alert tone="info" className="mt-6">You can view these settings. Only a Super Administrator can change them.</Alert>
      )}
      {data && (
        <>
          <Section title="Institution" description="Use the official name and contact details exactly as they should print.">
            <InstitutionForm data={data} disabled={!canManage} onSaved={() => { void reload(); void refresh() }} />
          </Section>
          <Section title="Logo" description="Shown on the sign-in page and printed documents. PNG, JPEG or WebP, up to 1 MB. A square crest works best.">
            <LogoForm url={data.institution.logo_url} disabled={!canManage} onSaved={() => { void reload(); void refresh() }} />
          </Section>
          <Section title="Sign-in security" description="Applies to every account, including students.">
            <SecurityForm data={data} disabled={!canManage} onSaved={reload} />
          </Section>
        </>
      )}
    </div>
  )
}

function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="mt-10 grid gap-x-8 gap-y-4 border-t border-line pt-6 first-of-type:border-0 md:grid-cols-[14rem_1fr]">
      <div>
        <h2 className="text-md font-medium">{title}</h2>
        <p className="mt-1 text-sm text-ink-2">{description}</p>
      </div>
      <div>{children}</div>
    </section>
  )
}

function useSave<T extends object>(path: string, onSaved: () => void) {
  const toast = useToast()
  const [errors, setErrors] = useState<FieldErrors>({})
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const save = async (body: T) => {
    setSaving(true)
    setErrors({})
    setError(null)
    try {
      await api.put(path, body)
      toast('Settings saved')
      onSaved()
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors)
        if (Object.keys(err.fieldErrors).length === 0) setError(err.message)
      } else setError('Could not save.')
    } finally {
      setSaving(false)
    }
  }
  return { errors, error, saving, save }
}

function InstitutionForm({ data, disabled, onSaved }: { data: SettingsData; disabled: boolean; onSaved: () => void }) {
  const [form, setForm] = useState(data.institution)
  useEffect(() => setForm(data.institution), [data.institution])
  const { errors, error, saving, save } = useSave<typeof form>('/settings/institution', onSaved)
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value })

  return (
    <form onSubmit={(e: FormEvent) => { e.preventDefault(); void save(form) }} noValidate className="flex flex-col gap-4">
      {error && <Alert tone="danger">{error}</Alert>}
      <TextField label="Institution name" value={form.name} onChange={set('name')} error={errors.name} disabled={disabled} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Short name" value={form.short_name} onChange={set('short_name')} error={errors.short_name} disabled={disabled} hint="Used in the browser tab, e.g. ANMTC" />
        <TextField label="Motto" value={form.motto} onChange={set('motto')} error={errors.motto} disabled={disabled} hint="Optional" />
      </div>
      <TextField label="Postal address" value={form.address} onChange={set('address')} error={errors.address} disabled={disabled} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Accounts Office phone" type="tel" value={form.phone} onChange={set('phone')} error={errors.phone} disabled={disabled} />
        <TextField label="Accounts Office email" type="email" value={form.email} onChange={set('email')} error={errors.email} disabled={disabled} />
      </div>
      {!disabled && (
        <div>
          <Button type="submit" variant="primary" loading={saving}>Save institution details</Button>
        </div>
      )}
    </form>
  )
}

function LogoForm({ url, disabled, onSaved }: { url: string; disabled: boolean; onSaved: () => void }) {
  const toast = useToast()
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)

  const upload = async (file: File) => {
    setError(null)
    if (file.size > 1_048_576) {
      setError('The image is larger than 1 MB.')
      return
    }
    setUploading(true)
    try {
      // Multipart upload: fetch directly so the browser sets the boundary header.
      const token = (await api.get<{ csrf_token: string }>('/auth/csrf')).csrf_token
      setCsrfToken(token)
      const body = new FormData()
      body.append('logo', file)
      const res = await fetch('/api/settings/logo', { method: 'POST', body, credentials: 'same-origin', headers: { 'X-CSRF-Token': token, Accept: 'application/json' } })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.errors?.logo ?? json.message ?? 'Upload failed.')
      toast('Logo updated')
      onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.')
    } finally {
      setUploading(false)
      if (input.current) input.current.value = ''
    }
  }

  return (
    <div className="flex items-start gap-5">
      <div className="flex size-24 shrink-0 items-center justify-center rounded-lg border border-line bg-surface p-2">
        <img src={url} alt="Current logo" className="max-h-full max-w-full object-contain" />
      </div>
      <div className="flex flex-col gap-2">
        {!disabled && (
          <>
            <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" id="logo-input" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
            <Button onClick={() => input.current?.click()} loading={uploading}>Upload new logo</Button>
          </>
        )}
        {error && <p className="text-sm text-danger">{error}</p>}
      </div>
    </div>
  )
}

function SecurityForm({ data, disabled, onSaved }: { data: SettingsData; disabled: boolean; onSaved: () => void }) {
  const toText = (s: SettingsData['security']) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, String(v)])) as Record<keyof SettingsData['security'], string>
  const [form, setForm] = useState(toText(data.security))
  useEffect(() => setForm(toText(data.security)), [data.security])
  const { errors, error, saving, save } = useSave<typeof form>('/settings/security', onSaved)
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value })

  return (
    <form onSubmit={(e: FormEvent) => { e.preventDefault(); void save(form) }} noValidate className="flex flex-col gap-4">
      {error && <Alert tone="danger">{error}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Sign out after inactivity (minutes)" type="number" min={5} max={240} value={form.session_idle_minutes} onChange={set('session_idle_minutes')} error={errors.session_idle_minutes} disabled={disabled} hint="5 to 240" />
        <TextField label="Longest session (hours)" type="number" min={1} max={24} value={form.session_absolute_hours} onChange={set('session_absolute_hours')} error={errors.session_absolute_hours} disabled={disabled} hint="1 to 24" />
        <TextField label="Failed attempts before lockout" type="number" min={3} max={20} value={form.lockout_threshold} onChange={set('lockout_threshold')} error={errors.lockout_threshold} disabled={disabled} hint="3 to 20" />
        <TextField label="Lockout length (minutes)" type="number" min={5} max={1440} value={form.lockout_minutes} onChange={set('lockout_minutes')} error={errors.lockout_minutes} disabled={disabled} hint="5 to 1440" />
      </div>
      {!disabled && (
        <div>
          <Button type="submit" loading={saving}>Save security settings</Button>
        </div>
      )}
    </form>
  )
}
