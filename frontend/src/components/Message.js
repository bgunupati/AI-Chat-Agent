import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus, vs } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Copy, Check, User, Bot, Download } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { format } from 'date-fns';

export default function Message({ message }) {
  const { isDark } = useTheme();
  const [copiedCode, setCopiedCode] = useState(null);
  const isUser = message.role === 'user';

  const copyCode = async (code, id) => {
    await navigator.clipboard.writeText(code);
    setCopiedCode(id);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const components = {
    code({ node, inline, className, children, ...props }) {
      const match = /language-(\w+)/.exec(className || '');
      const language = match ? match[1] : '';
      const codeStr = String(children).replace(/\n$/, '');
      const codeId = `code-${Math.random().toString(36).substr(2, 9)}`;

      if (!inline && language) {
        return (
          <div className="code-block">
            <div className="code-block-header">
              <span className="code-lang">{language}</span>
              <button
                className="code-copy-btn"
                onClick={() => copyCode(codeStr, codeId)}
              >
                {copiedCode === codeId ? <Check size={14} /> : <Copy size={14} />}
                {copiedCode === codeId ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <SyntaxHighlighter
              style={isDark ? vscDarkPlus : vs}
              language={language}
              PreTag="div"
              customStyle={{ margin: 0, borderRadius: '0 0 8px 8px', fontSize: '13px' }}
              {...props}
            >
              {codeStr}
            </SyntaxHighlighter>
          </div>
        );
      }

      return (
        <code className="inline-code" {...props}>
          {children}
        </code>
      );
    },
  };

  return (
    <div className={`message ${isUser ? 'message-user' : 'message-assistant'}`}>
      <div className="message-avatar">
        {isUser ? <User size={16} /> : <Bot size={16} />}
      </div>
      <div className="message-content">
        <div className="message-header">
          <span className="message-role">{isUser ? 'You' : 'Assistant'}</span>
          {message.created_at && (
            <span className="message-time">
              {format(new Date(message.created_at), 'HH:mm')}
            </span>
          )}
          {message.tokens_used > 0 && (
            <span className="message-tokens">{message.tokens_used} tokens</span>
          )}
        </div>
        <div className="message-body">
          {isUser ? (
            <p>{message.content}</p>
          ) : (
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={components}
            >
              {message.content}
            </ReactMarkdown>
          )}
        </div>
      </div>
    </div>
  );
}
