-- Things Prisma cannot describe in schema.prisma:
-- search columns and indexes, partial unique indexes, extra checks, audit-log permissions.
-- Written by hand. Applies on top of the 20261229000100_init migration.

-- 1. Extension for typo-tolerant name search
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 2. Full-text search: generated tsvector columns (A = name, B = tagline/thesis, C = long text)
-- The profile tables have no name for investors (the name lives on organisations),
-- so name search for both sides uses the trigram index below.
ALTER TABLE "startup_profiles" DROP COLUMN "search_vector";
ALTER TABLE "startup_profiles" ADD COLUMN "search_vector" tsvector GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce("legal_name", '')), 'A') ||
    setweight(to_tsvector('english', coalesce("tagline", '')), 'B') ||
    setweight(to_tsvector('english',
        coalesce("description", '') || ' ' || coalesce("problem", '') || ' ' || coalesce("solution", '')), 'C')
) STORED;
CREATE INDEX "startup_profiles_search_vector_idx" ON "startup_profiles" USING GIN ("search_vector");

ALTER TABLE "investor_profiles" DROP COLUMN "search_vector";
ALTER TABLE "investor_profiles" ADD COLUMN "search_vector" tsvector GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce("thesis", '')), 'B') ||
    setweight(to_tsvector('english', coalesce("must_haves", '')), 'C')
) STORED;
CREATE INDEX "investor_profiles_search_vector_idx" ON "investor_profiles" USING GIN ("search_vector");

CREATE INDEX "organisations_name_trgm_idx" ON "organisations" USING GIN ("name" gin_trgm_ops);

-- 3. Partial unique indexes
-- Only one OPEN round per startup
CREATE UNIQUE INDEX "funding_rounds_one_open_per_startup"
    ON "funding_rounds" ("startup_id") WHERE "status" = 'OPEN';

-- Only one PENDING connection request per pair of orgs
CREATE UNIQUE INDEX "connection_requests_one_pending_per_pair"
    ON "connection_requests" ("from_org_id", "to_org_id") WHERE "status" = 'PENDING';

-- 4. Unique keys that must treat NULL as a value (a plain unique key lets duplicates in
-- when a column is NULL)
DROP INDEX "investor_preferences_investor_id_kind_ref_id_value_key";
CREATE UNIQUE INDEX "investor_preferences_investor_id_kind_ref_id_value_key"
    ON "investor_preferences" ("investor_id", "kind", "ref_id", "value") NULLS NOT DISTINCT;

DROP INDEX "deals_startup_org_id_investor_org_id_round_id_key";
CREATE UNIQUE INDEX "deals_startup_org_id_investor_org_id_round_id_key"
    ON "deals" ("startup_org_id", "investor_org_id", "round_id") NULLS NOT DISTINCT;

-- 5. Value range checks stated in the docs
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_rating_check" CHECK ("rating" BETWEEN 1 AND 5);
ALTER TABLE "startup_profiles" ADD CONSTRAINT "startup_profiles_trl_check"
    CHECK ("trl" IS NULL OR "trl" BETWEEN 1 AND 9);

-- 6. Audit log is append-only
-- The role is created here (without a password and without login) only if it does not exist yet.
-- In development docker/postgres-init creates it with a login; in production set the login
-- and password yourself: ALTER ROLE fundbridge_audit LOGIN PASSWORD '...';
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'fundbridge_audit') THEN
        CREATE ROLE fundbridge_audit NOLOGIN;
    END IF;
END
$$;

REVOKE ALL ON "audit_events" FROM PUBLIC;
-- The role running migrations is the app's role: it keeps INSERT and SELECT but can never
-- change or remove history.
REVOKE UPDATE, DELETE, TRUNCATE ON "audit_events" FROM CURRENT_USER;
GRANT SELECT, INSERT ON "audit_events" TO fundbridge_audit;
GRANT USAGE ON SEQUENCE "audit_events_id_seq" TO fundbridge_audit;
