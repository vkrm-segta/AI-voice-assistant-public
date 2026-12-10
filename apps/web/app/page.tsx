import VoiceAssistantWidget from './components/VoiceAssistantWidget';

export default function HomePage() {
  return (
    <div style={{
      maxWidth: '900px',
      margin: '0 auto',
      padding: 'clamp(20px, 4vw, 40px) clamp(16px, 3vw, 24px) 60px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      width: '100%'
    }}>
      {/* Responsive Header */}
      <section style={{ textAlign: 'center', marginBottom: 'clamp(20px, 4vw, 32px)', width: '100%' }}>
        <h1 style={{
          fontSize: 'clamp(1.75rem, 5vw, 2.5rem)',
          fontWeight: '700',
          letterSpacing: '-0.8px',
          color: '#ffffff',
          marginBottom: '10px'
        }}>
          AI Voice Assistant
        </h1>
        <p style={{
          fontSize: 'clamp(0.85rem, 2.5vw, 0.95rem)',
          color: 'var(--text-muted)',
          maxWidth: '480px',
          margin: '0 auto',
          lineHeight: 1.55
        }}>
          Speak with KeyMouse IT&apos;s AI assistant to inquire about our services, software engineering, and project capabilities.
        </p>
      </section>

      {/* Main Voice Assistant Widget embedded directly */}
      <div style={{ width: '100%' }}>
        <VoiceAssistantWidget />
      </div>
    </div>
  );
}

