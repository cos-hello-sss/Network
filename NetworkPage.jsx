import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { getNetwork, joinNetwork, leaveNetwork } from './db';
import ChatSection from './ChatSection';
import MeetingsSection from './MeetingsSection';
import FactCheckSection from './FactCheckSection';
import NetworkSettings from './NetworkSettings';
import AnnouncementsSection from './AnnouncementsSection';
import { MessageSquare, Video, CheckSquare, Settings, Globe, Lock, Users, Share2, ArrowLeft, Loader2, Copy, Check, Bell } from 'lucide-react';
import { useNetworks } from './useNetworks';

const TABS = [
  { id: 'announcements', label: 'Announcements', short: 'News', icon: Bell },
  { id: 'chat', label: 'Chatrooms', short: 'Chat', icon: MessageSquare },
  { id: 'meetings', label: 'Meetings', short: 'Meet', icon: Video },
  { id: 'factcheck', label: 'Fact Check', short: 'Facts', icon: CheckSquare },
];

export default function NetworkPage() {
  const { networkId } = useParams();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const { refetch } = useNetworks();
  const [network, setNetwork] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('announcements');
  const [copied, setCopied] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const fetchNetwork = async () => { const n = await getNetwork(networkId); setNetwork(n); setLoading(false); };
  useEffect(() => { fetchNetwork(); }, [networkId]);

  if (loading) return <div className="flex items-center justify-center h-full text-ink-500"><Loader2 size={24} className="animate-spin" /></div>;
  if (!network) return <div className="flex flex-col items-center justify-center h-full gap-4"><p className="text-ink-400">Network not found.</p><Link to="/" className="btn-secondary">Go Home</Link></div>;

  const isMember = network.members?.includes(user.uid);
  const isOwner = network.ownerId === user.uid;
  const isMod = network.moderators?.includes(user.uid);
  const canManage = isOwner || isAdmin;
  const canModerate = isMod || canManage;
  const inviteLink = `${window.location.origin}/join/${network.id}`;

  const copyLink = async () => { await navigator.clipboard.writeText(inviteLink); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  const handleLeave = async () => { if (!confirm('Leave this network?')) return; await leaveNetwork(networkId, user.uid); await refetch(); navigate('/'); };
  const handleJoin = async () => { await joinNetwork(networkId, user.uid); await fetchNetwork(); await refetch(); };

  return (
    <div className="flex flex-col h-full animate-fade-in">
      {/* Header */}
      <div className="border-b border-ink-800 bg-ink-900/60 px-3 sm:px-5 py-3 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link to="/" className="text-ink-500 hover:text-ink-100 transition-colors shrink-0"><ArrowLeft size={16} /></Link>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-saffron-500/30 to-saffron-600/10 border border-saffron-500/20 flex items-center justify-center text-saffron-300 font-bold font-display text-base shrink-0">
              {network.name[0].toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h1 className="font-display font-bold text-ink-50 text-sm sm:text-base leading-tight truncate">{network.name}</h1>
                {network.isPublic ? <Globe size={11} className="text-ink-500 shrink-0" /> : <Lock size={11} className="text-ink-500 shrink-0" />}
                {isOwner && <span className="badge-saffron text-[9px] hidden sm:inline-flex">Owner</span>}
                {!isOwner && isMod && <span className="badge-ink text-[9px] hidden sm:inline-flex">Mod</span>}
              </div>
              <div className="text-ink-500 text-[10px] flex items-center gap-1"><Users size={9} /> {network.memberCount || 1}</div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {isMember && <button onClick={copyLink} className="btn-ghost text-xs p-2">{copied ? <Check size={14} className="text-jade-400" /> : <Share2 size={14} />}</button>}
            {canManage && <button onClick={() => setSettingsOpen(true)} className="btn-ghost p-2"><Settings size={14} /></button>}
            {isMember && !isOwner && <button onClick={handleLeave} className="btn-ghost text-red-500 hover:text-red-400 hover:bg-red-500/10 text-xs p-2 hidden sm:flex">Leave</button>}
            {!isMember && <button onClick={handleJoin} className="btn-primary text-xs py-1.5 px-3">Join</button>}
          </div>
        </div>

        {isMember && (
          <div className="flex gap-0.5 mt-3 overflow-x-auto scrollbar-none">
            {TABS.map(t => (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0
                  ${tab === t.id ? 'bg-saffron-500/15 text-saffron-400 border border-saffron-500/20' : 'text-ink-400 hover:text-ink-200 hover:bg-ink-800'}`}>
                <t.icon size={12} />
                <span className="sm:hidden">{t.short}</span>
                <span className="hidden sm:inline">{t.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {!isMember ? (
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center max-w-sm">
            <div className="w-14 h-14 rounded-2xl bg-ink-800 flex items-center justify-center mx-auto mb-4"><Lock size={24} className="text-ink-600" /></div>
            <h2 className="font-display text-xl font-bold text-ink-100 mb-2">Members Only</h2>
            <p className="text-ink-400 mb-6 text-sm">Join this network to access chatrooms, meetings, and fact-checking.</p>
            <button onClick={handleJoin} className="btn-primary">Join Network</button>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-hidden">
          {tab === 'announcements' && <AnnouncementsSection networkId={networkId} canModerate={canModerate} />}
          {tab === 'chat' && <ChatSection networkId={networkId} canModerate={canModerate} />}
          {tab === 'meetings' && <MeetingsSection networkId={networkId} canModerate={canModerate} network={network} />}
          {tab === 'factcheck' && <FactCheckSection networkId={networkId} canModerate={canModerate} />}
        </div>
      )}

      {settingsOpen && <NetworkSettings network={network} onClose={() => setSettingsOpen(false)} onUpdate={fetchNetwork} />}
    </div>
  );
}
