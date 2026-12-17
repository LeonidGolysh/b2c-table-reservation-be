# B2C Reservation API

Backend for a restaurant table booking platform. Guests find restaurants and reserve tables; restaurant owners onboard their venues, manage tables and staff, and pay for a subscription through Stripe.

Built with NestJS, PostgreSQL, Redis/BullMQ and Stripe.

## Features

- **Password reset** – customers can request a one-time reset link by email (valid for 30 minutes) and set a new password with it.
- **Two account types** – guests (`users`) and business accounts (`workers`) live in separate tables with separate auth endpoints. The JWT carries the account kind, so every access check looks at both kind and id.
- **Worker roles** – `ADMIN` (platform admin, created by a seed script), `OWNER`, `MANAGER`, `STAFF`.
- **Restaurants** – onboarding flow (`IN_PROGRESS -> PAYMENT_PENDING -> COMPLETED`), addresses, tables, employees and guest reviews.
- **Reservations** – automatic table assignment, statuses `PENDING`, `CONFIRMED`, `CHECKED_IN`, `CANCELED`, `COMPLETED`, `NO_SHOW`. Guests can book with or without an account; a booking made while logged in is linked to the customer account and listed under `GET /reservations/my`.
- **QR check-in** – the confirmation email contains a QR code with a one-time check-in link; restaurant staff check the guest in with that token.
- **Subscriptions & billing** – `TEST` and `MONTHLY` plans, manual or auto renewal, Stripe Checkout and webhooks, payment history.
- **Background jobs** – BullMQ queues on Redis for subscription expiry, renewal, payment reminders and outgoing mail.
- **Email** – Nodemailer over Gmail SMTP; every sent email is logged in the database.
- **Ops** – Swagger docs, health check (Postgres + Redis), structured logging with pino, global validation and exception filter.

## Tech stack

| Area       | Tools                                       |
| ---------- | ------------------------------------------- |
| Framework  | NestJS 11, TypeScript                       |
| Database   | PostgreSQL 16, TypeORM (migrations)         |
| Queues     | Redis 7, BullMQ                             |
| Payments   | Stripe                                      |
| Auth       | Passport JWT, bcrypt                        |
| Email      | Nodemailer                                  |
| Docs       | Swagger (`@nestjs/swagger`)                 |
| Logging    | nestjs-pino                                 |
| Testing    | Jest, Supertest                             |

## Getting started

### Prerequisites

- Node.js 22+
- Docker and Docker Compose
- A Stripe account (test mode) and the [Stripe CLI](https://docs.stripe.com/stripe-cli) v1.56+ for webhooks
- A Gmail account with an [app password](https://support.google.com/accounts/answer/185833) for sending email

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Create your env file and fill it in (see "Environment variables")
cp .env.example .env

# 3. Start PostgreSQL and Redis
docker compose up -d

# 4. Apply database migrations
npm run migration:run

# 5. Create the platform admin (uses ADMIN_EMAIL / ADMIN_PASSWORD from .env)
npm run seed:admin

# 6. Start the API in watch mode
npm run start:dev
```

The API runs on `http://localhost:3000` (override with `PORT`).

> **Note:** `docker-compose.yml` only starts Postgres and Redis — the app itself runs on your machine. Set `DATABASE_HOST=localhost` and `REDIS_HOST=localhost` in `.env` (the example file uses Docker service names).

## Environment variables

| Variable                | Required | Description                                                    |
| ----------------------- | :------: | -------------------------------------------------------------- |
| `PORT`                  |          | HTTP port, default `3000`                                      |
| `DATABASE_HOST`         |    +     | Postgres host (`localhost` when running the app locally)       |
| `DATABASE_PORT`         |    +     | Postgres port, default `5432`                                  |
| `DATABASE_USER`         |    +     | Postgres user                                                  |
| `DATABASE_PASSWORD`     |    +     | Postgres password                                              |
| `DATABASE_NAME`         |    +     | Postgres database name                                         |
| `JWT_SECRET`            |    +     | Secret used to sign access tokens                              |
| `JWT_EXPIRES_IN`        |          | Token lifetime, default `1d`                                   |
| `ADMIN_EMAIL`           |  seed    | Admin email for `npm run seed:admin`                           |
| `ADMIN_PASSWORD`        |  seed    | Admin password for `npm run seed:admin`                        |
| `STRIPE_PUBLIC_KEY`     |    +     | Stripe publishable key                                         |
| `STRIPE_SECRET_KEY`     |    +     | Stripe secret key                                              |
| `STRIPE_PRICE_TEST`     |    +     | Stripe price id for the `TEST` plan                            |
| `STRIPE_PRICE_MONTH`    |    +     | Stripe price id for the `MONTHLY` plan                         |
| `STRIPE_WEBHOOK_SECRET` |    +     | Signing secret for `/stripe/webhook`                           |
| `REDIS_HOST`            |    +     | Redis host                                                     |
| `REDIS_PORT`            |    +     | Redis port, usually `6379`                                     |
| `EMAIL_USER`            |    +     | Gmail address used as the sender                               |
| `EMAIL_PASS`            |    +     | Gmail app password                                             |
| `FRONTEND_URL`          |    +     | Frontend base URL, used for links in emails                    |
| `LOG_LEVEL`             |          | `debug` \| `info` \| `warn` \| `error`, default `info`         |

## Stripe webhooks (local development)

Forward Stripe events to the local API with the Stripe CLI (v1.56+, check with `stripe version`):

```bash
stripe login
stripe listen \
  --events checkout.session.completed,checkout.session.expired,invoice.payment_succeeded,invoice.payment_failed \
  --forward-to localhost:3000/stripe/webhook
```

`--events` forwards only the events the API handles, instead of every event on the account.

Copy the `whsec_...` secret it prints into `STRIPE_WEBHOOK_SECRET` and restart the app.

Handled events: `checkout.session.completed`, `checkout.session.expired`, `invoice.payment_succeeded`, `invoice.payment_failed`.

## API documentation

Interactive Swagger UI: **http://localhost:3000/api**

Use the **Authorize** button with a token from one of the login endpoints.

| Resource                                   | Description                                         |
| ------------------------------------------ | --------------------------------------------------- |
| `/auth`                                    | Guest register / login / me / password reset        |
| `/auth/business`                           | Business (worker) register / login / me             |
| `/users`                                   | Guest user management                               |
| `/restaurants`                             | Restaurants and addresses                           |
| `/restaurants/:restaurantId/tables`        | Restaurant tables                                   |
| `/restaurants/:restaurantId/reservations`  | Table reservations, status changes and QR check-in  |
| `/reservations/my`                         | Reservations of the logged-in customer              |
| `/restaurants/:restaurantId/employees`     | Managers and staff                                  |
| `/restaurants/:restaurantId/reviews`       | Guest reviews                                       |
| `/subscriptions`                           | Create, activate and expire subscriptions           |
| `/billing`                                 | Current plan, payment history, Stripe checkout      |
| `/stripe`                                  | Stripe webhook endpoint                             |
| `/emails`                                  | Email log and manual sends                          |
| `/health`                                  | Health check (Postgres + Redis)                     |

### Endpoints

Access legend: **Public** – no token; **Customer** – guest account (`users`); **Worker** – any business account; role names (`OWNER`, `MANAGER`, `STAFF`, `ADMIN`) – business accounts with that role. Paginated lists accept `?page=` and `?limit=` (max 100).

<details>
<summary><b>Auth</b> – <code>/auth</code></summary>

| Method | Path                      | Access   | Description                                           |
| ------ | ------------------------- | -------- | ----------------------------------------------------- |
| `POST` | `/auth/register`          | Public   | Register a customer account                           |
| `POST` | `/auth/login`             | Public   | Log in as a customer                                  |
| `GET`  | `/auth/me`                | Customer | Current customer profile                              |
| `POST` | `/auth/business/register` | Public   | Register a restaurant owner                           |
| `POST` | `/auth/business/login`    | Public   | Log in as a business account (owner, employee, admin) |
| `GET`  | `/auth/business/me`       | Worker   | Current business account profile                      |
| `POST` | `/auth/forgot-password`   | Public   | Email a password reset link to a customer             |
| `POST` | `/auth/reset-password`    | Public   | Set a new password with a reset token                 |

**Password reset flow:** `forgot-password` takes `{ "email": "..." }` and always succeeds, so it does not reveal which emails are registered. If a customer account exists, the API generates a random token, stores only its SHA-256 hash (valid for 30 minutes, any earlier unused tokens are invalidated) and emails a link to `${FRONTEND_URL}/reset-password?token=<token>`. The frontend sends `{ "token": "<token>", "newPassword": "..." }` to `reset-password`; the token works once, and an invalid, expired or used token returns `400`. Business accounts (`workers`) are not covered.

</details>

<details>
<summary><b>Users</b> – <code>/users</code></summary>

| Method   | Path         | Access                 | Description               |
| -------- | ------------ | ---------------------- | ------------------------- |
| `POST`   | `/users`     | `ADMIN`                | Create a customer account |
| `GET`    | `/users`     | `ADMIN`                | List customer accounts    |
| `GET`    | `/users/:id` | `ADMIN`                | Get a customer account    |
| `PUT`    | `/users/:id` | Any token, own account | Update a customer account |
| `DELETE` | `/users/:id` | `ADMIN`                | Delete a customer account |

</details>

<details>
<summary><b>Restaurants</b> – <code>/restaurants</code></summary>

| Method   | Path                  | Access           | Description                    |
| -------- | --------------------- | ---------------- | ------------------------------ |
| `POST`   | `/restaurants`        | `OWNER`          | Create a restaurant            |
| `GET`    | `/restaurants/search` | Public           | Search restaurants (paginated) |
| `GET`    | `/restaurants`        | Public           | List restaurants (paginated)   |
| `GET`    | `/restaurants/:id`    | Public           | Get a restaurant               |
| `PUT`    | `/restaurants/:id`    | `OWNER`, `ADMIN` | Update a restaurant            |
| `DELETE` | `/restaurants/:id`    | `OWNER`, `ADMIN` | Delete a restaurant            |

</details>

<details>
<summary><b>Tables</b> – <code>/restaurants/:restaurantId/tables</code></summary>

| Method   | Path                                         | Access                      | Description             |
| -------- | -------------------------------------------- | --------------------------- | ----------------------- |
| `GET`    | `/restaurants/:restaurantId/tables`          | `OWNER`, `MANAGER`, `STAFF` | List tables (paginated) |
| `GET`    | `/restaurants/:restaurantId/tables/:tableId` | `OWNER`, `MANAGER`, `STAFF` | Get a table             |
| `POST`   | `/restaurants/:restaurantId/tables`          | `OWNER`, `MANAGER`          | Create a table          |
| `PUT`    | `/restaurants/:restaurantId/tables/:tableId` | `OWNER`, `MANAGER`          | Update a table          |
| `DELETE` | `/restaurants/:restaurantId/tables/:tableId` | `OWNER`, `MANAGER`          | Delete a table          |

</details>

<details>
<summary><b>Reservations</b> – <code>/restaurants/:restaurantId/reservations</code>, <code>/reservations/my</code></summary>

| Method  | Path                                                            | Access                      | Description                                                             |
| ------- | --------------------------------------------------------------- | --------------------------- | ----------------------------------------------------------------------- |
| `POST`  | `/restaurants/:restaurantId/reservations`                       | Public, token optional      | Create a reservation; with a customer token it is linked to the account |
| `GET`   | `/restaurants/:restaurantId/reservations`                       | `OWNER`, `MANAGER`, `STAFF` | List the restaurant's reservations (paginated)                          |
| `GET`   | `/restaurants/:restaurantId/reservations/:reservationId`        | `OWNER`, `MANAGER`, `STAFF` | Get a reservation                                                       |
| `PATCH` | `/restaurants/:restaurantId/reservations/:reservationId`        | `OWNER`, `MANAGER`, `STAFF` | Update details; tables are reassigned if time or guests change          |
| `PATCH` | `/restaurants/:restaurantId/reservations/:reservationId/status` | `OWNER`, `MANAGER`, `STAFF` | Change the status                                                       |
| `POST`  | `/restaurants/:restaurantId/reservations/check-in`              | `OWNER`, `MANAGER`, `STAFF` | Check in a `CONFIRMED` reservation by its QR token                      |
| `GET`   | `/reservations/my`                                              | Customer                    | The customer's own reservations, newest first (paginated)               |

**Check-in flow:** on creation the API generates a random token, stores only its SHA-256 hash and emails the guest a QR code pointing to `${FRONTEND_URL}/staff/check-in?token=<token>`. The staff frontend sends that token as `{ "token": "<64-char token>" }` to the check-in endpoint, which moves the reservation from `CONFIRMED` to `CHECKED_IN`.

</details>

<details>
<summary><b>Employees</b> – <code>/restaurants/:restaurantId/employees</code></summary>

| Method   | Path                                               | Access  | Description                       |
| -------- | -------------------------------------------------- | ------- | --------------------------------- |
| `POST`   | `/restaurants/:restaurantId/employees`             | `OWNER` | Create a manager or staff account |
| `GET`    | `/restaurants/:restaurantId/employees`             | `OWNER` | List employees (paginated)        |
| `DELETE` | `/restaurants/:restaurantId/employees/:employeeId` | `OWNER` | Remove an employee                |

</details>

<details>
<summary><b>Reviews</b> – <code>/restaurants/:restaurantId/reviews</code></summary>

| Method   | Path                                     | Access   | Description                 |
| -------- | ---------------------------------------- | -------- | --------------------------- |
| `POST`   | `/restaurants/:restaurantId/reviews`     | Customer | Add a rating with a comment |
| `GET`    | `/restaurants/:restaurantId/reviews`     | Public   | List a restaurant's reviews |
| `DELETE` | `/restaurants/:restaurantId/reviews/:id` | `ADMIN`  | Delete a review             |

</details>

<details>
<summary><b>Subscriptions & billing</b> – <code>/subscriptions</code>, <code>/billing</code></summary>

| Method | Path                                          | Access  | Description                                |
| ------ | --------------------------------------------- | ------- | ------------------------------------------ |
| `POST` | `/subscriptions/:restaurantId`                | `ADMIN` | Create a subscription for a restaurant     |
| `PUT`  | `/subscriptions/:id/activate`                 | `ADMIN` | Activate a subscription                    |
| `PUT`  | `/subscriptions/:id/expire`                   | `ADMIN` | Expire a subscription                      |
| `GET`  | `/billing/restaurants`                        | `OWNER` | Billing overview for all owned restaurants |
| `GET`  | `/billing/restaurants/:restaurantId/current`  | `OWNER` | Current plan of a restaurant               |
| `GET`  | `/billing/restaurants/:restaurantId/payments` | `OWNER` | Payment history (paginated)                |
| `POST` | `/billing/restaurants/:restaurantId/checkout` | `OWNER` | Start a Stripe Checkout session            |

</details>

<details>
<summary><b>Stripe, emails, health</b></summary>

| Method | Path                                    | Access           | Description                            |
| ------ | --------------------------------------- | ---------------- | -------------------------------------- |
| `POST` | `/stripe/webhook`                       | Stripe signature | Stripe webhook receiver                |
| `GET`  | `/stripe/test`                          | Public           | Check the Stripe connection            |
| `GET`  | `/emails`                               | Public           | Sent email log (paginated)             |
| `GET`  | `/emails/:id`                           | Public           | Get a logged email                     |
| `POST` | `/emails/subscription-payment`          | Public           | Send a test subscription payment email |
| `POST` | `/emails/subscription-payment-reminder` | Public           | Send a test payment reminder email     |
| `POST` | `/emails/table-reservation`             | Public           | Send a test reservation email          |
| `GET`  | `/health`                               | Public           | Postgres and Redis health check        |

</details>

## Project structure

```
src/
├── auth/            # JWT auth, guards (roles, account kind), decorators
├── billings/        # Billing overview and Stripe checkout for restaurants
├── common/          # Shared DTOs, pagination, exception filter
├── database/        # TypeORM data source, migrations, seeds
├── health/          # Health checks
├── mail/            # Email templates, sending, mail queue processor
├── payments/        # Payment records
├── redis/           # Redis connection
├── restaurants/     # Restaurants + nested modules:
│   ├── employees/
│   ├── reservations/
│   └── tables/
├── reviews/         # Restaurant reviews
├── stripe/          # Stripe client and webhook handling
├── subscriptions/   # Plans, lifecycle, scheduled jobs (BullMQ)
├── users/           # Guest accounts
├── workers/         # Business accounts and roles
├── app.module.ts
└── main.ts
test/                # End-to-end tests
```

## Database and migrations

The schema is managed only through migrations (`synchronize` is disabled). Migrations live in `src/database/migrations/`.

```bash
# Generate a migration from entity changes
npm run migration:generate -- src/database/migrations/<MigrationName>

# Apply pending migrations
npm run migration:run

# Revert the last migration
npm run migration:revert
```

## Testing

```bash
npm test          # unit tests
npm run test:cov  # unit tests with coverage report
npm run test:e2e  # end-to-end tests
```

Unit tests currently cover the `auth` and `users` modules.

## Scripts

| Script                       | Description                              |
| ---------------------------- | ---------------------------------------- |
| `npm run start`              | Start the app                            |
| `npm run start:dev`          | Start in watch mode                      |
| `npm run start:debug`        | Start in debug + watch mode              |
| `npm run start:prod`         | Run the compiled build (`dist/main`)     |
| `npm run build`              | Compile to `dist/`                       |
| `npm run lint`               | Lint and auto-fix                        |
| `npm run format`             | Format with Prettier                     |
| `npm run migration:generate` | Generate a migration                     |
| `npm run migration:run`      | Apply migrations                         |
| `npm run migration:revert`   | Revert the last migration                |
| `npm run seed:admin`         | Create the platform admin                |
| `npm test`                   | Run unit tests                           |
| `npm run test:watch`         | Run unit tests in watch mode             |
| `npm run test:cov`           | Run unit tests with coverage             |
| `npm run test:e2e`           | Run end-to-end tests                     |
