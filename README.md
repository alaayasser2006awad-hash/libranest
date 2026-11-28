# LibraNest: Library Management System

LibraNest is a web application that digitizes the daily work of a library. Members search the catalog, borrow and reserve books, renew loans and track fines. Librarians process returns and manage the catalog, and administrators manage accounts and roles.

Web Programming I project by Mario Abi Chahla, Charbel Francis and Alaa Awad.

## Technology

| Layer | Technology |
|---|---|
| Frontend | React (Vite), React Router |
| Backend | Node.js, Express.js, RESTful API |
| Database | PostgreSQL (13 tables, foreign keys, constraints) |
| Security | bcrypt password hashing, JWT tokens, role-based access control |

Three-tier architecture: the React interface talks to the Express API (`routes`, `controllers`, `middleware`, `services`), which talks to PostgreSQL.

## Features

- **Accounts:** register, log in, log out, protected pages
- **Catalog:** search and filter by title, author, category, year and availability, with pages
- **Borrowing:** automatic due dates, one renewal, returns by librarians
- **Reservations:** a queue for books with no free copy, the first member gets priority
- **Fines:** calculated per overdue day, paid at the desk and marked by a librarian
- **Reviews and wishlist:** rate books you have read, save books for later
- **Staff desk:** overview numbers, loans and returns, fines, add, edit and delete books
- **Administration:** users and roles, audit log

## Library rules

| Rule | Value |
|---|---|
| Loan length | 14 days |
| Renewal | once, +7 days, only if the loan is not overdue and nobody reserved the book |
| Maximum active loans | 3 per member |
| Fine | 0.50 per overdue day, added when the book is returned |
| Borrowing is blocked when | the member has an unpaid fine or an overdue book |

The values live in `server/config/rules.js`.

## Requirements

- Node.js 20 or newer (LTS)
- PostgreSQL 16 or newer
- DBeaver or pgAdmin (to run the SQL files)
- VS Code with the **REST Client** extension (optional, to run the API tests)

## Setup

### 1. Database
1. Create an empty database named `LibraNest` (in pgAdmin, or `CREATE DATABASE "LibraNest";`).
2. Open a SQL editor on that database (in DBeaver: select it, then **SQL**).
3. Run these files **in this order**, each one fully (**Alt + X** in DBeaver):
   1. `database/schema.sql` creates the tables and the three roles
   2. `database/seed.sql` adds categories, authors and 8 books
   3. `database/seed-more.sql` adds 20 more books (optional)

### 2. Backend
```
cd server
npm install
```
Copy `.env.example` to `.env` and fill in your own PostgreSQL password:
```
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=LibraNest
DB_USER=postgres
DB_PASSWORD=your_password_here
JWT_SECRET=choose_a_long_random_text
```
Create the accounts and start the server:
```
node seed-admin.js
node seed-demo-users.js
npm start
```
Check `http://localhost:5000/api/health`. It should show `"status":"ok"`.

### 3. Frontend
In a second terminal:
```
cd client
npm install
npm run dev
```
Open `http://localhost:5173`. The frontend expects the API at `http://localhost:5000/api`. To use another address, create `client/.env` with `VITE_API_URL=http://your-address:5000/api`.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Administrator | admin@libranest.com | Admin@12345 |
| Librarian | librarian@libranest.com | Librarian1234 |
| Member | member@test.com | Member1234 |
| Member | member2@test.com | Member1234 |

Change these passwords before any real use.

## Project structure

```
libranest/
├── client/                 React frontend
│   └── src/
│       ├── components/     Navbar, Footer, BookCard, ProtectedRoute ...
│       ├── context/        AuthContext (who is logged in)
│       ├── pages/          Home, Catalog, BookDetails, member pages, staff/, admin/
│       ├── styles/         theme.css and one stylesheet per area
│       ├── api.js          the only file that talks to the backend
│       └── hooks.js        useLoad and useAction helpers
├── database/               schema.sql, seed.sql, seed-more.sql, reset-demo.sql
└── server/                 Express backend
    ├── config/             database connection and library rules
    ├── controllers/        the logic behind each endpoint
    ├── middleware/         verifyToken and requireRole
    ├── routes/             URL to controller mapping
    ├── services/           helpers: transactions, audit log
    ├── tests.http          API tests (Phases 2 and 3)
    ├── tests-phase4.http   API tests: loans, reservations, fines
    └── tests-phase5.http   API tests: reviews, wishlist, admin
```

## API overview (29 endpoints)

| Group | Endpoints |
|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` |
| Books | `GET /api/books`, `GET /api/books/:id`, `POST /api/books`, `PUT /api/books/:id`, `DELETE /api/books/:id`, `POST /api/books/:id/reviews` |
| Categories | `GET /api/categories` |
| Loans | `POST /api/loans`, `GET /api/loans/my`, `POST /api/loans/:id/renew`, `GET /api/loans`, `PUT /api/loans/:id/return` |
| Reservations | `POST /api/reservations`, `GET /api/reservations/my`, `DELETE /api/reservations/:id` |
| Fines | `GET /api/fines/my`, `GET /api/fines`, `PUT /api/fines/:id/pay` |
| Wishlist | `GET /api/wishlist`, `POST /api/wishlist`, `DELETE /api/wishlist/:bookId` |
| Admin | `GET /api/admin/users`, `PUT /api/admin/users/:id/role`, `GET /api/admin/reports`, `GET /api/admin/audit-logs` |

Access levels: public (catalog and book pages), member (any logged-in user), librarian, and admin. Librarians can do everything members cannot, and admins can do everything librarians can.

## Security

- Passwords are hashed with bcrypt and never returned by the API
- Every query uses placeholders (`$1`, `$2`), which prevents SQL injection
- All input is validated on the server, not only in the browser
- Protected routes need a valid JWT, which expires after 2 hours
- Role-based access control is enforced by the server on every request
- Business rules (availability, loan limit, fines, queue priority) are checked on the server inside database transactions
- Book changes, fine payments and role changes are written to the audit log

## Testing

Open the files in `server/` with VS Code and the REST Client extension, and click **Send Request** above each test, in order. The expected result is written in each title. To start from clean activity data, run `database/reset-demo.sql` first.

## Known limitations

- Tokens are kept in the browser and cannot be cancelled by the server before they expire
- A changed role applies the next time that person logs in
- There is no rate limiting on login yet
- Online payments, barcode scanners and email notifications are outside the project scope
