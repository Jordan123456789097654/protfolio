-- Portfolio Database Schema (Railway PostgreSQL)
-- Run manually with: npm run init-db (also auto-applied on server startup)

-- Site Configuration (single row)
CREATE TABLE IF NOT EXISTS site_config (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) DEFAULT 'Jordan',
  title VARCHAR(255) DEFAULT 'Developer & Creator',
  tagline TEXT DEFAULT 'Building things that matter.',
  about_bio TEXT DEFAULT 'Tell your story here...',
  about_photo_url TEXT DEFAULT '',
  admin_password VARCHAR(255) DEFAULT 'scrypt$970e7a7ed26f3eda934391c59e920809$0e6cba37177e69d0bee2105f36939898697a4129c5692e5235d5d6dad58ccd49445f8d4ad6de90eee06331fcc3118ac27c2500382711843ca3a1de5e16705dd7'
);

ALTER TABLE site_config ADD COLUMN IF NOT EXISTS admin_password VARCHAR(255) DEFAULT 'scrypt$970e7a7ed26f3eda934391c59e920809$0e6cba37177e69d0bee2105f36939898697a4129c5692e5235d5d6dad58ccd49445f8d4ad6de90eee06331fcc3118ac27c2500382711843ca3a1de5e16705dd7';
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS stat_years_involved INTEGER DEFAULT 0;
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS stat_hours_volunteered INTEGER DEFAULT 0;
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS stat_clubs_joined INTEGER DEFAULT 0;
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS class_year VARCHAR(20) DEFAULT '';
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS show_grades_publicly BOOLEAN DEFAULT false;
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS gpa_unweighted VARCHAR(50) DEFAULT '4.00';
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS gpa_weighted VARCHAR(50) DEFAULT '4.00';
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS quote_text TEXT DEFAULT '';
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS quote_author VARCHAR(255) DEFAULT '';

-- Integrations (configured via Admin Settings or env vars — never hardcoded)
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS discord_webhook_url TEXT DEFAULT '';
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS kyro_api_key VARCHAR(255) DEFAULT '';
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS resend_api_key VARCHAR(255) DEFAULT '';
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS notification_email VARCHAR(255) DEFAULT '';

-- Customizable Email Templates & Subjects
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS contact_email_subject TEXT DEFAULT '📬 New Portfolio Message from {{name}}';
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS contact_email_template TEXT DEFAULT '';
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS reply_email_subject TEXT DEFAULT 'Re: Portfolio Contact Message from {{name}}';
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS reply_email_template TEXT DEFAULT '';
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS recommendation_email_subject TEXT DEFAULT 'Letter of Recommendation Request for {{student_name}}';
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS recommendation_email_template TEXT DEFAULT '';
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS recommendation_teacher_email_subject TEXT DEFAULT 'Teacher Recommendation Request for {{student_name}}';
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS recommendation_teacher_email_template TEXT DEFAULT '';
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS recommendation_mentor_email_subject TEXT DEFAULT 'Mentor Endorsement Request for {{student_name}}';
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS recommendation_mentor_email_template TEXT DEFAULT '';
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS meeting_email_subject TEXT DEFAULT '✓ Meeting Confirmation: {{meeting_date}} @ {{time_slot}} with {{student_name}}';
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS meeting_email_template TEXT DEFAULT '';

-- Twilio SMS Alert Settings
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS twilio_account_sid VARCHAR(255) DEFAULT '';
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS twilio_auth_token VARCHAR(255) DEFAULT '';
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS twilio_phone_number VARCHAR(100) DEFAULT '';
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS admin_phone_number VARCHAR(100) DEFAULT '';
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS twilio_sms_enabled BOOLEAN DEFAULT false;

-- Meeting System Configuration Settings
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS meeting_enabled BOOLEAN DEFAULT true;
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS meeting_locations TEXT DEFAULT E'📍 High School Campus / Classroom\n📍 Local Public Library\n📍 Coffee Shop / Cafe\n📍 Community Center / Club Lab\n📍 FBLA / Robotics Practice Space';
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS meeting_durations VARCHAR(100) DEFAULT '30';
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS meeting_start_time VARCHAR(20) DEFAULT '09:00';
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS meeting_end_time VARCHAR(20) DEFAULT '17:00';
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS meeting_notice_days INTEGER DEFAULT 0;

-- Countdown Timer Widget & Seasonal Theme
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS countdown_title VARCHAR(255) DEFAULT 'FBLA State Leadership Conference';
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS countdown_target_date TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '30 days');
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS countdown_enabled BOOLEAN DEFAULT true;
ALTER TABLE site_config ADD COLUMN IF NOT EXISTS seasonal_theme VARCHAR(50) DEFAULT 'auto';

-- Seed default config row if table is empty
INSERT INTO site_config (name, title, tagline, about_bio, about_photo_url, admin_password)
SELECT 'Jordan', 'Developer & Creator', 'Building things that matter.',
       'I''m a passionate developer who loves creating beautiful, functional experiences. Edit this section from the admin panel to tell your story.',
       '', 'scrypt$970e7a7ed26f3eda934391c59e920809$0e6cba37177e69d0bee2105f36939898697a4129c5692e5235d5d6dad58ccd49445f8d4ad6de90eee06331fcc3118ac27c2500382711843ca3a1de5e16705dd7'
WHERE NOT EXISTS (SELECT 1 FROM site_config);

-- Analytics & Event Tracking
CREATE TABLE IF NOT EXISTS analytics_events (
  id SERIAL PRIMARY KEY,
  event_type VARCHAR(50) NOT NULL,
  details TEXT DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Uploaded Media (stored in PostgreSQL so uploads persist across Railway redeploys)
CREATE TABLE IF NOT EXISTS uploaded_media (
  id SERIAL PRIMARY KEY,
  filename VARCHAR(255) UNIQUE NOT NULL,
  mimetype VARCHAR(120) NOT NULL,
  size_bytes INTEGER NOT NULL DEFAULT 0,
  data BYTEA NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Projects
CREATE TABLE IF NOT EXISTS projects (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  image_url TEXT,
  link_url TEXT,
  start_date VARCHAR(50),
  end_date VARCHAR(50),
  is_current BOOLEAN DEFAULT false,
  is_published BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);
ALTER TABLE projects ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT true;

-- Skills (technical skills AND "strengths" like leadership/teamwork)
CREATE TABLE IF NOT EXISTS skills (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  category VARCHAR(255) DEFAULT 'General',
  proficiency INTEGER DEFAULT 50 CHECK (proficiency >= 0 AND proficiency <= 100),
  sort_order INTEGER DEFAULT 0,
  skill_type VARCHAR(20) DEFAULT 'technical',
  is_published BOOLEAN DEFAULT true
);
ALTER TABLE skills ADD COLUMN IF NOT EXISTS skill_type VARCHAR(20) DEFAULT 'technical';
ALTER TABLE skills ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT true;

-- Achievements & Awards
CREATE TABLE IF NOT EXISTS achievements (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  issuer VARCHAR(255),
  description TEXT,
  category VARCHAR(50) DEFAULT 'award',
  date_earned VARCHAR(50),
  image_url TEXT,
  is_published BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Testimonials
CREATE TABLE IF NOT EXISTS testimonials (
  id SERIAL PRIMARY KEY,
  quote TEXT NOT NULL,
  author_name VARCHAR(255) NOT NULL,
  author_role VARCHAR(255),
  is_published BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Experience / Clubs & Activities
CREATE TABLE IF NOT EXISTS experience (
  id SERIAL PRIMARY KEY,
  job_title VARCHAR(255) NOT NULL,
  company VARCHAR(255),
  description TEXT,
  start_date VARCHAR(50),
  end_date VARCHAR(50),
  is_current BOOLEAN DEFAULT false,
  is_published BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0
);
ALTER TABLE experience ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT true;

-- Social Links
CREATE TABLE IF NOT EXISTS social_links (
  id SERIAL PRIMARY KEY,
  platform VARCHAR(100) NOT NULL,
  url TEXT NOT NULL,
  icon VARCHAR(50) DEFAULT 'link',
  is_published BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0
);
ALTER TABLE social_links ADD COLUMN IF NOT EXISTS is_published BOOLEAN DEFAULT true;

-- Gallery / Photos
CREATE TABLE IF NOT EXISTS gallery (
  id SERIAL PRIMARY KEY,
  image_url TEXT NOT NULL,
  caption VARCHAR(255),
  category VARCHAR(50) DEFAULT 'event',
  is_published BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Contact Messages
CREATE TABLE IF NOT EXISTS contact_messages (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Spotify OAuth tokens (single row)
CREATE TABLE IF NOT EXISTS spotify_auth (
  id SERIAL PRIMARY KEY,
  access_token TEXT NOT NULL,
  refresh_token TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Recommendation Requests
CREATE TABLE IF NOT EXISTS recommendation_requests (
  id SERIAL PRIMARY KEY,
  teacher_name VARCHAR(255) NOT NULL,
  teacher_email VARCHAR(255) NOT NULL,
  course_or_context VARCHAR(255),
  recipient_type VARCHAR(50) DEFAULT 'teacher',
  token VARCHAR(100) UNIQUE NOT NULL,
  status VARCHAR(50) DEFAULT 'pending',
  opened_at TIMESTAMP,
  clicked_at TIMESTAMP,
  open_count INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);
ALTER TABLE recommendation_requests ADD COLUMN IF NOT EXISTS opened_at TIMESTAMP;
ALTER TABLE recommendation_requests ADD COLUMN IF NOT EXISTS clicked_at TIMESTAMP;
ALTER TABLE recommendation_requests ADD COLUMN IF NOT EXISTS open_count INTEGER DEFAULT 0;

-- Recommendations & Letters
CREATE TABLE IF NOT EXISTS recommendations (
  id SERIAL PRIMARY KEY,
  recommender_name VARCHAR(255) NOT NULL,
  recommender_title VARCHAR(255),
  school_or_org VARCHAR(255),
  quote_excerpt TEXT NOT NULL,
  letter_pdf_url TEXT DEFAULT '',
  is_published BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

-- FAQ
CREATE TABLE IF NOT EXISTS faqs (
  id SERIAL PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  category VARCHAR(100) DEFAULT 'General',
  is_published BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Certifications & Badges Shelf
CREATE TABLE IF NOT EXISTS certifications (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  issuer VARCHAR(255) NOT NULL,
  issue_date VARCHAR(50),
  credential_id VARCHAR(255),
  credential_url TEXT,
  badge_image_url TEXT,
  category VARCHAR(100) DEFAULT 'Certification',
  description TEXT,
  expiration_date VARCHAR(50) DEFAULT '',
  is_expired BOOLEAN DEFAULT false,
  is_published BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);
ALTER TABLE certifications ADD COLUMN IF NOT EXISTS expiration_date VARCHAR(50) DEFAULT '';
ALTER TABLE certifications ADD COLUMN IF NOT EXISTS is_expired BOOLEAN DEFAULT false;

-- Site Sections (dynamic section reordering & visibility)
CREATE TABLE IF NOT EXISTS sections (
  id SERIAL PRIMARY KEY,
  section_id VARCHAR(50) UNIQUE NOT NULL,
  title VARCHAR(255) NOT NULL,
  sort_order INTEGER DEFAULT 0,
  is_visible BOOLEAN DEFAULT true
);

INSERT INTO sections (section_id, title, sort_order, is_visible)
VALUES
  ('about', 'About', 1, true),
  ('projects', 'Projects', 2, true),
  ('experience', 'Clubs & Activities', 3, true),
  ('certifications', 'Certifications', 4, true),
  ('grades', 'Grades & GPA', 5, true),
  ('achievements', 'Achievements', 6, true),
  ('gallery', 'Gallery', 7, true),
  ('skills', 'Strengths', 8, true),
  ('recommendations', 'Recommendations & Endorsements', 9, true),
  ('faq', 'FAQ', 10, true),
  ('contact', 'Contact', 11, true)
ON CONFLICT (section_id) DO NOTHING;

-- Seed Sample FAQs if empty
INSERT INTO faqs (question, answer, category, sort_order)
SELECT 'What are your primary academic interests?',
       'I am deeply passionate about Computer Science, Applied Mathematics, and STEM research. I love building web applications, exploring AI models, and participating in engineering projects.',
       'Academics', 1
WHERE NOT EXISTS (SELECT 1 FROM faqs);

-- Scheduled Meetings & Calendar Booking
CREATE TABLE IF NOT EXISTS meetings (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  role VARCHAR(100) DEFAULT 'Visitor',
  meeting_date VARCHAR(50) NOT NULL,
  time_slot VARCHAR(50) NOT NULL,
  topic TEXT NOT NULL,
  location_type VARCHAR(255) DEFAULT 'IRL Meeting (School / Library / Coffee Shop)',
  guest_timezone VARCHAR(100) DEFAULT 'EST',
  notes TEXT DEFAULT '',
  confirm_token VARCHAR(100),
  cancel_token VARCHAR(100),
  reschedule_token VARCHAR(100),
  reminder_sent_24h BOOLEAN DEFAULT false,
  reminder_sent_1h BOOLEAN DEFAULT false,
  feedback_rating INTEGER,
  feedback_comment TEXT,
  post_feedback_sent BOOLEAN DEFAULT false,
  status VARCHAR(50) DEFAULT 'confirmed',
  created_at TIMESTAMP DEFAULT NOW()
);
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS location_type VARCHAR(255) DEFAULT 'IRL Meeting (School / Library / Coffee Shop)';
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS guest_timezone VARCHAR(100) DEFAULT 'EST';
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS notes TEXT DEFAULT '';
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS confirm_token VARCHAR(100);
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS reschedule_token VARCHAR(100);
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS feedback_rating INTEGER;
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS feedback_comment TEXT;
ALTER TABLE meetings ADD COLUMN IF NOT EXISTS post_feedback_sent BOOLEAN DEFAULT false;

-- School & Public Calendar Events
CREATE TABLE IF NOT EXISTS school_events (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  event_date VARCHAR(50) NOT NULL,
  end_date VARCHAR(50) DEFAULT '',
  start_time VARCHAR(20) DEFAULT '',
  end_time VARCHAR(20) DEFAULT '',
  location VARCHAR(255) DEFAULT '',
  category VARCHAR(100) DEFAULT 'School Event',
  description TEXT DEFAULT '',
  status VARCHAR(50) DEFAULT 'Confirmed',
  host_info VARCHAR(255) DEFAULT '',
  is_recurring BOOLEAN DEFAULT false,
  recurrence_rule VARCHAR(50) DEFAULT 'none',
  rsvp_count INTEGER DEFAULT 0,
  is_published BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);
ALTER TABLE school_events ADD COLUMN IF NOT EXISTS end_date VARCHAR(50) DEFAULT '';
ALTER TABLE school_events ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Confirmed';
ALTER TABLE school_events ADD COLUMN IF NOT EXISTS host_info VARCHAR(255) DEFAULT '';
ALTER TABLE school_events ADD COLUMN IF NOT EXISTS is_recurring BOOLEAN DEFAULT false;
ALTER TABLE school_events ADD COLUMN IF NOT EXISTS recurrence_rule VARCHAR(50) DEFAULT 'none';
ALTER TABLE school_events ADD COLUMN IF NOT EXISTS rsvp_count INTEGER DEFAULT 0;

-- Weekly Busy Schedules (recurring blocks for meeting availability)
CREATE TABLE IF NOT EXISTS busy_schedules (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  day_of_week VARCHAR(50) NOT NULL,
  start_time VARCHAR(20) NOT NULL,
  end_time VARCHAR(20) NOT NULL,
  description TEXT DEFAULT '',
  created_at TIMESTAMP DEFAULT NOW()
);

-- Academic Grades & GPA Record Table
CREATE TABLE IF NOT EXISTS grades (
  id SERIAL PRIMARY KEY,
  subject VARCHAR(255) NOT NULL,
  grade VARCHAR(100) NOT NULL,
  gpa VARCHAR(50) DEFAULT '4.0',
  school_year VARCHAR(50) DEFAULT '2025-2026',
  term VARCHAR(50) DEFAULT 'Semester 1',
  report_card_url TEXT DEFAULT '',
  is_published BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);
