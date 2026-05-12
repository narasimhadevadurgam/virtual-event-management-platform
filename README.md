# Virtual Event Management Platform

A RESTful backend system for managing virtual events, built with Node.js and Express.js. Features secure user authentication with role-based access control, event CRUD operations, participant registration with email notifications, and comprehensive input validation.

## Tech Stack

- **Node.js** (>= 18) + **Express.js** — HTTP server and routing
- **bcryptjs** — password hashing (10 salt rounds)
- **jsonwebtoken** — token-based authentication (JWT, 1-hour expiry)
- **nodemailer** — email notifications (simulated async)
- **In-memory store** — no database required

## Getting Started

```bash
# Install dependencies
npm install

# Start the server
node app.js

# Run tests
npm run test
```

The server runs on `http://localhost:3000` by default.

### Environment Variables

| Variable      | Description                        | Required       |
| ------------- | ---------------------------------- | -------------- |
| `JWT_SECRET`  | Secret key for JWT signing         | Recommended    |

A warning is logged if `JWT_SECRET` is not set in production.

## API Endpoints

### Authentication

| Method | Endpoint     | Body                                      | Description              |
| ------ | ------------ | ----------------------------------------- | ------------------------ |
| POST   | `/register`  | `{ name, email, password, role? }`        | Register a new user      |
| POST   | `/login`     | `{ email, password }`                     | Log in, returns JWT      |

**Roles:** `organizer` or `attendee` (default: `attendee`)

### User Profile (requires `Authorization: Bearer <token>`)

| Method | Endpoint     | Description                              |
| ------ | ------------ | ---------------------------------------- |
| GET    | `/profile`   | Get current user profile & registrations |

### Events (requires `Authorization: Bearer <token>`)

| Method | Endpoint                    | Access     | Description                    |
| ------ | --------------------------- | ---------- | ------------------------------ |
| GET    | `/events`                   | All users  | List all events                |
| GET    | `/events/:id`               | All users  | Get event details              |
| POST   | `/events`                   | Organizers | Create a new event             |
| PUT    | `/events/:id`               | Organizers | Update own event               |
| DELETE | `/events/:id`               | Organizers | Delete own event               |
| GET    | `/events/:id/registrations` | All users  | View event participants        |

### Participant Registration (requires `Authorization: Bearer <token>`)

| Method | Endpoint                 | Description                              |
| ------ | ------------------------ | ---------------------------------------- |
| POST   | `/events/:id/register`   | Register for an event (sends email)      |
| DELETE | `/events/:id/register`   | Unregister from an event                 |

## Input Validation

| Field       | Rules                                              |
| ----------- | -------------------------------------------------- |
| `name`      | Required, non-empty string                         |
| `email`     | Required, valid email format, normalized to lowercase |
| `password`  | Required, minimum 6 characters                     |
| `role`      | Optional, must be "organizer" or "attendee"        |
| `title`     | Required, non-empty string                         |
| `description` | Required, non-empty string                       |
| `date`      | Required, YYYY-MM-DD format                        |
| `time`      | Required, HH:MM format                             |

## Error Handling

| Status | Meaning                                    |
| ------ | ------------------------------------------ |
| 400    | Invalid input (missing/malformed fields)   |
| 401    | Unauthorized (missing/invalid token)       |
| 403    | Forbidden (wrong role or not event owner)  |
| 404    | Resource not found                         |
| 409    | Conflict (duplicate email/registration)    |
| 500    | Internal server error                      |

## Features

- **JWT Authentication** — secure token-based auth with 1-hour expiry
- **Password Hashing** — bcrypt with 10 salt rounds
- **Role-Based Access Control** — organizers create/edit/delete events; attendees register
- **Ownership Enforcement** — organizers can only modify their own events
- **Event CRUD** — full create, read, update, delete with validation
- **Participant Management** — register, unregister, view participants, prevent duplicates
- **Email Notifications** — async email on successful event registration
- **Input Validation** — email format, password length, date/time format, role validation
- **Generic Login Errors** — does not leak whether email or password was wrong
- **Proper Status Codes** — 201 for creation, 409 for duplicates, 403 for unauthorized

## Project Structure

```
virtual-event-management-platform/
├── test/
│   └── server.test.js
├── utils/
│   └── email.js
├── app.js
├── package.json
├── .gitignore
└── README.md
```

## Running Tests

```bash
npm run test
```
