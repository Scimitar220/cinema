# Local Cinema Seat Reservation and Movie Management System — Backend API

ITEC 116 Final Project — Systems Integration Backend Prototype
**Harry L. De Guzman — BSIT 4E**

A REST API built with **NestJS + TypeORM + MySQL (XAMPP)**, secured with **JWT** and role-based access control. It implements the database design from Laboratory 04, the endpoints from Laboratory 05, and the authentication/security design from Laboratory 06.

---

## Tech Stack

| Component | Technology |
|---|---|
| Backend Framework | NestJS 11 |
| ORM | TypeORM |
| Database | MySQL / MariaDB (XAMPP) |
| Authentication | JWT (passport-jwt) + bcrypt password hashing |
| Validation | class-validator / class-transformer |
| Rate Limiting | @nestjs/throttler |
| API Testing | Postman (collection included) |

---

## How to Run (XAMPP)

1. Open **XAMPP Control Panel** and click **Start** on **MySQL**. (Apache is not needed.)
2. Open a terminal in this project folder and install packages:
   ```bash
   npm install
   ```
3. Check the `.env` file. The defaults already match a fresh XAMPP install (user `root`, no password):
   ```env
   DB_HOST=localhost
   DB_PORT=3306
   DB_USERNAME=root
   DB_PASSWORD=
   DB_NAME=cinema_reservation_db
   ```
   If your XAMPP root account has a password, put it in `DB_PASSWORD`.
4. Seed the database (this **creates the database automatically**, builds all tables, and inserts sample data):
   ```bash
   npm run seed
   ```
5. Start the server:
   ```bash
   npm run start:dev
   ```
6. The API is now running at **http://localhost:3000/api/v1**

You can view the tables in phpMyAdmin at http://localhost/phpmyadmin → `cinema_reservation_db`.

> Running `npm run seed` again resets the database back to the sample data.

---

## Seeded Accounts

| Role | Email | Password |
|---|---|---|
| Admin | admin@cinema.com | Admin12345 |
| Staff | staff@cinema.com | Staff12345 |
| Customer | harry.deguzman@cvsu.edu.ph | harrypogi123 |
| Customer | juan.delacruz@gmail.com | Customer123 |

Sample data: 6 movies, 3 cinema rooms, 120 seats (back row of each room is Premium), 9 showtimes (scheduled for the next 3 days relative to when you seed), 4 reservations and 3 payments.

---

## Testing with Postman

1. Open Postman → **Import** → select `postman/cinema-reservation-api.postman_collection.json`.
2. Run the folder **0. Auth** first. The login requests automatically save the tokens (`adminToken`, `staffToken`, `customerToken`) into collection variables.
3. Run the other folders in order. Every request already has the correct token and a test that checks the expected status code.
4. You can also run the whole collection at once with the **Collection Runner** (run `npm run seed` first so the data is fresh).

To call a protected route manually, add the header:
```
Authorization: Bearer <accessToken from /auth/login>
```

---

## Database Design (from Lab 04)

| Table | Primary Key | Foreign Keys |
|---|---|---|
| users | user_id | — |
| movies | movie_id | — |
| cinema_rooms | room_id | — |
| seats | seat_id | room_id → cinema_rooms |
| showtimes | showtime_id | movie_id → movies, room_id → cinema_rooms |
| reservations | reservation_id | user_id → users, showtime_id → showtimes |
| reservation_seats | reservation_seat_id | reservation_id → reservations, showtime_id → showtimes, seat_id → seats |
| payments | payment_id | reservation_id → reservations (unique) |

**Relationships**
- User 1 : M Reservation
- Movie 1 : M Showtime
- CinemaRoom 1 : M Seat
- CinemaRoom 1 : M Showtime
- Showtime 1 : M Reservation
- Reservation 1 : M ReservationSeat
- Seat 1 : M ReservationSeat
- Reservation 1 : 1 Payment

---

<<<<<<< HEAD
## API Endpoints (36 total)
=======
## API Endpoints (35 total)
>>>>>>> 4f4ba4d (Minor Changes)

Base URL: `http://localhost:3000/api/v1`

### Authentication
| # | Method | Endpoint | Description | Access |
|---|---|---|---|---|
| 1 | POST | /auth/login | Login and receive a JWT | Public |

### Users
| # | Method | Endpoint | Description | Access |
|---|---|---|---|---|
| 2 | POST | /users | Register a new customer account | Public |
| 3 | GET | /users/me | Get the logged-in user's profile | Authenticated |
| 4 | PATCH | /users/me | Update own profile / password | Authenticated |
| 5 | GET | /users | List all users (paginated) | Admin |
<<<<<<< HEAD
| 36 | POST | /users/staff | Create a staff account | Admin |
=======
>>>>>>> 4f4ba4d (Minor Changes)

### Movies
| # | Method | Endpoint | Description | Access |
|---|---|---|---|---|
| 6 | GET | /movies | List movies (`?page&limit&search&genre&movieStatus`) | Public |
| 7 | GET | /movies/:id | Get one movie | Public |
| 8 | POST | /movies | Add a new movie | Admin |
| 9 | PATCH | /movies/:id | Update a movie | Admin |
| 10 | DELETE | /movies/:id | Delete a movie (409 if it has showtimes) | Admin |

### Cinema Rooms
| # | Method | Endpoint | Description | Access |
|---|---|---|---|---|
| 11 | GET | /cinema-rooms | List cinema rooms | Authenticated |
| 12 | GET | /cinema-rooms/:id | Get one cinema room | Authenticated |
| 13 | GET | /cinema-rooms/:id/seats | List seats in a room | Public |
| 14 | POST | /cinema-rooms | Create a cinema room | Admin |
| 15 | PATCH | /cinema-rooms/:id | Update a cinema room | Admin |
| 16 | DELETE | /cinema-rooms/:id | Delete a cinema room (409 if it has showtimes) | Admin |

### Seats
| # | Method | Endpoint | Description | Access |
|---|---|---|---|---|
| 17 | GET | /seats/:id | Get one seat | Public |
| 18 | POST | /seats | Add a seat to a room (checks room capacity) | Admin |
| 19 | PATCH | /seats/:id | Update seat number / type | Admin |
| 20 | DELETE | /seats/:id | Delete a seat (409 if it has reservations) | Admin |

### Showtimes
| # | Method | Endpoint | Description | Access |
|---|---|---|---|---|
| 21 | GET | /showtimes | List showtimes (`?page&limit&movieId&roomId&date&showtimeStatus`) | Public |
| 22 | GET | /showtimes/:id | Get one showtime | Public |
| 23 | GET | /showtimes/:id/seats | Seat availability for a showtime | Public |
| 24 | POST | /showtimes | Create a showtime (409 if the room is already booked) | Admin |
| 25 | PATCH | /showtimes/:id | Update a showtime | Admin |
| 26 | DELETE | /showtimes/:id | Delete a showtime (409 if it has reservations) | Admin |

### Reservations
| # | Method | Endpoint | Description | Access |
|---|---|---|---|---|
| 27 | POST | /reservations | Reserve seats for a showtime | Customer |
| 28 | GET | /reservations | Own reservations (staff/admin see all) | Authenticated |
| 29 | GET | /reservations/:id | Get one reservation (owner only) | Authenticated |
| 30 | GET | /reservations/:id/reservation-seats | Seats in a reservation | Authenticated |
| 31 | PATCH | /reservations/:id | Cancel a reservation `{ "reservationStatus": "Cancelled" }` | Customer (owner), Admin |

### Payments
| # | Method | Endpoint | Description | Access |
|---|---|---|---|---|
| 32 | POST | /payments | Initiate a payment for a reservation | Customer (owner) |
| 33 | GET | /payments | Own payments (staff/admin see all) | Authenticated |
| 34 | GET | /payments/:id | Get payment status | Authenticated (owner) |
| 35 | PATCH | /payments/:id/verify | Mark payment Paid/Failed (confirms reservation) | Staff, Admin |

---

## Status Codes Used

| Code | Meaning in this API |
|---|---|
| 200 OK | Successful GET / PATCH / login |
| 201 Created | Resource created (register, movie, showtime, reservation, payment…) |
| 204 No Content | Successful DELETE |
| 400 Bad Request | Validation failed (missing fields, wrong types, unknown fields, bad dates) |
| 401 Unauthorized | Missing, invalid or expired token / wrong login credentials |
| 403 Forbidden | Logged in but role or ownership not allowed |
| 404 Not Found | Resource does not exist |
| 409 Conflict | Duplicate email, seat already reserved, overlapping showtime, delete blocked by related records |
| 429 Too Many Requests | Login rate limit exceeded (5 attempts per minute) |

---

## Security Features (from Lab 06)

| Security Measure | How it is implemented |
|---|---|
| Password Hashing | bcrypt (10 salt rounds). Passwords are never returned in responses. |
| JWT Authentication | Token contains `sub`, `email`, `role`, `iss` (cinema-api), `aud` (cinema-client), `iat`, `exp` (1 hour). |
| Protected Routes | A global JWT guard protects every route; only routes marked public skip it. |
| Role-Based Access Control | Global roles guard enforces Customer / Staff / Admin permissions per the Lab 06 access matrix. |
| Ownership Checks | Customers can only view, cancel or pay for their own reservations and payments. |
| Input Validation | Global ValidationPipe with whitelist + forbidNonWhitelisted; DTOs for every request body and query. |
| SQL Injection Protection | All database access goes through TypeORM parameterized queries. |
| Rate Limiting | 100 requests/min globally, 5 login attempts/min. |
| Password Policy | Minimum 8 characters, must contain a letter and a number, common passwords rejected. |
| Payment Verification | Customers can only create Pending payments; only Staff/Admin can mark a payment as Paid. |
| Double-Booking Prevention | Reservations run inside a database transaction that locks the showtime row (`SELECT … FOR UPDATE`) before checking seat availability. |

---

## Business Rules

- Premium seats cost the showtime ticket price **+ ₱100**.
- A reservation starts as **Pending**, becomes **Confirmed** when staff verifies the payment, or **Cancelled** when the customer cancels.
- Cancelled reservations free their seats for other customers.
- Paid reservations cannot be cancelled online (refund at the counter).
- Showtimes cannot overlap in the same room; if `endDateTime` is omitted it is computed from the movie's duration.

---

## Project Structure

```
src/
├── auth/            login, JWT strategy, guards, decorators
├── users/           register, profile
├── movies/          movie CRUD
├── cinema-rooms/    room CRUD + seats per room
├── seats/           seat CRUD
├── showtimes/       showtime CRUD + seat availability
├── reservations/    seat reservation + cancellation
├── payments/        payment + verification
├── entities/        8 TypeORM entities
├── common/          enums, pagination DTO
├── database/        data source, auto-create DB, seed script
├── app.module.ts
└── main.ts
postman/
└── cinema-reservation-api.postman_collection.json
```

---

## Uploading to GitHub

```bash
git init
git add .
git commit -m "ITEC 116 Final Project - Cinema Reservation API"
git branch -M main
<<<<<<< HEAD
git remote add origin https://github.com/<your-username>/cinema-reservation-api.git
=======
git remote add origin https://github.com/Scimitar220/cinema.git
>>>>>>> 4f4ba4d (Minor Changes)
git push -u origin main
```

`.env` is in `.gitignore`, so your secrets are not uploaded. `.env.example` is included so others can copy it.
