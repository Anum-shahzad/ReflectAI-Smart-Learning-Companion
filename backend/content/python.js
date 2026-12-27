// Practice content for the first Python lectures. Written for ReflectAI, not yet instructor-reviewed.
// `answer` for output exercises is checked against a real Python run in test/content.test.js.
const obj = (objective, reference) => ({ objective, reference });
const choice = (type, slug, concept, difficulty, prompt, options, answer, explanation, hint, code) =>
  ({ type, slug, concept, difficulty, prompt, options, answer, explanation, hint, code });
const out = (slug, concept, difficulty, code, answer, explanation, hint) =>
  ({ type: 'output', slug, concept, difficulty, prompt: 'What exactly does this program print?', code, answer, explanation, hint });

module.exports = { language: 'Python', runtime: 'python', lectures: [
  {
    title: 'Python Variables and Data Types',
    objectives: [
      obj('Explain what a variable is', 'A variable is a name that refers to a value stored in memory, so the value can be reused and changed later by using the name.'),
      obj('Describe dynamic typing', 'Python works out the type from the assigned value. No type is declared, and the same name can later refer to a value of a different type.'),
      obj('Explain type conversion', 'Implicit conversion is done by Python, for example int plus float gives float. Explicit conversion uses functions such as int(), float() and str().'),
    ],
    exercises: [
      choice('mcq', 'py-var-name', 'variable naming', 'beginner', 'Which is a valid Python variable name?', ['2marks', 'student-name', '_total2', 'class'], 2,
        'Names start with a letter or underscore, contain only letters, digits and underscores, and cannot be keywords.', 'Check the first character, the symbols and reserved words.'),
      out('py-var-rebind', 'variables and assignment', 'beginner', 'a = 5\nb = a\na = 9\nprint(a, b)', '9 5',
        'b was bound to the value 5. Rebinding a afterwards does not change b.', 'Does b follow a, or keep the value it was given?'),
      out('py-var-convert', 'type conversion', 'beginner', 'x = "4"\ny = 2\nprint(x * y)\nprint(int(x) * y)', '44\n8',
        'A string times an int repeats the string. After int(), it is ordinary multiplication.', 'What type is x?'),
      choice('debug', 'py-var-concat', 'type conversion', 'beginner', 'This raises TypeError. Which fix prints "Age: 20"?',
        ['print("Age: " + str(age))', 'print("Age: " + int(age))', 'print(Age + age)', 'age = 20.0'], 0,
        'Only strings can be concatenated to strings, so convert the number with str().', 'What types are on each side of +?', 'age = 20\nprint("Age: " + age)'),
      choice('scenario', 'py-var-input', 'type conversion', 'intermediate', 'A billing script reads a price with input() and adds 50 to it, but crashes. What should it do?',
        ['Convert the input with float() before adding', 'Declare price as a number first', 'Wrap 50 in quotes', 'Rename the variable'], 0,
        'input() always returns a string. Quoting 50 would join text instead of adding.', 'What type does input() return?'),
    ],
  },
  {
    title: 'Python Operators',
    objectives: [
      obj('Distinguish /, // and %', '/ gives the true quotient as a float, // gives the floored quotient, and % gives the remainder.'),
      obj('Distinguish == from is', '== compares values, while is checks whether two names refer to the same object.'),
      obj('Explain operator precedence', 'Some operators are applied before others: ** then * / // % then + -, then comparisons, then not, and, or. Parentheses override the order.'),
    ],
    exercises: [
      choice('mcq', 'py-op-floor', 'division operators', 'beginner', 'What is the value of 17 // 5?', ['3.4', '3', '2', '4'], 1,
        '// is floor division: 17 / 5 is 3.4, floored to 3.', 'This is not ordinary division.'),
      out('py-op-mod', 'division operators', 'beginner', 'print(10 / 2)\nprint(10 % 3)', '5.0\n1',
        '/ always returns a float in Python 3, and % returns the remainder.', 'Pay attention to the type of the first result.'),
      out('py-op-precedence', 'operator precedence', 'intermediate', 'print(2 + 3 * 2 ** 2)\nprint((2 + 3) * 2)', '14\n10',
        '** is applied first, then *, then +. Parentheses change the order.', 'Which operator binds tightest?'),
      choice('debug', 'py-op-even', 'division operators', 'beginner', 'This should print True for even numbers but prints it for odd ones. Which line fixes it?',
        ['is_even = n % 2 == 0', 'is_even = n / 2 == 0', 'is_even = n // 2 == 0', 'is_even = n % 2 = 0'], 0,
        'An even number leaves remainder 0 when divided by 2.', 'Think about the remainder.', 'n = 7\nis_even = n % 2 == 1\nprint(is_even)'),
      choice('scenario', 'py-op-identity', 'equality and identity', 'intermediate', 'Two separately built lists hold the same items. You want to know whether their contents match. What do you use?',
        ['a == b', 'a is b', 'a = b', 'a in b'], 0, '== compares contents. is would be False for two separate list objects.', 'Same contents, or same object?'),
    ],
  },
  {
    title: 'Python Conditional Statements',
    objectives: [
      obj('Explain how if, elif and else choose a branch', 'Conditions are checked from top to bottom and only the first true branch runs. else runs when none are true.'),
      obj('Explain the role of indentation', 'Indentation defines which statements belong to a branch. Missing or inconsistent indentation changes the logic or raises IndentationError.'),
      obj('Combine conditions with logical operators', 'and needs both conditions true, or needs at least one, and not inverts a condition.'),
    ],
    exercises: [
      choice('mcq', 'py-if-branches', 'branch selection', 'beginner', 'In an if / elif / elif / else chain where two conditions are true, what runs?',
        ['Only the first true branch', 'Both true branches', 'Only the last true branch', 'The else branch'], 0, 'Python stops at the first true condition.', 'Think about the order of checking.'),
      out('py-if-order', 'branch selection', 'beginner', 'marks = 85\nif marks >= 50:\n    print("Pass")\nelif marks >= 80:\n    print("Excellent")\nelse:\n    print("Fail")', 'Pass',
        'The first condition is already true, so the later, stricter one is never checked.', 'Which condition is tested first?'),
      out('py-if-logic', 'logical operators', 'intermediate', 'age = 20\nhas_id = False\nif age >= 18 and has_id:\n    print("Enter")\nelse:\n    print("Stop")\nprint("Done")', 'Stop\nDone',
        'and needs both sides true. The last print is outside the if, so it always runs.', 'Look at the indentation of the last line.'),
      choice('debug', 'py-if-assign', 'comparison in conditions', 'beginner', 'This is a SyntaxError. Which condition is correct?',
        ['if x == 10:', 'if x = 10', 'if (x = 10):', 'if x equals 10:'], 0, '= assigns; == compares.', 'Assignment or comparison?', 'x = 10\nif x = 10:\n    print("ten")'),
      choice('scenario', 'py-if-grades', 'branch selection', 'intermediate', 'Grades: 80+ is A, 60+ is B, otherwise C. Which order of checks is correct?',
        ['>= 80, then elif >= 60, then else', '>= 60, then elif >= 80, then else', 'two separate ifs for >= 80 and >= 60, then else', 'else first, then >= 80'], 0,
        'Check the strictest condition first. Separate ifs would give a score of 90 both A and B.', 'What happens to a score of 90?'),
    ],
  },
  {
    title: 'Python Loops',
    objectives: [
      obj('Distinguish for and while loops', 'A for loop goes through the items of a sequence or range. A while loop repeats as long as a condition stays true.'),
      obj('Explain range()', 'range(start, stop, step) produces numbers from start up to but not including stop. start defaults to 0 and step to 1.'),
      obj('Explain break and continue', 'break leaves the loop immediately; continue skips the rest of the current iteration and moves to the next one.'),
    ],
    exercises: [
      choice('mcq', 'py-loop-range', 'range boundaries', 'beginner', 'Which values does range(2, 8, 2) produce?', ['2, 4, 6', '2, 4, 6, 8', '0, 2, 4, 6', '2, 8'], 0,
        'The stop value is excluded.', 'Is the stop value included?'),
      out('py-loop-sum', 'range boundaries', 'beginner', 'total = 0\nfor i in range(1, 5):\n    total += i\nprint(total)', '10',
        'The loop adds 1, 2, 3 and 4.', 'List the values of i.'),
      out('py-loop-control', 'break and continue', 'intermediate', 'for n in range(6):\n    if n == 2:\n        continue\n    if n == 4:\n        break\n    print(n)', '0\n1\n3',
        '2 is skipped by continue, and break ends the loop before 4 is printed.', 'Trace n one value at a time.'),
      choice('debug', 'py-loop-infinite', 'loop termination', 'beginner', 'This loop never ends. What line belongs inside it?',
        ['count += 1', 'count = 0', 'continue', 'count < 3'], 0, 'The condition must eventually become false.', 'What would have to change for the condition to be False?',
        'count = 0\nwhile count < 3:\n    print(count)'),
      choice('scenario', 'py-loop-choose', 'choosing a loop', 'intermediate', 'A program should keep asking for a password until it is correct. Which structure fits best?',
        ['A while loop', 'for i in range(1)', 'A single if statement', 'for character in password'], 0,
        'The number of attempts is unknown in advance, so repeat while the answer is wrong.', 'Do you know how many repetitions you need?'),
    ],
  },
] };
