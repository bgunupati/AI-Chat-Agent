import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Send, Code2, Loader2, AlertCircle, Bot } from 'lucide-react';
import { getMessages, sendMessage } from '../services/api';
import Message from './Message';
import { v4 as uuidv4 } from 'uuid';

export default function ChatInterface({ conversationId, documentContent, onConversationStart }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [activeConvId, setActiveConvId] = useState(conversationId);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadMessages = useCallback(async (convId) => {
    if (!convId) { setMessages([]); return; }
    try {
      const res = await getMessages(convId);
      setMessages(res.data.data || []);
    } catch (err) {
      console.error('Failed to load messages');
    }
  }, []);

  useEffect(() => {
    setActiveConvId(conversationId);
    loadMessages(conversationId);
  }, [conversationId, loadMessages]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || sending) return;

    setError(null);
    setSending(true);
    setInput('');

    // Determine conversation ID
    let convId = activeConvId;
    if (!convId) {
      convId = uuidv4();
      setActiveConvId(convId);
      if (onConversationStart) onConversationStart(convId);
    }

    // Optimistic user message
    const tempUserMsg = {
      id: 'temp-user-' + Date.now(),
      role: 'user',
      content: trimmed,
      created_at: new Date().toISOString(),
    };
    setMessages(prev => [...prev, tempUserMsg]);

    // Thinking indicator
    const tempThinking = {
      id: 'temp-thinking',
      role: 'assistant',
      content: '...',
      isThinking: true,
      created_at: new Date().toISOString(),
    };
    setMessages(prev => [...prev, tempThinking]);

    try {
      const res = await sendMessage(convId, {
        message: trimmed,
        documentContext: documentContent,
      });

      const { userMessage, assistantMessage } = res.data.data;

      setMessages(prev =>
        prev
          .filter(m => m.id !== 'temp-user-' + tempUserMsg.id.split('-').pop() && m.id !== 'temp-thinking')
          .map(m => m.id === tempUserMsg.id ? userMessage : m)
          .concat(
            prev.some(m => m.id === tempUserMsg.id) ? [assistantMessage] : [userMessage, assistantMessage]
          )
      );

      // Clean reload
      await loadMessages(convId);
    } catch (err) {
      setMessages(prev => prev.filter(m => !m.isThinking));
      setError(err.response?.data?.error || 'Failed to send message. Is the model running?');
    } finally {
      setSending(false);
      textareaRef.current?.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTextareaResize = (e) => {
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 200) + 'px';
  };

  return (
    <div className="chat-interface">
      {/* Messages Area */}
      <div className="messages-area">
        {messages.length === 0 ? (
          <div className="chat-welcome">
            <div className="welcome-icon">
              <Bot size={48} />
            </div>
            <h2>AI Agent Assistant</h2>
            <p>Connected to <strong>llama3.2:3B-Q4_0</strong> via Docker</p>
            <div className="welcome-suggestions">
              {[
                'Write a Python hello world script',
                'Explain how React hooks work',
                'Generate a REST API in Express.js',
                'Write a SQL query for user analytics',
              ].map((suggestion, i) => (
                <button
                  key={i}
                  className="suggestion-chip"
                  onClick={() => { setInput(suggestion); textareaRef.current?.focus(); }}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg, i) => (
              <div key={msg.id || i}>
                {msg.isThinking ? (
                  <div className="message message-assistant">
                    <div className="message-avatar"><Bot size={16} /></div>
                    <div className="message-content">
                      <div className="thinking-indicator">
                        <span /><span /><span />
                      </div>
                    </div>
                  </div>
                ) : (
                  <Message message={msg} />
                )}
              </div>
            ))}
          </>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Error Banner */}
      {error && (
        <div className="error-banner chat-error">
          <AlertCircle size={16} />
          <span>{error}</span>
          <button onClick={() => setError(null)}>✕</button>
        </div>
      )}

      {/* Document context indicator */}
      {documentContent && (
        <div className="doc-context-indicator">
          <Code2 size={14} />
          <span>Document attached as context</span>
        </div>
      )}

      {/* Input Area */}
      <div className="chat-input-area">
        <div className="input-container">
          <textarea
            ref={textareaRef}
            className="chat-textarea"
            value={input}
            onChange={(e) => { setInput(e.target.value); handleTextareaResize(e); }}
            onKeyDown={handleKeyDown}
            placeholder="Message the AI... (Enter to send, Shift+Enter for newline)"
            disabled={sending}
            rows={1}
          />
          <button
            className={`send-button ${sending ? 'sending' : ''} ${!input.trim() ? 'disabled' : ''}`}
            onClick={handleSend}
            disabled={sending || !input.trim()}
          >
            {sending ? <Loader2 size={18} className="spin" /> : <Send size={18} />}
          </button>
        </div>
        <div className="input-footer">
          <span>Model: llama3.2:3B-Q4_0 · Shift+Enter for newline</span>
        </div>
      </div>
    </div>
  );
}
