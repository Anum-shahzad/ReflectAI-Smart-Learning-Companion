const bcrypt = require('bcrypt');
const users = require('../repositories/users');
const { AppError } = require('../lib/errors');

const SALT_ROUNDS = 12;
// Compared against when the email is unknown, so both cases take the same time
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', SALT_ROUNDS);

const publicUser = ({ id, name, email }) => ({ id, name, email });

async function register({ name, email, password }) {
  try {
    const id = await users.create({ name, email, password: await bcrypt.hash(password, SALT_ROUNDS) });
    return { id, name, email, token_version: 0 };
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw new AppError(409, 'Email already registered');
    throw err;
  }
}

async function login({ email, password }) {
  const user = await users.findByEmail(email);
  const match = await bcrypt.compare(password, user?.password || DUMMY_HASH);
  if (!user || !match) throw new AppError(401, 'Invalid credentials');
  return user;
}

async function rename(user, name) {
  await users.rename(user.id, name);
  return publicUser({ ...user, name });
}

module.exports = { register, login, rename, logout: users.revokeSessions, publicUser };
