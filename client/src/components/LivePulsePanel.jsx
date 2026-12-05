import { useState } from 'react';
import { Bell, MessageSquare, Radio, Send, X } from 'lucide-react';
import { useSocket } from '../context/SocketContext';
import './LivePulsePanel.css';

export function LivePulsePanel() {
  const {
    status,
    errorMessage,
    notifications,
    chatMessages,
    activeEventId,
    sendChatMessage,
  } = useSocket();

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('activity'); // activity | chat
  const [draft, setDraft] = useState('');

  const handleSend = (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    if (sendChatMessage(text, activeEventId)) {
      setDraft('');
    }
  };

  return (
    <aside className="pulse-dock" aria-label="Live activity and Neon Lounge chat">
      {!open ? (
        <button
          type="button"
          className="pulse-launcher btn btn-secondary"
          onClick={() => setOpen(true)}
          aria-expanded={false}
        >
          <Radio size={16} />
          <span>Neon Lounge</span>
          {notifications.length > 0 && (
            <span className="pulse-count">{notifications.length}</span>
          )}
        </button>
      ) : (
        <div className="pulse-panel card">
          <div className="pulse-header">
            <div className="pulse-title">
              <Radio size={15} className={`pulse-icon-${status}`} />
              <span>Neon Lounge</span>
              <span className="pulse-status-text">({status})</span>
            </div>
            <button
              type="button"
              className="pulse-close"
              onClick={() => setOpen(false)}
              aria-label="Minimize Neon Lounge"
            >
              <X size={16} />
            </button>
          </div>

          <div className="pulse-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'activity'}
              className={`pulse-tab ${tab === 'activity' ? 'active' : ''}`}
              onClick={() => setTab('activity')}
            >
              <Bell size={14} /> Live Feed ({notifications.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'chat'}
              className={`pulse-tab ${tab === 'chat' ? 'active' : ''}`}
              onClick={() => setTab('chat')}
            >
              <MessageSquare size={14} /> Lounge Chat ({chatMessages.length})
            </button>
          </div>

          {errorMessage && (
            <div className="pulse-error">{errorMessage}</div>
          )}

          {tab === 'activity' ? (
            <div className="pulse-body">
              {notifications.length === 0 ? (
                <p className="pulse-empty">
                  Live seat bookings and cancellations will appear here in real time.
                </p>
              ) : (
                <ul className="pulse-list">
                  {notifications.map((n) => (
                    <li key={n.id} className="pulse-item">
                      <span className="pulse-item-msg">{n.message}</span>
                      <span className="pulse-item-meta">
                        {n.availableSeats} seats left ·{' '}
                        {new Date(n.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <div className="pulse-chat-wrap">
              <div className="pulse-body">
                {chatMessages.length === 0 ? (
                  <p className="pulse-empty">
                    {activeEventId
                      ? 'Say hi to others viewing this show!'
                      : 'Welcome to the Neon Lounge lobby chat.'}
                  </p>
                ) : (
                  <ul className="pulse-list">
                    {chatMessages.map((m) => (
                      <li key={m.id} className="pulse-chat-msg">
                        <div className="pulse-chat-head">
                          <strong>{m.senderName}</strong>
                          <span>
                            {new Date(m.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p>{m.text}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <form className="pulse-chat-form" onSubmit={handleSend}>
                <input
                  type="text"
                  className="input"
                  placeholder={
                    status === 'connected'
                      ? 'Send a message...'
                      : 'Reconnecting to live chat...'
                  }
                  value={draft}
                  maxLength={240}
                  disabled={status !== 'connected'}
                  onChange={(e) => setDraft(e.target.value)}
                />
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={status !== 'connected' || !draft.trim()}
                  aria-label="Send chat message"
                >
                  <Send size={14} />
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
