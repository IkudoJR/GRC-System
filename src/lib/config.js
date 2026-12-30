/** Settings from the environment. The app refuses to start without the ones it needs. */
require('dotenv').config({ quiet: true });

const isProduction = process.env.NODE_ENV === 'production';

function required(name, minLength = 1) {
  const value = process.env[name];
  if (!value || value.length < minLength) {
    console.error(`${name} is missing or too short in the .env file. See .env.example.`);
    process.exit(1);
  }
  return value;
}

module.exports = {
  isProduction,
  // No default value: a secret written in public code would let anyone forge a session.
  sessionSecret: required('SESSION_SECRET', 32),
  port: Number(process.env.PORT) || 3000,
  // Only this computer can reach the app unless HOST is changed.
  host: process.env.HOST || '127.0.0.1'
};
