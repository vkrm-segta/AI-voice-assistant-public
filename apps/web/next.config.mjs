const backendUrl = (process.env.NEXT_PUBLIC_API_URL || process.env.API_URL || 'https://ai-voice-agent-bl5i.onrender.com').replace(/\/api\/?$/, '');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@keymouse/types", "@keymouse/config", "@keymouse/validation"],
  env: {
    NEXT_PUBLIC_ELEVENLABS_AGENT_ID: process.env.NEXT_PUBLIC_ELEVENLABS_AGENT_ID || process.env.ELEVENLABS_AGENT_ID || 'agent_3701kzwy3mn1em186g4zcgqv2xd6',
    NEXT_PUBLIC_API_URL: backendUrl,
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${backendUrl}/api/:path*`
      }
    ];
  }
};

export default nextConfig;
