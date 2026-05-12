const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { users } = require('../data/store');
const { isValidEmail } = require('../utils/validators');

const router = express.Router();

// POST /register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    // Required fields
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    // Type checks
    if (typeof name !== 'string' || name.trim().length === 0) {
      return res.status(400).json({ error: 'Name must be a non-empty string.' });
    }

    if (typeof email !== 'string' || !isValidEmail(email)) {
      return res.status(400).json({ error: 'Invalid email format.' });
    }

    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    // Role validation
    const validRoles = ['organizer', 'attendee'];
    if (role !== undefined && !validRoles.includes(role)) {
      return res.status(400).json({ error: 'Role must be either "organizer" or "attendee".' });
    }
    const userRole = validRoles.includes(role) ? role : 'attendee';

    // Duplicate check
    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = users.find((u) => u.email === normalizedEmail);
    if (existingUser) {
      return res.status(409).json({ error: 'User with this email already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = {
      id: users.length + 1,
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: userRole,
      registeredEvents: [],
      createdAt: new Date().toISOString(),
    };

    users.push(user);

    return res.status(201).json({
      message: 'User registered successfully.',
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// POST /login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = users.find((u) => u.email === normalizedEmail);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'virtual-event-secret-key',
      { expiresIn: '1h' }
    );

    return res.status(200).json({ token });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// GET /profile
router.get('/profile', (req, res) => {
  const user = users.find((u) => u.id === req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }
  return res.status(200).json({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    registeredEvents: user.registeredEvents,
  });
});

module.exports = router;
