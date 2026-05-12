const tap = require('tap');
const supertest = require('supertest');
const app = require('../app');
const server = supertest(app);

let organizerToken = '';
let attendeeToken = '';
let attendee2Token = '';
let eventId = null;

// ---- Auth Tests ----

tap.test('POST /register - register an organizer', async (t) => {
  const response = await server.post('/register').send({
    name: 'Bruce Wayne',
    email: 'bruce@wayne.com',
    password: 'B@tman123',
    role: 'organizer',
  });
  t.equal(response.status, 201);
  t.hasOwnProp(response.body, 'user');
  t.equal(response.body.user.role, 'organizer');
  t.end();
});

tap.test('POST /register - register an attendee', async (t) => {
  const response = await server.post('/register').send({
    name: 'Clark Kent',
    email: 'clark@dailyplanet.com',
    password: 'Krypt()n8',
    role: 'attendee',
  });
  t.equal(response.status, 201);
  t.equal(response.body.user.role, 'attendee');
  t.end();
});

tap.test('POST /register - register second attendee', async (t) => {
  const response = await server.post('/register').send({
    name: 'Diana Prince',
    email: 'diana@themyscira.com',
    password: 'W0nderW0man',
    role: 'attendee',
  });
  t.equal(response.status, 201);
  t.end();
});

tap.test('POST /register - missing fields returns 400', async (t) => {
  const response = await server.post('/register').send({
    name: 'No Email',
  });
  t.equal(response.status, 400);
  t.end();
});

tap.test('POST /register - invalid email format returns 400', async (t) => {
  const response = await server.post('/register').send({
    name: 'Bad Email',
    email: 'not-an-email',
    password: 'password123',
  });
  t.equal(response.status, 400);
  t.end();
});

tap.test('POST /register - short password returns 400', async (t) => {
  const response = await server.post('/register').send({
    name: 'Short Pass',
    email: 'short@pass.com',
    password: '12345',
  });
  t.equal(response.status, 400);
  t.end();
});

tap.test('POST /register - invalid role returns 400', async (t) => {
  const response = await server.post('/register').send({
    name: 'Bad Role',
    email: 'badrole@test.com',
    password: 'password123',
    role: 'admin',
  });
  t.equal(response.status, 400);
  t.end();
});

tap.test('POST /register - duplicate email returns 409', async (t) => {
  const response = await server.post('/register').send({
    name: 'Bruce Wayne',
    email: 'bruce@wayne.com',
    password: 'B@tman123',
    role: 'organizer',
  });
  t.equal(response.status, 409);
  t.end();
});

tap.test('POST /login - organizer login', async (t) => {
  const response = await server.post('/login').send({
    email: 'bruce@wayne.com',
    password: 'B@tman123',
  });
  t.equal(response.status, 200);
  t.hasOwnProp(response.body, 'token');
  organizerToken = response.body.token;
  t.end();
});

tap.test('POST /login - attendee login', async (t) => {
  const response = await server.post('/login').send({
    email: 'clark@dailyplanet.com',
    password: 'Krypt()n8',
  });
  t.equal(response.status, 200);
  t.hasOwnProp(response.body, 'token');
  attendeeToken = response.body.token;
  t.end();
});

tap.test('POST /login - second attendee login', async (t) => {
  const response = await server.post('/login').send({
    email: 'diana@themyscira.com',
    password: 'W0nderW0man',
  });
  t.equal(response.status, 200);
  attendee2Token = response.body.token;
  t.end();
});

tap.test('POST /login - wrong password returns 401', async (t) => {
  const response = await server.post('/login').send({
    email: 'bruce@wayne.com',
    password: 'wrongpassword',
  });
  t.equal(response.status, 401);
  t.end();
});

tap.test('POST /login - non-existent user returns 401', async (t) => {
  const response = await server.post('/login').send({
    email: 'nobody@nowhere.com',
    password: 'test123',
  });
  t.equal(response.status, 401);
  t.end();
});

// ---- Profile Tests ----

tap.test('GET /profile - get user profile', async (t) => {
  const response = await server
    .get('/profile')
    .set('Authorization', `Bearer ${attendeeToken}`);
  t.equal(response.status, 200);
  t.equal(response.body.name, 'Clark Kent');
  t.equal(response.body.role, 'attendee');
  t.hasOwnProp(response.body, 'registeredEvents');
  t.end();
});

// ---- Event CRUD Tests ----

tap.test('POST /events - create event as organizer', async (t) => {
  const response = await server
    .post('/events')
    .set('Authorization', `Bearer ${organizerToken}`)
    .send({
      title: 'Tech Conference 2026',
      description: 'Annual technology conference',
      date: '2026-06-15',
      time: '09:00',
      location: 'Virtual',
    });
  t.equal(response.status, 201);
  t.hasOwnProp(response.body, 'event');
  t.equal(response.body.event.title, 'Tech Conference 2026');
  t.hasOwnProp(response.body.event, 'createdAt');
  eventId = response.body.event.id;
  t.end();
});

tap.test('POST /events - attendee cannot create event (403)', async (t) => {
  const response = await server
    .post('/events')
    .set('Authorization', `Bearer ${attendeeToken}`)
    .send({
      title: 'Unauthorized Event',
      description: 'Should fail',
      date: '2026-07-01',
      time: '10:00',
    });
  t.equal(response.status, 403);
  t.end();
});

tap.test('POST /events - missing required fields returns 400', async (t) => {
  const response = await server
    .post('/events')
    .set('Authorization', `Bearer ${organizerToken}`)
    .send({
      title: 'Incomplete Event',
    });
  t.equal(response.status, 400);
  t.end();
});

tap.test('POST /events - invalid date format returns 400', async (t) => {
  const response = await server
    .post('/events')
    .set('Authorization', `Bearer ${organizerToken}`)
    .send({
      title: 'Bad Date Event',
      description: 'Testing date validation',
      date: '15-06-2026',
      time: '09:00',
    });
  t.equal(response.status, 400);
  t.end();
});

tap.test('POST /events - invalid time format returns 400', async (t) => {
  const response = await server
    .post('/events')
    .set('Authorization', `Bearer ${organizerToken}`)
    .send({
      title: 'Bad Time Event',
      description: 'Testing time validation',
      date: '2026-06-15',
      time: '9am',
    });
  t.equal(response.status, 400);
  t.end();
});

tap.test('POST /events - no token returns 401', async (t) => {
  const response = await server.post('/events').send({
    title: 'No Auth Event',
    description: 'Should fail',
    date: '2026-07-01',
    time: '10:00',
  });
  t.equal(response.status, 401);
  t.end();
});

tap.test('GET /events - list all events', async (t) => {
  const response = await server
    .get('/events')
    .set('Authorization', `Bearer ${attendeeToken}`);
  t.equal(response.status, 200);
  t.ok(Array.isArray(response.body));
  t.ok(response.body.length > 0);
  t.hasOwnProp(response.body[0], 'participantCount');
  t.end();
});

tap.test('GET /events/:id - get single event', async (t) => {
  const response = await server
    .get(`/events/${eventId}`)
    .set('Authorization', `Bearer ${attendeeToken}`);
  t.equal(response.status, 200);
  t.equal(response.body.title, 'Tech Conference 2026');
  t.hasOwnProp(response.body, 'participants');
  t.end();
});

tap.test('GET /events/:id - event not found returns 404', async (t) => {
  const response = await server
    .get('/events/999')
    .set('Authorization', `Bearer ${attendeeToken}`);
  t.equal(response.status, 404);
  t.end();
});

tap.test('PUT /events/:id - update event as organizer', async (t) => {
  const response = await server
    .put(`/events/${eventId}`)
    .set('Authorization', `Bearer ${organizerToken}`)
    .send({
      title: 'Tech Conference 2026 - Updated',
      location: 'Hybrid',
    });
  t.equal(response.status, 200);
  t.equal(response.body.event.title, 'Tech Conference 2026 - Updated');
  t.equal(response.body.event.location, 'Hybrid');
  t.hasOwnProp(response.body.event, 'updatedAt');
  t.end();
});

tap.test('PUT /events/:id - attendee cannot update event (403)', async (t) => {
  const response = await server
    .put(`/events/${eventId}`)
    .set('Authorization', `Bearer ${attendeeToken}`)
    .send({ title: 'Hacked' });
  t.equal(response.status, 403);
  t.end();
});

tap.test('PUT /events/:id - event not found returns 404', async (t) => {
  const response = await server
    .put('/events/999')
    .set('Authorization', `Bearer ${organizerToken}`)
    .send({ title: 'Ghost Event' });
  t.equal(response.status, 404);
  t.end();
});

tap.test('PUT /events/:id - invalid date returns 400', async (t) => {
  const response = await server
    .put(`/events/${eventId}`)
    .set('Authorization', `Bearer ${organizerToken}`)
    .send({ date: 'not-a-date' });
  t.equal(response.status, 400);
  t.end();
});

// ---- Participant Registration Tests ----

tap.test('POST /events/:id/register - register for event', async (t) => {
  const response = await server
    .post(`/events/${eventId}/register`)
    .set('Authorization', `Bearer ${attendeeToken}`);
  t.equal(response.status, 200);
  t.match(response.body.message, /successfully registered/i);
  t.end();
});

tap.test('POST /events/:id/register - second attendee registers', async (t) => {
  const response = await server
    .post(`/events/${eventId}/register`)
    .set('Authorization', `Bearer ${attendee2Token}`);
  t.equal(response.status, 200);
  t.end();
});

tap.test('POST /events/:id/register - already registered returns 409', async (t) => {
  const response = await server
    .post(`/events/${eventId}/register`)
    .set('Authorization', `Bearer ${attendeeToken}`);
  t.equal(response.status, 409);
  t.end();
});

tap.test('POST /events/:id/register - event not found returns 404', async (t) => {
  const response = await server
    .post('/events/999/register')
    .set('Authorization', `Bearer ${attendeeToken}`);
  t.equal(response.status, 404);
  t.end();
});

tap.test('POST /events/:id/register - no token returns 401', async (t) => {
  const response = await server.post(`/events/${eventId}/register`);
  t.equal(response.status, 401);
  t.end();
});

// ---- View Registrations ----

tap.test('GET /events/:id/registrations - view participants', async (t) => {
  const response = await server
    .get(`/events/${eventId}/registrations`)
    .set('Authorization', `Bearer ${organizerToken}`);
  t.equal(response.status, 200);
  t.equal(response.body.participantCount, 2);
  t.ok(Array.isArray(response.body.participants));
  t.end();
});

// ---- Unregister ----

tap.test('DELETE /events/:id/register - unregister from event', async (t) => {
  const response = await server
    .delete(`/events/${eventId}/register`)
    .set('Authorization', `Bearer ${attendee2Token}`);
  t.equal(response.status, 200);
  t.end();
});

tap.test('DELETE /events/:id/register - not registered returns 404', async (t) => {
  const response = await server
    .delete(`/events/${eventId}/register`)
    .set('Authorization', `Bearer ${attendee2Token}`);
  t.equal(response.status, 404);
  t.end();
});

// ---- Profile after registration ----

tap.test('GET /profile - shows registered events', async (t) => {
  const response = await server
    .get('/profile')
    .set('Authorization', `Bearer ${attendeeToken}`);
  t.equal(response.status, 200);
  t.ok(response.body.registeredEvents.includes(eventId));
  t.end();
});

// ---- Delete Tests ----

tap.test('DELETE /events/:id - attendee cannot delete (403)', async (t) => {
  const response = await server
    .delete(`/events/${eventId}`)
    .set('Authorization', `Bearer ${attendeeToken}`);
  t.equal(response.status, 403);
  t.end();
});

tap.test('DELETE /events/:id - organizer deletes event', async (t) => {
  const response = await server
    .delete(`/events/${eventId}`)
    .set('Authorization', `Bearer ${organizerToken}`);
  t.equal(response.status, 200);
  t.end();
});

tap.test('DELETE /events/:id - event not found returns 404', async (t) => {
  const response = await server
    .delete(`/events/${eventId}`)
    .set('Authorization', `Bearer ${organizerToken}`);
  t.equal(response.status, 404);
  t.end();
});

tap.teardown(() => {
  process.exit(0);
});
