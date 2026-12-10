'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import AdminCalendar from './components/AdminCalendar';
import { CONFIG } from '../config';

interface ActiveDoc {
  id: string;
  title: string;
  documentType: string;
  sourceName: string;
  chunkCount: number;
  createdAt: string;
}

interface ConversationLogItem {
  id: string;
  sessionId: string;
  agentId: string;
  initialCredits: number;
  finalCredits: number;
  creditsUsed: number;
  messageCount: number;
  createdAt: string;
}

interface CreditStats {
  totalConversations: number;
  totalCreditsUsed: number;
  avgCreditsPerCall: number;
}

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<'calendar' | 'knowledge' | 'credits'>('calendar');

  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<{
    type: 'success' | 'duplicate' | 'error' | null;
    message: string;
  }>({ type: null, message: '' });

  const [isIngestingProjects, setIsIngestingProjects] = useState(false);
  const [projectIngestionStatus, setProjectIngestionStatus] = useState<{
    type: 'success' | 'error' | null;
    message: string;
  }>({ type: null, message: '' });

  const [documents, setDocuments] = useState<ActiveDoc[]>([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const [creditLogs, setCreditLogs] = useState<ConversationLogItem[]>([]);
  const [creditStats, setCreditStats] = useState<CreditStats>({
    totalConversations: 0,
    totalCreditsUsed: 0,
    avgCreditsPerCall: 0,
  });
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);

  const fetchDocuments = useCallback(async () => {
    try {
      setIsLoadingDocs(true);
      const res = await fetch(`${CONFIG.API_URL}/api/knowledge/documents`);
      const data = await res.json();
      if (data.success && Array.isArray(data.documents)) {
        setDocuments(data.documents);
      }
    } catch (err) {
      console.error('Failed to fetch documents:', err);
    } finally {
      setIsLoadingDocs(false);
    }
  }, []);

  const fetchCreditLogs = useCallback(async () => {
    try {
      setIsLoadingLogs(true);
      const res = await fetch(`${CONFIG.API_URL}/api/ai/conversations/logs`);
      const data = await res.json();
      if (data.success) {
        setCreditLogs(data.logs || []);
        if (data.stats) {
          setCreditStats(data.stats);
        }
      }
    } catch (err) {
      console.error('Failed to fetch credit logs:', err);
    } finally {
      setIsLoadingLogs(false);
    }
  }, []);

  const handleIngestProjects = async () => {
    if (isIngestingProjects) return;
    try {
      setIsIngestingProjects(true);
      setProjectIngestionStatus({ type: null, message: '' });

      const res = await fetch(`${CONFIG.API_URL}/api/ingestion/projects`, {
        method: 'POST'
      });
      const data = await res.json();

      if (res.ok && data.success) {
        const rep = data.report;
        setProjectIngestionStatus({
          type: 'success',
          message: `Successfully indexed ${rep.documentsCreated} projects (${rep.chunksCreated} chunks, ${rep.embeddingsGenerated} embeddings) in ${rep.durationMs}ms!`
        });
        await fetchDocuments();
      } else {
        setProjectIngestionStatus({
          type: 'error',
          message: data.message || 'Failed to ingest portfolio projects.'
        });
      }
    } catch (err: any) {
      setProjectIngestionStatus({
        type: 'error',
        message: err.message || 'Network error while ingesting projects.'
      });
    } finally {
      setIsIngestingProjects(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'knowledge') {
      fetchDocuments();
    } else if (activeTab === 'credits') {
      fetchCreditLogs();
    }
  }, [activeTab, fetchDocuments, fetchCreditLogs]);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    try {
      setIsUploading(true);
      setUploadStatus({ type: null, message: '' });

      const formData = new FormData();
      formData.append('file', file);

      // Call API backend endpoint
      const res = await fetch(`${CONFIG.API_URL}/api/ingestion/upload`, {
        method: 'POST',
        body: formData,
      });

      const result = await res.json();

      if (res.ok && result.success) {
        if (result.isDuplicate) {
          setUploadStatus({
            type: 'duplicate',
            message: result.message || 'This document is already saved in the AI memory. No duplicates created.',
          });
        } else {
          setUploadStatus({
            type: 'success',
            message: result.message || `Successfully indexed "${result.documentTitle}" into AI memory!`,
          });
          setFile(null);
          fetchDocuments();
        }
      } else {
        setUploadStatus({
          type: 'error',
          message: result.message || 'Failed to process and index the document.',
        });
      }
    } catch (err: any) {
      console.error('Upload error:', err);
      setUploadStatus({
        type: 'error',
        message: err.message || 'Network error occurred while uploading file.',
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteDoc = async (id: string, title: string) => {
    if (!window.confirm(`Are you sure you want to remove "${title}" from the AI memory?`)) return;

    try {
      const res = await fetch(`${CONFIG.API_URL}/api/knowledge/documents/${id}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        setDocuments(prev => prev.filter(d => d.id !== id));
      }
    } catch (err) {
      console.error('Failed to delete document:', err);
    }
  };

  const filteredDocs = documents.filter(d =>
    d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    d.sourceName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="admin-container">
      {/* Top Header */}
      <div className="admin-header-row">
        <div>
          <h1 style={{ fontSize: 'clamp(1.5rem, 4vw, 2.2rem)', fontWeight: '700', color: '#ffffff', letterSpacing: '-0.5px' }}>
            Admin Dashboard
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: '4px' }}>
            Manage scheduled meet calls calendar and AI Voice assistant knowledge base.
          </p>
        </div>

        <Link href="/" className="btn-secondary" style={{ padding: '10px 20px', fontSize: '0.85rem' }}>
          ← Back to Assistant
        </Link>
      </div>

      {/* Navigation Tabs Bar */}
      <div className="admin-tabs-bar">
        <button
          onClick={() => setActiveTab('calendar')}
          className="admin-tab-btn"
          style={{
            background: activeTab === 'calendar' ? 'var(--accent-gradient)' : 'rgba(15, 23, 42, 0.4)',
            color: activeTab === 'calendar' ? '#ffffff' : 'var(--text-muted)',
            boxShadow: activeTab === 'calendar' ? '0 4px 14px rgba(99, 102, 241, 0.3)' : 'none'
          }}
        >
          📅 Scheduled Meet Calls
        </button>

        <button
          onClick={() => setActiveTab('knowledge')}
          className="admin-tab-btn"
          style={{
            background: activeTab === 'knowledge' ? 'var(--accent-gradient)' : 'rgba(15, 23, 42, 0.4)',
            color: activeTab === 'knowledge' ? '#ffffff' : 'var(--text-muted)',
            boxShadow: activeTab === 'knowledge' ? '0 4px 14px rgba(99, 102, 241, 0.3)' : 'none'
          }}
        >
          📚 AI Memory & Knowledge Base
        </button>

        <button
          onClick={() => setActiveTab('credits')}
          className="admin-tab-btn"
          style={{
            background: activeTab === 'credits' ? 'var(--accent-gradient)' : 'rgba(15, 23, 42, 0.4)',
            color: activeTab === 'credits' ? '#ffffff' : 'var(--text-muted)',
            boxShadow: activeTab === 'credits' ? '0 4px 14px rgba(99, 102, 241, 0.3)' : 'none'
          }}
        >
          💳 ElevenLabs Credit Logs
        </button>
      </div>


      {/* Tab 1: Scheduled Meet Calls Calendar */}
      {activeTab === 'calendar' && (
        <AdminCalendar />
      )}

      {/* Tab 2: AI Knowledge Base Management */}
      {activeTab === 'knowledge' && (
        <>
          {/* Upload Zone Card */}
          <div className="glass-panel" style={{ padding: '32px', marginBottom: '40px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
              <div style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: 'var(--accent-gradient)',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                fontSize: '1.1rem'
              }}>
                📄
              </div>
              <div>
                <h2 style={{ fontSize: '1.15rem', fontWeight: '700', color: '#ffffff' }}>Upload New Document</h2>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Automatic text extraction, vector embedding, & duplicate prevention</p>
              </div>
            </div>

            <form onSubmit={handleUpload}>
              <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                style={{
                  border: `2px dashed ${dragActive ? '#6366f1' : 'var(--border-color)'}`,
                  borderRadius: '16px',
                  padding: '36px 24px',
                  textAlign: 'center',
                  background: dragActive ? 'rgba(99, 102, 241, 0.08)' : 'rgba(15, 23, 42, 0.4)',
                  transition: 'all 0.2s ease',
                  cursor: 'pointer',
                  marginBottom: '20px'
                }}
                onClick={() => document.getElementById('file-upload-input')?.click()}
              >
                <input
                  id="file-upload-input"
                  type="file"
                  accept=".pdf,.txt,.md,.doc,.docx,.csv"
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />

                <div style={{ fontSize: '2.5rem', marginBottom: '12px', opacity: 0.9 }}>
                  {file ? '📑' : '📥'}
                </div>

                {file ? (
                  <div>
                    <p style={{ fontWeight: '600', color: '#ffffff', fontSize: '1rem' }}>{file.name}</p>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                      {(file.size / 1024).toFixed(1)} KB • Click or drag another file to replace
                    </p>
                  </div>
                ) : (
                  <div>
                    <p style={{ fontWeight: '600', color: '#ffffff', fontSize: '0.95rem' }}>
                      Drag & drop your PDF, document, or text file here
                    </p>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '6px' }}>
                      Supports PDF, TXT, Markdown (.md), DOCX (Max 25MB)
                    </p>
                  </div>
                )}
              </div>

              {/* Status Banners */}
              {uploadStatus.type && (
                <div style={{
                  padding: '14px 18px',
                  borderRadius: '12px',
                  marginBottom: '20px',
                  fontSize: '0.88rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  background:
                    uploadStatus.type === 'success'
                      ? 'rgba(16, 185, 129, 0.12)'
                      : uploadStatus.type === 'duplicate'
                      ? 'rgba(245, 158, 11, 0.12)'
                      : 'rgba(239, 68, 68, 0.12)',
                  border: `1px solid ${
                    uploadStatus.type === 'success'
                      ? 'rgba(16, 185, 129, 0.3)'
                      : uploadStatus.type === 'duplicate'
                      ? 'rgba(245, 158, 11, 0.3)'
                      : 'rgba(239, 68, 68, 0.3)'
                  }`,
                  color:
                    uploadStatus.type === 'success'
                      ? '#34d399'
                      : uploadStatus.type === 'duplicate'
                      ? '#fbbf24'
                      : '#f87171'
                }}>
                  <span>
                    {uploadStatus.type === 'success' ? '✨' : uploadStatus.type === 'duplicate' ? 'ℹ️' : '⚠️'}
                  </span>
                  <span>{uploadStatus.message}</span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                {file && (
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    className="btn-secondary"
                    disabled={isUploading}
                    style={{ padding: '12px 24px', fontSize: '0.9rem' }}
                  >
                    Clear Selection
                  </button>
                )}

                <button
                  type="submit"
                  disabled={!file || isUploading}
                  className="btn-primary"
                  style={{
                    opacity: !file || isUploading ? 0.5 : 1,
                    cursor: !file || isUploading ? 'not-allowed' : 'pointer'
                  }}
                >
                  {isUploading ? '⚡ Indexing into AI Memory...' : '🚀 Upload & Add to AI Memory'}
                </button>
              </div>
            </form>
          </div>

          {/* Indexed Documents Table Section */}
          <div className="glass-panel" style={{ padding: '32px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
              <div>
                <h2 style={{ fontSize: '1.2rem', fontWeight: '700', color: '#ffffff' }}>Active AI Memory Base</h2>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {documents.length} document{documents.length !== 1 ? 's' : ''} currently active in database
                </p>
              </div>

              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={handleIngestProjects}
                  disabled={isIngestingProjects}
                  className="btn-secondary"
                  style={{
                    padding: '10px 18px',
                    fontSize: '0.85rem',
                    background: 'rgba(99, 102, 241, 0.15)',
                    borderColor: 'rgba(99, 102, 241, 0.4)',
                    color: '#a5b4fc',
                    cursor: isIngestingProjects ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  {isIngestingProjects ? '⚡ Ingesting 55 Projects...' : '📥 Ingest Projects Portfolio'}
                </button>

                <input
                  type="text"
                  placeholder="Search documents..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  style={{
                    padding: '10px 16px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)',
                    background: 'rgba(15, 23, 42, 0.6)',
                    color: '#ffffff',
                    fontSize: '0.85rem',
                    outline: 'none',
                    minWidth: '220px'
                  }}
                />
              </div>
            </div>

            {projectIngestionStatus.type && (
              <div style={{
                padding: '12px 18px',
                borderRadius: '12px',
                marginBottom: '20px',
                background: projectIngestionStatus.type === 'success' ? 'rgba(34, 197, 94, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                border: `1px solid ${projectIngestionStatus.type === 'success' ? '#22c55e' : '#ef4444'}`,
                color: projectIngestionStatus.type === 'success' ? '#4ade80' : '#fca5a5',
                fontSize: '0.85rem',
                display: 'flex',
                alignItems: 'center',
                gap: '10px'
              }}>
                <span>{projectIngestionStatus.type === 'success' ? '✅' : '⚠️'}</span>
                <span>{projectIngestionStatus.message}</span>
              </div>
            )}

            {isLoadingDocs ? (
              <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                Loading AI knowledge base...
              </div>
            ) : filteredDocs.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                No documents found. Upload a file above to add to AI memory!
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      <th style={{ padding: '12px 16px' }}>Document Name</th>
                      <th style={{ padding: '12px 16px' }}>Type</th>
                      <th style={{ padding: '12px 16px' }}>Source</th>
                      <th style={{ padding: '12px 16px' }}>Chunks</th>
                      <th style={{ padding: '12px 16px' }}>Date Added</th>
                      <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDocs.map(doc => (
                      <tr key={doc.id} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.04)', transition: 'background 0.2s ease' }}>
                        <td style={{ padding: '14px 16px', fontWeight: '600', color: '#ffffff' }}>
                          {doc.title}
                        </td>
                        <td style={{ padding: '14px 16px' }}>
                          <span style={{
                            padding: '4px 10px',
                            borderRadius: '12px',
                            fontSize: '0.72rem',
                            fontWeight: '600',
                            textTransform: 'uppercase',
                            background: 'rgba(99, 102, 241, 0.15)',
                            color: '#a5b4fc',
                            border: '1px solid rgba(99, 102, 241, 0.3)'
                          }}>
                            {doc.documentType}
                          </span>
                        </td>
                        <td style={{ padding: '14px 16px', color: 'var(--text-muted)' }}>
                          {doc.sourceName}
                        </td>
                        <td style={{ padding: '14px 16px', color: 'var(--text-muted)' }}>
                          {doc.chunkCount} chunks
                        </td>
                        <td style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                          {new Date(doc.createdAt).toLocaleDateString()}
                        </td>
                        <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                          <button
                            onClick={() => handleDeleteDoc(doc.id, doc.title)}
                            style={{
                              background: 'rgba(239, 68, 68, 0.1)',
                              border: '1px solid rgba(239, 68, 68, 0.25)',
                              color: '#f87171',
                              padding: '6px 12px',
                              borderRadius: '8px',
                              fontSize: '0.75rem',
                              cursor: 'pointer',
                              fontWeight: '600',
                              transition: 'all 0.2s ease'
                            }}
                            onMouseEnter={e => (e.currentTarget.style.background = 'rgba(239, 68, 68, 0.25)')}
                            onMouseLeave={e => (e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)')}
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* Tab 3: ElevenLabs Credit Usage & Conversation History */}
      {activeTab === 'credits' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          {/* Summary Analytics Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px' }}>
            <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ fontSize: '2.2rem' }}>📞</div>
              <div>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '600' }}>
                  Total Sessions
                </p>
                <h3 style={{ fontSize: '1.6rem', fontWeight: '700', color: '#ffffff', marginTop: '2px' }}>
                  {creditStats.totalConversations}
                </h3>
              </div>
            </div>

            <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ fontSize: '2.2rem' }}>💳</div>
              <div>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '600' }}>
                  Total Credits Used
                </p>
                <h3 style={{ fontSize: '1.6rem', fontWeight: '700', color: '#60a5fa', marginTop: '2px' }}>
                  {creditStats.totalCreditsUsed.toLocaleString()}
                </h3>
              </div>
            </div>

            <div className="glass-panel" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ fontSize: '2.2rem' }}>📊</div>
              <div>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '600' }}>
                  Avg Credits / Call
                </p>
                <h3 style={{ fontSize: '1.6rem', fontWeight: '700', color: '#a5b4fc', marginTop: '2px' }}>
                  {creditStats.avgCreditsPerCall.toLocaleString()}
                </h3>
              </div>
            </div>
          </div>

          {/* Conversation Credit Usage Table */}
          <div className="glass-panel" style={{ padding: '32px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <div>
                <h2 style={{ fontSize: '1.2rem', fontWeight: '700', color: '#ffffff' }}>ElevenLabs Conversation Credit Logs</h2>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                  Per-session breakdown of ElevenLabs credits consumed before and after every voice call.
                </p>
              </div>

              <button
                onClick={fetchCreditLogs}
                className="btn-secondary"
                style={{ padding: '8px 16px', fontSize: '0.8rem' }}
              >
                🔄 Refresh Logs
              </button>
            </div>

            {isLoadingLogs ? (
              <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                Loading conversation credit logs...
              </div>
            ) : creditLogs.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                No conversation credit logs recorded yet. Start a conversation with the AI Assistant to log credits!
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      <th style={{ padding: '12px 16px' }}>Session ID</th>
                      <th style={{ padding: '12px 16px' }}>Date</th>
                      <th style={{ padding: '12px 16px' }}>Time</th>
                      <th style={{ padding: '12px 16px' }}>Messages</th>
                      <th style={{ padding: '12px 16px', textAlign: 'right' }}>Credits Consumed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {creditLogs.map((log) => {
                      const dateObj = new Date(log.createdAt);
                      const formattedDate = dateObj.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
                      const formattedTime = dateObj.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
                      const displaySessionId = log.sessionId.length > 15 ? log.sessionId.slice(0, 15) : log.sessionId;

                      return (
                        <tr key={log.id} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.04)', transition: 'background 0.2s ease' }}>
                          <td style={{ padding: '14px 16px', fontWeight: '600', color: '#ffffff', fontFamily: 'monospace', fontSize: '0.82rem' }}>
                            {displaySessionId}
                          </td>
                          <td style={{ padding: '14px 16px', color: '#ffffff', fontSize: '0.82rem' }}>
                            {formattedDate}
                          </td>
                          <td style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                            {formattedTime}
                          </td>
                          <td style={{ padding: '14px 16px', color: 'var(--text-muted)' }}>
                            {log.messageCount} msg{log.messageCount !== 1 ? 's' : ''}
                          </td>
                          <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                            <span style={{
                              padding: '4px 12px',
                              borderRadius: '12px',
                              fontSize: '0.8rem',
                              fontWeight: '700',
                              background: log.creditsUsed > 0 ? 'rgba(96, 165, 250, 0.15)' : 'rgba(148, 163, 184, 0.15)',
                              color: log.creditsUsed > 0 ? '#60a5fa' : '#94a3b8',
                              border: `1px solid ${log.creditsUsed > 0 ? 'rgba(96, 165, 250, 0.3)' : 'rgba(148, 163, 184, 0.3)'}`
                            }}>
                              {log.creditsUsed} credits
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
