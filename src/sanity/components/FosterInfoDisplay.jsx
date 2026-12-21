import { useEffect, useState } from 'react'
import { useClient } from 'sanity'
import { CopyButton } from './ApplicantInfoDisplay'

export function FosterInfoDisplay(props) {
  const doc = props.document.displayed
  const client = useClient({ apiVersion: '2024-01-01' })
  const [originalId, setOriginalId] = useState('')
  const originalRef = doc?.isDuplicateOf?._ref

  useEffect(() => {
    if (!originalRef) return setOriginalId('')
    client.fetch('*[_id in [$id, $draft]][0].fosterId', { id: originalRef, draft: `drafts.${originalRef}` }).then((id) => setOriginalId(id || ''))
  }, [originalRef, client])

  if (!doc) return null

  const submitted = doc.submittedAt
    ? new Date(doc.submittedAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : ''
  const rows = [
    ['Foster ID', doc.fosterId ? `#${doc.fosterId}` : '', doc.fosterId],
    ['Name', doc.name],
    ['Email', doc.email],
    ['Phone', doc.phone],
    ['City', doc.city],
    ['Cats at home', String(doc.catCount ?? 0)],
    ['Dogs at home', String(doc.dogCount ?? 0)],
    ['Site', doc.locale === 'de' ? 'German' : 'Indian'],
    ['Submitted', submitted],
  ]
  const row = { display: 'flex', marginBottom: '0.5rem', fontSize: '0.9375rem', lineHeight: 1.5 }
  const label = { color: '#666', minWidth: '140px', flexShrink: 0 }

  return (
    <div style={{ padding: '1.5rem', background: '#faf9f7', borderRadius: 8, color: '#333' }}>
      <div style={{ fontWeight: 600, marginBottom: '1rem' }}>Fosterer Information</div>

      {originalRef && (
        <div style={{ background: '#fef3c7', border: '1px solid #f59e0b', borderRadius: 6, padding: '0.75rem 1rem', marginBottom: '1rem', color: '#92400e', fontSize: '0.875rem' }}>
          <strong>Repeat registration.</strong> Original ID <strong>#{originalId}</strong>
          {originalId && <CopyButton value={originalId} />}
        </div>
      )}

      {rows.map(([name, shown, copy]) => (
        <div key={name} style={row}>
          <span style={label}>{name}:</span>
          <span style={{ fontWeight: 500 }}>
            {shown || '—'}
            {shown && <CopyButton value={copy || shown} />}
          </span>
        </div>
      ))}

      <div style={{ marginTop: '1rem', padding: '1rem', background: '#fff', borderRadius: 4, lineHeight: 1.6 }}>
        <div style={{ fontSize: '0.8125rem', color: '#666', marginBottom: '0.5rem' }}>
          Why they want to foster:
          {doc.reason && <CopyButton value={doc.reason} />}
        </div>
        {doc.reason || '—'}
      </div>
    </div>
  )
}
