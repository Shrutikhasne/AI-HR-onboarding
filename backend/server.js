require('dotenv').config();

const express = require('express');
const cors = require('cors');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const employees = [
  { name:'Olivia Martin', role:'Senior Product Designer', department:'Design', startDate:'Dec 20, 2026', progress:75, status:'On track', initials:'OM', color:'#7d67d8' },
  { name:'James Wilson', role:'Software Engineer', department:'Engineering', startDate:'Dec 22, 2026', progress:45, status:'Needs action', initials:'JW', color:'#4d96c7' },
  { name:'Priya Sharma', role:'ML Engineer', department:'AI / ML', startDate:'Jan 02, 2027', progress:30, status:'In progress', initials:'PS', color:'#db8b69' },
  { name:'Marcus Chen', role:'Account Executive', department:'Sales', startDate:'Jan 05, 2027', progress:60, status:'On track', initials:'MC', color:'#55a88a' }
];

app.get('/api/health', (_request, response) => {
  response.json({
    status: 'ok',
    service: 'AI HR Onboarding API',
    openAiConfigured: Boolean(process.env.OPENAI_API_KEY)
  });
});

app.get('/api/dashboard', (_request, response) => {
  response.json({ employees });
});

app.post('/api/copilot', async (request, response) => {
  const message = typeof request.body?.message === 'string' ? request.body.message.trim() : '';
  if (!message) {
    return response.status(400).json({ error: 'A message is required.' });
  }
  if (message.length > 2000) {
    return response.status(400).json({ error: 'Message must be 2000 characters or fewer.' });
  }
  if (!process.env.OPENAI_API_KEY) {
    return response.status(503).json({ error: 'OPENAI_API_KEY is not configured on the server.' });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  try {
    const openAiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        temperature: 0.2,
        messages: [
          {
            role: 'system',
            content: `You are an HR onboarding assistant. Answer using the provided employee data when relevant. Be concise and do not invent employee records. Employee data: ${JSON.stringify(employees)}`
          },
          { role: 'user', content: message }
        ]
      }),
      signal: controller.signal
    });

    const data = await openAiResponse.json();
    if (!openAiResponse.ok) {
      const providerError = data?.error?.message || 'OpenAI request failed.';
      return response.status(openAiResponse.status >= 500 ? 502 : 401).json({
        error: providerError
      });
    }

    const answer = data?.choices?.[0]?.message?.content?.trim();
    if (!answer) {
      return response.status(502).json({ error: 'OpenAI returned an empty response.' });
    }

    return response.json({ answer });
  } catch (error) {
    if (error.name === 'AbortError') {
      return response.status(504).json({ error: 'OpenAI request timed out.' });
    }
    return response.status(502).json({ error: 'Could not reach OpenAI.' });
  } finally {
    clearTimeout(timeout);
  }
});

app.listen(port, () => {
  console.log(`AI HR API listening on http://localhost:${port}`);
});
