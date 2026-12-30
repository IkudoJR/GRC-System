const prisma = require('../lib/db');
const bcrypt = require('bcryptjs');

// Compared when the username does not exist, so both cases take the same time
// and an attacker cannot find out which usernames are real.
const UNUSED_HASH = bcrypt.hashSync('not-a-real-password', 12);

class AuthService {
  async login(username, password) {
    const user = await prisma.user.findUnique({ where: { username }, include: { permissions: true } });
    const valid = await bcrypt.compare(password, user ? user.password : UNUSED_HASH);
    if (!user || !valid) throw new Error('Invalid credentials');

    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  async getCurrentUser(userId) {
    const user = await prisma.user.findUnique({ where: { id: userId }, include: { permissions: true } });
    if (!user) throw new Error('User not found');

    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }
}

module.exports = new AuthService();
