#!/bin/sh
# Rebuilds the LOCAL test database from the migrations. Never touches production.
set -e
docker exec -i supabase_db_timelyscreen psql -U postgres -q -v ON_ERROR_STOP=1 <<'SQL'
drop function if exists public.ts_api, public.ts_billing_webhook, public.ts_billing_ids, public.ts_contact, public.ts_operator, public.ts_offers;
drop schema if exists ts_private cascade;
delete from vault.secrets;
delete from auth.users;
SQL
for f in supabase/migrations/*.sql; do docker exec -i supabase_db_timelyscreen psql -U postgres -q -1 -v ON_ERROR_STOP=1 < "$f"; done
docker exec supabase_db_timelyscreen psql -U postgres -qc "notify pgrst, 'reload schema'"
