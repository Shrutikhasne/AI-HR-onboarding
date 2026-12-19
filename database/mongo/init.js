const database = db.getSiblingDB('ai_hr_agent');

database.createCollection('agent_conversations');
database.createCollection('agent_memory');
database.createCollection('activity_logs');
database.createCollection('tool_execution_history');
database.createCollection('onboarding_flexible_data');

database.agent_memory.insertMany([
  {
    scope: 'system',
    key: 'agent_role',
    value: 'HR onboarding assistant',
    updatedAt: new Date()
  }
]);
