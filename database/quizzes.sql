-- Run after the lecture seeds. Safe to run more than once.

SET @lec = (SELECT l.id FROM lectures l JOIN programming_languages p ON p.id = l.language_id
  WHERE p.name = 'Python' AND l.title = 'Introduction to Python' LIMIT 1);
INSERT INTO quizzes (lecture_id) SELECT @lec FROM DUAL
  WHERE @lec IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quizzes WHERE lecture_id = @lec);
SET @quiz = (SELECT id FROM quizzes WHERE lecture_id = @lec LIMIT 1);
INSERT INTO quiz_questions (quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option)
  SELECT @quiz, 'Who created Python?', 'Linus Torvalds', 'Guido van Rossum', 'James Gosling', 'Bjarne Stroustrup', 'B' FROM DUAL
  WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_text = 'Who created Python?');
INSERT INTO quiz_questions (quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option)
  SELECT @quiz, 'What does print() do?', 'Creates a variable', 'Displays output to the screen', 'Reads user input', 'Declares a function', 'B' FROM DUAL
  WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_text = 'What does print() do?');
INSERT INTO quiz_questions (quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option)
  SELECT @quiz, 'Which symbol starts a comment in Python?', '//', '/* */', '#', '--', 'C' FROM DUAL
  WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_text = 'Which symbol starts a comment in Python?');
INSERT INTO quiz_questions (quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option)
  SELECT @quiz, 'Python files use which extension?', '.java', '.cpp', '.js', '.py', 'D' FROM DUAL
  WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_text = 'Python files use which extension?');

SET @lec = (SELECT l.id FROM lectures l JOIN programming_languages p ON p.id = l.language_id
  WHERE p.name = 'Python' AND l.title = 'Python Variables and Data Types' LIMIT 1);
INSERT INTO quizzes (lecture_id) SELECT @lec FROM DUAL
  WHERE @lec IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quizzes WHERE lecture_id = @lec);
SET @quiz = (SELECT id FROM quizzes WHERE lecture_id = @lec LIMIT 1);
INSERT INTO quiz_questions (quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option)
  SELECT @quiz, 'Which is a valid variable name?', '2name', 'my-name', 'my_name', 'my name', 'C' FROM DUAL
  WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_text = 'Which is a valid variable name?');
INSERT INTO quiz_questions (quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option)
  SELECT @quiz, 'What type is True in Python?', 'str', 'int', 'bool', 'None', 'C' FROM DUAL
  WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_text = 'What type is True in Python?');
INSERT INTO quiz_questions (quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option)
  SELECT @quiz, 'How do you get string length?', 'string.size()', 'len(string)', 'string.length', 'count(string)', 'B' FROM DUAL
  WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_text = 'How do you get string length?');
INSERT INTO quiz_questions (quiz_id, question_text, option_a, option_b, option_c, option_d, correct_option)
  SELECT @quiz, 'What will int("42") return?', '"42"', '42.0', '42', 'Error', 'C' FROM DUAL
  WHERE @quiz IS NOT NULL AND NOT EXISTS (SELECT 1 FROM quiz_questions WHERE quiz_id = @quiz AND question_text = 'What will int("42") return?');
