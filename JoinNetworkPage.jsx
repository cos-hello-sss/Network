import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { getNetwork, joinNetwork } from './db';
import { Shield, Users, Globe, Lock, Loader2, LogIn, Ban } from 'lucide-react';

export default function JoinNetworkPage() {
  const { networkId } = useParams();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [network, setNetwork] = useState(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { getNetwork(networkId).then(n => { setNetwork(n); setLoading(false); }); }, [networkId]);

  const handleJoin = async () => {
    if (!user) { navigate(`/auth`); return; }
    if (network.bannedUsers?.includes(user.uid)) { setError('You have been banned from this network.'); return; }
    setJoining(true);
    await joinNetwork(networkId, user.uid);
    navigate(`/network/${networkId}`);
  };

  if (loading || authLoading) return (
    <div className="min-h-screen bg-ink-950 flex items-center justify-center">
      <Loader2 size={30} className="animate-spin text-saffron-500" />
    </div>
  );

  if (!network) return (
    <div className="min-h-screen bg-ink-950 flex items-center justify-center text-center p-6">
      <div><h1 className="font-display text-2xl text-ink-100 mb-3">Network not found</h1>
        <p className="text-ink-500 mb-6">This invite link may be invalid.</p>
        <Link to="/" className="btn-primary">Go Home</Link></div>
    </div>
  );

  const isMember = network.members?.includes(user?.uid);
  const isBanned = network.bannedUsers?.includes(user?.uid);

  return (
    <div className="min-h-screen bg-ink-950 flex items-center justify-center p-5">
      <div className="max-w-sm w-full text-center animate-slide-up">
        <div className="flex items-center gap-2.5 justify-center mb-8">
          <div className="w-8 h-8 rounded-xl bg-saffron-500 flex items-center justify-center shadow-lg shadow-saffron-500/30">
            <Shield size={16} className="text-white" />
          </div>
          <span className="font-display text-lg font-bold text-ink-50">Bharat Network</span>
        </div>

        <div className="card text-left mb-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-saffron-500/30 to-saffron-600/10 border border-saffron-500/20 flex items-center justify-center text-saffron-300 font-bold font-display text-xl">
              {network.name[0].toUpperCase()}
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-ink-50">{network.name}</h1>
              <div className="flex items-center gap-2 text-ink-500 text-xs mt-0.5">
                {network.isPublic ? <Globe size={10} /> : <Lock size={10} />}
                {network.isPublic ? 'Public' : 'Private'}
                <span>·</span><Users size={10} /> {network.memberCount || 1}
              </div>
            </div>
          </div>
          {network.description && <p className="text-ink-400 text-sm">{network.description}</p>}
        </div>

        {error && (
          <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm mb-4">
            <Ban size={15} /> {error}
          </div>
        )}

        {isBanned ? (
          <div className="card text-center"><Ban size={24} className="text-red-400 mx-auto mb-2" /><p className="text-red-400 text-sm">You are banned from this network.</p></div>
        ) : isMember ? (
          <div className="space-y-2">
            <p className="text-ink-500 text-sm">You're already a member.</p>
            <Link to={`/network/${networkId}`} className="btn-primary w-full flex items-center justify-center gap-2">Open Network</Link>
          </div>
        ) : (
          <div className="space-y-2.5">
            {!user && <p className="text-ink-500 text-sm">Sign in to join this network.</p>}
            <button onClick={handleJoin} disabled={joining} className="btn-primary w-full flex items-center justify-center gap-2">
              {joining ? <Loader2 size={15} className="animate-spin" /> : <LogIn size={15} />}
              {user ? 'Join Network' : 'Sign In to Join'}
            </button>
            {user && <Link to="/" className="btn-ghost w-full flex items-center justify-center text-sm">Maybe Later</Link>}
          </div>
        )}
      </div>
    </div>
  );
}
