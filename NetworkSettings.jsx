import React, { useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { useNavigate } from 'react-router-dom';
import { updateNetwork, deleteNetwork, getAllUsers, addModerator, removeModerator, kickMember, banMember, unbanMember } from './db';
import { X, Globe, Lock, Trash2, UserPlus, UserMinus, Copy, Check, Loader2, ShieldCheck, Save, Ban, UserX } from 'lucide-react';
import { useNetworks } from './useNetworks';

export default function NetworkSettings({ network, onClose, onUpdate }) {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const { refetch } = useNetworks();
  const [tab, setTab] = useState('general');
  const [form, setForm] = useState({ name: network.name, description: network.description || '', isPublic: network.isPublic });
  const [members, setMembers] = useState([]);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);

  const isOwner = network.ownerId === user.uid;
  const canManage = isOwner || isAdmin;
  const inviteLink = `${window.location.origin}/join/${network.id}`;

  useEffect(() => { if (tab === 'members') fetchMembers(); }, [tab]);

  const fetchMembers = async () => {
    const all = await getAllUsers();
    setMembers(all.filter(u => network.members?.includes(u.id)));
  };

  const saveGeneral = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    await updateNetwork(network.id, { name: form.name.trim(), description: form.description.trim(), isPublic: form.isPublic });
    await onUpdate();
    setSaving(false);
  };

  const handleDelete = async () => {
    if (!confirm(`Delete "${network.name}"? This cannot be undone.`)) return;
    setDeleting(true);
    await deleteNetwork(network.id);
    await refetch();
    navigate('/');
  };

  const toggleMod = async (memberId) => {
    setActionLoading(memberId + '_mod');
    if (network.moderators?.includes(memberId)) await removeModerator(network.id, memberId);
    else await addModerator(network.id, memberId);
    await onUpdate();
    await fetchMembers();
    setActionLoading(null);
  };

  const handleKick = async (memberId, memberName) => {
    if (!confirm(`Remove ${memberName} from this network?`)) return;
    setActionLoading(memberId + '_kick');
    await kickMember(network.id, memberId);
    await onUpdate();
    await fetchMembers();
    setActionLoading(null);
  };

  const handleBan = async (memberId, memberName) => {
    if (!confirm(`Ban ${memberName}? They won't be able to rejoin.`)) return;
    setActionLoading(memberId + '_ban');
    await banMember(network.id, memberId);
    await onUpdate();
    await fetchMembers();
    setActionLoading(null);
  };

  const handleUnban = async (memberId) => {
    setActionLoading(memberId + '_unban');
    await unbanMember(network.id, memberId);
    await onUpdate();
    setActionLoading(null);
  };

  const copyLink = async () => { await navigator.clipboard.writeText(inviteLink); setCopied(true); setTimeout(() => setCopied(false), 2000); };

  const TABS = [
    { id: 'general', label: 'General' },
    { id: 'members', label: 'Members' },
    { id: 'banned', label: 'Banned' },
    { id: 'invite', label: 'Invite' },
  ];

  const bannedUsers = network.bannedUsers || [];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-ink-950/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-ink-900 border border-ink-700 rounded-t-2xl sm:rounded-2xl w-full sm:max-w-lg shadow-2xl animate-slide-up max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-ink-800 shrink-0">
          <h2 className="font-display text-lg font-bold text-ink-50">Network Settings</h2>
          <button onClick={onClose} className="text-ink-500 hover:text-ink-100 p-1"><X size={18} /></button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-ink-800 px-4 overflow-x-auto scrollbar-none shrink-0">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`py-3 px-3 text-xs sm:text-sm font-semibold border-b-2 transition-colors -mb-px whitespace-nowrap
                ${tab === t.id ? 'border-saffron-500 text-saffron-400' : 'border-transparent text-ink-500 hover:text-ink-300'}`}>
              {t.label}
              {t.id === 'banned' && bannedUsers.length > 0 && <span className="ml-1 badge-red text-[9px]">{bannedUsers.length}</span>}
            </button>
          ))}
        </div>

        <div className="p-5 overflow-y-auto flex-1">
          {/* General */}
          {tab === 'general' && (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-ink-300 mb-1.5 block">Network Name</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="input text-sm" maxLength={60} disabled={!canManage} />
              </div>
              <div>
                <label className="text-xs font-semibold text-ink-300 mb-1.5 block">Description</label>
                <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className="input resize-none text-sm" rows={3} maxLength={300} disabled={!canManage} />
              </div>
              <div>
                <label className="text-xs font-semibold text-ink-300 mb-2 block">Visibility</label>
                <div className="grid grid-cols-2 gap-2">
                  {[{ val: true, icon: Globe, label: 'Public' }, { val: false, icon: Lock, label: 'Private' }].map(opt => (
                    <button key={String(opt.val)} type="button" onClick={() => canManage && setForm(f => ({ ...f, isPublic: opt.val }))} disabled={!canManage}
                      className={`flex items-center gap-2 p-3 rounded-xl border-2 transition-all text-sm
                        ${form.isPublic === opt.val ? 'border-saffron-500 bg-saffron-500/10 text-saffron-400' : 'border-ink-700 bg-ink-800 text-ink-400'}
                        ${!canManage ? 'opacity-60 cursor-not-allowed' : 'hover:border-ink-600'}`}>
                      <opt.icon size={14} /> {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              {canManage && (
                <button onClick={saveGeneral} disabled={saving} className="btn-primary flex items-center gap-2 w-full justify-center text-sm">
                  {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Save Changes
                </button>
              )}
              {isOwner && (
                <div className="pt-4 border-t border-ink-800">
                  <div className="text-xs font-semibold text-red-400 mb-2">Danger Zone</div>
                  <button onClick={handleDelete} disabled={deleting} className="btn-danger flex items-center gap-2 text-sm w-full justify-center">
                    {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />} Delete Network
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Members */}
          {tab === 'members' && (
            <div className="space-y-2">
              <p className="text-[11px] text-ink-600 mb-3">Moderators can manage content. Use kick to remove, ban to permanently block.</p>
              {members.length === 0 ? <div className="text-ink-600 text-sm text-center py-4">Loading…</div>
                : members.map(u => {
                  const isMod = network.moderators?.includes(u.id);
                  const isOwnerUser = network.ownerId === u.id;
                  const isSelf = u.id === user.uid;
                  return (
                    <div key={u.id} className="flex items-center gap-2.5 p-3 bg-ink-800 rounded-xl">
                      <div className="w-8 h-8 rounded-full bg-saffron-500/20 flex items-center justify-center text-saffron-400 font-bold text-sm shrink-0">
                        {(u.displayName || u.email || '?')[0].toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-ink-200 text-xs font-semibold truncate">{u.displayName || 'User'}</div>
                        <div className="text-ink-500 text-[10px] truncate">{u.email}</div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {isOwnerUser && <span className="badge-saffron text-[9px]">Owner</span>}
                        {isMod && !isOwnerUser && <span className="badge-ink text-[9px]">Mod</span>}
                        {canManage && !isOwnerUser && !isSelf && (
                          <>
                            {/* Toggle mod */}
                            <button onClick={() => toggleMod(u.id)} disabled={actionLoading === u.id + '_mod'}
                              title={isMod ? 'Remove Mod' : 'Make Mod'}
                              className={`p-1.5 rounded-lg border text-[10px] transition-all ${isMod ? 'bg-ink-700 border-ink-600 text-ink-400 hover:text-red-400' : 'bg-ink-700 border-ink-600 text-ink-400 hover:text-saffron-400'}`}>
                              {actionLoading === u.id + '_mod' ? <Loader2 size={11} className="animate-spin" /> : <ShieldCheck size={11} />}
                            </button>
                            {/* Kick */}
                            <button onClick={() => handleKick(u.id, u.displayName)} disabled={actionLoading === u.id + '_kick'}
                              title="Remove from network"
                              className="p-1.5 rounded-lg border bg-ink-700 border-ink-600 text-ink-400 hover:text-orange-400 transition-all">
                              {actionLoading === u.id + '_kick' ? <Loader2 size={11} className="animate-spin" /> : <UserX size={11} />}
                            </button>
                            {/* Ban */}
                            <button onClick={() => handleBan(u.id, u.displayName)} disabled={actionLoading === u.id + '_ban'}
                              title="Ban from network"
                              className="p-1.5 rounded-lg border bg-ink-700 border-ink-600 text-ink-400 hover:text-red-400 transition-all">
                              {actionLoading === u.id + '_ban' ? <Loader2 size={11} className="animate-spin" /> : <Ban size={11} />}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          )}

          {/* Banned */}
          {tab === 'banned' && (
            <div className="space-y-2">
              {bannedUsers.length === 0 ? (
                <div className="text-center py-8 text-ink-600 text-sm">No banned users</div>
              ) : (
                bannedUsers.map(uid => (
                  <div key={uid} className="flex items-center gap-3 p-3 bg-ink-800 rounded-xl">
                    <div className="w-7 h-7 rounded-full bg-red-500/20 flex items-center justify-center text-red-400 font-bold text-xs shrink-0">
                      <Ban size={13} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-ink-400 text-xs font-mono truncate">{uid}</div>
                    </div>
                    {canManage && (
                      <button onClick={() => handleUnban(uid)} disabled={actionLoading === uid + '_unban'}
                        className="text-xs text-jade-400 hover:text-jade-300 border border-jade-500/20 bg-jade-500/10 px-2 py-1 rounded-lg transition-all">
                        {actionLoading === uid + '_unban' ? <Loader2 size={11} className="animate-spin" /> : 'Unban'}
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* Invite */}
          {tab === 'invite' && (
            <div className="space-y-4">
              <p className="text-ink-400 text-sm">Share this link to invite people.</p>
              <div className="flex gap-2">
                <input readOnly value={inviteLink} className="input flex-1 text-xs font-mono text-ink-400" />
                <button onClick={copyLink} className="btn-secondary px-3 shrink-0">
                  {copied ? <Check size={15} className="text-jade-400" /> : <Copy size={15} />}
                </button>
              </div>
              <p className="text-[11px] text-ink-600">
                {network.isPublic ? 'Public — anyone can also find it without a link.' : 'Private — only people with this link can join.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
