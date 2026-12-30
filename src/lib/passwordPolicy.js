/** One place for the password rule, so every way to set a password follows it. */
const MIN_LENGTH = 12;

function checkPassword(password) {
  if (typeof password !== 'string' || password.length < MIN_LENGTH) {
    throw new Error(`The password must be at least ${MIN_LENGTH} characters`);
  }
}

module.exports = { MIN_LENGTH, checkPassword };
