import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 60000,
});

// Health
export const checkHealth = () => api.get('/health');
export const checkModelHealth = () => api.get('/health/model');
export const getHealthStats = () => api.get('/health/stats');
export const getHealthHistory = () => api.get('/health/model/history');

// Conversations
export const getConversations = () => api.get('/chat/conversations');
export const createConversation = (data) => api.post('/chat/conversations', data);
export const getMessages = (convId) => api.get(`/chat/conversations/${convId}/messages`);
export const sendMessage = (convId, data) => api.post(`/chat/conversations/${convId}/messages`, data);
export const deleteConversation = (convId) => api.delete(`/chat/conversations/${convId}`);

// Documents
export const uploadDocument = (formData, onProgress) =>
  api.post('/documents/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: onProgress,
  });
export const getDocuments = () => api.get('/documents');
export const getDocumentContent = (id) => api.get(`/documents/${id}/content`);
export const deleteDocument = (id) => api.delete(`/documents/${id}`);

// Code
export const getGeneratedCode = () => api.get('/code');
export const generateCode = (data) => api.post('/code/generate', data);
export const buildCode = (id) => api.post(`/code/${id}/build`);
export const packageCode = (id) => api.post(`/code/${id}/package`);
export const downloadCode = (id) => `${API_URL}/code/${id}/download`;

// Learnings
export const getLearnings = () => api.get('/learnings');
export const addLearning = (data) => api.post('/learnings', data);
export const deleteLearning = (id) => api.delete(`/learnings/${id}`);

export default api;
