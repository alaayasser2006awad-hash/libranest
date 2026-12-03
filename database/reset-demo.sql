TRUNCATE fines, loans, reservations, reviews, wishlist, audit_logs RESTART IDENTITY;
UPDATE book_copies SET status = 'available';
