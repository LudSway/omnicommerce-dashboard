'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { api, ApiError } from '@/lib/api';
import { PageHeader } from '@/components/page-header';

type DocType = 'IDENTITY' | 'BUSINESS_REGISTRATION' | 'PROOF_OF_ADDRESS';
type DocumentRow = { id: string; type: DocType; objectKey: string; fileName: string; contentType: string; sizeBytes: number; status: string; uploadedAt?: string | null };
type UploadResponse = { document: { id: string; documentRef: string }; uploadUrl: string; method: 'PUT'; requiredHeaders: Record<string,string> };
type BusinessProfile = { name: string; countryCode: string; email: string; phone?: string | null; address?: string | null; verificationStatus: string };
type ApplicationForm = {
  legalBusinessName: string; country: string; businessType: string; registrationNumber: string;
  ownerFullName: string; ownerEmail: string; ownerPhone: string; operatingAddress: string;
  websiteOrSocialUrl: string; settlementName: string; settlementProvider: string;
  settlementAccountLast4: string; supplierCountries: string; logisticsProviders: string;
  identityDocumentRef: string; businessDocumentRef: string; proofOfAddressRef: string;
};
const EMPTY_FORM: ApplicationForm = {
  legalBusinessName: '', country: '', businessType: 'SOCIAL_COMMERCE_SELLER', registrationNumber: '',
  ownerFullName: '', ownerEmail: '', ownerPhone: '', operatingAddress: '', websiteOrSocialUrl: '',
  settlementName: '', settlementProvider: '', settlementAccountLast4: '', supplierCountries: '',
  logisticsProviders: '', identityDocumentRef: '', businessDocumentRef: '', proofOfAddressRef: '',
};
const TYPES: { type: DocType; title: string; description: string }[] = [
  { type: 'IDENTITY', title: 'Owner identity document', description: 'A clear government-issued identity document for the owner or authorised representative.' },
  { type: 'BUSINESS_REGISTRATION', title: 'Business registration', description: 'Registration certificate or other applicable business evidence. Optional for individual sellers where not applicable.' },
  { type: 'PROOF_OF_ADDRESS', title: 'Proof of operating address', description: 'A recent document that supports the business operating address.' },
];

export default function VerificationDocumentsPage() {
  const { businessId, staff } = useAuth();
  const [files, setFiles] = useState<Partial<Record<DocType, File>>>({});
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [business, setBusiness] = useState<BusinessProfile | null>(null);
  const [form, setForm] = useState<ApplicationForm>(EMPTY_FORM);
  const [busy, setBusy] = useState<DocType | 'SUBMIT' | ''>('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    if (!businessId) return;
    try {
      const [docs, profile] = await Promise.all([
        api.get<DocumentRow[]>(`/businesses/${businessId}/verification/documents`),
        api.get<BusinessProfile>(`/businesses/${businessId}`),
      ]);
      setDocuments(docs);
      setBusiness(profile);
      setForm(current => ({
        ...current,
        legalBusinessName: current.legalBusinessName || profile.name,
        country: current.country || profile.countryCode,
        ownerEmail: current.ownerEmail || profile.email,
        ownerPhone: current.ownerPhone || profile.phone || '',
        operatingAddress: current.operatingAddress || profile.address || '',
      }));
    } catch (e) { setError(e instanceof ApiError ? e.message : 'Unable to load verification information'); }
  }, [businessId]);

  useEffect(() => { void load(); }, [load]);

  async function upload(type: DocType) {
    if (!businessId || !files[type]) return;
    const file = files[type]!;
    setError(''); setMessage('');
    if (file.size < 1 || file.size > 10 * 1024 * 1024) { setError('Each file must be no larger than 10 MB.'); return; }
    if (!['application/pdf','image/jpeg','image/png'].includes(file.type)) { setError('Use a PDF, JPEG or PNG file.'); return; }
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
    } catch (e) { setError(e instanceof ApiError ? e.message : e instanceof Error ? e.message : 'Upload failed'); }
    finally { setBusy(''); }
  }

  function update<K extends keyof ApplicationForm>(key: K, value: ApplicationForm[K]) {
    setForm(current => ({ ...current, [key]: value }));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!businessId) return;
    setError(''); setMessage(''); setBusy('SUBMIT');
    try {
      await api.post(`/businesses/${businessId}/verification`, {
        legalBusinessName: form.legalBusinessName,
        country: form.country,
        businessType: form.businessType,
        registrationNumber: form.registrationNumber || undefined,
        ownerFullName: form.ownerFullName,
        ownerEmail: form.ownerEmail,
        ownerPhone: form.ownerPhone,
        operatingAddress: form.operatingAddress,
        websiteOrSocialUrl: form.websiteOrSocialUrl || undefined,
        settlementName: form.settlementName || undefined,
        settlementProvider: form.settlementProvider || undefined,
        settlementAccountLast4: form.settlementAccountLast4 || undefined,
        supplierCountries: form.supplierCountries.split(',').map(v=>v.trim()).filter(Boolean),
        logisticsProviders: form.logisticsProviders.split(',').map(v=>v.trim()).filter(Boolean),
        identityDocumentRef: form.identityDocumentRef,
        businessDocumentRef: form.businessDocumentRef || undefined,
        proofOfAddressRef: form.proofOfAddressRef || undefined,
      });
      setMessage('Your verification application has been submitted for review.');
      await load();
    } catch (e) { setError(e instanceof ApiError ? e.message : 'Unable to submit your application'); }
    finally { setBusy(''); }
  }

  const uploaded = (type: DocType) => documents.filter(d => d.type === type && d.status === 'UPLOADED');
  const field = (label: string, key: keyof ApplicationForm, required = false, placeholder = '') => (
    <label className="block"><span className="label">{label}{required ? ' *' : ''}</span><input className="input" value={String(form[key])} onChange={e=>update(key,e.target.value)} placeholder={placeholder} required={required} /></label>
  );

  return <>
    <PageHeader title="Merchant verification" subtitle="Submit your business information and supporting documents for review" />
    <div className="max-w-4xl space-y-5 p-8">
      <div className="rounded-sm border border-gold/30 bg-gold-light p-4">
        <p className="text-sm font-semibold text-text">Private document handling</p>
        <p className="mt-1 text-sm text-text-muted">Files are uploaded directly to private storage using a temporary upload link. They are not published on your storefront. Only authorised reviewers in your country can request temporary access during review.</p>
        {business && <p className="mt-2 text-xs text-text-muted">Current verification status: <strong>{business.verificationStatus.replaceAll('_',' ')}</strong></p>}
      </div>
      {error && <div className="rounded-sm bg-danger-light px-4 py-3 text-sm text-danger">{error}</div>}
      {message && <div className="rounded-sm bg-ok-light px-4 py-3 text-sm text-ok">{message}</div>}

      <section className="card space-y-4 p-5">
        <div><h2 className="font-display font-semibold text-text">1. Supporting documents</h2><p className="mt-1 text-sm text-text-muted">Upload the documents first. The application can only be submitted after the identity document is verified in storage.</p></div>
        {TYPES.map(item => {
          const existing = uploaded(item.type);
          const selectedKey = item.type === 'IDENTITY' ? 'identityDocumentRef' : item.type === 'BUSINESS_REGISTRATION' ? 'businessDocumentRef' : 'proofOfAddressRef';
          return <div key={item.type} className="space-y-3 rounded-sm border border-border p-4">
            <div><h3 className="text-sm font-semibold text-text">{item.title}</h3><p className="mt-1 text-xs text-text-muted">{item.description}</p></div>
            {existing.map(doc => <label key={doc.id} className="flex flex-wrap items-center gap-2 rounded-sm bg-ok-light px-3 py-2 text-sm"><input type="radio" name={selectedKey} checked={form[selectedKey]===doc.objectKey} onChange={()=>update(selectedKey,doc.objectKey)} /><span className="min-w-0 flex-1 break-all text-text">{doc.fileName}</span><span className="text-xs font-medium text-ok">Verified upload</span></label>)}
            <div className="flex flex-wrap items-center gap-3">
              <input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" className="block max-w-full text-sm text-text-muted file:mr-3 file:rounded-sm file:border-0 file:bg-canvas file:px-3 file:py-2 file:text-xs file:font-medium file:text-text" onChange={e=>setFiles(current=>({...current,[item.type]:e.target.files?.[0]}))} />
              <button type="button" className="btn-gold" disabled={!files[item.type] || busy !== ''} onClick={()=>void upload(item.type)}>{busy===item.type?'Uploading…':'Upload file'}</button>
            </div>
          </div>;
        })}
        <p className="text-xs text-text-faint">Maximum 10 MB per file. Accepted formats: PDF, JPEG and PNG. Selecting a document below attaches it to your application.</p>
      </section>

      <form onSubmit={submit} className="card space-y-5 p-5">
        <div><h2 className="font-display font-semibold text-text">2. Business and owner information</h2><p className="mt-1 text-sm text-text-muted">Tell us who operates the business and how it can be contacted.</p></div>
        <div className="grid gap-4 sm:grid-cols-2">
          {field('Legal / trading business name','legalBusinessName',true)}
          <label className="block"><span className="label">Merchant type *</span><select className="input" value={form.businessType} onChange={e=>update('businessType',e.target.value)}><option value="REGISTERED_BUSINESS">Registered business</option><option value="INDIVIDUAL_MERCHANT">Individual merchant</option><option value="SOCIAL_COMMERCE_SELLER">Social commerce seller</option></select></label>
          {field('Country code','country',true,'e.g. TG or NG')}
          {field('Registration number','registrationNumber',false,'If applicable')}
          {field('Owner / representative full name','ownerFullName',true)}
          {field('Owner email','ownerEmail',true)}
          {field('Owner phone','ownerPhone',true)}
          {field('Operating address','operatingAddress',true)}
          {field('Website or social profile URL','websiteOrSocialUrl',false,'https://…')}
          {field('Supplier countries','supplierCountries',false,'Comma-separated, e.g. CN, TG')}
          {field('Logistics providers','logisticsProviders',false,'Comma-separated')}
        </div>
        <div><h3 className="text-sm font-semibold text-text">Settlement information (optional)</h3><div className="mt-3 grid gap-4 sm:grid-cols-3">{field('Account holder name','settlementName')}{field('Bank / mobile money provider','settlementProvider')}{field('Account last four digits','settlementAccountLast4')}</div></div>
        <div className="rounded-sm bg-canvas p-3 text-xs text-text-muted">Selected identity document: {documents.find(d=>d.objectKey===form.identityDocumentRef)?.fileName ?? 'Not selected — required'}</div>
        <button type="submit" className="btn-gold" disabled={busy!=='' || !form.identityDocumentRef}>{busy==='SUBMIT'?'Submitting…':'Submit verification application'}</button>
      </form>
      <p className="text-xs text-text-faint">Signed-in account: {staff?.email}. Uploading documents does not itself approve your merchant account. A reviewer will assess the submitted information.</p>
    </div>
  </>;
}
