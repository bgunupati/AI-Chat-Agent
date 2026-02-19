import React, { useState, useRef } from 'react';
import { Upload, File, Trash2, FileText, X, CheckCircle, AlertCircle } from 'lucide-react';
import { uploadDocument, getDocuments, deleteDocument, getDocumentContent } from '../services/api';

export default function DocumentPanel({ onDocumentSelect, selectedDocId }) {
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const fileRef = useRef();

  const loadDocuments = async () => {
    try {
      const res = await getDocuments();
      setDocuments(res.data.data || []);
      setLoaded(true);
    } catch (err) {
      setError('Failed to load documents');
    }
  };

  React.useEffect(() => { loadDocuments(); }, []);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    setError(null);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append('file', file);

    try {
      await uploadDocument(formData, (progressEvent) => {
        const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        setUploadProgress(progress);
      });
      await loadDocuments();
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
      setUploadProgress(0);
      fileRef.current.value = '';
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this document?')) return;
    try {
      await deleteDocument(id);
      setDocuments(prev => prev.filter(d => d.id !== id));
      if (selectedDocId === id) onDocumentSelect(null, null);
    } catch (err) {
      setError('Failed to delete document');
    }
  };

  const handleSelect = async (doc) => {
    if (selectedDocId === doc.id) {
      onDocumentSelect(null, null);
      return;
    }
    try {
      const res = await getDocumentContent(doc.id);
      onDocumentSelect(doc.id, res.data.data?.content);
    } catch (err) {
      setError('Failed to load document content');
    }
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  };

  return (
    <div className="document-panel">
      <div className="panel-header">
        <FileText size={16} />
        <span>Documents</span>
        <span className="doc-count">{documents.length}</span>
      </div>

      <div className="upload-zone" onClick={() => fileRef.current?.click()}>
        <input
          ref={fileRef}
          type="file"
          hidden
          onChange={handleFileUpload}
          accept=".pdf,.doc,.docx,.txt,.md,.js,.ts,.py,.java,.html,.css,.json"
        />
        {uploading ? (
          <div className="upload-progress">
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${uploadProgress}%` }} />
            </div>
            <span>{uploadProgress}%</span>
          </div>
        ) : (
          <>
            <Upload size={20} />
            <span>Upload Document</span>
            <small>PDF, DOCX, TXT, code files</small>
          </>
        )}
      </div>

      {error && (
        <div className="error-banner">
          <AlertCircle size={14} />
          <span>{error}</span>
          <button onClick={() => setError(null)}><X size={12} /></button>
        </div>
      )}

      {selectedDocId && (
        <div className="doc-context-active">
          <CheckCircle size={14} />
          <span>Document active as context</span>
          <button onClick={() => onDocumentSelect(null, null)}><X size={12} /></button>
        </div>
      )}

      <div className="document-list">
        {documents.map(doc => (
          <div
            key={doc.id}
            className={`document-item ${selectedDocId === doc.id ? 'doc-selected' : ''}`}
            onClick={() => handleSelect(doc)}
          >
            <File size={14} />
            <div className="doc-info">
              <span className="doc-name" title={doc.original_name}>
                {doc.original_name.length > 22
                  ? doc.original_name.substring(0, 22) + '...'
                  : doc.original_name}
              </span>
              <span className="doc-meta">
                {formatSize(doc.file_size)} · {doc.processed ? '✓ Ready' : '⏳ Processing'}
              </span>
            </div>
            <button
              className="doc-delete"
              onClick={(e) => handleDelete(doc.id, e)}
              title="Delete document"
            >
              <Trash2 size={12} />
            </button>
          </div>
        ))}
        {documents.length === 0 && loaded && (
          <p className="empty-state">No documents yet</p>
        )}
      </div>
    </div>
  );
}
