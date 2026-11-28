-- LibraNest schema (PostgreSQL)

CREATE TABLE roles (
    id   SERIAL PRIMARY KEY,
    name VARCHAR(20) NOT NULL UNIQUE
);

CREATE TABLE users (
    id            SERIAL PRIMARY KEY,
    role_id       INT NOT NULL REFERENCES roles(id),
    full_name     VARCHAR(100) NOT NULL,
    email         VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at    TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE authors (
    id   SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL
);

CREATE TABLE categories (
    id   SERIAL PRIMARY KEY,
    name VARCHAR(80) NOT NULL UNIQUE
);

CREATE TABLE books (
    id               SERIAL PRIMARY KEY,
    title            VARCHAR(200) NOT NULL,
    isbn             VARCHAR(20) UNIQUE,
    category_id      INT REFERENCES categories(id) ON DELETE SET NULL,
    publisher        VARCHAR(100),
    publication_year INT CHECK (publication_year BETWEEN 1000 AND 2100),
    description      TEXT,
    cover_image      VARCHAR(255)
);

-- many-to-many: books <-> authors
CREATE TABLE book_authors (
    book_id   INT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    author_id INT NOT NULL REFERENCES authors(id) ON DELETE CASCADE,
    PRIMARY KEY (book_id, author_id)
);

-- one-to-many: a book has many copies
CREATE TABLE book_copies (
    id      SERIAL PRIMARY KEY,
    book_id INT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    status  VARCHAR(15) NOT NULL DEFAULT 'available'
            CHECK (status IN ('available', 'borrowed'))
);

-- one-to-many: a user has many loans
CREATE TABLE loans (
    id          SERIAL PRIMARY KEY,
    user_id     INT NOT NULL REFERENCES users(id),
    copy_id     INT NOT NULL REFERENCES book_copies(id),
    borrowed_at TIMESTAMP NOT NULL DEFAULT NOW(),
    due_date    DATE NOT NULL,
    returned_at TIMESTAMP,
    renewed     BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE reservations (
    id         SERIAL PRIMARY KEY,
    user_id    INT NOT NULL REFERENCES users(id),
    book_id    INT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    status     VARCHAR(15) NOT NULL DEFAULT 'waiting'
               CHECK (status IN ('waiting', 'ready', 'fulfilled', 'cancelled')),
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE fines (
    id      SERIAL PRIMARY KEY,
    loan_id INT NOT NULL REFERENCES loans(id),
    amount  NUMERIC(8,2) NOT NULL CHECK (amount >= 0),
    is_paid BOOLEAN NOT NULL DEFAULT FALSE,
    paid_at TIMESTAMP
);

CREATE TABLE reviews (
    id         SERIAL PRIMARY KEY,
    user_id    INT NOT NULL REFERENCES users(id),
    book_id    INT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    rating     INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment    TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, book_id)
);

CREATE TABLE wishlist (
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    book_id INT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, book_id)
);

CREATE TABLE audit_logs (
    id         SERIAL PRIMARY KEY,
    user_id    INT REFERENCES users(id) ON DELETE SET NULL,
    action     VARCHAR(50) NOT NULL,
    entity     VARCHAR(50),
    entity_id  INT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Seed data
INSERT INTO roles (name) VALUES ('member'), ('librarian'), ('admin');

-- A member can have only one WAITING reservation per book (added in Phase 4)
CREATE UNIQUE INDEX one_waiting_reservation_per_user_book
ON reservations (user_id, book_id)
WHERE status = 'waiting';
