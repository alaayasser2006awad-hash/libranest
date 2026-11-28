-- Clears all activity (loans, fines, reservations, reviews, wishlists, audit log)
-- and puts every copy back on the shelf. Users, books and categories are kept.
TRUNCATE fines, loans, reservations, reviews, wishlist, audit_logs RESTART IDENTITY;
UPDATE book_copies SET status = 'available';
