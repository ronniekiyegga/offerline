-- Database-enforced ownership for the candidate application tables.
--
-- The API runs every query on these tables inside a transaction that first calls
-- set_config('app.user_id', <authenticated user id>, true). The policies below only
-- expose and accept rows whose "userId" matches that setting, so a query that
-- forgets its owner filter, or skips the setting entirely, sees nothing and cannot
-- write anything.
--
-- Maintenance sessions (migrations, test assertions, support queries) can opt out by
-- setting app.bypass_rls = 'on'. Anyone able to run SQL as the owner could already
-- disable these policies, so this does not weaken them; it only keeps the API code,
-- which never sets it, from reading or writing across candidates by mistake.
--
-- FORCE applies the policies to the table owner too, which is the role the API uses
-- on Neon. Superusers and roles with BYPASSRLS are still exempt, so the runtime
-- role must be neither. Foreign-key checks and ON DELETE CASCADE are not affected.

CREATE FUNCTION "offerline_current_user_id"() RETURNS integer
  LANGUAGE sql STABLE
  AS $$ SELECT NULLIF(current_setting('app.user_id', true), '')::integer $$;

CREATE FUNCTION "offerline_rls_bypassed"() RETURNS boolean
  LANGUAGE sql STABLE
  AS $$ SELECT COALESCE(current_setting('app.bypass_rls', true), '') = 'on' $$;

ALTER TABLE "Application" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Application" FORCE ROW LEVEL SECURITY;
CREATE POLICY "application_owner" ON "Application"
  USING ("offerline_rls_bypassed"() OR "userId" = "offerline_current_user_id"())
  WITH CHECK ("offerline_rls_bypassed"() OR "userId" = "offerline_current_user_id"());

ALTER TABLE "ApplicationTask" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ApplicationTask" FORCE ROW LEVEL SECURITY;
CREATE POLICY "application_task_owner" ON "ApplicationTask"
  USING ("offerline_rls_bypassed"() OR "userId" = "offerline_current_user_id"())
  WITH CHECK (
    ("offerline_rls_bypassed"() OR "userId" = "offerline_current_user_id"())
    AND EXISTS (SELECT 1 FROM "Application" a WHERE a."id" = "applicationId" AND a."userId" = "ApplicationTask"."userId")
  );

ALTER TABLE "ApplicationActivity" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ApplicationActivity" FORCE ROW LEVEL SECURITY;
-- History is append-only: candidates can read and add entries, never edit or remove
-- them. Entries go away only when their application is deleted (ON DELETE CASCADE).
CREATE POLICY "application_activity_owner_read" ON "ApplicationActivity"
  FOR SELECT
  USING ("offerline_rls_bypassed"() OR "userId" = "offerline_current_user_id"());
CREATE POLICY "application_activity_owner_append" ON "ApplicationActivity"
  FOR INSERT
  WITH CHECK (
    ("offerline_rls_bypassed"() OR "userId" = "offerline_current_user_id"())
    AND EXISTS (SELECT 1 FROM "Application" a WHERE a."id" = "applicationId" AND a."userId" = "ApplicationActivity"."userId")
  );
