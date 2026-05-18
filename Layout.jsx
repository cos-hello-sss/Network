import React, { useState } from 'react';
import { Outlet, useNavigate, NavLink, Link } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { Shield, Home, Plus, ChevronDown, LogOut, ShieldCheck, Menu, X, Users, Bell } from 'lucide-react';
import { useNetworks } from './useNetworks';

export default function Layout() {
  const { user, profile, isAdmin, logout } = useAuth();
  const { networks } = useNetworks();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => { await logout(); navigate('/auth'); };

  const SidebarContent = () => (
    <div className="flex flex-col h-full w-64 bg-ink-900 border-r border-ink-800">
      <div className="flex items-center justify-between px-4 py-4 border-b border-ink-800">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-saffron-500 flex items-center justify-center shadow-lg shadow-saffron-500/30">
            <Shield size={14} className="text-white" />
          </div>
          <span className="font-display text-base font-bold text-ink-50">Bharat Network</span>
        </div>
        <button className="md:hidden text-ink-400" onClick={() => setSidebarOpen(false)}><X size={18} /></button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-0.5">
        <NavLink to="/" end onClick={() => setSidebarOpen(false)} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
          <Home size={15} /> Home
        </NavLink>
        {isAdmin && (
          <NavLink to="/admin" onClick={() => setSidebarOpen(false)} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <ShieldCheck size={15} /> Admin Panel
          </NavLink>
        )}

        <div className="pt-3 pb-1 px-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-ink-600 uppercase tracking-widest">My Networks</span>
            <Link to="/network/create" onClick={() => setSidebarOpen(false)} className="text-ink-500 hover:text-saffron-400 transition-colors p-0.5">
              <Plus size={13} />
            </Link>
          </div>
        </div>

        {networks.length === 0 ? (
          <div className="px-3 py-2 text-ink-600 text-xs">No networks yet</div>
        ) : (
          networks.map(n => (
            <NavLink key={n.id} to={`/network/${n.id}`} onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              <div className="w-5 h-5 rounded bg-saffron-500/20 flex items-center justify-center text-saffron-400 text-[10px] font-bold shrink-0">
                {n.name[0].toUpperCase()}
              </div>
              <span className="truncate flex-1">{n.name}</span>
              {!n.isPublic && <Users size={10} className="text-ink-600 shrink-0" />}
            </NavLink>
          ))
        )}

        <Link to="/network/create" onClick={() => setSidebarOpen(false)}
          className="sidebar-link mt-1 border border-dashed border-ink-700 hover:border-saffron-500/40 text-ink-500 text-xs">
          <Plus size={14} /> Create Network
        </Link>
      </nav>

      <div className="border-t border-ink-800 p-2">
        <button onClick={() => setUserMenuOpen(o => !o)}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-ink-800 transition-colors">
          <div className="w-7 h-7 rounded-full bg-saffron-500/20 flex items-center justify-center overflow-hidden shrink-0">
            {user?.photoURL
              ? <img src={user.photoURL} alt="" className="w-full h-full object-cover" />
              : <span className="text-saffron-400 font-bold text-xs">{(user?.displayName || 'U')[0].toUpperCase()}</span>}
          </div>
          <div className="flex-1 text-left min-w-0">
            <div className="text-ink-200 text-xs font-semibold truncate">{user?.displayName || 'User'}</div>
            <div className="text-ink-500 text-[10px] truncate">{user?.email}</div>
          </div>
          <ChevronDown size={12} className={`text-ink-500 transition-transform shrink-0 ${userMenuOpen ? 'rotate-180' : ''}`} />
        </button>
        {userMenuOpen && (
          <div className="mt-1 bg-ink-800 border border-ink-700 rounded-lg overflow-hidden">
            {isAdmin && <div className="px-3 py-1.5 border-b border-ink-700"><span className="badge-saffron text-[10px]">Admin</span></div>}
            <button onClick={handleLogout} className="w-full flex items-center gap-2 px-3 py-2 text-red-400 hover:bg-red-500/10 text-sm transition-colors">
              <LogOut size={13} /> Sign Out
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Desktop sidebar */}
      <div className="hidden md:flex flex-col shrink-0"><SidebarContent /></div>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-ink-950/80 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <div className="absolute left-0 top-0 h-full z-10"><SidebarContent /></div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile topbar */}
        <div className="md:hidden flex items-center gap-3 px-4 py-3 border-b border-ink-800 bg-ink-900 shrink-0">
          <button onClick={() => setSidebarOpen(true)} className="text-ink-400 hover:text-ink-100 p-1">
            <Menu size={20} />
          </button>
          <div className="flex items-center gap-2">
            <Shield size={15} className="text-saffron-500" />
            <span className="font-display font-bold text-ink-100 text-sm">Bharat Network</span>
          </div>
        </div>
        <main className="flex-1 overflow-y-auto"><Outlet /></main>
      </div>
    </div>
  );
}
