-- DIAMOND: одна таблица, как в supabase.sql приложения. Данные остаются при каждой новой версии.
create table if not exists public.dia (id text primary key, coll text not null, data jsonb not null, u bigint not null);
create index if not exists dia_u_idx on public.dia(u);
create or replace function public.dia_ok(p_id text, p_coll text, p_data jsonb, p_u bigint) returns boolean language sql stable set search_path = '' as $$
  select p_coll in ('B','C','GH','GL','M','MP','O','P','R','S','U','V','ping') and p_id ~ '^[A-Za-z0-9_.-]{1,64}/[A-Za-z0-9_.-]{1,64}$' and split_part(p_id, '/', 1) = p_coll
     and jsonb_typeof(p_data) = 'object' and octet_length(p_data::text) <= 3000000 and p_u >= 0 and p_u <= (extract(epoch from now()) * 1000)::bigint + 86400000 $$;
create or replace function public.dia_guard() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.id <> old.id or new.coll <> old.coll then raise exception 'dia: id and coll are immutable'; end if; return new;
end $$;
drop trigger if exists dia_guard_t on public.dia;
create trigger dia_guard_t before update on public.dia for each row execute function public.dia_guard();
-- Мгновенные обновления: сервер сообщает открытым приложениям, что запись изменилась.
create or replace function public.dia_tell() returns trigger language plpgsql security definer set search_path = '' as $$
begin perform pg_notify('home_live', ''); return null; end $$;
drop trigger if exists dia_tell_t on public.dia;
create trigger dia_tell_t after insert or update on public.dia for each statement execute function public.dia_tell();
revoke execute on function public.dia_guard(), public.dia_tell() from public;

-- Таблица закрыта для гостя и клиента. Данные выдаёт только сервер, после проверки входа (src/dia.mjs).
alter table public.dia enable row level security;
drop policy if exists dia_read on public.dia; drop policy if exists dia_ins on public.dia; drop policy if exists dia_upd on public.dia;
revoke all on public.dia from public, anon, authenticated;
revoke execute on function public.dia_ok(text, text, jsonb, bigint) from public;
create index if not exists dia_phone_idx on public.dia((data->>'phone')) where coll = 'U';
