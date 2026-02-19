import React, { useState } from 'react';
import { Sun, Moon, Activity, Code2, BookOpen, Settings } from 'lucide-react';
import { useTheme } from './contexts/ThemeContext';
import Sidebar from './components/Sidebar';
import ChatInterface from './components/ChatInterface';
import DocumentPanel from './components/DocumentPanel';
import HealthBadge from './components/HealthBadge';
import HealthDashboard from './components/HealthDashboard';
import './styles/App.css';

function App() {
  const { theme, toggleTheme, isDark } = useTheme();
  const [activeConvId, setActiveConvId] = useState(null);
  const [showHealth, setShowHealth] = useState(false);
  const [showDocuments, setShowDocuments] = useState(false);
  const [selectedDocId, setSelectedDocId] = useState(null);
  const [documentContent, setDocumentContent] = useState(null);
  const [activeTab, setActiveTab] = useState('chat');

  const handleDocumentSelect = (docId, content) => {
    setSelectedDocId(docId);
    setDocumentContent(content);
  };

  return (
    <div className={`app-container ${isDark ? 'dark' : 'light'}`}>
      {/* Top Navigation */}
      <header className="app-header">
        <div className="header-left">
          <div className="app-logo">
            <span className="logo-icon">🤖</span>
            <span className="logo-text">AI Agent</span>
            <span className="logo-model">llama3.2:3B</span>
          </div>
          <nav className="header-nav">
            <button
              className={`nav-btn ${activeTab === 'chat' ? 'nav-active' : ''}`}
              onClick={() => setActiveTab('chat')}
            >
              <Code2 size={15} /> Chat
            </button>
            <button
              className={`nav-btn ${activeTab === 'docs' ? 'nav-active' : ''}`}
              onClick={() => { setActiveTab('docs'); setShowDocuments(true); }}
            >
              <BookOpen size={15} /> Documents
            </button>
          </nav>
        </div>

        <div className="header-right">
          <HealthBadge onClick={() => setShowHealth(true)} />
          <button
            className="icon-btn"
            onClick={toggleTheme}
            title={`Switch to ${isDark ? 'light' : 'dark'} theme`}
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </header>

      {/* Main Layout */}
      <main className="app-main">
        {/* Left Sidebar */}
        <Sidebar
          activeConvId={activeConvId}
          onSelectConversation={setActiveConvId}
          onNewConversation={setActiveConvId}
        />

        {/* Center Chat */}
        <div className="chat-section">
          <ChatInterface
            conversationId={activeConvId}
            documentContent={documentContent}
            onConversationStart={setActiveConvId}
          />
        </div>

        {/* Right Panel - Documents */}
        <div className={`right-panel ${showDocuments || activeTab === 'docs' ? 'panel-visible' : ''}`}>
          <div className="panel-toggle-bar">
            <button
              className="panel-toggle"
              onClick={() => setShowDocuments(prev => !prev)}
            >
              <BookOpen size={16} />
              <span>Documents</span>
            </button>
          </div>
          {(showDocuments || activeTab === 'docs') && (
            <DocumentPanel
              onDocumentSelect={handleDocumentSelect}
              selectedDocId={selectedDocId}
            />
          )}
        </div>
      </main>

      {/* Health Dashboard Modal */}
      {showHealth && (
        <HealthDashboard onClose={() => setShowHealth(false)} />
      )}
    </div>
  );
}

export default App;
