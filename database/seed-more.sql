-- LibraNest: 20 more sample books (run AFTER seed.sql)
-- Safe to run again: books with an existing ISBN are skipped.

CREATE TEMP TABLE new_books (
    title TEXT, isbn TEXT, category TEXT, publisher TEXT,
    year INT, description TEXT, authors TEXT
);

-- authors are separated by |
INSERT INTO new_books VALUES
('Pride and Prejudice', '9780141439518', 'Fiction', 'Penguin Classics', 1813, 'Elizabeth Bennet and Mr Darcy learn to see past first impressions.', 'Jane Austen'),
('The Great Gatsby', '9780743273565', 'Fiction', 'Scribner', 1925, 'A portrait of ambition and illusion in 1920s New York.', 'F. Scott Fitzgerald'),
('One Hundred Years of Solitude', '9780060883287', 'Fiction', 'Harper Perennial', 1967, 'Seven generations of the Buendia family in the town of Macondo.', 'Gabriel Garcia Marquez'),
('The Alchemist', '9780061122415', 'Fiction', 'HarperOne', 1988, 'A shepherd travels in search of treasure and finds his purpose.', 'Paulo Coelho'),
('Things Fall Apart', '9780385474542', 'Fiction', 'Anchor', 1958, 'A village leader faces the arrival of colonial rule in Nigeria.', 'Chinua Achebe'),
('Brave New World', '9780060850524', 'Fiction', 'Harper Perennial', 1932, 'A future society built on comfort, control and conditioning.', 'Aldous Huxley'),
('Cosmos', '9780345539434', 'Science', 'Ballantine Books', 1980, 'A journey through the universe and our place in it.', 'Carl Sagan'),
('The Selfish Gene', '9780198788607', 'Science', 'Oxford University Press', 1976, 'Evolution seen from the point of view of the gene.', 'Richard Dawkins'),
('Silent Spring', '9780618249060', 'Science', 'Mariner Books', 1962, 'The book that launched the modern environmental movement.', 'Rachel Carson'),
('Guns, Germs, and Steel', '9780393317558', 'History', 'W. W. Norton', 1997, 'Why some societies grew powerful while others did not.', 'Jared Diamond'),
('The Diary of a Young Girl', '9780553296983', 'History', 'Bantam', 1947, 'Anne Frank''s diary from her family''s years in hiding.', 'Anne Frank'),
('Introduction to Algorithms', '9780262046305', 'Technology', 'MIT Press', 2022, 'The standard university textbook on algorithms.', 'Thomas H. Cormen|Charles E. Leiserson|Ronald L. Rivest|Clifford Stein'),
('Designing Data-Intensive Applications', '9781449373320', 'Technology', 'O''Reilly Media', 2017, 'How modern data systems store, process and move data.', 'Martin Kleppmann'),
('The Mythical Man-Month', '9780201835953', 'Technology', 'Addison-Wesley', 1975, 'Classic essays on managing software projects.', 'Frederick P. Brooks Jr.'),
('JavaScript: The Good Parts', '9780596517748', 'Technology', 'O''Reilly Media', 2008, 'A guide to the best features of JavaScript.', 'Douglas Crockford'),
('Meditations', '9780812968255', 'Philosophy', 'Modern Library', 2002, 'The private notes of a Roman emperor on how to live well.', 'Marcus Aurelius'),
('Man''s Search for Meaning', '9780807014295', 'Philosophy', 'Beacon Press', 1946, 'A psychiatrist''s reflections on finding purpose in suffering.', 'Viktor E. Frankl'),
('Charlotte''s Web', '9780064400558', 'Children', 'HarperCollins', 1952, 'A pig, a spider and a friendship on a farm.', 'E. B. White'),
('Matilda', '9780142410370', 'Children', 'Puffin', 1988, 'A gifted girl stands up to a cruel headmistress.', 'Roald Dahl'),
('Where the Wild Things Are', '9780060254926', 'Children', 'HarperCollins', 1963, 'Max sails to an island of wild things and becomes their king.', 'Maurice Sendak');

-- 1. New authors
INSERT INTO authors (name)
SELECT DISTINCT trim(a)
FROM new_books, unnest(string_to_array(authors, '|')) AS a
WHERE NOT EXISTS (SELECT 1 FROM authors x WHERE LOWER(x.name) = LOWER(trim(a)));

-- 2. Books
INSERT INTO books (title, isbn, category_id, publisher, publication_year, description)
SELECT nb.title, nb.isbn, c.id, nb.publisher, nb.year, nb.description
FROM new_books nb
JOIN categories c ON c.name = nb.category
ON CONFLICT (isbn) DO NOTHING;

-- 3. Book <-> author links
INSERT INTO book_authors (book_id, author_id)
SELECT b.id, au.id
FROM new_books nb
JOIN books b ON b.isbn = nb.isbn
CROSS JOIN LATERAL unnest(string_to_array(nb.authors, '|')) AS a
JOIN authors au ON LOWER(au.name) = LOWER(trim(a))
ON CONFLICT DO NOTHING;

-- 4. Copies: 2 to 4 for every book that has none yet
INSERT INTO book_copies (book_id)
SELECT b.id
FROM books b
CROSS JOIN LATERAL generate_series(1, 2 + (b.id % 3))
WHERE NOT EXISTS (SELECT 1 FROM book_copies bc WHERE bc.book_id = b.id);
