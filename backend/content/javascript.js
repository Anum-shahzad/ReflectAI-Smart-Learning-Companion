// Practice content for the first JavaScript lectures. Written for ReflectAI, not yet instructor-reviewed.
// test/content.test.js runs every output answer and reference solution.
const obj = (objective, reference) => ({ objective, reference });
const choice = (type, slug, concept, difficulty, prompt, options, answer, explanation, hint) =>
  ({ type, slug, concept, difficulty, prompt, options, answer, explanation, hint });
const out = (slug, concept, difficulty, code, answer, explanation, hint) =>
  ({ type: 'output', slug, concept, difficulty, prompt: 'What exactly does this program print?', code, answer, explanation, hint });
// `tests` are run in the student's browser; `solution` is shown only on request
const run = (type, slug, concept, difficulty, prompt, starter, tests, solution, explanation, hint) =>
  ({ type, slug, concept, difficulty, prompt, starter, tests, solution, explanation, hint });
const t = (call, expect) => ({ call, expect });

module.exports = { language: 'JavaScript', runtime: 'javascript', lectures: [
  {
    title: 'Variables & Data Types',
    objectives: [
      obj('Compare var, let and const', 'let and const are block scoped and var is function scoped. const cannot be reassigned, although the contents of a const object can still change.'),
      obj('Distinguish primitive and reference types', 'Primitives such as number, string, boolean, undefined and null are copied by value. Objects and arrays are reference types, so two variables can point to the same object.'),
      obj('Explain type conversion', 'Implicit conversion happens automatically, such as "5" + 1 giving "51". Explicit conversion uses Number(), String() or Boolean().'),
    ],
    exercises: [
      choice('mcq', 'js-var-const', 'declarations', 'beginner', 'Which statement about const is true?',
        ['The variable cannot be reassigned', 'Objects held in it are frozen', 'It is function scoped', 'It may be declared without a value'], 0,
        'const fixes the binding, not the contents of an object.', 'Think binding versus value.'),
      out('js-var-reference', 'reference types', 'intermediate', 'const a = [1, 2];\nconst b = a;\nb.push(3);\nconsole.log(a.length);', '3',
        'a and b refer to the same array.', 'Was the array copied?'),
      run('debug', 'js-var-add', 'type conversion', 'beginner', 'add("2", "3") should return 5, but returns "23". Fix it.',
        'function add(a, b) {\n  return a + b;\n}', [t('add("2", "3")', 5), t('add(4, 1)', 5)],
        'function add(a, b) {\n  return Number(a) + Number(b);\n}', '+ joins strings, so convert explicitly first.', 'Check the types before adding.'),
      run('code', 'js-var-describe', 'type checking', 'beginner', 'Write kind(value) returning "array", "null", or otherwise the result of typeof.',
        'function kind(value) {\n  // your code\n}', [t('kind([1])', 'array'), t('kind(null)', 'null'), t('kind("a")', 'string'), t('kind(2)', 'number'), t('kind({})', 'object')],
        'function kind(value) {\n  if (value === null) return "null";\n  if (Array.isArray(value)) return "array";\n  return typeof value;\n}',
        'typeof reports "object" for both null and arrays.', 'What does typeof null give?'),
      choice('scenario', 'js-var-loopscope', 'scope', 'intermediate', 'A value declared inside an if block must not be visible outside it. What do you declare it with?',
        ['let', 'var', 'No keyword', 'window.'], 0, 'let is block scoped.', 'Which keyword respects { }?'),
    ],
  },
  {
    title: 'Operators & Expressions',
    objectives: [
      obj('Distinguish == and ===', '=== compares type and value without converting. == converts types before comparing, which can give surprising results.'),
      obj('Explain logical operators', '&& needs both sides truthy, || needs one, ! inverts. && and || short-circuit and return one of their operands.'),
      obj('Explain operator precedence', 'Multiplication and division run before addition and subtraction, comparisons before logical operators, and parentheses override the order.'),
    ],
    exercises: [
      choice('mcq', 'js-op-strict', 'equality', 'beginner', 'Which expression is false?', ['1 == "1"', '1 === "1"', '2 !== "2"', 'null == undefined'], 1,
        '=== does not convert types.', 'Which operator checks the type too?'),
      out('js-op-increment', 'increment operators', 'intermediate', 'let x = 5;\nconsole.log(x++);\nconsole.log(++x);', '5\n7',
        'x++ returns the old value then adds; ++x adds then returns.', 'Before or after?'),
      run('debug', 'js-op-average', 'operator precedence', 'beginner', 'average(a, b) returns the wrong number. Fix it.',
        'function average(a, b) {\n  return a + b / 2;\n}', [t('average(4, 8)', 6), t('average(10, 0)', 5)],
        'function average(a, b) {\n  return (a + b) / 2;\n}', 'Division runs before addition without parentheses.', 'Which operation happens first?'),
      run('code', 'js-op-leap', 'logical operators', 'intermediate', 'Write isLeap(year): divisible by 4 and not by 100, unless also divisible by 400.',
        'function isLeap(year) {\n  // your code\n}', [t('isLeap(2024)', true), t('isLeap(1900)', false), t('isLeap(2000)', true), t('isLeap(2023)', false)],
        'function isLeap(year) {\n  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;\n}', 'Combine remainder checks with && and ||.', 'Use % for divisibility.'),
      choice('scenario', 'js-op-default', 'logical operators', 'intermediate', 'A quantity of 0 is valid, but you want 1 when it is null or undefined. Which is right?',
        ['qty ?? 1', 'qty || 1', 'qty && 1', 'qty == 1'], 0, '|| treats 0 as missing; ?? only replaces null and undefined.', 'What does || do with 0?'),
    ],
  },
  {
    title: 'Control Structures (If Statements and Loops)',
    objectives: [
      obj('Explain conditional branching', 'if, else if and else are checked in order and only the first matching block runs.'),
      obj('Compare for, while and do...while', 'for suits a known number of repetitions, while repeats while a condition holds and checks first, and do...while runs the body at least once.'),
      obj('Explain break and continue', 'break exits the loop; continue skips to the next iteration.'),
    ],
    exercises: [
      choice('mcq', 'js-ctl-dowhile', 'loop types', 'beginner', 'Which loop always runs its body at least once?', ['for', 'while', 'do...while', 'for...of'], 2,
        'do...while checks the condition after the body.', 'When is the condition checked?'),
      out('js-ctl-trace', 'break and continue', 'intermediate', 'for (let i = 0; i < 5; i++) {\n  if (i === 1) continue;\n  if (i === 3) break;\n  console.log(i);\n}', '0\n2',
        '1 is skipped and the loop stops at 3.', 'Trace i step by step.'),
      run('debug', 'js-ctl-offbyone', 'loop boundaries', 'beginner', 'total(list) returns NaN. Fix the loop.',
        'function total(list) {\n  let sum = 0;\n  for (let i = 0; i <= list.length; i++) sum += list[i];\n  return sum;\n}', [t('total([1, 2, 3])', 6), t('total([])', 0)],
        'function total(list) {\n  let sum = 0;\n  for (let i = 0; i < list.length; i++) sum += list[i];\n  return sum;\n}', 'The last index is length - 1.', 'What is list[list.length]?'),
      run('code', 'js-ctl-evens', 'loops with conditions', 'intermediate', 'Write sumEven(list) returning the sum of the even numbers.',
        'function sumEven(list) {\n  // your code\n}', [t('sumEven([1, 2, 3, 4])', 6), t('sumEven([1, 3])', 0), t('sumEven([])', 0)],
        'function sumEven(list) {\n  let sum = 0;\n  for (const n of list) if (n % 2 === 0) sum += n;\n  return sum;\n}', 'Loop once and add only when the remainder is 0.', 'Start from 0.'),
      choice('scenario', 'js-ctl-search', 'break and continue', 'beginner', 'You are searching a long list and want to stop at the first match. What do you use in the loop?',
        ['break', 'continue', 'else', 'do'], 0, 'break ends the loop.', 'Stop, or skip?'),
    ],
  },
  {
    title: 'Functions in JavaScript',
    objectives: [
      obj('Explain parameters, arguments and return', 'Parameters are the names in the definition, arguments are the values passed in, and return sends a result back and ends the function. Without return the result is undefined.'),
      obj('Compare declarations, expressions and arrow functions', 'Declarations are hoisted, function expressions are stored in variables and are not callable before assignment, and arrow functions are a shorter expression form without their own this.'),
      obj('Explain function scope', 'Variables declared inside a function are not visible outside it, while the function can read variables from the surrounding scope.'),
    ],
    exercises: [
      choice('mcq', 'js-fn-noreturn', 'return values', 'beginner', 'What does a function without a return statement give back?', ['undefined', 'null', '0', 'An error'], 0,
        'The default return value is undefined.', 'It is not an error.'),
      out('js-fn-logreturn', 'return values', 'beginner', 'function twice(n) {\n  console.log(n * 2);\n}\nconst r = twice(4);\nconsole.log(r);', '8\nundefined',
        'Printing is not returning.', 'What is stored in r?'),
      run('debug', 'js-fn-arrow', 'arrow functions', 'intermediate', 'square(n) returns undefined. Fix it.',
        'const square = (n) => {\n  n * n;\n};', [t('square(3)', 9), t('square(-2)', 4)],
        'const square = (n) => n * n;', 'An arrow body in braces needs an explicit return.', 'Braces change what arrows return.'),
      run('code', 'js-fn-max', 'parameters and return', 'intermediate', 'Write largest(list) returning the largest number, or null for an empty list.',
        'function largest(list) {\n  // your code\n}', [t('largest([3, 9, 2])', 9), t('largest([-5, -1])', -1), t('largest([])', null)],
        'function largest(list) {\n  return list.length ? Math.max(...list) : null;\n}', 'Handle the empty case first, and do not assume numbers are positive.', 'What about all-negative lists?'),
      choice('scenario', 'js-fn-reuse', 'reuse', 'beginner', 'The same tax calculation is copied in five places and the rate changes often. Best fix?',
        ['Move it into one function and call it', 'Add a comment to each copy', 'Use global variables for the results', 'Copy it into a loop'], 0,
        'A single function gives one place to change.', 'How many places should need editing?'),
    ],
  },
] };
