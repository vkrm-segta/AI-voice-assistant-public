import http from 'http';
import url from 'url';
import fs from 'fs';
import path from 'path';

// Read .env from root
const envPath = path.resolve(process.cwd(), '.env');
let envContent = fs.readFileSync(envPath, 'utf8');

const getEnvVal = (key) => {
  const match = envContent.match(new RegExp(`^${key}=(.*)$`, 'm'));
  return match ? match[1].trim() : '';
};

const clientId = getEnvVal('GOOGLE_CLIENT_ID');
const clientSecret = getEnvVal('GOOGLE_CLIENT_SECRET');
const PORT = 5050;
const REDIRECT_URI = `http://localhost:${PORT}/auth/google/callback`;


if (!clientId || clientId.includes('your_client_id')) {
  console.error('❌ GOOGLE_CLIENT_ID is missing or invalid in .env');
  process.exit(1);
}

if (!clientSecret || clientSecret.includes('your_client_secret')) {
  console.error('❌ GOOGLE_CLIENT_SECRET is missing or invalid in .env');
  process.exit(1);
}

const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
  `client_id=${encodeURIComponent(clientId)}` +
  `&redirect_uri=${encodeURIComponent(REDIRECT_URI)}` +
  `&response_type=code` +
  `&scope=${encodeURIComponent('https://www.googleapis.com/auth/calendar https://www.googleapis.com/auth/calendar.events')}` +
  `&access_type=offline` +
  `&prompt=consent`;

console.log('\n======================================================');
console.log('🔑 GOOGLE REFRESH TOKEN GENERATOR');
console.log('======================================================');
console.log('\n1. Open the following URL in your browser:\n');
console.log(authUrl);
console.log('\n2. Log in with your admin Google account (testkmit65@gmail.com).');
console.log('3. Click "Allow" to grant calendar permissions.');
console.log('\nWaiting for browser callback on http://localhost:5050/auth/google/callback...\n');


const server = http.createServer(async (req, res) => {
  const reqUrl = url.parse(req.url, true);
  
  if (reqUrl.pathname === '/auth/google/callback') {
    const code = reqUrl.query.code;
    
    if (!code) {
      res.writeHead(400, { 'Content-Type': 'text/html' });
      res.end('<h1>Authorization failed: No code received</h1>');
      return;
    }

    try {
      // Exchange code for tokens
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: REDIRECT_URI,
          grant_type: 'authorization_code'
        })
      });

      const tokenData = await tokenRes.json();

      if (tokenData.refresh_token) {
        // Update .env file automatically
        let updatedEnv = envContent;
        if (updatedEnv.includes('GOOGLE_REFRESH_TOKEN=')) {
          updatedEnv = updatedEnv.replace(/^GOOGLE_REFRESH_TOKEN=.*$/m, `GOOGLE_REFRESH_TOKEN=${tokenData.refresh_token}`);
        } else {
          updatedEnv += `\nGOOGLE_REFRESH_TOKEN=${tokenData.refresh_token}`;
        }
        
        fs.writeFileSync(envPath, updatedEnv, 'utf8');

        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(`
          <div style="font-family: sans-serif; text-align: center; padding: 40px;">
            <h1 style="color: #10b981;">🎉 Success! Google Refresh Token Received</h1>
            <p>Your <code>GOOGLE_REFRESH_TOKEN</code> has been automatically saved to your <code>.env</code> file!</p>
            <p style="color: #64748b;">You can close this browser window and return to your terminal.</p>
          </div>
        `);

        console.log('✅ SUCCESS! GOOGLE_REFRESH_TOKEN generated and saved to .env:');
        console.log(`\nGOOGLE_REFRESH_TOKEN=${tokenData.refresh_token}\n`);
      } else {
        console.error('❌ Token Exchange Error:', tokenData);
        res.writeHead(500, { 'Content-Type': 'text/html' });
        res.end(`<h1>Error: No refresh token returned</h1><pre>${JSON.stringify(tokenData, null, 2)}</pre>`);
      }
    } catch (err) {
      console.error('❌ Request error:', err);
      res.writeHead(500, { 'Content-Type': 'text/html' });
      res.end(`<h1>Error exchanging token</h1><p>${err.message}</p>`);
    } finally {
      setTimeout(() => {
        server.close();
        process.exit(0);
      }, 2000);
    }
  }
});

server.listen(PORT);
