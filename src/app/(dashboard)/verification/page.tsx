'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { api, ApiError } from '@/lib/api';
import { PageHeader } from '@/components/page-header';

type DocType = 'IDENTITY' | 'BUSINESS_REGISTRATION' | 'PROOF_OF_ADDRESS';
type DocumentRow = { id: string; type: DocType; fileName: string; contentType: string; sizeBytes: number; status: string; uploadedAt?: string | null };
type UploadResponse = { document: { id: string; documentRef: string }; uploadUrl: string; method: 'PUT'; requiredHeaders: Record<string,string> };
const TYPES: { type: DocType; title: string; description: string }[] = [
  { type: 'IDENTITY', title: 'Owner identity document', description: 'A clear government-issued identity document for the owner or authorised representative.' },
  { type: 'BUSINESS_REGISTRATION', title: 'Business registration', description: 'Registration certificate or other applicable business evidence. Optional for individual sellers where not applicable.' },
  { type: 'PROOF_OF_ADDRESS', title: 'Proof of operating address', description: 'A recent document that supports the business operating address.' },
];

export default function VerificationDocumentsPage() {
  const { businessId, staff } = useAuth();
  const [files, setFiles] = useState<Partial<Record<DocType, File>>>({});
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [busy, setBusy] = useState<DocType | ''>('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    if (!businessId) return;
    try { setDocuments(await api.get<DocumentRow[]>(`/businesses/${businessId}/verification/documents`)); }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Unable to load verification documents'); }
  }, [businessId]);

  useEffect(() => { void load(); }, [load]);

  async function upload(type: DocType) {
    if (!businessId || !files[type]) return;
    const file = files[type]!;
    setError(''); setMessage('');
    if (file.size < 1 || file.size > 10 * 1024 * 1024) {
      setError('Each file must be no larger than 10 MB.');
      return;
    }
    if (!['application/pdf','image/jpeg','image/png'].includes(file.type)) {
      setError('Use a PDF, JPEG or PNG file.');
      return;
    }
    setBusy(type);
    try {
      const prepared = await api.post<UploadResponse>(`/businesses/${businessId}/verification/documents/upload-url`, {
        type, fileName: file.name, contentType: file.type, sizeBytes: file.size,
      });
      const uploaded = await fetch(prepared.uploadUrl, { method: prepared.method, headers: prepared.requiredHeaders, body: file });
      if (!uploaded.ok) throw new Error('The file could not be uploaded to secure storage. Please try again.');
      await api.post(`/businesses/${businessId}/verification/documents/${prepared.document.id}/complete`);
      setFiles(current => ({ ...current, [type]: undefined }));
      setMessage(`${file.name} uploaded and verified successfully.`);
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : e instanceof Error ? e.message : 'Upload failed');
    } finally { setBusy(''); }
  }

  return <>
    <PageHeader title="Verification documents" subtitle="Upload the supporting documents for your merchant verification review" />
    <div className="max-w-3xl space-y-5 p-8">
      <div className="rounded-sm border border-gold/30 bg-gold-light p-4">
        <p className="text-sm font-semibold text-text">Private document handling</p>
        <p className="mt-1 text-sm text-text-muted">Files are uploaded directly to private storage using a temporary upload link. They are not published on your storefront. Only authorised reviewers in your country can request temporary access during review.</p>
      </div>
      {error && <div className="rounded-sm bg-danger-light px-4 py-3 text-sm text-danger">{error}</div>}
      {message && <div className="rounded-sm bg-ok-light px-4 py-3 text-sm text-ok">{message}</div>}
      {TYPES.map(item => {
        const existing = documents.filter(d => d.type === item.type && d.status === 'UPLOADED');
        return <section key={item.type} className="card space-y-3 p-5">
          <div><h2 className="font-display font-semibold text-text">{item.title}</h2><p className="mt-1 text-sm text-text-muted">{item.description}</p></div>
          {existing.map(doc => <div key={doc.id} className="flex flex-wrap items-center justify-between gap-2 rounded-sm bg-ok-light px-3 py-2 text-sm"><span className="break-all text-text">{doc.fileName}</span><span className="text-xs font-medium text-ok">Uploaded and verified</span></div>)}
          <div className="flex flex-wrap items-center gap-3">
            <input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" className="block max-w-full text-sm text-text-muted file:mr-3 file:rounded-sm file:border-0 file:bg-canvas file:px-3 file:py-2 file:text-xs file:font-medium file:text-text" onChange={e=>setFiles(current=>({...current,[item.type]:e.target.files?.[0]}))} />
            <button className="btn-gold" disabled={!files[item.type] || busy !== '' || (item.type !== 'IDENTITY' && existing.length > 0)} onClick={()=>void upload(item.type)}>{busy===item.type?'Uploading…':existing.length>0?'Document uploaded':'Upload document'}</button>
          </div>
          {documents.some(d=>d.type===item.type && d.status==='PENDING_UPLOAD') && <p className="text-xs text-warn">A previous upload is still pending confirmation. If it did not complete, try uploading the file again.</p>}
        </section>;
      })}
      <p className="text-xs text-text-faint">Signed-in account: {staff?.email}. Maximum file size: 10 MB. Accepted formats: PDF, JPEG and PNG. Uploading a file does not itself approve your merchant account.</p>
    </div>
  </>;
}
