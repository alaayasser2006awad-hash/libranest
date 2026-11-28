-- LibraNest seed data (PostgreSQL)
-- Run this ONCE, after schema.sql. The admin user is created separately by seed-admin.js

-- Categories
INSERT INTO categories (name) VALUES
('Fiction'), ('Science'), ('History'), ('Technology'), ('Philosophy'), ('Children');

-- Authors
INSERT INTO authors (name) VALUES
('George Orwell'),
('Harper Lee'),
('Yuval Noah Harari'),
('Stephen Hawking'),
('Robert C. Martin'),
('Khalil Gibran'),
('Antoine de Saint-Exupery'),
('Andrew Hunt'),
('David Thomas');

-- Books
INSERT INTO books (title, isbn, category_id, publisher, publication_year, description) VALUES
('1984', '9780451524935', (SELECT id FROM categories WHERE name='Fiction'), 'Signet Classics', 1949, 'A dystopian novel about surveillance and totalitarian control.'),
('To Kill a Mockingbird', '9780061120084', (SELECT id FROM categories WHERE name='Fiction'), 'Harper Perennial', 1960, 'A story of justice and prejudice in the American South.'),
('Sapiens', '9780062316097', (SELECT id FROM categories WHERE name='History'), 'Harper', 2011, 'A brief history of humankind.'),
('A Brief History of Time', '9780553380163', (SELECT id FROM categories WHERE name='Science'), 'Bantam', 1988, 'An introduction to cosmology for general readers.'),
('Clean Code', '9780132350884', (SELECT id FROM categories WHERE name='Technology'), 'Prentice Hall', 2008, 'A handbook of agile software craftsmanship.'),
('The Pragmatic Programmer', '9780201616224', (SELECT id FROM categories WHERE name='Technology'), 'Addison-Wesley', 1999, 'Practical advice for software developers.'),
('The Prophet', '9780394404288', (SELECT id FROM categories WHERE name='Philosophy'), 'Knopf', 1923, 'Poetic essays on life, love and freedom.'),
('The Little Prince', '9780156012195', (SELECT id FROM categories WHERE name='Children'), 'Harcourt', 1943, 'A young prince travels the universe and learns about life.');

-- Book <-> Author links (many-to-many)
INSERT INTO book_authors (book_id, author_id) VALUES
((SELECT id FROM books WHERE title='1984'), (SELECT id FROM authors WHERE name='George Orwell')),
((SELECT id FROM books WHERE title='To Kill a Mockingbird'), (SELECT id FROM authors WHERE name='Harper Lee')),
((SELECT id FROM books WHERE title='Sapiens'), (SELECT id FROM authors WHERE name='Yuval Noah Harari')),
((SELECT id FROM books WHERE title='A Brief History of Time'), (SELECT id FROM authors WHERE name='Stephen Hawking')),
((SELECT id FROM books WHERE title='Clean Code'), (SELECT id FROM authors WHERE name='Robert C. Martin')),
((SELECT id FROM books WHERE title='The Pragmatic Programmer'), (SELECT id FROM authors WHERE name='Andrew Hunt')),
((SELECT id FROM books WHERE title='The Pragmatic Programmer'), (SELECT id FROM authors WHERE name='David Thomas')),
((SELECT id FROM books WHERE title='The Prophet'), (SELECT id FROM authors WHERE name='Khalil Gibran')),
((SELECT id FROM books WHERE title='The Little Prince'), (SELECT id FROM authors WHERE name='Antoine de Saint-Exupery'));

-- Copies: 3 copies for every book...
INSERT INTO book_copies (book_id)
SELECT id FROM books, generate_series(1, 3);

-- ...except "The Prophet", which gets only 1 copy (handy for testing reservations)
DELETE FROM book_copies
WHERE id IN (
    SELECT id FROM book_copies
    WHERE book_id = (SELECT id FROM books WHERE title='The Prophet')
    ORDER BY id
    OFFSET 1
);
