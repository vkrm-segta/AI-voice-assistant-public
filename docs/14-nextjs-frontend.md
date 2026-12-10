# 14 - Next.js Voice Assistant Frontend Architecture

## Frontend Application Design (`apps/web`)

The frontend is a modern Next.js 14 application built with TypeScript, custom CSS, and rich voice interaction components.

## Routing Structure
- `/` - **KeyMouse IT AI Assistant Landing Page**: High-impact enterprise presentation showcasing KeyMouse IT's voice intelligence system, capabilities, case studies, and call-to-action buttons.
- `/assistant` - **Interactive Voice Assistant Workspace**: Dedicated interface for live voice conversations with real-time status indicators, dynamic visualizer waveforms, live transcripts, and session controls.

## UI State Management

```typescript
export type VoiceConnectionState =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'error'
  | 'disconnected';
```

## Key Components (`apps/web/app/components`)
1. **`VoiceAssistantWidget`**: Main container for handling conversation lifecycle.
2. **`AudioVisualizer`**: Animated canvas / CSS visualizer rendering dynamic frequency waveforms during listening and speaking states.
3. **`TranscriptFeed`**: Live streaming conversation bubbles (User vs. AI Agent) with timestamp and source badges.
4. **`ControlBar`**: Mute/Unmute microphone toggle, End Call button, and Connection status status pills.
5. **`SourceBadge`**: Clickable source badge linking back to specific company pages (`https://keymouseit.com/...`) or project details.
