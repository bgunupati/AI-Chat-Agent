import React, { useState, useEffect } from 'react';
import { Plus, MessageSquare, Trash2 } from 'lucide-react';
import { getConversations, createConversation, deleteConversation } from '../services/api';
import { format } from 'date-fns';

export default function Sidebar({ activeConvId, onSelectConversation, onNewConversation }) {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadConversations = async () => {
    try {
      const res = await getConversations();
      setConversations(res.data.data || []);
    } catch (err) {
      console.error('Failed to load conversations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, [activeConvId]);

  const handleNew = async () => {
    try {
      const res = await createConversation({ title: 'New Conversation' });
      const conv = res.data.data;
      setConversations(prev => [conv, ...prev]);
      onNewConversation(conv.id);
    } catch (err) {
      console.error('Failed to create conversation');
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this conversation?')) return;
    try {
      await deleteConversation(id);
      setConversations(prev => prev.filter(c => c.id !== id));
      if (activeConvId === id) onNewConversation(null);
    } catch (err) {
      console.error('Failed to delete');
    }
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <span className="sidebar-title">Conversations</span>
        <button className="btn-new-chat" onClick={handleNew} title="New conversation">
          <Plus size={18} />
        </button>
      </div>

      <div className="conversation-list">
        {loading ? (
          <div className="loading-conversations">
            {[1, 2, 3].map(i => (
              <div key={i} className="conv-skeleton" />
            ))}
          </div>
        ) : conversations.length === 0 ? (
          <div className="empty-conversations">
            <MessageSquare size={32} />
            <p>No conversations yet</p>
            <button className="btn-start" onClick={handleNew}>Start chatting</button>
          </div>
        ) : (
          conversations.map(conv => (
            <div
              key={conv.id}
              className={`conversation-item ${activeConvId === conv.id ? 'conv-active' : ''}`}
              onClick={() => onSelectConversation(conv.id)}
            >
              <MessageSquare size={14} />
              <div className="conv-info">
                <span className="conv-title">
                  {conv.title?.length > 28
                    ? conv.title.substring(0, 28) + '...'
                    : conv.title || 'Conversation'}
                </span>
                <span className="conv-meta">
                  {conv.message_count || 0} msgs ·{' '}
                  {format(new Date(conv.updated_at), 'MMM d')}
                </span>
              </div>
              <button
                className="conv-delete"
                onClick={(e) => handleDelete(conv.id, e)}
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
