const path = require('path');

require('dotenv').config({
  path: process.env.ENV_FILE || path.join(__dirname, '..', 'backend', '.env')
});

const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const { MongoClient } = require('mongodb');

const app = express();
const port = process.env.AGENT_PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '100kb' }));

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 3000
});
const mongoClient = new MongoClient(process.env.MONGODB_URI || 'mongodb://localhost:27017/ai_hr_agent', {
  serverSelectionTimeoutMS: 3000
});
let mongoDatabase = null;

const fallbackEmployees = [
  { employee_id: 'EMP-1001', name: 'Olivia Martin', email: 'olivia.martin@example.com', department: 'Design', designation: 'Senior Product Designer', joining_date: '2026-12-20', employment_type: 'Full-time', location: 'London', skills: ['Figma', 'UX'], onboarding_status: 'On track', onboarding_progress: 75 },
  { employee_id: 'EMP-1002', name: 'James Wilson', email: 'james.wilson@example.com', department: 'Engineering', designation: 'Software Engineer', joining_date: '2026-12-22', employment_type: 'Full-time', location: 'New York', skills: ['Node.js', 'Angular'], onboarding_status: 'Needs action', onboarding_progress: 45 },
  { employee_id: 'EMP-1003', name: 'Priya Sharma', email: 'priya.sharma@example.com', department: 'AI / ML', designation: 'ML Engineer', joining_date: '2027-01-02', employment_type: 'Full-time', location: 'Bangalore', skills: ['Python', 'Machine Learning'], onboarding_status: 'In progress', onboarding_progress: 30 },
  { employee_id: 'EMP-1004', name: 'Marcus Chen', email: 'marcus.chen@example.com', department: 'Sales', designation: 'Account Executive', joining_date: '2027-01-05', employment_type: 'Full-time', location: 'Singapore', skills: ['B2B Sales', 'CRM'], onboarding_status: 'On track', onboarding_progress: 60 }
];

const fallbackTasks = [
  { employee_id: 'EMP-1001', name: 'Olivia Martin', title: 'Complete I-9 documentation', owner: 'Olivia Martin', category: 'Documents', status: 'completed', due_date: '2026-12-18' },
  { employee_id: 'EMP-1001', name: 'Olivia Martin', title: 'Set up design tools', owner: 'Olivia Martin', category: 'IT', status: 'completed', due_date: '2026-12-19' },
  { employee_id: 'EMP-1001', name: 'Olivia Martin', title: 'Manager introduction meeting', owner: 'Olivia Martin', category: 'Meetings', status: 'pending', due_date: '2026-12-21' },
  { employee_id: 'EMP-1002', name: 'James Wilson', title: 'Complete security training', owner: 'James Wilson', category: 'Compliance', status: 'pending', due_date: '2026-12-20' },
  { employee_id: 'EMP-1002', name: 'James Wilson', title: 'Request engineering GitHub access', owner: 'IT', category: 'IT', status: 'completed', due_date: '2026-12-19' },
  { employee_id: 'EMP-1002', name: 'James Wilson', title: 'Submit emergency contact', owner: 'James Wilson', category: 'Documents', status: 'pending', due_date: '2026-12-21' },
  { employee_id: 'EMP-1003', name: 'Priya Sharma', title: 'Complete benefits enrollment', owner: 'Priya Sharma', category: 'Documents', status: 'pending', due_date: '2026-12-30' },
  { employee_id: 'EMP-1003', name: 'Priya Sharma', title: 'ML platform access request', owner: 'IT', category: 'IT', status: 'completed', due_date: '2026-12-28' },
  { employee_id: 'EMP-1004', name: 'Marcus Chen', title: 'Submit signed offer documents', owner: 'Marcus Chen', category: 'Documents', status: 'completed', due_date: '2026-12-22' },
  { employee_id: 'EMP-1004', name: 'Marcus Chen', title: 'Schedule regional sales training', owner: 'Manager', category: 'Training', status: 'pending', due_date: '2026-12-29' }
];

async function connectMongo() {
  try {
    await mongoClient.connect();
    mongoDatabase = mongoClient.db();
  } catch {
    mongoDatabase = null;
  }
}

async function getTaskContext() {
  if (process.env.DATABASE_URL) {
    try {
      const result = await pool.query(`
        SELECT t.employee_id, e.name, t.title, t.owner, t.category,
               t.status, to_char(t.due_date, 'YYYY-MM-DD') AS due_date
        FROM onboarding_tasks t
        JOIN employees e ON e.employee_id = t.employee_id
        ORDER BY e.name, t.status, t.due_date
      `);
      if (result.rows.length) return result.rows;
    } catch {
      // Fall back to local sample task data when PostgreSQL is unavailable.
    }
  }
  return fallbackTasks;
}

async function getEmployeeContext() {
  if (process.env.DATABASE_URL) {
    try {
      const result = await pool.query(`
        SELECT employee_id, name, email, department, designation,
               to_char(joining_date, 'YYYY-MM-DD') AS joining_date,
               employment_type, location, skills, onboarding_status,
               onboarding_progress
        FROM employees
        ORDER BY name
      `);
      if (result.rows.length) return result.rows;
    } catch {
      // Fall back to local sample employee data when PostgreSQL is unavailable.
    }
  }
  return fallbackEmployees;
}

function answerFromRecords(message, employees, tasks) {
  const query = message.toLowerCase();
  const employee = employees.find((item) => query.includes(item.name.toLowerCase()) || query.includes(item.name.split(' ')[0].toLowerCase()));

  if (employee && (query.includes('completed') || query.includes('done') || query.includes('task'))) {
    const employeeTasks = tasks.filter((task) => task.name === employee.name || task.employee_id === employee.employee_id);
    const completed = employeeTasks.filter((task) => task.status === 'completed');
    const pending = employeeTasks.filter((task) => task.status !== 'completed');
    return `${employee.name} completed: ${completed.length ? completed.map((task) => task.title).join('; ') : 'no recorded completed tasks'}. Pending work: ${pending.length ? pending.map((task) => task.title).join('; ') : 'none recorded'}.`;
  }

  if (employee) {
    return `${employee.name} is ${employee.employment_type} ${employee.designation} in ${employee.department}, located in ${employee.location}. Joined ${employee.joining_date}. Skills: ${(employee.skills || []).join(', ') || 'not recorded'}. Onboarding: ${employee.onboarding_status} (${employee.onboarding_progress}% complete).`;
  }

  if (query.includes('pending') || query.includes('should') || query.includes('next') || query.includes('work')) {
    const pending = tasks.filter((task) => task.status !== 'completed');
    return `Pending work: ${pending.map((task) => `${task.name} - ${task.title}`).join('; ')}.`;
  }

  if (query.includes('completed') || query.includes('done')) {
    const completed = tasks.filter((task) => task.status === 'completed');
    return `Completed tasks: ${completed.map((task) => `${task.name} - ${task.title}`).join('; ')}.`;
  }

  return `I found ${employees.length} employee records. Ask for an employee profile, completed tasks, or pending work, for example: "Tell me about Priya Sharma".`;
}

app.get('/health', (_request, response) => {
  response.json({
    status: 'ok',
    service: 'AI Employee Agent',
    openAiConfigured: Boolean(process.env.OPENAI_API_KEY)
  });
});

app.get('/api/tasks', async (_request, response) => {
  response.json({ tasks: await getTaskContext() });
});

app.get('/api/employees', async (_request, response) => {
  response.json({ employees: await getEmployeeContext() });
});

app.post('/api/chat', async (request, response) => {
  const message = typeof request.body?.message === 'string' ? request.body.message.trim() : '';
  if (!message) return response.status(400).json({ error: 'A message is required.' });
  if (message.length > 2000) return response.status(400).json({ error: 'Message must be 2000 characters or fewer.' });
  if (!process.env.OPENAI_API_KEY) return response.status(503).json({ error: 'OPENAI_API_KEY is not configured for the task agent.' });

  const [employees, tasks] = await Promise.all([getEmployeeContext(), getTaskContext()]);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  try {
    const openAiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        temperature: 0,
        messages: [
          {
            role: 'system',
            content: `You are a separate AI employee and HR task agent. Answer only from the employee records and task records below. For employee questions, use employee profiles (name, role, department, joining date, location, skills, employment type, onboarding status/progress). For task questions, distinguish completed tasks from pending tasks. If asked what an employee completed, list completed tasks. If asked what an employee should do next, list pending tasks. Do not invent records or infer facts not present. Employee records: ${JSON.stringify(employees)} Task records: ${JSON.stringify(tasks)}`
          },
          { role: 'user', content: message }
        ]
      }),
      signal: controller.signal
    });
    const data = await openAiResponse.json();
    if (!openAiResponse.ok) {
      if ([401, 402, 429].includes(openAiResponse.status)) {
        const answer = answerFromRecords(message, employees, tasks);
        return response.json({ answer, employeeCount: employees.length, taskCount: tasks.length, source: 'local fallback' });
      }
      return response.status(openAiResponse.status >= 500 ? 502 : 401).json({
        error: data?.error?.message || 'OpenAI request failed.'
      });
    }
    const answer = data?.choices?.[0]?.message?.content?.trim();
    if (!answer) return response.status(502).json({ error: 'OpenAI returned an empty response.' });

    if (mongoDatabase) {
      await mongoDatabase.collection('agent_conversations').insertOne({
        agent: 'ai-employee-agent',
        message,
        answer,
        createdAt: new Date()
      }).catch(() => undefined);
    }
    return response.json({ answer, employeeCount: employees.length, taskCount: tasks.length });
  } catch (error) {
    if (error.name === 'AbortError') return response.status(504).json({ error: 'Task agent request timed out.' });
    return response.status(502).json({ error: 'Could not reach OpenAI.' });
  } finally {
    clearTimeout(timeout);
  }
});

connectMongo().finally(() => {
  app.listen(port, () => console.log(`AI Employee Agent listening on http://localhost:${port}`));
});
