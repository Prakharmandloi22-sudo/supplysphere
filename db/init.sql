-- SupplySphere Master Database Init Script
-- Executes initial schema, indexes, and seed data

\i /docker-entrypoint-initdb.d/migrations/001_initial_schema.sql
\i /docker-entrypoint-initdb.d/migrations/002_indexes_and_constraints.sql
\i /docker-entrypoint-initdb.d/seed.sql
