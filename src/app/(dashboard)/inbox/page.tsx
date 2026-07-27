'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { api, ApiError } from '@/lib/api';
import { Conversation, Channel } from '@/lib/types';
import { PageHeader } from '@/components/page-header';

const CHANNEL_LABEL: Record<Channel, string> = {
  WHATSAPP: 'WhatsApp',
  INSTAGRAM: 'Instagram',
  FACEBOOK_MESSENGER: 'Messenger',
};

function timeAgo(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function InboxPage() {
  const { businessId } = useAuth();
  const [conversations, setConversations] = useState<Conversation[] | null>(null);
  const [showResolved, setShowResolved] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Conversation | null>(null);
  const [error, setError] = useState<string | null>(null);

  function loadList() {
    if (!businessId) return;
    api
      .get<Conversation[]>(`/businesses/${businessId}/conversations?isResolved=${showResolved}`)
      .then(setConversations)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load conversations'));
  }

  function loadSelected(id: string) {
    if (!businessId) return;
    api
      .get<Conversation>(`/businesses/${businessId}/conversations/${id}`)
      .then(setSelected)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load conversation'));
  }

  useEffect(loadList, [businessId, showResolved]);
  useEffect(() => {
    if (selectedId) loadSelected(selectedId);
  }, [selectedId]);

  return (
    <>
      <PageHeader title="Inbox" subtitle="Every customer conversation, in one place" />

      <div className="flex h-[calc(100vh-89px)]">
        {/* Conversation list */}
        <div className="w-80 shrink-0 border-r border-border flex flex-col">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <span className="text-xs font-medium text-text-muted uppercase tracking-wide">
              {showResolved ? 'Resolved' : 'Open'}
            </span>
            <button
              className="text-xs text-forest underline"
              onClick={() => setShowResolved((v) => !v)}
            >
              {showResolved ? 'Show open' : 'Show resolved'}
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            {conversations === null && <p className="text-text-muted text-sm px-4 py-6">Loading…</p>}
            {conversations?.length === 0 && (
              <div className="px-4 py-6 text-sm text-text-muted">
                <p className="mb-2">No {showResolved ? 'resolved' : 'open'} conversations yet.</p>
                <p className="text-xs">
                  Conversations appear here once a channel's webhook is connected and a customer messages
                  in.
                </p>
              </div>
            )}
            {conversations?.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedId(c.id)}
                className={`w-full text-left px-4 py-3 border-b border-border hover:bg-paper transition-colors ${
                  selectedId === c.id ? 'bg-paper' : ''
                }`}
              >
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-sm font-medium text-text truncate">
                    {c.customer?.name ?? 'Unknown customer'}
                  </span>
                  <span className="text-[10px] text-text-faint shrink-0 ml-2">{timeAgo(c.updatedAt)}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] uppercase font-medium text-gold-dark bg-gold-light px-1.5 py-0.5 rounded-sm">
                    {CHANNEL_LABEL[c.channel]}
                  </span>
                  {c.messages?.[0] && (
                    <span className="text-xs text-text-muted truncate">{c.messages[0].body}</span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Thread */}
        <div className="flex-1 min-w-0">
          {!selected ? (
            <div className="h-full flex items-center justify-center text-text-muted text-sm">
              Select a conversation
            </div>
          ) : (
            <ThreadView
              conversation={selected}
              businessId={businessId!}
              onChange={() => {
                loadSelected(selected.id);
                loadList();
              }}
            />
          )}
        </div>
      </div>
    </>
  );
}

function ThreadView({
  conversation,
  businessId,
  onChange,
}: {
  conversation: Conversation;
  businessId: string;
  onChange: () => void;
}) {
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendReply(e: FormEvent) {
    e.preventDefault();
    if (!reply.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await api.post(`/businesses/${businessId}/conversations/${conversation.id}/reply`, { body: reply });
      setReply('');
      onChange();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not send reply');
    } finally {
      setBusy(false);
    }
  }

  async function toggleResolved() {
    setBusy(true);
    try {
      await api.patch(
        `/businesses/${businessId}/conversations/${conversation.id}/${conversation.isResolved ? 'reopen' : 'resolve'}`,
      );
      onChange();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update conversation');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="h-full flex flex-col">
      <div className="px-6 py-3 border-b border-border flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-text">{conversation.customer?.name ?? 'Unknown customer'}</p>
          <p className="text-xs text-text-muted">{conversation.customer?.phone}</p>
        </div>
        <button className="btn-ghost text-xs py-1.5" disabled={busy} onClick={toggleResolved}>
          {conversation.isResolved ? 'Reopen' : 'Mark resolved'}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
        {conversation.messages?.map((m) => (
          <div key={m.id} className={`flex ${m.direction === 'OUTBOUND' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-md rounded-lg px-3 py-2 text-sm ${
                m.direction === 'OUTBOUND' ? 'bg-forest text-white' : 'bg-paper border border-border text-text'
              }`}
            >
              <p>{m.body}</p>
              <p className={`text-[10px] mt-1 ${m.direction === 'OUTBOUND' ? 'text-white/50' : 'text-text-faint'}`}>
                {new Date(m.createdAt).toLocaleString()}
              </p>
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={sendReply} className="p-4 border-t border-border flex gap-2">
        <input
          className="input"
          placeholder="Type a reply…"
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          disabled={busy}
        />
        <button type="submit" className="btn-gold shrink-0" disabled={busy}>
          Send
        </button>
      </form>
      {error && <p className="px-4 pb-3 text-xs text-danger">{error}</p>}
    </div>
  );
}
