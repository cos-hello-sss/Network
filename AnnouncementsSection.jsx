import React, { useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { createAnnouncement, subscribeToAnnouncements, deleteAnnouncement } from './db';
import { Bell, Plus, Trash2, Loader2, Megaphone } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export default function AnnouncementsSection({ networkId, canModerate }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', body: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLoading(true);
    const unsub = subscribeToAnnouncements(networkId, data => { setItems(data); setLoading(false); });
    return unsub;
  }, [networkId]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    await createAnnouncement(networkId, { title: form.title.trim(), body: form.body.trim(), authorId: user.uid, authorName: user.displayName || user.email });
    setForm({ title: '', body: '' });
    setShowForm(false);
    setSaving(false);
  };

  const del = async (id) => { if (!confirm('Delete announcement?')) return; await deleteAnnouncement(networkId, id); };

  return (
    <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-5">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Bell size={18} className="text-saffron-400" />
            <h2 className="font-display text-xl font-bold text-ink-50">Announcements</h2>
          </div>
          {canModerate && (
            <button onClick={() => setShowForm(s => !s)} className="btn-primary text-xs sm:text-sm flex items-center gap-1.5 py-1.5 px-3">
              <Plus size={13} /> Post
            </button>
          )}
        </div>

        {showForm && (
          <form onSubmit={submit} className="card mb-5 animate-slide-up space-y-3">
            <input placeholder="Announcement title *" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} className="input text-sm" required maxLength={150} />
            <textarea placeholder="Details (optional)…" value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))} className="input resize-none text-sm" rows={3} maxLength={1000} />
            <div className="flex gap-2">
              <button type="button" onClick={() => setShowForm(false)} className="btn-secondary text-sm py-1.5">Cancel</button>
              <button type="submit" disabled={saving} className="btn-primary text-sm py-1.5 flex items-center gap-2">
                {saving && <Loader2 size={13} className="animate-spin" />} Post
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="flex justify-center py-10 text-ink-500"><Loader2 size={20} className="animate-spin" /></div>
        ) : items.length === 0 ? (
          <div className="card border-dashed border-ink-700 text-center py-12">
            <Megaphone size={28} className="text-ink-700 mx-auto mb-3" />
            <p className="text-ink-500 text-sm">No announcements yet.</p>
            {canModerate && <p className="text-ink-600 text-xs mt-1">Post something to keep your network informed.</p>}
          </div>
        ) : (
          <div className="space-y-3">
            {items.map(item => {
              const ts = item.createdAt?.toDate?.();
              return (
                <div key={item.id} className="card border-l-2 border-l-saffron-500 hover:border-ink-700 transition-colors animate-slide-up">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-ink-100 text-sm sm:text-base">{item.title}</h3>
                      {item.body && <p className="text-ink-400 text-sm mt-1 leading-relaxed whitespace-pre-line">{item.body}</p>}
                      <div className="flex items-center gap-2 mt-2 text-[11px] text-ink-600">
                        <span className="font-medium text-ink-500">{item.authorName}</span>
                        {ts && <span>· {formatDistanceToNow(ts, { addSuffix: true })}</span>}
                      </div>
                    </div>
                    {canModerate && (
                      <button onClick={() => del(item.id)} className="text-red-500 hover:text-red-400 shrink-0 p-1">
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
