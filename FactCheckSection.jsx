import React, { useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { createFactCheck, subscribeToFactChecks, voteFactCheck, deleteFactCheck, addFactComment, subscribeToFactComments, deleteFactComment } from './db';
import { Plus, CheckCircle2, XCircle, AlertTriangle, Loader2, Trash2, ExternalLink, BarChart2, MessageSquare, Send, X, ChevronDown, ChevronUp } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const VOTES = [
  { key: 'True', label: 'True', icon: CheckCircle2, barColor: 'bg-jade-500', activeClass: 'bg-jade-500/10 border-jade-500/20 text-jade-400' },
  { key: 'False', label: 'False', icon: XCircle, barColor: 'bg-red-500', activeClass: 'bg-red-500/10 border-red-500/20 text-red-400' },
  { key: 'Misleading', label: 'Misleading', icon: AlertTriangle, barColor: 'bg-saffron-500', activeClass: 'bg-saffron-500/10 border-saffron-500/20 text-saffron-400' },
];

export default function FactCheckSection({ networkId, canModerate }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ headline: '', description: '', sourceUrl: '', source: '' });
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState({});

  useEffect(() => {
    setLoading(true);
    const unsub = subscribeToFactChecks(networkId, data => { setItems(data); setLoading(false); });
    return unsub;
  }, [networkId]);

  const fetchPreview = async (url, factId) => {
    if (!url || preview[factId]) return;
    try {
      const res = await fetch(`https://api.microlink.io?url=${encodeURIComponent(url)}`);
      const data = await res.json();
      if (data.status === 'success') {
        setPreview(p => ({ ...p, [factId]: { title: data.data.title, image: data.data.image?.url, description: data.data.description } }));
      }
    } catch {}
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.headline.trim()) return;
    setSaving(true);
    await createFactCheck(networkId, { headline: form.headline.trim(), description: form.description.trim(), sourceUrl: form.sourceUrl.trim(), source: form.source.trim(), submittedBy: user.uid, submittedByName: user.displayName || user.email });
    setForm({ headline: '', description: '', sourceUrl: '', source: '' });
    setShowCreate(false);
    setSaving(false);
  };

  const vote = async (item, voteKey) => {
    const myVote = item.voterMap?.[user.uid];
    if (myVote === voteKey) return;
    await voteFactCheck(networkId, item.id, user.uid, voteKey);
  };

  const del = async (id) => { if (!confirm('Delete this fact check?')) return; await deleteFactCheck(networkId, id); };

  return (
    <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-5">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-display text-xl font-bold text-ink-50">Fact Check</h2>
            <p className="text-ink-500 text-xs mt-0.5">Vote on news accuracy</p>
          </div>
          <button onClick={() => setShowCreate(s => !s)} className="btn-primary text-xs sm:text-sm flex items-center gap-1.5 py-1.5 px-3">
            <Plus size={13} /> Add News
          </button>
        </div>

        {showCreate && (
          <form onSubmit={submit} className="card mb-5 animate-slide-up space-y-3">
            <input placeholder="News headline *" value={form.headline} onChange={e => setForm(f => ({ ...f, headline: e.target.value }))} className="input text-sm" required maxLength={200} />
            <textarea placeholder="Brief description or quote…" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className="input resize-none text-sm" rows={2} maxLength={1000} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input placeholder="Source name (e.g. NDTV)" value={form.source} onChange={e => setForm(f => ({ ...f, source: e.target.value }))} className="input text-sm" maxLength={100} />
              <input placeholder="Article URL" value={form.sourceUrl} type="url" onChange={e => setForm(f => ({ ...f, sourceUrl: e.target.value }))} className="input text-sm" />
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary text-sm py-1.5">Cancel</button>
              <button type="submit" disabled={saving} className="btn-primary text-sm py-1.5 flex items-center gap-2 flex-1 justify-center">
                {saving && <Loader2 size={13} className="animate-spin" />} Submit
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="flex justify-center py-12 text-ink-500"><Loader2 size={22} className="animate-spin" /></div>
        ) : items.length === 0 ? (
          <div className="card border-dashed border-ink-700 text-center py-12">
            <BarChart2 size={28} className="text-ink-700 mx-auto mb-3" />
            <p className="text-ink-500 text-sm">No news items yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {items.map(item => (
              <FactCard key={item.id} item={item} uid={user.uid} onVote={vote} onDelete={del}
                canModerate={canModerate} networkId={networkId}
                linkPreview={preview[item.id]}
                onFetchPreview={() => fetchPreview(item.sourceUrl, item.id)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function FactCard({ item, uid, onVote, onDelete, canModerate, networkId, linkPreview, onFetchPreview }) {
  const { user } = useAuth();
  const ts = item.createdAt?.toDate?.();
  const total = (item.votesTrue || 0) + (item.votesFalse || 0) + (item.votesMisleading || 0);
  const myVote = item.voterMap?.[uid];
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentInput, setCommentInput] = useState('');
  const [sendingComment, setSendingComment] = useState(false);

  useEffect(() => {
    if (!item.sourceUrl && !linkPreview) return;
    onFetchPreview();
  }, [item.sourceUrl]);

  useEffect(() => {
    if (!showComments) return;
    const unsub = subscribeToFactComments(networkId, item.id, setComments);
    return unsub;
  }, [showComments]);

  const submitComment = async (e) => {
    e.preventDefault();
    if (!commentInput.trim()) return;
    setSendingComment(true);
    await addFactComment(networkId, item.id, { text: commentInput.trim(), uid: user.uid, displayName: user.displayName || user.email, photoURL: user.photoURL });
    setCommentInput('');
    setSendingComment(false);
  };

  const getVerdict = () => {
    if (total < 3) return null;
    const t = item.votesTrue || 0, f = item.votesFalse || 0, m = item.votesMisleading || 0;
    const max = Math.max(t, f, m);
    if (max === t && t > total * 0.5) return { label: 'Likely True', cls: 'badge-jade' };
    if (max === f && f > total * 0.5) return { label: 'Likely False', cls: 'badge-red' };
    if (max === m) return { label: 'Misleading', cls: 'badge-saffron' };
    return { label: 'Disputed', cls: 'badge-ink' };
  };
  const verdict = getVerdict();

  return (
    <div className="card animate-slide-up">
      {/* Link preview image */}
      {linkPreview?.image && (
        <div className="relative -mx-5 -mt-5 mb-4 rounded-t-xl overflow-hidden h-36 sm:h-44">
          <img src={linkPreview.image} alt="" className="w-full h-full object-cover" onError={e => e.target.style.display='none'} />
          <div className="absolute inset-0 bg-gradient-to-t from-ink-900/80 to-transparent" />
        </div>
      )}

      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap mb-1">
            {item.source && <span className="badge-ink text-[9px]">{item.source}</span>}
            {verdict && <span className={`${verdict.cls} text-[9px]`}>{verdict.label}</span>}
          </div>
          <h3 className="font-semibold text-ink-100 leading-snug text-sm sm:text-base">{item.headline}</h3>
        </div>
        {canModerate && <button onClick={() => onDelete(item.id)} className="text-red-500 hover:text-red-400 shrink-0 p-1"><Trash2 size={13} /></button>}
      </div>

      {item.description && <p className="text-ink-400 text-xs sm:text-sm mb-3 leading-relaxed">{item.description}</p>}

      {/* Link preview card */}
      {linkPreview && !linkPreview.image && linkPreview.title && item.sourceUrl && (
        <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer"
          className="block mb-3 p-3 bg-ink-800 rounded-lg border border-ink-700 hover:border-ink-600 transition-colors">
          <div className="text-xs font-semibold text-ink-200 truncate">{linkPreview.title}</div>
          {linkPreview.description && <div className="text-[11px] text-ink-500 mt-0.5 line-clamp-2">{linkPreview.description}</div>}
        </a>
      )}

      <div className="flex items-center gap-3 text-[10px] text-ink-600 mb-3">
        <span>{item.submittedByName}</span>
        {ts && <span>{formatDistanceToNow(ts, { addSuffix: true })}</span>}
        {item.sourceUrl && <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-0.5 text-saffron-500 hover:text-saffron-400"><ExternalLink size={10} /> Source</a>}
      </div>

      {/* Vote bars */}
      {total > 0 && (
        <div className="mb-3 space-y-1">
          {VOTES.map(v => {
            const count = item[`votes${v.key}`] || 0;
            const pct = Math.round((count / total) * 100);
            return (
              <div key={v.key} className="flex items-center gap-2 text-[10px]">
                <span className={`w-16 shrink-0 ${v.key === 'True' ? 'text-jade-400' : v.key === 'False' ? 'text-red-400' : 'text-saffron-400'}`}>{v.label}</span>
                <div className="flex-1 h-1.5 bg-ink-800 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all duration-500 ${v.barColor}`} style={{ width: `${pct}%` }} />
                </div>
                <span className="text-ink-500 w-8 text-right">{pct}%</span>
              </div>
            );
          })}
          <div className="text-ink-600 text-[10px]">{total} vote{total !== 1 ? 's' : ''}</div>
        </div>
      )}

      {/* Vote buttons */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        {VOTES.map(v => (
          <button key={v.key} onClick={() => onVote(item, v.key)}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all
              ${myVote === v.key ? v.activeClass : 'bg-ink-800 border-ink-700 text-ink-400 hover:border-ink-600 hover:text-ink-200'}`}>
            <v.icon size={11} /> {v.label}
            {item[`votes${v.key}`] > 0 && <span className="opacity-60">{item[`votes${v.key}`]}</span>}
          </button>
        ))}
      </div>

      {/* Comments toggle */}
      <button onClick={() => setShowComments(s => !s)}
        className="flex items-center gap-1.5 text-[11px] text-ink-500 hover:text-ink-300 transition-colors">
        <MessageSquare size={12} />
        {showComments ? 'Hide' : 'Show'} Comments
        {!showComments && comments.length === 0 ? '' : ` (${comments.length})`}
        {showComments ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
      </button>

      {showComments && (
        <div className="mt-3 pt-3 border-t border-ink-800 space-y-2">
          {comments.length === 0 && <div className="text-ink-600 text-xs text-center py-2">No comments yet</div>}
          {comments.map(c => {
            const cts = c.createdAt?.toDate?.();
            return (
              <div key={c.id} className="flex items-start gap-2">
                <div className="w-5 h-5 rounded-full bg-ink-700 flex items-center justify-center shrink-0 mt-0.5">
                  {c.photoURL ? <img src={c.photoURL} alt="" className="w-full h-full rounded-full object-cover" /> : <span className="text-[8px] text-ink-400 font-bold">{(c.displayName || '?')[0].toUpperCase()}</span>}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-[11px] font-semibold text-ink-300">{c.displayName}</span>
                    {cts && <span className="text-[10px] text-ink-600">{formatDistanceToNow(cts, { addSuffix: true })}</span>}
                  </div>
                  <p className="text-xs text-ink-400 mt-0.5 leading-relaxed">{c.text}</p>
                </div>
                {(c.uid === user.uid || canModerate) && (
                  <button onClick={() => deleteFactComment(networkId, item.id, c.id)} className="text-ink-700 hover:text-red-400 p-0.5 shrink-0"><Trash2 size={10} /></button>
                )}
              </div>
            );
          })}
          <form onSubmit={submitComment} className="flex gap-2 pt-1">
            <input value={commentInput} onChange={e => setCommentInput(e.target.value)} placeholder="Add a comment…" className="input flex-1 text-xs py-1.5" maxLength={500} />
            <button type="submit" disabled={!commentInput.trim() || sendingComment} className="btn-primary px-2.5 py-1.5 disabled:opacity-50">
              {sendingComment ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
