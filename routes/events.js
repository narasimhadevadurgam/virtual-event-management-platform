const express = require('express');
const { events, users } = require('../data/store');
const { isValidDate, isValidTime } = require('../utils/validators');
const { sendEmail } = require('../utils/email');

const router = express.Router();
let nextEventId = 1;

// ---- Middleware ----

function authorizeOrganizer(req, res, next) {
  if (req.user.role !== 'organizer') {
    return res.status(403).json({ error: 'Access denied. Only organizers can perform this action.' });
  }
  next();
}

// ---- Event CRUD ----

// GET /events - List all events with optional filtering and sorting
router.get('/', (req, res) => {
  let result = [...events];

  // Filter by date
  if (req.query.date) {
    result = result.filter((e) => e.date === req.query.date);
  }

  // Filter by organizer
  if (req.query.organizer) {
    const organizerId = parseInt(req.query.organizer);
    result = result.filter((e) => e.organizer.id === organizerId);
  }

  // Sort by date (default: ascending)
  if (req.query.sort === 'date') {
    const order = req.query.order === 'desc' ? -1 : 1;
    result.sort((a, b) => order * (new Date(a.date) - new Date(b.date)));
  }

  // Sort by creation date
  if (req.query.sort === 'created') {
    const order = req.query.order === 'desc' ? -1 : 1;
    result.sort((a, b) => order * (new Date(a.createdAt) - new Date(b.createdAt)));
  }

  // Sort by participant count
  if (req.query.sort === 'popularity') {
    result.sort((a, b) => b.participants.length - a.participants.length);
  }

  const publicEvents = result.map((e) => ({
    id: e.id,
    title: e.title,
    description: e.description,
    date: e.date,
    time: e.time,
    location: e.location,
    organizer: { id: e.organizer.id, name: e.organizer.name, email: e.organizer.email },
    participantCount: e.participants.length,
    createdAt: e.createdAt,
  }));

  return res.status(200).json(publicEvents);
});

// GET /events/:id - Get a single event
router.get('/:id', (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ error: 'Invalid event ID.' });
  }

  const event = events.find((e) => e.id === id);
  if (!event) {
    return res.status(404).json({ error: 'Event not found.' });
  }

  return res.status(200).json(event);
});

// POST /events - Create a new event (organizers only)
router.post('/', authorizeOrganizer, (req, res) => {
  const { title, description, date, time, location } = req.body;

  // Required fields
  if (!title || !description || !date || !time) {
    return res.status(400).json({ error: 'Title, description, date, and time are required.' });
  }

  // Type checks
  if (typeof title !== 'string' || title.trim().length === 0) {
    return res.status(400).json({ error: 'Title must be a non-empty string.' });
  }

  if (typeof description !== 'string' || description.trim().length === 0) {
    return res.status(400).json({ error: 'Description must be a non-empty string.' });
  }

  // Date/time format validation
  if (!isValidDate(date)) {
    return res.status(400).json({ error: 'Date must be in YYYY-MM-DD format.' });
  }

  if (!isValidTime(time)) {
    return res.status(400).json({ error: 'Time must be in HH:MM format.' });
  }

  const user = users.find((u) => u.id === req.user.id);

  const event = {
    id: nextEventId++,
    title: title.trim(),
    description: description.trim(),
    date,
    time,
    location: location ? String(location).trim() : 'Online',
    organizer: { id: user.id, name: user.name, email: user.email },
    participants: [],
    createdAt: new Date().toISOString(),
  };

  events.push(event);
  return res.status(201).json({ message: 'Event created successfully.', event });
});

// PUT /events/:id - Update an event (organizers only, must be the creator)
router.put('/:id', authorizeOrganizer, (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ error: 'Invalid event ID.' });
  }

  const event = events.find((e) => e.id === id);
  if (!event) {
    return res.status(404).json({ error: 'Event not found.' });
  }

  if (event.organizer.id !== req.user.id) {
    return res.status(403).json({ error: 'You can only update your own events.' });
  }

  const { title, description, date, time, location } = req.body;

  // Validate fields if provided
  if (title !== undefined) {
    if (typeof title !== 'string' || title.trim().length === 0) {
      return res.status(400).json({ error: 'Title must be a non-empty string.' });
    }
    event.title = title.trim();
  }

  if (description !== undefined) {
    if (typeof description !== 'string' || description.trim().length === 0) {
      return res.status(400).json({ error: 'Description must be a non-empty string.' });
    }
    event.description = description.trim();
  }

  if (date !== undefined) {
    if (!isValidDate(date)) {
      return res.status(400).json({ error: 'Date must be in YYYY-MM-DD format.' });
    }
    event.date = date;
  }

  if (time !== undefined) {
    if (!isValidTime(time)) {
      return res.status(400).json({ error: 'Time must be in HH:MM format.' });
    }
    event.time = time;
  }

  if (location !== undefined) {
    event.location = typeof location === 'string' ? location.trim() : 'Online';
  }

  event.updatedAt = new Date().toISOString();

  return res.status(200).json({ message: 'Event updated successfully.', event });
});

// DELETE /events/:id - Delete an event (organizers only, must be the creator)
router.delete('/:id', authorizeOrganizer, (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ error: 'Invalid event ID.' });
  }

  const index = events.findIndex((e) => e.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Event not found.' });
  }

  if (events[index].organizer.id !== req.user.id) {
    return res.status(403).json({ error: 'You can only delete your own events.' });
  }

  // Remove event from all users' registeredEvents
  const eventId = events[index].id;
  users.forEach((u) => {
    u.registeredEvents = u.registeredEvents.filter((eId) => eId !== eventId);
  });

  const deleted = events.splice(index, 1);
  return res.status(200).json({ message: 'Event deleted successfully.', event: deleted[0] });
});

// ---- Participant Registration ----

// POST /events/:id/register - Register for an event
router.post('/:id/register', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid event ID.' });
    }

    const event = events.find((e) => e.id === id);
    if (!event) {
      return res.status(404).json({ error: 'Event not found.' });
    }

    const alreadyRegistered = event.participants.find((p) => p.id === req.user.id);
    if (alreadyRegistered) {
      return res.status(409).json({ error: 'You are already registered for this event.' });
    }

    const user = users.find((u) => u.id === req.user.id);
    event.participants.push({
      id: user.id,
      name: user.name,
      email: user.email,
      registeredAt: new Date().toISOString(),
    });

    // Track in user's registeredEvents
    user.registeredEvents.push(event.id);

    // Send confirmation email asynchronously
    await sendEmail({
      to: user.email,
      subject: `Registration Confirmed: ${event.title}`,
      body: `Hi ${user.name},\n\nYou have successfully registered for "${event.title}" on ${event.date} at ${event.time}.\n\nLocation: ${event.location}\n\nSee you there!`,
    });

    return res.status(200).json({
      message: 'Successfully registered for the event. Confirmation email sent.',
      event: { id: event.id, title: event.title, date: event.date, time: event.time, location: event.location },
    });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// DELETE /events/:id/register - Unregister from an event
router.delete('/:id/register', (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ error: 'Invalid event ID.' });
  }

  const event = events.find((e) => e.id === id);
  if (!event) {
    return res.status(404).json({ error: 'Event not found.' });
  }

  const participantIndex = event.participants.findIndex((p) => p.id === req.user.id);
  if (participantIndex === -1) {
    return res.status(404).json({ error: 'You are not registered for this event.' });
  }

  event.participants.splice(participantIndex, 1);

  // Remove from user's registeredEvents
  const user = users.find((u) => u.id === req.user.id);
  user.registeredEvents = user.registeredEvents.filter((eId) => eId !== id);

  return res.status(200).json({ message: 'Successfully unregistered from the event.' });
});

// GET /events/:id/registrations - View participants for an event
router.get('/:id/registrations', (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ error: 'Invalid event ID.' });
  }

  const event = events.find((e) => e.id === id);
  if (!event) {
    return res.status(404).json({ error: 'Event not found.' });
  }

  return res.status(200).json({
    eventId: event.id,
    title: event.title,
    participantCount: event.participants.length,
    participants: event.participants,
  });
});

module.exports = router;
