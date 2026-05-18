import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from './AuthContext';
import { getChatrooms, createChatroom, sendMessage, subscribeToMessages, deleteChatroom, deleteMessage } from './db';
import { Hash, Plus, Send, Trash2, Loader2, MessageSquare, CornerUpLeft, X } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export default function ChatSection({ networkId, canModerate }) {
  const { user } = useAuth();
  const [chatrooms, setChatrooms] = useState([]);
  const [activeRoom, setActiveRoom] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [sending, setSending] = useState(false);
  const [replyTo, setReplyTo] = useState(null);
  const [roomsOpen, setRoomsOpen] = useState(false);
  const msgEnd = useRef(null);
  const unsub = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => { fetchRooms(); }, [networkId]);
  useEffect(() => {
    if (!activeRoom) return;
    if (unsub.current) unsub.current();
    unsub.current = subscribeToMessages(networkId, activeRoom.id, setMessages);
    return () => unsub.current?.();
  }, [activeRoom]);
  useEffect(() => { msgEnd.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const fetchRooms = async () => {
    setLoading(true);
    const rooms = await getChatrooms(networkId);
    setChatrooms(rooms);
    if (rooms.length > 0 && !activeRoom) setActiveRoom(rooms[0]);
    setLoading(false);
  };

  const createRoom = async () => {
    if (!newRoomName.trim()) return;
    await createChatroom(networkId, { name: newRoomName.trim(), createdBy: user.uid });
    setNewRoomName(''); setCreating(false);
    await fetchRooms();
  };

  const delRoom = async (roomId) => {
    if (!confirm('Delete this chatroom?')) return;
    if (activeRoom?.id === roomId) setActiveRoom(null);
    await deleteChatroom(networkId, roomId);
    await fetchRooms();
  };

  const sendMsg = async (e) => {
    e.preventDefault();
    if (!input.trim() || !activeRoom) return;
    setSending(true);
    const msgData = {
      text: input.trim(), uid: user.uid,
      displayName: user.displayName || user.email,
      photoURL: user.photoURL,
    };
    if (replyTo) {
      msgData.replyTo = { id: replyTo.id, text: replyTo.text.substring(0, 80), displayName: replyTo.displayName };
    }
    await sendMessage(networkId, activeRoom.id, msgData);
    setInput(''); setReplyTo(null); setSending(false);
  };

  const handleReply = (msg) => { setReplyTo(msg); inputRef.current?.focus(); };

  const selectRoom = (r) => { setActiveRoom(r); setRoomsOpen(false); };

  return (
    <div className="flex h-full">
      {/* Rooms sidebar - desktop */}
      <div className="hidden sm:flex flex-col w-44 border-r border-ink-800 bg-ink-900/40 shrink-0">
        <div className="px-3 py-2.5 border-b border-ink-800 flex items-center justify-between">
          <span className="text-[10px] font-bold text-ink-500 uppercase tracking-widest">Rooms</span>
          {canModerate && <button onClick={() => setCreating(c => !c)} className="text-ink-500 hover:text-saffron-400"><Plus size={13} /></button>}
        </div>
        {creating && (
          <div className="p-2 border-b border-ink-800">
            <input value={newRoomName} onChange={e => setNewRoomName(e.target.value)} placeholder="Room name…" className="input text-xs py-1.5"
              onKeyDown={e => e.key === 'Enter' && createRoom()} autoFocus maxLength={40} />
            <div className="flex gap-1 mt-1">
              <button onClick={createRoom} className="btn-primary text-[10px] py-1 flex-1">Create</button>
              <button onClick={() => setCreating(false)} className="btn-ghost text-[10px] py-1">✕</button>
            </div>
          </div>
        )}
        <div className="flex-1 overflow-y-auto py-1">
          {loading ? <div className="flex justify-center py-4 text-ink-600"><Loader2 size={14} className="animate-spin" /></div>
            : chatrooms.length === 0 ? <div className="px-3 py-3 text-ink-600 text-xs text-center">{canModerate ? 'Create a room ↑' : 'No rooms yet'}</div>
            : chatrooms.map(r => (
              <div key={r.id} className={`group flex items-center gap-1.5 px-2.5 py-2 cursor-pointer transition-colors text-sm
                ${activeRoom?.id === r.id ? 'bg-saffron-500/10 text-saffron-400' : 'text-ink-400 hover:bg-ink-800 hover:text-ink-100'}`}
                onClick={() => selectRoom(r)}>
                <Hash size={12} className="shrink-0" />
                <span className="flex-1 truncate text-xs">{r.name}</span>
                {canModerate && <button onClick={e => { e.stopPropagation(); delRoom(r.id); }} className="opacity-0 group-hover:opacity-100 text-red-500"><Trash2 size={10} /></button>}
              </div>
            ))}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile room selector */}
        <div className="sm:hidden flex items-center gap-2 px-3 py-2 border-b border-ink-800 bg-ink-900/40">
          <button onClick={() => setRoomsOpen(o => !o)} className="flex items-center gap-1.5 text-ink-300 text-sm font-semibold">
            <Hash size={13} /> {activeRoom?.name || 'Select room'}
          </button>
          {canModerate && <button onClick={() => setCreating(c => !c)} className="ml-auto text-ink-500 hover:text-saffron-400"><Plus size={14} /></button>}
        </div>

        {/* Mobile room list dropdown */}
        {roomsOpen && (
          <div className="sm:hidden border-b border-ink-800 bg-ink-900">
            {creating && (
              <div className="p-2">
                <input value={newRoomName} onChange={e => setNewRoomName(e.target.value)} placeholder="Room name…" className="input text-xs py-1.5"
                  onKeyDown={e => e.key === 'Enter' && createRoom()} autoFocus maxLength={40} />
                <div className="flex gap-1 mt-1">
                  <button onClick={createRoom} className="btn-primary text-xs py-1 flex-1">Create</button>
                  <button onClick={() => setCreating(false)} className="btn-ghost text-xs py-1">✕</button>
                </div>
              </div>
            )}
            {chatrooms.map(r => (
              <div key={r.id} onClick={() => selectRoom(r)}
                className={`flex items-center gap-2 px-4 py-2.5 text-sm cursor-pointer border-b border-ink-800/50 ${activeRoom?.id === r.id ? 'bg-saffron-500/10 text-saffron-400' : 'text-ink-300 hover:bg-ink-800'}`}>
                <Hash size={13} /> {r.name}
              </div>
            ))}
          </div>
        )}

        {!activeRoom ? (
          <div className="flex-1 flex items-center justify-center text-ink-500 text-sm">
            <div className="text-center"><MessageSquare size={32} className="mx-auto mb-2 opacity-20" /><p>Select a room to chat</p></div>
          </div>
        ) : (
          <>
            <div className="hidden sm:flex px-4 py-2.5 border-b border-ink-800 items-center gap-2">
              <Hash size={14} className="text-ink-500" />
              <span className="font-semibold text-ink-200 text-sm">{activeRoom.name}</span>
            </div>

            <div className="flex-1 overflow-y-auto px-3 sm:px-4 py-3 space-y-2">
              {messages.length === 0 && <div className="text-center text-ink-600 text-xs py-8">No messages yet. Say something!</div>}
              {messages.map(m => {
                const isOwn = m.uid === user.uid;
                const ts = m.createdAt?.toDate?.();
                return (
                  <div key={m.id} className={`group flex items-end gap-2 ${isOwn ? 'flex-row-reverse' : ''}`}>
                    <div className="w-6 h-6 rounded-full bg-ink-700 flex items-center justify-center overflow-hidden shrink-0 mb-0.5">
                      {m.photoURL ? <img src={m.photoURL} alt="" className="w-full h-full object-cover" /> : <span className="text-ink-300 text-[9px] font-bold">{(m.displayName || '?')[0].toUpperCase()}</span>}
                    </div>
                    <div className={`max-w-[75%] sm:max-w-sm flex flex-col gap-0.5 ${isOwn ? 'items-end' : 'items-start'}`}>
                      <div className={`text-[10px] text-ink-500 flex items-center gap-1.5`}>
                        {!isOwn && <span className="font-medium text-ink-400">{m.displayName}</span>}
                        {ts && <span>{formatDistanceToNow(ts, { addSuffix: true })}</span>}
                      </div>
                      {m.replyTo && (
                        <div className={`text-[10px] px-2.5 py-1 rounded-lg border-l-2 border-saffron-500/50 bg-ink-800/60 text-ink-500 max-w-full truncate`}>
                          ↩ {m.replyTo.displayName}: {m.replyTo.text}
                        </div>
                      )}
                      <div className={`px-3 py-1.5 text-sm leading-relaxed ${isOwn ? 'chat-bubble-own text-saffron-100' : 'chat-bubble-other text-ink-100'}`}>
                        {m.text}
                      </div>
                    </div>
                    <div className={`opacity-0 group-hover:opacity-100 transition-opacity flex gap-1 mb-1 ${isOwn ? 'mr-1' : 'ml-1'}`}>
                      <button onClick={() => handleReply(m)} className="text-ink-600 hover:text-ink-300 p-0.5"><CornerUpLeft size={12} /></button>
                      {(isOwn || canModerate) && <button onClick={() => deleteMessage(networkId, activeRoom.id, m.id)} className="text-ink-600 hover:text-red-400 p-0.5"><Trash2 size={12} /></button>}
                    </div>
                  </div>
                );
              })}
              <div ref={msgEnd} />
            </div>

            {replyTo && (
              <div className="mx-3 sm:mx-4 mb-1 px-3 py-1.5 bg-ink-800 rounded-lg flex items-center justify-between text-xs text-ink-400 border border-ink-700">
                <span className="truncate">↩ Replying to <span className="text-ink-200 font-medium">{replyTo.displayName}</span>: {replyTo.text.substring(0, 50)}</span>
                <button onClick={() => setReplyTo(null)} className="text-ink-500 hover:text-ink-200 ml-2 shrink-0"><X size={13} /></button>
              </div>
            )}

            <form onSubmit={sendMsg} className="px-3 sm:px-4 py-3 border-t border-ink-800">
              <div className="flex gap-2">
                <input ref={inputRef} value={input} onChange={e => setInput(e.target.value)}
                  placeholder={`Message #${activeRoom.name}`} className="input flex-1 text-sm" maxLength={1000} />
                <button type="submit" disabled={!input.trim() || sending} className="btn-primary px-3 disabled:opacity-50">
                  {sending ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
