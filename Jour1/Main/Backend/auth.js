const db = require('./db');
const bcrypt = require('bcryptjs');
async function register(pseudo, email, password) {
    const hash = await bcrypt.hash(password, 10);
    await db.execute(
        'INSERT INTO `User` (pseudo, email, password) VALUES (?, ?, ?)',
        [pseudo, email, hash]
    );
}
async function login(email, password) {
    const [users] = await db.execute(
        'SELECT * FROM `User` WHERE email = ?',
        [email]
    );
    if (users.length === 0) {
        return null;
    }
    const user = users[0];
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
        return null;
    }
    return {
        id: user.id,
        pseudo: user.pseudo,
        role: user.role
    };
}
module.exports = { register, login };