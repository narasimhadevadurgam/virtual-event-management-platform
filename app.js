const express = require('express');
const { authenticate } = require('./middleware/auth');
const authRoutes = require('./routes/auth');
const eventRoutes = require('./routes/events');

const app = express();
const port = 3000;

// Warn if JWT_SECRET is not set in production
if (!process.env.JWT_SECRET && require.main === module) {
  console.warn('[WARN] JWT_SECRET not set. Using default — not safe for production.');
}

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Public routes (no auth required)
app.post('/register', authRoutes);
app.post('/login', authRoutes);

// Protected routes (auth required)
app.get('/profile', authenticate, authRoutes);
app.use('/events', authenticate, eventRoutes);

// Start server only when not in test
if (require.main === module) {
  app.listen(port, (err) => {
    if (err) {
      return console.log('Something bad happened', err);
    }
    console.log(`Server is listening on ${port}`);
  });
}

module.exports = app;
