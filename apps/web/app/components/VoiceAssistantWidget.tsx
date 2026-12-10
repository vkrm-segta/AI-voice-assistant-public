'use client';

import React, { useState, useCallback } from 'react';
import { ConversationProvider, useConversation } from '@elevenlabs/react';
import AudioVisualizer from './AudioVisualizer';
import { VoiceConnectionState } from '../types';
import { CONFIG } from '../config';

interface TranscriptItem {
  id: string;
  sender: 'user' | 'agent';
  text: string;
  timestamp: string;
  sources?: Array<{ title: string; url?: string; documentType: string }>;
}

function InnerWidget() {
  const [transcripts, setTranscripts] = useState<TranscriptItem[]>([

    {
      id: 'init-1',
      sender: 'agent',
      text: 'Hello! I am the KeyMouse IT AI Voice Assistant. Ask me about our software engineering services or tell me "I want to book a call" and I will schedule an appointment for you!',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);

  const [isMuted, setIsMuted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [creditUsage, setCreditUsage] = useState<{
    initial: number | null;
    final: number | null;
    spent: number | null;
  }>({ initial: null, final: null, spent: null });

  const initialCreditsRef = React.useRef<number | null>(null);

  const fetchCredits = useCallback(async (): Promise<number | null> => {
    try {
      const res = await fetch(`${CONFIG.API_URL}/api/ai/credits`);
      if (!res.ok) return null;
      const data = await res.json();
      return typeof data.characterCount === 'number' ? data.characterCount : null;
    } catch (err) {
      console.warn('[ElevenLabs Credit Tracker] Could not fetch backend credits:', err);
      return null;
    }
  }, []);

  const messagesEndRef = React.useRef<HTMLDivElement | null>(null);

  // Auto scroll to bottom when transcripts update
  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcripts]);

  const cleanTranscriptText = (rawText: string): string => {
    if (!rawText) return '';
    return rawText
      // Remove bracketed tone/emotion tags like [warmly], [Absolutely]!, [cheerfully], etc.
      .replace(/\[[a-zA-Z0-9_\s-]+\]!*/gi, '')
      // Trim leading punctuation leftovers (e.g. leftover "!" or whitespace)
      .replace(/^[!?,.\s]+/, '')
      .trim();
  };

  const conversation = useConversation({
    onConnect: async () => {
      console.log('[ElevenLabs Voice] Connected successfully.');
      setErrorMessage(null);

      // Log credits BEFORE conversation starts
      const countBefore = await fetchCredits();
      if (countBefore !== null) {
        initialCreditsRef.current = countBefore;
        setCreditUsage({ initial: countBefore, final: null, spent: null });
        console.log(`[ElevenLabs Credit Log] 🟢 BEFORE CONVERSATION: ${countBefore} total credits used so far.`);
      }
    },
    onDisconnect: async () => {
      console.log('[ElevenLabs Voice] Disconnected.');

      // Wait 1.5 seconds for ElevenLabs system to process conversation usage
      setTimeout(async () => {
        const countAfter = await fetchCredits();
        const countBefore = initialCreditsRef.current;
        if (countAfter !== null && countBefore !== null) {
          const spent = Math.max(0, countAfter - countBefore);
          setCreditUsage({ initial: countBefore, final: countAfter, spent });
          console.log(`[ElevenLabs Credit Log] 🔴 AFTER CONVERSATION: ${countAfter} total credits used.`);
          console.log(`[ElevenLabs Credit Log] 📊 CREDITS SPENT IN THIS SESSION: ${spent} credits.`);

          // Save conversation credit log to database
          try {
            await fetch(`${CONFIG.API_URL}/api/ai/conversations/log`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                sessionId: `conv-${Math.floor(Date.now() / 1000)}`,
                initialCredits: countBefore,
                finalCredits: countAfter,
                creditsUsed: spent,
                messageCount: transcripts.length,
              }),
            });
            console.log('[ElevenLabs Credit Log] Persisted conversation log entry to database.');
          } catch (logErr) {
            console.error('Failed to persist conversation log entry:', logErr);
          }
        }
      }, 1500);
    },
    onMessage: (message: any) => {
      console.log('[ElevenLabs Voice] Received message:', message);
      if (message.source === 'user' || message.user_transcript) {
        const raw = message.message || message.user_transcript;
        const text = cleanTranscriptText(raw);
        if (text) {
          setTranscripts(prev => [
            ...prev,
            {
              id: `usr-${Date.now()}`,
              sender: 'user',
              text,
              timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
            }
          ]);
        }
      } else if (message.source === 'ai' || message.agent_response) {
        const raw = message.message || message.agent_response;
        const text = cleanTranscriptText(raw);
        if (text) {
          setTranscripts(prev => [
            ...prev,
            {
              id: `ai-${Date.now()}`,
              sender: 'agent',
              text,
              timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
            }
          ]);
        }
      }
    },
    onError: (err: any) => {
      console.error('[ElevenLabs Voice Error]:', err);
      setErrorMessage(typeof err === 'string' ? err : err?.message || 'Voice session error occurred.');
    }
  });

  // Derive active status dynamically from ElevenLabs SDK state
  const computedState: VoiceConnectionState = React.useMemo(() => {
    if (errorMessage) return 'error';
    if (conversation.status === 'connecting') return 'connecting';
    if (conversation.status === 'connected') {
      return conversation.isSpeaking ? 'speaking' : 'listening';
    }
    return conversation.status === 'disconnected' ? 'disconnected' : 'idle';
  }, [conversation.status, conversation.isSpeaking, errorMessage]);

  const connectionState = computedState;


  const startConversation = useCallback(async () => {
    try {
      setErrorMessage(null);

      // Request microphone permissions
      await navigator.mediaDevices.getUserMedia({ audio: true });

      const agentId = process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_ID || CONFIG.ELEVENLABS.AGENT_ID || 'agent_3701kzwy3mn1em186g4zcgqv2xd6';
      console.log('[ElevenLabs Voice] Initiating session with Agent ID:', agentId);
      
      if (!agentId || agentId === 'your_elevenlabs_agent_id_here') {
        setErrorMessage('ElevenLabs Agent ID is missing or invalid.');
        return;
      }

      await conversation.startSession({
        agentId,
      });
    } catch (err: any) {
      console.error('[Start Conversation Error]:', err);
      setErrorMessage(err.message || 'Microphone access denied or connection failed.');
    }
  }, [conversation]);

  const endConversation = useCallback(async () => {
    try {
      await conversation.endSession();
    } catch {
      // ignore
    }
  }, [conversation]);


  const toggleMute = useCallback(() => {
    setIsMuted(prev => !prev);
  }, []);

  return (
    <div className={`glass-panel widget-container ${connectionState}`} style={{ padding: '32px', width: '100%', maxWidth: '760px', margin: '0 auto' }}>
      {/* Header Controls & Status */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="agent-avatar-badge">
            ✨
          </div>
          <div>
            <h2 style={{ fontSize: '1.15rem', fontWeight: '700', color: '#ffffff', letterSpacing: '-0.2px' }}>Aura Voice Assistant</h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              KeyMouse IT Knowledge System
            </p>
          </div>
        </div>

        <div className={`status-pill ${connectionState}`}>
          <div className="status-dot" />
          <span>{connectionState}</span>
        </div>
      </div>

      {/* Audio Waveform Canvas */}
      <AudioVisualizer state={connectionState} />

      {/* Error Alert */}
      {errorMessage && (
        <div style={{
          background: 'rgba(239, 68, 68, 0.12)',
          border: '1px solid rgba(239, 68, 68, 0.25)',
          color: '#f87171',
          padding: '12px 18px',
          borderRadius: '12px',
          fontSize: '0.85rem',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <span>⚠️</span> {errorMessage}
        </div>
      )}

      {/* ElevenLabs Credit Tracker Banner */}
      {(creditUsage.initial !== null || creditUsage.spent !== null) && (
        <div style={{
          background: 'rgba(99, 102, 241, 0.12)',
          border: '1px solid rgba(99, 102, 241, 0.3)',
          color: '#c7d2fe',
          padding: '10px 16px',
          borderRadius: '12px',
          fontSize: '0.82rem',
          marginBottom: '20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>💳</span>
            <span>
              <strong>ElevenLabs Credits:</strong>{' '}
              {creditUsage.spent !== null ? (
                <>Session Used: <span style={{ color: '#60a5fa', fontWeight: 'bold' }}>{creditUsage.spent} credits</span></>
              ) : (
                <>Start Balance Logged: {creditUsage.initial} chars</>
              )}
            </span>
          </div>
          {creditUsage.initial !== null && creditUsage.final !== null && (
            <span style={{ fontSize: '0.75rem', opacity: 0.8 }}>
              ({creditUsage.initial} → {creditUsage.final})
            </span>
          )}
        </div>
      )}

      {/* Live Transcript Stream */}
      <div style={{ margin: '24px 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px', fontWeight: '700' }}>
            Live Conversation Transcript
          </span>
          <span style={{ fontSize: '0.75rem', color: '#6366f1', fontWeight: '500' }}>
            {transcripts.length} message{transcripts.length !== 1 ? 's' : ''}
          </span>
        </div>

        <div className="transcript-box">
          {transcripts.map((t) => (
            <div key={t.id} className={`message-bubble ${t.sender}`}>
              <div className="message-header">
                <span className="sender-tag">
                  {t.sender === 'user' ? 'You' : '✨ Aura'}
                </span>
                <span className="time-tag">{t.timestamp}</span>
              </div>
              <div className="message-text">{t.text}</div>
            </div>
          ))}
          {/* Scroll anchor target */}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Action Controls */}
      <div className="action-controls" style={{ display: 'flex', justifyContent: 'center', gap: '16px', marginTop: '28px' }}>
        {connectionState === 'idle' || connectionState === 'disconnected' || connectionState === 'error' ? (
          <button onClick={startConversation} className="btn-primary">
            <span style={{ fontSize: '1.1rem' }}>🎙️</span> Start Conversation
          </button>
        ) : (
          <>
            <button onClick={toggleMute} className="btn-secondary">
              {isMuted ? '🔇 Unmute' : '🎙️ Mute'}
            </button>
            <button onClick={endConversation} className="btn-danger">
              🔴 End Session
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function VoiceAssistantWidget() {
  return (
    <ConversationProvider>
      <InnerWidget />
    </ConversationProvider>
  );
}
