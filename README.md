# Library & Book Rental Management System

A MERN stack application where readers browse a library catalogue, collect books in a cart and rent
them for a fixed number of days. Built with TypeScript on both sides.

- [Features](#features)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Commands](#commands)
- [Environment variables](#environment-variables)
- [API](#api)
- [Design decisions](#design-decisions)
- [Email in development](#email-in-development)
- [Assumptions and known limitations](#assumptions-and-known-limitations)

## Features

| Requirement               | How it is met                                                                                                                                                                                                                                                 |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Accounts**           | Register and log in with name, email and password. Passwords are hashed with bcrypt. A JWT protects the cart, order and staff routes.                                                                                                                         |
| **2. Catalogue**          | 24 seeded books with title, author, description, category, formats, fee and available copies. Covers are uploaded with Multer and stored in MongoDB with GridFS. Each book has a detail page.                                                                 |
| **3. Search and filters** | Results update while you type a title, author or word from the description. Filter by category, format and availability. Everything can be combined, is paginated with `?page=1&limit=10` and is kept in the page address.                                    |
| **4. Cart**               | Add a book in a chosen format, change quantities and remove items. The cart is saved per user. Guests have a cart too, which is merged into the saved cart at login.                                                                                          |
| **5. Checkout**           | Mock checkout without payment: cart, contact phone and rental terms, then the order. It stores the user, books, formats, quantities, total fee, order date and due date. Copies are handed out in a transaction, and checkout is refused when stock is short. |
| **6. Email**              | Nodemailer sends the rental summary, order ID, rental date and due date. If sending fails, the error is logged and the order stands.                                                                                                                          |

Library staff log in with the seeded admin account and get a **Library desk** as well. There they

- find a rental by customer, book, barcode or order ID, and see which ones are overdue;
- take copies back, all at once or one by one, which makes them available again;
- add books with a cover, change or delete them, and add or remove copies.

A book or copy that a customer still has cannot be deleted.

## Tech stack

| Part    | Technology                                                                            |
| ------- | ------------------------------------------------------------------------------------- |
| Server  | Node.js, Express 5, Mongoose 9, Zod, Multer, GridFS, bcrypt, jsonwebtoken, Nodemailer |
| Client  | React 19, React Router, Vite                                                          |
| Tests   | Vitest, Supertest, mongodb-memory-server                                              |
| Tooling | TypeScript (strict), ESLint, Prettier, npm workspaces, Docker Compose                 |

## Project structure

```
├─ docker-compose.yml     MongoDB as a single-node replica set
├─ server/
│  ├─ src/
│  │  ├─ config/          environment, database and mail setup
│  │  ├─ constants/       categories, formats, status and error codes, field limits
│  │  ├─ routes/          URLs and the middleware of each route
│  │  ├─ controllers/     HTTP in, HTTP out
│  │  ├─ services/        business rules
│  │  ├─ models/          Mongoose schemas: User, Book, BookCopy, Cart, Order
│  │  ├─ middleware/      auth, validation, upload, rate limit, error handler
│  │  ├─ validation/      Zod schemas for bodies, queries and params
│  │  └─ utils/
│  ├─ seed/               demo books, cover images and the seed script
│  ├─ scripts/            local database without Docker
│  └─ tests/
└─ client/src/
   ├─ api/                typed API client
   ├─ components/         parts of pages, with ui/ for shared controls and admin/ for the desk
   ├─ context/            settings, login, cart and message state
   ├─ hooks/              forms, URL filters and data loading
   ├─ pages/              one file per page, with admin/ for the desk
   ├─ styles/             design tokens and styles by area
   └─ utils/              formatting, field rules and the guest cart
```

## Getting started

You need **Node.js 22.22 or newer** and npm. Docker is optional.

### 1. Install and configure

```bash
npm install
cp server/.env.example server/.env
cp client/.env.example client/.env
```

In PowerShell, use `Copy-Item` instead of `cp`. The example values work as they are, except for the
email account (see [Email in development](#email-in-development)). Set your own `JWT_SECRET` and
`ADMIN_PASSWORD` for anything beyond a local trial.

### 2. Database

Checkout uses a transaction, so MongoDB has to run as a **replica set**. Choose one option:

**With Docker**

```bash
docker compose up -d --wait
```

If Docker runs inside WSL, run this command in a WSL terminal in the project folder. The rest works from
Windows, because WSL shares the port.

**Without Docker or a MongoDB installation.** This downloads MongoDB once, keeps its data in
`server/.data` and runs until you stop it, so leave the terminal open:

```bash
npm run db:local
```

**MongoDB Atlas.** Atlas clusters are already replica sets. Set `MONGO_URI` in `server/.env` to your
connection string, including a database name.

**Your own MongoDB.** Start it with `mongod --replSet rs0` and run `rs.initiate()` once in `mongosh`.

### 3. Seed and run

```bash
npm run seed
npm run dev
```

Open <http://localhost:5173>. The API runs on <http://localhost:4000/api>. To open the library desk, log
in with `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `server/.env`.

The seed script creates 24 books with 123 copies and an admin account from the `ADMIN_*` variables.
Running it again changes nothing. To delete all books, carts and orders and start over:

```bash
npm run seed -- --reset
```

## Commands

Run these in the project root.

| Command             | Purpose                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------------- |
| `npm run dev`       | Start the server and the client with reload                                                 |
| `npm run db:local`  | Start MongoDB without Docker                                                                |
| `npm run seed`      | Create the demo data                                                                        |
| `npm test`          | Run the tests of both packages. They start their own database, so nothing has to be running |
| `npm run lint`      | ESLint, with no warnings allowed                                                            |
| `npm run typecheck` | Check the types of both packages                                                            |
| `npm run format`    | Format with Prettier                                                                        |
| `npm run build`     | Build both packages into `dist`                                                             |
| `npm start`         | Run the built server                                                                        |

## Environment variables

The server checks all variables at startup and stops with a list of every missing or invalid one.

### `server/.env`

| Variable                                      | Example                                                          | Meaning                                                                   |
| --------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `NODE_ENV`                                    | `development`                                                    | `development`, `test` or `production`                                     |
| `PORT`                                        | `4000`                                                           | Port of the API                                                           |
| `CLIENT_URL`                                  | `http://localhost:5173`                                          | Address of the React app, used for links in emails                        |
| `CORS_ORIGIN`                                 | `http://localhost:5173`                                          | Origin that may call the API from a browser                               |
| `APP_TIME_ZONE`                               | `Asia/Colombo`                                                   | Time zone of the dates in emails, and of the day a rental becomes overdue |
| `MONGO_URI`                                   | `mongodb://127.0.0.1:27017/library_rental?directConnection=true` | Connection string of a replica set                                        |
| `JWT_SECRET`                                  |                                                                  | Signs the login tokens, at least 32 characters                            |
| `JWT_EXPIRES_IN_HOURS`                        | `24`                                                             | Lifetime of the token and its cookie                                      |
| `BCRYPT_ROUNDS`                               | `12`                                                             | bcrypt work factor, 10 to 15                                              |
| `AUTH_RATE_LIMIT_WINDOW_MINUTES`              | `15`                                                             | Time window of the login and register limit                               |
| `AUTH_RATE_LIMIT_MAX`                         | `20`                                                             | Attempts per address in that window                                       |
| `DEFAULT_PAGE_SIZE`                           | `10`                                                             | Page size when `limit` is not given                                       |
| `MAX_PAGE_SIZE`                               | `50`                                                             | Highest page size. A larger `limit` is lowered to it                      |
| `MAX_COVER_SIZE_KB`                           | `2048`                                                           | Largest cover upload                                                      |
| `CURRENCY`                                    | `LKR`                                                            | Currency code of all fees                                                 |
| `RENTAL_FEE_MIN_CENTS`                        | `25000`                                                          | Lowest fee a book may have (LKR 250.00)                                   |
| `RENTAL_FEE_MAX_CENTS`                        | `40000`                                                          | Highest fee a book may have (LKR 400.00)                                  |
| `RENTAL_DAYS`                                 | `14`                                                             | Days between checkout and the due date                                    |
| `MAX_CART_LINES`                              | `20`                                                             | Different items in one cart                                               |
| `MAX_QUANTITY_PER_LINE`                       | `5`                                                              | Copies of one book and format in one cart                                 |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`       | `smtp.ethereal.email`, `587`, `false`                            | Mail server. Use `true` for port 465                                      |
| `SMTP_USER`, `SMTP_PASS`                      |                                                                  | Mail account                                                              |
| `MAIL_FROM`                                   | `"Library Rentals <no-reply@library.example>"`                   | Sender of the emails                                                      |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` |                                                                  | Admin account, only read by the seed script                               |

### `client/.env`

| Variable            | Example                 | Meaning                              |
| ------------------- | ----------------------- | ------------------------------------ |
| `VITE_API_URL`      | `/api`                  | Base path or URL of the API          |
| `VITE_PROXY_TARGET` | `http://localhost:4000` | Where the dev server forwards `/api` |

## API

All paths start with `/api`. Protected routes need the cookie that register and login set.

| Method and path                    | Access | Purpose                                                    |
| ---------------------------------- | ------ | ---------------------------------------------------------- |
| `POST /auth/register`              | Public | Create an account and log in                               |
| `POST /auth/login`                 | Public | Log in                                                     |
| `POST /auth/logout`                | Public | Clear the cookie                                           |
| `GET /auth/me`                     | User   | The current user                                           |
| `GET /books`                       | Public | Search, filter and page through books                      |
| `GET /books/:id`                   | Public | One book with the stock of each format                     |
| `POST /books`                      | Admin  | Add a book with its cover and copies                       |
| `PATCH /books/:id`                 | Admin  | Change the details, and the cover if one is sent           |
| `DELETE /books/:id`                | Admin  | Delete a book that no customer has                         |
| `GET /books/:id/copies`            | Admin  | Every copy, who has it and when it is due                  |
| `POST /books/:id/copies`           | Admin  | Add copies of one format                                   |
| `DELETE /books/:id/copies/:copyId` | Admin  | Remove a copy that no customer has                         |
| `GET /covers/:id`                  | Public | Cover image from GridFS                                    |
| `GET /cart`                        | User   | The saved cart                                             |
| `POST /cart/items`                 | User   | Add a book                                                 |
| `PATCH /cart/items/:id`            | User   | Change the quantity                                        |
| `DELETE /cart/items/:id`           | User   | Remove an item                                             |
| `POST /cart/merge`                 | User   | Add the guest cart                                         |
| `POST /orders`                     | User   | Check out the cart with a contact phone and accepted terms |
| `GET /orders`                      | User   | Own orders, with `page` and `limit`                        |
| `GET /orders/:id`                  | User   | One of your own orders                                     |
| `GET /rentals`                     | Admin  | All rentals, with `search`, `status`, `page` and `limit`   |
| `GET /rentals/summary`             | Admin  | Open and overdue rentals, copies out                       |
| `GET /rentals/:id`                 | Admin  | One rental with its customer                               |
| `POST /rentals/:id/returns`        | Admin  | Take copies back by barcode                                |
| `GET /config`                      | Public | Categories, formats, currency, rental days and all limits  |

`GET /books` accepts these query parameters, in any combination:

| Parameter       | Values                                           |
| --------------- | ------------------------------------------------ |
| `search`        | Text to find in the title, author or description |
| `category`      | `Fiction`, `Non-Fiction`, `Academic`, `Comics`   |
| `format`        | `Hardcover`, `Paperback`, `E-Book`               |
| `availability`  | `all` (default) or `available`                   |
| `page`, `limit` | Numbers from 1                                   |

`GET /rentals` finds its `search` text in the customer's name or email, the book titles, the barcodes or
the order ID. `status` is `active`, `overdue` or `returned`.

### Response shape

```jsonc
// Success. "meta" is only present on paginated lists.
{ "success": true, "data": [], "meta": { "page": 1, "limit": 10, "total": 24, "totalPages": 3 } }

// Error. "details" is only present when there is more to say.
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "…", "details": [] } }
```

| Status | When                                                                                                           |
| ------ | -------------------------------------------------------------------------------------------------------------- |
| `400`  | Invalid input                                                                                                  |
| `401`  | Not logged in, or wrong login details                                                                          |
| `403`  | Logged in, but not an admin                                                                                    |
| `404`  | Not found, or it belongs to someone else                                                                       |
| `409`  | Out of stock, empty cart, email already registered, deleting something a customer has, or a conflicting change |
| `413`  | Upload too large                                                                                               |
| `429`  | Too many login attempts                                                                                        |

### Examples

These use a Unix shell or Git Bash. `-c` and `-b` save and send the login cookie.

```bash
# Available comics that also come as an e-book
curl "http://localhost:4000/api/books?category=Comics&format=E-Book&availability=available&page=1&limit=10"

# Register
curl -c cookies.txt http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Nimal Perera","email":"nimal@example.com","password":"a-long-password"}'

# Add a book to the cart, with an id from the first call
curl -b cookies.txt http://localhost:4000/api/cart/items \
  -H "Content-Type: application/json" \
  -d '{"bookId":"<book id>","format":"E-Book","quantity":1}'

# Check out
curl -b cookies.txt http://localhost:4000/api/orders \
  -H "Content-Type: application/json" \
  -d '{"contactPhone":"077 123 4567","hasAcceptedTerms":true}'

# Add a book with a cover (log in as the admin first)
curl -b admin-cookies.txt http://localhost:4000/api/books \
  -F "title=Gamperaliya" -F "author=Martin Wickramasinghe" \
  -F "description=A village family faces a changing world." \
  -F "category=Fiction" -F "rentalFeeCents=26000" \
  -F 'copies=[{"format":"Paperback","count":3}]' \
  -F "cover=@cover.jpg"

# Find overdue rentals, then take a copy back
curl -b admin-cookies.txt "http://localhost:4000/api/rentals?status=overdue"
curl -b admin-cookies.txt http://localhost:4000/api/rentals/<order id>/returns \
  -H "Content-Type: application/json" \
  -d '{"barcodes":["EB-9FD52728EA"]}'
```

The checkout response:

```json
{
  "success": true,
  "data": {
    "id": "6b1ec39304117a10277cfc6e",
    "status": "active",
    "contactPhone": "0771234567",
    "items": [
      {
        "bookId": "6b1ec0099388fc2712bdbf2f",
        "title": "Persepolis",
        "author": "Marjane Satrapi",
        "format": "E-Book",
        "quantity": 1,
        "rentalFeeCents": 30000,
        "barcodes": ["EB-9FD52728EA"],
        "barcodesOut": ["EB-9FD52728EA"]
      }
    ],
    "totalFeeCents": 30000,
    "currency": "LKR",
    "orderDate": "2026-12-13T16:05:23.412Z",
    "dueDate": "2026-12-27T16:05:23.412Z"
  }
}
```

## Design decisions

**One record per copy.** Every physical copy, or e-book licence, is a `BookCopy` with its own
barcode, status, borrower and order. The available count is always calculated from these records, so
it cannot drift from reality, and the library knows which copy is out and who has it.

**Checkout is all or nothing.** Emptying the cart, marking copies as rented and saving the order
happen in one MongoDB transaction. If two customers go for the last copy, MongoDB aborts one
transaction and runs it again. The second run finds no free copy and answers `409`. Submitting the
same cart twice creates one order, because the second attempt finds an empty cart. The tests cover
both cases.

**The status of a rental is calculated, not stored.** A rental is `returned` when none of its copies
point to it any more, `overdue` when its due day has passed, and `active` otherwise. No nightly job has
to keep a status field up to date, and it cannot disagree with the copies.

**The JWT is kept in a cookie, not in localStorage.** The cookie is `HttpOnly`, so scripts on the
page cannot read it, and `SameSite=Strict`, so other sites cannot use it. It is also `Secure` in
production. The client and the API therefore have to share a site, such as `library.example` and
`api.library.example`.

**The guest cart lives in the browser.** It needs no account and leaves no abandoned carts in the
database. At login the client sends it to `POST /cart/merge`, which adds up quantities and lowers
them to the available stock, so an old guest cart can never block a login.

**A fee per book.** Each book has its own fee within a range set in the environment. Money is stored
as whole cents to avoid rounding errors. An order keeps its own copy of titles and fees, so later
changes to a book do not alter it.

**Cover uploads are checked by content.** The server reads the first bytes of the file and accepts
only JPEG, PNG and WebP, whatever the file name says.

## Email in development

1. Create a free test inbox at <https://ethereal.email/create>.
2. Copy its user name and password into `SMTP_USER` and `SMTP_PASS` in `server/.env`.
3. Restart the server and check out a cart.

Ethereal never delivers the message to a real person. The server logs a link to it instead:

```
Confirmation email sent for order 6b1ec39304117a10277cfc6e
Email preview: https://ethereal.email/message/…
```

Any other SMTP service, such as Mailtrap, works with the same variables. Without a valid account,
checkout still works and the server logs that the email failed.

## Assumptions and known limitations

Assumptions:

- The fee is charged per copy for the whole rental period, between LKR 250 and LKR 400 per book.
- Books are due 14 days after checkout.
- Stock is only taken at checkout. Putting a book in the cart does not reserve it.
- E-books have a limited number of licences, so they can run out like printed books.
- The admin role exists so that not every visitor can manage books and returns. Admin accounts come
  from the seed script only. Nobody can register as one.
- The contact phone is asked for at checkout, so that the library can reach a customer about a rental.
- The cover images are original artwork made for this project.

Limitations:

- Late fees, renewals, password reset and email verification are outside the brief. Overdue rentals are
  shown, but cost nothing extra.
- The email is sent once, right after checkout. If the mail server is down, it is not retried.
- Search looks for the text anywhere in a field, which cannot use an index. A large catalogue would
  need a text index or a search service.
- Login attempts are counted in memory, so several server instances would need a shared store.
