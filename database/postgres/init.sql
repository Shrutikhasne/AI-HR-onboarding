CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id VARCHAR(32) UNIQUE NOT NULL,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(200) UNIQUE,
  phone VARCHAR(50),
  department VARCHAR(100) NOT NULL,
  designation VARCHAR(150),
  joining_date DATE,
  manager VARCHAR(150),
  employment_type VARCHAR(50),
  location VARCHAR(100),
  skills TEXT[],
  onboarding_status VARCHAR(50) NOT NULL,
  onboarding_progress INTEGER NOT NULL DEFAULT 0 CHECK (onboarding_progress BETWEEN 0 AND 100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO employees (
  employee_id, name, email, department, designation, joining_date,
  employment_type, location, skills, onboarding_status, onboarding_progress
) VALUES
  ('EMP-1001', 'Olivia Martin', 'olivia.martin@example.com', 'Design', 'Senior Product Designer', '2026-12-20', 'Full-time', 'London', ARRAY['Figma', 'UX'], 'On track', 75),
  ('EMP-1002', 'James Wilson', 'james.wilson@example.com', 'Engineering', 'Software Engineer', '2026-12-22', 'Full-time', 'New York', ARRAY['Node.js', 'Angular'], 'Needs action', 45),
  ('EMP-1003', 'Priya Sharma', 'priya.sharma@example.com', 'AI / ML', 'ML Engineer', '2027-01-02', 'Full-time', 'Bangalore', ARRAY['Python', 'Machine Learning'], 'In progress', 30),
  ('EMP-1004', 'Marcus Chen', 'marcus.chen@example.com', 'Sales', 'Account Executive', '2027-01-05', 'Full-time', 'Singapore', ARRAY['B2B Sales', 'CRM'], 'On track', 60)
ON CONFLICT (employee_id) DO NOTHING;

CREATE TABLE IF NOT EXISTS onboarding_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id VARCHAR(32) NOT NULL REFERENCES employees(employee_id),
  title VARCHAR(250) NOT NULL,
  owner VARCHAR(150),
  category VARCHAR(100),
  status VARCHAR(50) NOT NULL DEFAULT 'pending',
  due_date DATE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO onboarding_tasks (employee_id, title, owner, category, status, due_date, completed_at)
VALUES
  ('EMP-1001', 'Complete I-9 documentation', 'Olivia Martin', 'Documents', 'completed', '2026-12-18', '2026-12-18'),
  ('EMP-1001', 'Set up design tools', 'Olivia Martin', 'IT', 'completed', '2026-12-19', '2026-12-19'),
  ('EMP-1001', 'Manager introduction meeting', 'Olivia Martin', 'Meetings', 'pending', '2026-12-21', NULL),
  ('EMP-1002', 'Complete security training', 'James Wilson', 'Compliance', 'pending', '2026-12-20', NULL),
  ('EMP-1002', 'Request engineering GitHub access', 'IT', 'IT', 'completed', '2026-12-19', '2026-12-19'),
  ('EMP-1002', 'Submit emergency contact', 'James Wilson', 'Documents', 'pending', '2026-12-21', NULL),
  ('EMP-1003', 'Complete benefits enrollment', 'Priya Sharma', 'Documents', 'pending', '2026-12-30', NULL),
  ('EMP-1003', 'ML platform access request', 'IT', 'IT', 'completed', '2026-12-28', '2026-12-28'),
  ('EMP-1004', 'Submit signed offer documents', 'Marcus Chen', 'Documents', 'completed', '2026-12-22', '2026-12-22'),
  ('EMP-1004', 'Schedule regional sales training', 'Manager', 'Training', 'pending', '2026-12-29', NULL)
ON CONFLICT DO NOTHING;
