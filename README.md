# Neristay Backend API

Backend-only REST API for the Neristay short let apartment website (Abuja, Nigeria). This does **not** include or modify any frontend — it's built to be integrated with the existing static site (`index.html`, `blog.html`, `faq.html`, etc.) or any other frontend later.

## Features

- **Authentication** — JWT access + refresh tokens (httpOnly cookie), register/login/logout, role-based access (`user` / `admin`), password change, auto-bootstrap of the first admin account.
- **Property listings** — full CRUD for shortlet apartments, public search/filter (area, price, bedrooms, guests, featured, text search), pagination.
- **Bookings** — public "Check Availability" endpoint (matches the existing booking form fields), admin management (status: pending/confirmed/cancelled/completed), optional email notification on new booking.
- **Blog management** — full CRUD for blog posts, public read of published posts, admin drafts.
- **Admin APIs** — dashboard stats, user management (list/update role/deactivate/delete).
- **Gemini AI chatbot** — `/api/chat` endpoint powered by Google Gemini, grounded on your real, current property listings (no hallucinated prices/availability), with conversation logging for lead review and graceful fallback if Gemini is unavailable.
- Security: helmet, CORS allow-list, rate limiting, Mongo injection & XSS sanitization, centralized error handling, input validation.

## Tech Stack

Node.js, Express, MongoDB (Mongoose), JWT, bcrypt, Google Gen AI SDK (`@google/genai`, Gemini), Nodemailer.

## Project Structure

```
neristay-backend/
├── server.js                 # Entry point
├── src/
│   ├── app.js                 # Express app & middleware wiring
│   ├── config/
│   │   ├── db.js               # MongoDB connection
│   │   └── env.js               # Environment variable loading/validation
│   ├── models/                 # Mongoose schemas (User, Property, Booking, BlogPost, ChatConversation)
│   ├── middleware/              # auth, error handling, validation, rate limiting
│   ├── controllers/             # Route handler logic
│   ├── routes/                  # Express routers
│   ├── services/                # geminiService.js, emailService.js
│   └── utils/                   # tokens, apiResponse, bootstrapAdmin, seed script
└── .env.example
```

## 1. Setup

### Prerequisites
- Node.js 18+
- A MongoDB database (local install or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster)
- A [Google Gemini API key](https://aistudio.google.com/app/apikey) (free tier available)

### Install

```bash
cd neristay-backend
npm install
```

### Configure environment variables

```bash
cp .env.example .env
```

Then edit `.env` — see the full variable reference below.

### (Optional) Seed sample data

Populates 5 sample apartments and 3 blog posts matching the current placeholder content on the site, so you have real API data to integrate against immediately:

```bash
npm run seed
```

To wipe seeded properties/blog posts:

```bash
npm run seed:destroy
```

### Run

```bash
npm run dev     # with nodemon, auto-restarts on changes
# or
npm start       # production
```

The API will be available at `http://localhost:5000` (or whatever `PORT` you set).

On first boot, the server automatically creates an admin account from `ADMIN_EMAIL` / `ADMIN_PASSWORD` if no admin exists yet — no manual seeding required to get admin access.

### Health check

```
GET /api/health
```

## 2. Environment Variables Reference

| Variable | Required | Description |
|---|---|---|
| `NODE_ENV` | No | `development` or `production` |
| `PORT` | No | Port the API listens on (default `5000`) |
| `CLIENT_ORIGIN` | Yes (prod) | Comma-separated list of allowed frontend origins for CORS, e.g. `https://www.neristay.com,http://localhost:3000` |
| `MONGO_URI` | **Yes** | MongoDB connection string |
| `JWT_ACCESS_SECRET` | **Yes** | Long random secret for signing access tokens |
| `JWT_REFRESH_SECRET` | **Yes** | Long random secret for signing refresh tokens (must differ from the access secret) |
| `JWT_ACCESS_EXPIRES_IN` | No | Access token lifetime (default `15m`) |
| `JWT_REFRESH_EXPIRES_IN` | No | Refresh token lifetime (default `30d`) |
| `ADMIN_NAME` | No | Display name for the auto-created admin |
| `ADMIN_EMAIL` | Recommended | Email for the auto-created first admin account |
| `ADMIN_PASSWORD` | Recommended | Password for the auto-created first admin account (change after first login) |
| `GEMINI_API_KEY` | Recommended | Google Gemini API key — without it, `/api/chat` returns a polite fallback message instead of an AI reply |
| `GEMINI_MODEL` | No | Gemini model name (default `gemini-2.5-flash`) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | No | SMTP credentials for booking email notifications (optional feature) |
| `NOTIFY_EMAIL_FROM`, `NOTIFY_EMAIL_TO` | No | From/to addresses for booking notification emails |
| `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX` | No | General API rate limit window/threshold |

Generate strong secrets with:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

## 3. API Reference

All responses follow the shape `{ success: boolean, data: ... }` (or `{ success: false, message, errors? }` on error). Paginated list endpoints also return a `meta` object (`page`, `limit`, `total`, `totalPages`).

Send the access token as `Authorization: Bearer <token>` for protected routes. The refresh token is stored automatically in an httpOnly cookie on login/register — call `POST /api/auth/refresh` (with credentials) to get a new access token when it expires.

### Auth — `/api/auth`
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/register` | Public | Create a guest account: `{ name, email, password, phone? }` |
| POST | `/login` | Public | `{ email, password }` |
| POST | `/refresh` | Public (cookie) | Rotate access token using refresh cookie |
| POST | `/logout` | Public | Clears refresh cookie |
| GET | `/me` | Private | Current user's profile |
| PATCH | `/me` | Private | Update `{ name?, phone? }` |
| PATCH | `/password` | Private | `{ currentPassword, newPassword }` |

### Properties — `/api/properties`
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/` | Public | List/search: query params `area, minPrice, maxPrice, bedrooms, guests, featured, search, page, limit, sort` |
| GET | `/:idOrSlug` | Public | Get one property by ID or slug |
| POST | `/` | Admin | Create property |
| PATCH | `/:id` | Admin | Update property |
| DELETE | `/:id` | Admin | Delete property |

Property fields: `name, area, address, type, bedrooms, bathrooms, maxGuests, description, pricePerNight, pricePerWeek, pricePerMonth, currency, amenities[], images[], coverImage, isFeatured, isAvailable, isVerified, status (draft|published|archived)`.

### Bookings — `/api/bookings`
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/` | Public | Create booking/enquiry: `{ property?, name, phone, email?, checkin?, checkout?, guests?, message? }` — mirrors the existing "Check Availability" form fields |
| GET | `/me` | Private | Bookings made by the logged-in user |
| GET | `/` | Admin | List all bookings (`?status=pending`) |
| GET | `/:id` | Admin | Get one booking |
| PATCH | `/:id` | Admin | Update `{ status?, adminNotes?, checkIn?, checkOut?, guests? }` |
| DELETE | `/:id` | Admin | Delete booking |

### Blog — `/api/blog`
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/` | Public | List published posts (`?category=&search=&page=&limit=`) |
| GET | `/:idOrSlug` | Public | Get full post by ID or slug |
| POST | `/` | Admin | Create post: `{ title, excerpt, content, category?, coverImage?, tags?, isPublished? }` |
| PATCH | `/:id` | Admin | Update post |
| DELETE | `/:id` | Admin | Delete post |

### Admin — `/api/admin` (all admin-only)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/dashboard` | Counts for properties/bookings/blog/users + 5 most recent bookings |
| GET | `/users` | List users (`?role=&page=&limit=`) |
| PATCH | `/users/:id` | Update `{ role?, isActive? }` |
| DELETE | `/users/:id` | Delete a user |
| GET | `/chat-conversations` | Review logged chatbot conversations (leads) |

### AI Chatbot — `/api/chat`
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/` | Public | `{ message, history?: [{role:'user'|'model', text}], sessionId? }` → returns `{ sessionId, reply, aiPowered, suggestedProperties }` |

The chatbot is grounded on your live, published, available `Property` documents — it's instructed to never invent prices or availability, and to hand off to the human team (phone/WhatsApp/email) for anything it can't answer or for actual booking confirmation. This replaces the rule-based mock logic in the current `js/chatbot.js`; when you wire up the frontend, point the chat widget's submit handler at `POST /api/chat` instead of the local `NERI_RESPOND()` function.

## 4. Frontend Integration Notes

When you upload the frontend for integration, the natural connection points are:

- `js/script.js`'s `bookingForm` submit handler → replace the `formsubmit.co` fetch call with `POST /api/bookings`.
- `js/chatbot.js`'s `NERI_RESPOND()` → replace with a `fetch('/api/chat', { method: 'POST', body: JSON.stringify({ message, history, sessionId }) })` call, keeping the existing typing-indicator/UI code.
- The static "Featured Apartment" and blog teaser sections on `index.html` can be swapped for data pulled from `GET /api/properties?featured=true` and `GET /api/blog?limit=3`.
- An admin dashboard (not included here) would authenticate via `/api/auth/login` as the bootstrapped admin account and use the `/api/admin`, `/api/properties`, `/api/blog`, and `/api/bookings` endpoints for management.

## 5. Security Notes

- Change `ADMIN_PASSWORD` immediately after first login via `PATCH /api/auth/password`.
- Always set strong, unique values for `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` in production.
- Set `CLIENT_ORIGIN` to your real deployed frontend domain(s) in production — the wildcard/no-origin allowance is only for local tooling.
- Run behind HTTPS in production so the refresh-token cookie's `secure` flag applies correctly.
