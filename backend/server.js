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

app.listen(port, () => {
  console.log(`AI HR API listening on http://localhost:${port}`);
});
