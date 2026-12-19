require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const { MongoClient } = require('mongodb');

const app = express();
const port = process.env.PORT || 3000;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://hr_app:hr_app_password@localhost:5432/ai_hr',
  connectionTimeoutMillis: 3000
});
const mongoClient = new MongoClient(
  process.env.MONGODB_URI || 'mongodb://localhost:27017/ai_hr_agent',
  { serverSelectionTimeoutMS: 3000 }
);
let mongoDatabase = null;
let postgresStatus = 'disconnected';
let mongoStatus = 'disconnected';

app.use(cors());
app.use(express.json());

const employees = [
  { name:'Olivia Martin', role:'Senior Product Designer', department:'Design', startDate:'Dec 20, 2026', progress:75, status:'On track', initials:'OM', color:'#7d67d8' },
  { name:'James Wilson', role:'Software Engineer', department:'Engineering', startDate:'Dec 22, 2026', progress:45, status:'Needs action', initials:'JW', color:'#4d96c7' },
  { name:'Priya Sharma', role:'ML Engineer', department:'AI / ML', startDate:'Jan 02, 2027', progress:30, status:'In progress', initials:'PS', color:'#db8b69' },
  { name:'Marcus Chen', role:'Account Executive', department:'Sales', startDate:'Jan 05, 2027', progress:60, status:'On track', initials:'MC', color:'#55a88a' }
];

async function connectDatabases() {
  try {
    await pool.query('SELECT 1');
    postgresStatus = 'connected';
  } catch {
    postgresStatus = 'disconnected';
  }

  try {
    await mongoClient.connect();
    mongoDatabase = mongoClient.db();
    await mongoDatabase.command({ ping: 1 });
    mongoStatus = 'connected';
  } catch {
    mongoStatus = 'disconnected';
  }
}

async function getEmployees() {
  if (postgresStatus !== 'connected') return employees;
  try {
    const result = await pool.query(
      `SELECT name, designation AS role, department,
              to_char(joining_date, 'Mon DD, YYYY') AS "startDate",
              onboarding_progress AS progress, onboarding_status AS status
       FROM employees ORDER BY joining_date NULLS LAST, name`
    );
    if (!result.rows.length) return employees;
    return result.rows.map((employee) => ({
      ...employee,
      initials: employee.name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase(),
      color: '#6956d9'
    }));
  } catch {
    postgresStatus = 'disconnected';
    return employees;
  }
}

app.get('/api/health', async (_request, response) => {
  if (postgresStatus === 'connected') {
    try { await pool.query('SELECT 1'); } catch { postgresStatus = 'disconnected'; }
  }
  response.json({
    status: 'ok',
    service: 'AI HR Onboarding API',
    openAiConfigured: Boolean(process.env.OPENAI_API_KEY),
    databases: { postgres: postgresStatus, mongodb: mongoStatus }
  });
});

app.get('/api/dashboard', async (_request, response) => {
  response.json({ employees: await getEmployees() });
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

    if (mongoDatabase) {
      await mongoDatabase.collection('agent_conversations').insertOne({
        role: 'hr-copilot',
        message,
        answer,
        createdAt: new Date()
      }).catch(() => undefined);
      await mongoDatabase.collection('tool_execution_history').insertOne({
        tool: 'openai.chat.completions',
        status: 'succeeded',
        createdAt: new Date()
      }).catch(() => undefined);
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

connectDatabases().finally(() => {
  app.listen(port, () => {
    console.log(`AI HR API listening on http://localhost:${port}`);
  });
});
