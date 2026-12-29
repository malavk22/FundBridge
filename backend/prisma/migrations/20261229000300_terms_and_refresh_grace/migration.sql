-- Consent at sign-up (docs/06-security.md, Privacy) and refresh-token grace period.
-- The users table is empty when this runs on a new database. If you ever apply it to a
-- database that already has users, fill the two terms columns first.
ALTER TABLE "users" ADD COLUMN "terms_accepted_at" TIMESTAMP(3) NOT NULL,
ADD COLUMN "terms_version" TEXT NOT NULL;

ALTER TABLE "sessions" ADD COLUMN "rotated_at" TIMESTAMP(3);
