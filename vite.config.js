import { defineConfig, loadEnv } from 'vite';

function geminiApiPlugin() {
  return {
    name: 'flyeasy-gemini-proxy',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url.startsWith('/api/gemini')) {
          return next();
        }

        // Load env variables
        const env = loadEnv('', process.cwd(), '');
        const apiKey = env.GEMINI_API_KEY || process.env.GEMINI_API_KEY || '';

        res.setHeader('Content-Type', 'application/json');

        if (req.method === 'GET' && req.url === '/api/gemini/status') {
          res.statusCode = 200;
          return res.end(JSON.stringify({ 
            available: Boolean(apiKey && apiKey.trim().length > 5),
            hasKey: Boolean(apiKey)
          }));
        }

        if (req.method === 'POST' && req.url.startsWith('/api/gemini/generate')) {
          let body = '';
          req.on('data', (chunk) => { body += chunk; });
          req.on('end', async () => {
            try {
              if (!apiKey || apiKey.trim().length < 5) {
                res.statusCode = 200;
                return res.end(JSON.stringify({
                  success: false,
                  error: 'NO_API_KEY',
                  message: 'Gemini API key is not configured in .env',
                  isFallback: true
                }));
              }

              const data = JSON.parse(body || '{}');
              const prompt = data.prompt || '';
              const systemInstruction = data.systemInstruction || '';
              const model = data.model || 'gemini-1.5-flash';

              const requestPayload = {
                contents: [
                  {
                    role: 'user',
                    parts: [{ text: prompt }]
                  }
                ],
                generationConfig: {
                  temperature: 0.7,
                  topP: 0.95,
                  topK: 40,
                  maxOutputTokens: 2048,
                }
              };

              if (systemInstruction) {
                requestPayload.systemInstruction = {
                  parts: [{ text: systemInstruction }]
                };
              }

              // Call Gemini API via HTTPS
              const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
              const geminiRes = await fetch(geminiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(requestPayload)
              });

              if (!geminiRes.ok) {
                const errText = await geminiRes.text();
                console.warn('[Gemini Proxy] Google API returned non-200:', geminiRes.status, errText);
                res.statusCode = 200;
                return res.end(JSON.stringify({
                  success: false,
                  error: `API_ERROR_${geminiRes.status}`,
                  message: 'Gemini API responded with an error',
                  details: errText,
                  isFallback: true
                }));
              }

              const geminiData = await geminiRes.json();
              const candidateText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '';

              res.statusCode = 200;
              return res.end(JSON.stringify({
                success: true,
                text: candidateText,
                isFallback: false
              }));
            } catch (err) {
              console.error('[Gemini Proxy Error]', err);
              res.statusCode = 200;
              return res.end(JSON.stringify({
                success: false,
                error: 'INTERNAL_ERROR',
                message: err.message || 'Error communicating with Gemini service',
                isFallback: true
              }));
            }
          });
          return;
        }

        next();
      });
    }
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [geminiApiPlugin()],
});
