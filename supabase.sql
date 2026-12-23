-- Einmalig im Supabase SQL Editor ausführen.
create table if not exists public.quiz_config (
  id text primary key,
  config jsonb not null,
  updated_at timestamptz not null default now()
);

-- Diese Variante ist bewusst öffentlich, weil der Adminbereich ohne Anmeldung genutzt wird.
-- Jeder mit Projekt-URL und anon key kann lesen und schreiben. Für vertrauliche Gutscheine
-- oder private Quiz-Konfigurationen NICHT verwenden.
alter table public.quiz_config enable row level security;
drop policy if exists "Public can read quiz config" on public.quiz_config;
drop policy if exists "Public can insert quiz config" on public.quiz_config;
drop policy if exists "Public can update quiz config" on public.quiz_config;
create policy "Public can read quiz config" on public.quiz_config for select to anon using (true);
create policy "Public can insert quiz config" on public.quiz_config for insert to anon with check (true);
create policy "Public can update quiz config" on public.quiz_config for update to anon using (true) with check (true);
