-- =============================================
-- ReflectAI Database Schema – Full Version
-- =============================================

CREATE DATABASE IF NOT EXISTS reflectai;
USE reflectai;

CREATE TABLE IF NOT EXISTS users (
  id           INT PRIMARY KEY AUTO_INCREMENT,
  name         VARCHAR(100)        NOT NULL,
  email        VARCHAR(191)        NOT NULL UNIQUE,
  password     VARCHAR(255)        NOT NULL,
  created_at   TIMESTAMP           DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS evaluations (
  id              INT PRIMARY KEY AUTO_INCREMENT,
  user_id         INT          NOT NULL,
  topic           VARCHAR(255) NOT NULL,
  explanation     TEXT         NOT NULL,
  accuracy_score  INT          NOT NULL,
  clarity_score   INT          NOT NULL,
  depth_score     INT          NOT NULL,
  feedback        TEXT,
  created_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS saved_notes (
  id                INT PRIMARY KEY AUTO_INCREMENT,
  user_id           INT          NOT NULL,
  topic_name        VARCHAR(255) NOT NULL,
  generated_content LONGTEXT     NOT NULL,
  created_at        TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS chat_conversations (
  id         INT PRIMARY KEY AUTO_INCREMENT,
  user_id    INT          NOT NULL,
  title      VARCHAR(255) DEFAULT 'New Chat',
  created_at TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS chatbot_history (
  id              INT PRIMARY KEY AUTO_INCREMENT,
  user_id         INT          NOT NULL,
  conversation_id INT          NOT NULL,
  message         TEXT         NOT NULL,
  role            ENUM('user','assistant') NOT NULL,
  created_at      TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (conversation_id) REFERENCES chat_conversations(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS programming_languages (
  id          INT PRIMARY KEY AUTO_INCREMENT,
  name        VARCHAR(100)  NOT NULL,
  description TEXT,
  icon        VARCHAR(30)   DEFAULT 'code.svg',
  color       VARCHAR(20)   DEFAULT '#6366f1',
  created_at  TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS lectures (
  id               INT PRIMARY KEY AUTO_INCREMENT,
  language_id      INT          NOT NULL,
  title            VARCHAR(255) NOT NULL,
  order_number     INT          NOT NULL DEFAULT 1,
  difficulty_level ENUM('beginner','intermediate','advanced') DEFAULT 'beginner',
  created_at       TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (language_id) REFERENCES programming_languages(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS lecture_content (
  id           INT PRIMARY KEY AUTO_INCREMENT,
  lecture_id   INT  NOT NULL,
  content      LONGTEXT NOT NULL,
  youtube_link VARCHAR(500),
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (lecture_id) REFERENCES lectures(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_progress (
  id         INT PRIMARY KEY AUTO_INCREMENT,
  user_id    INT     NOT NULL,
  lecture_id INT     NOT NULL,
  completed  BOOLEAN DEFAULT FALSE,
  score      INT     DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_progress (user_id, lecture_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (lecture_id) REFERENCES lectures(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS quizzes (
  id         INT PRIMARY KEY AUTO_INCREMENT,
  lecture_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (lecture_id) REFERENCES lectures(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS quiz_questions (
  id           INT PRIMARY KEY AUTO_INCREMENT,
  quiz_id      INT          NOT NULL,
  question_text TEXT        NOT NULL,
  option_a     VARCHAR(500) NOT NULL,
  option_b     VARCHAR(500) NOT NULL,
  option_c     VARCHAR(500) NOT NULL,
  option_d     VARCHAR(500) NOT NULL,
  correct_option CHAR(1)    NOT NULL,
  created_at   TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS quiz_results (
  id         INT PRIMARY KEY AUTO_INCREMENT,
  user_id    INT NOT NULL,
  quiz_id    INT NOT NULL,
  score      INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
);

-- SEED
INSERT IGNORE INTO programming_languages (id, name, description, icon, color) VALUES
(1, 'Python',     'Versatile language for AI, data science, and web dev.', 'python.svg', '#3b82f6'),
(2, 'JavaScript', 'Language of the web — frontend and backend.',           'javascript.svg', '#f59e0b'),
(3, 'C++',        'High-performance systems and competitive programming.', 'cplusplus.svg', '#ef4444'),
(4, 'Java',       'Enterprise and Android development powerhouse.',        'java.svg', '#f97316'),
(5, 'Rust',       'Memory-safe systems language with zero-cost abstractions.', 'rust.svg', '#dc2626'),
(6, 'TypeScript', 'JavaScript with types — scales for large codebases.',   'typescript.svg', '#6366f1');

INSERT IGNORE INTO programming_languages (id, name, description, icon) VALUES
(7, 'React', 'Lectures on React.', 'react.svg'),
(8, 'HTML', 'Lectures on HTML.', 'html.svg'),
(9, 'CSS', 'Lectures on CSS.', 'css.svg'),
(10, 'Tailwind CSS', 'Lectures on Tailwind CSS.', 'tailwindcss.svg'),
(11, 'Bootstrap', 'Lectures on Bootstrap.', 'bootstrap.svg'),
(12, 'Sass / SCSS', 'Lectures on Sass / SCSS.', 'sass.svg'),
(13, 'Next.js', 'Lectures on Next.js.', 'nextjs.svg'),
(14, 'Node.js', 'Lectures on Node.js.', 'nodejs.svg'),
(15, 'Express.js', 'Lectures on Express.js.', 'express.svg'),
(16, 'Django', 'Lectures on Django.', 'django.svg'),
(17, 'FastAPI', 'Lectures on FastAPI.', 'fastapi.svg'),
(18, 'MySQL', 'Lectures on MySQL.', 'mysql.svg'),
(19, 'PostgreSQL', 'Lectures on PostgreSQL.', 'postgresql.svg'),
(20, 'MongoDB', 'Lectures on MongoDB.', 'mongodb.svg'),
(21, 'Redis', 'Lectures on Redis.', 'redis.svg'),
(22, 'SQL', 'Lectures on SQL.', 'sql.svg'),
(23, 'Docker', 'Lectures on Docker.', 'docker.svg'),
(24, 'Linux', 'Lectures on Linux.', 'linux.svg'),
(25, 'Git', 'Lectures on Git.', 'git.svg'),
(26, 'GitHub', 'Lectures on GitHub.', 'github.svg');

-- Lectures come from the *_seed.sql files, quizzes from quizzes.sql
