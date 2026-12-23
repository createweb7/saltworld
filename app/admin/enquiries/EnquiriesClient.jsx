'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Download, Mail, MessageCircle, Phone } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import AdminShell, { PageHeader, AdminSection } from '@/components/admin/shell';
import { SimpleTable, Tabs, Drawer } from '@/components/admin/primitives';
import { formatDateTime, formatRelative } from '@/lib/date';
import { ENQUIRY_STATUSES } from '@/lib/enquiry';

const LABEL = { new: 'New', contacted: 'Contacted', closed: 'Closed', spam: 'Spam' };
const FORM = { newsletter: 'Newsletter, footer', contact: 'Contact page', 'corporate-band': 'Team enquiry, home page', 'salt-room-business': 'Open a salt room page', website: 'Old website form' };
const action = 'inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-border text-[12.5px] font-medium hover:bg-muted';

function downloadCsv(rows) {
  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = ['Email,Signed up', ...rows.map((r) => [cell(r.email), cell(new Date(r.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }))].join(','))].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = `saltworld-newsletter-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

async function load() {
  const r = await fetch('/api/admin/enquiries');
  if (r.status === 403) throw new Error('Your role can’t view enquiries.');
  if (!r.ok) throw new Error('Could not load enquiries. Please refresh.');
  return r.json();
}

export default function EnquiriesClient({ user }) {
  const [tab, setTab] = useState('new');
  const [view, setView] = useState(useSearchParams()?.get('view') === 'newsletter' ? 'newsletter' : 'enquiries');
  const [openId, setOpenId] = useState(null);
  const [saving, setSaving] = useState(false);
  const q = useQuery({ queryKey: ['enquiries'], queryFn: load, retry: false });
  const everything = q.data || [];
  // Newsletter sign-ups live in the same table but are a list, not a to-do.
  const subscribers = everything.filter((r) => r.source === 'newsletter');
  const all = everything.filter((r) => r.source !== 'newsletter');
  const rows = all.filter((r) => (r.status || 'new') === tab);
  const open = all.find((r) => r.id === openId);

  const setStatus = async (status) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/enquiries/${open.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) });
      if (!res.ok) throw new Error(res.status === 403 ? 'Your role can’t change enquiries.' : 'Could not save');
      await q.refetch();
      toast.success(`Marked as ${LABEL[status].toLowerCase()}`);
    } catch (e) { toast.error(e.message); }
    setSaving(false);
  };

  const columns = [
    { key: 'name', label: 'From', render: (r) => <div><div className="font-medium">{r.name}</div><div className="text-[11.5px] text-muted-foreground break-all">{r.phone || r.email}</div></div> },
    { key: 'topic', label: 'Topic', className: 'hidden md:table-cell', render: (r) => r.topic || FORM[r.source] || 'Enquiry' },
    { key: 'message', label: 'Message', className: 'hidden md:table-cell', render: (r) => <div className="max-w-[420px] truncate text-muted-foreground">{r.message || 'No message'}</div> },
    { key: 'createdAt', label: 'Received', render: (r) => formatRelative(r.createdAt) },
  ];

  return (
    <AdminShell user={user} title="Enquiries">
      <PageHeader eyebrow="Operate" title="Enquiries" subtitle="Messages from the contact page and the team enquiry form, and newsletter sign-ups from the footer." />
      <AdminSection>
        <div className="mb-4">
          <Tabs active={view} onChange={setView} items={[{ key: 'enquiries', label: 'Enquiries', count: all.length }, { key: 'newsletter', label: 'Newsletter', count: subscribers.length }]} />
        </div>
        {view === 'newsletter' ? (
          <>
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-[12.5px] text-muted-foreground">{subscribers.length} subscriber{subscribers.length === 1 ? '' : 's'}</p>
              <button type="button" disabled={!subscribers.length} onClick={() => downloadCsv(subscribers)} className={`${action} disabled:opacity-50`}>
                <Download className="h-3.5 w-3.5" /> Download CSV
              </button>
            </div>
            {q.error
              ? <p role="alert" className="py-10 text-center text-[13px] text-red-700">{q.error.message}</p>
              : <SimpleTable isLoading={q.isLoading} rows={subscribers} empty="No newsletter sign-ups yet."
                  columns={[
                    { key: 'email', label: 'Email', render: (r) => <a href={`mailto:${r.email}`} className="break-all hover:underline">{r.email}</a> },
                    { key: 'createdAt', label: 'Signed up', render: (r) => formatDateTime(r.createdAt) },
                  ]} />}
          </>
        ) : (<>
        <div className="mb-4">
          <Tabs active={tab} onChange={setTab} items={ENQUIRY_STATUSES.map((s) => ({ key: s, label: LABEL[s], count: all.filter((r) => (r.status || 'new') === s).length }))} />
        </div>
        {q.error
          ? <p role="alert" className="py-10 text-center text-[13px] text-red-700">{q.error.message}</p>
          : <SimpleTable columns={columns} rows={rows} isLoading={q.isLoading} onRowClick={(r) => setOpenId(r.id)} empty="Nothing here." />}
        </>)}
      </AdminSection>

      <Drawer open={!!open} onClose={() => setOpenId(null)} eyebrow={open && (FORM[open.source] || 'Website')} title={open?.name}
        footer={open && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[12px] text-muted-foreground mr-1">Status</span>
            {ENQUIRY_STATUSES.map((s) => (
              <button key={s} type="button" disabled={saving} aria-pressed={open.status === s} onClick={() => setStatus(s)}
                className={`h-8 px-3 rounded-md text-[12.5px] font-medium border disabled:opacity-60 ${open.status === s ? 'bg-foreground text-background border-foreground' : 'border-border hover:bg-muted'}`}>{LABEL[s]}</button>
            ))}
          </div>
        )}>
        {open && (
          <div className="space-y-5 text-[13.5px]">
            <div className="flex flex-wrap gap-2">
              {open.phone && <a className={action} href={`tel:${open.phone}`}><Phone className="h-3.5 w-3.5" /> Call</a>}
              {open.phone && <a className={action} href={`https://wa.me/${open.phone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer"><MessageCircle className="h-3.5 w-3.5" /> WhatsApp</a>}
              <a className={action} href={`mailto:${open.email}`}><Mail className="h-3.5 w-3.5" /> Email</a>
            </div>
            <dl className="grid grid-cols-[110px_1fr] gap-y-2">
              {[['Phone', open.phone], ['Email', open.email], ['Topic', open.topic], ['Company', open.company], ['Team size', open.teamSize], ['Received', formatDateTime(open.createdAt)]]
                .filter(([, v]) => v).map(([k, v]) => [<dt key={k} className="text-muted-foreground">{k}</dt>, <dd key={`${k}-v`} className="break-words min-w-0">{v}</dd>])}
            </dl>
            <p className="whitespace-pre-line break-words leading-6 border-t border-border pt-4">{open.message || 'No message.'}</p>
          </div>
        )}
      </Drawer>
    </AdminShell>
  );
}
