-- ==========================================================================
-- THE ACCOUNTS' DATABASE — supabase/schema.sql (steps 5.3 and 5.4)
-- Shows on: nothing a visitor sees. It makes the tables behind the sign-in
-- and the membership on /me/, and the rules that keep each person's things
-- apart.
--
-- HOW TO USE IT: in Supabase open "SQL Editor", paste this whole file, press
-- "Run" (TODO.md, section 0, item 66). Running it a second time changes
-- nothing and deletes nothing.
--
-- THE RULES IN PLAIN ENGLISH
--   1. Someone who is not signed in can read nothing and change nothing.
--   2. A signed-in person can read their own profile. They cannot change it:
--      not the email, not the dates, not "member_until".
--   3. A signed-in person can read, add, change and delete their own saved
--      things. For everybody else's, the database answers as if they do not
--      exist.
--   4. Nothing can be saved before the person agreed (consent_at has a date).
--   5. The newer copy wins: an older copy never writes over a newer one.
--   6. When a sign-in is deleted, its profile and every saved thing go with it.
--   7. From Google we keep the email. The name and picture are thrown away.
--   8. Only the secret key (in Cloudflare) can go past rules 1 to 4.
--   9. No diary of sign-ins: no internet address, no browser name.
--  10. Only a member can add or change the members' things (what they gave,
--      and their Riba Check). Someone whose membership ended can still read,
--      download and delete theirs.
--  11. Only the secret key can switch a member on or off, or see who paid.
--  12. A person can switch their own emails on and off, and nobody else's.
--
-- tests/account-rules.test.js tries to break each rule.
-- Not published on the site (supabase/ is in .assetsignore).
-- ==========================================================================


-- 1. THE TABLES ============================================================

-- One line for each person. "id" is the person's number in Supabase's own
-- list of sign-ins (auth.users). "on delete cascade" is rule 6.
-- "member_until" is the last day of their membership; empty for everybody
-- else. Only the secret key can fill it (part 9). "news_emails": a member
-- wants an email when a saved company's answer changes.
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  email        text,
  created_at   timestamptz not null default now(),
  consent_at   timestamptz,
  member_until date,
  news_emails  boolean not null default true
);
-- (For a database made before step 5.4.)
alter table public.profiles add column if not exists news_emails boolean not null default true;

-- Someone who paid, and has not signed in yet: their email and the last day of
-- their membership. The line goes the moment they sign in (part 6).
create table if not exists public.members_waiting (
  email text primary key check (email = lower(email)),
  until date not null
);

-- One line for each saved thing. "kind" is what it is, "key" tells two of the
-- same kind apart (a company's symbol, a gift's number; "one" for everything
-- else), "data" is the thing itself, as my-store.js keeps it.
create table if not exists public.saved (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  kind       text not null,
  key        text not null default 'one',
  data       jsonb not null,
  updated_at timestamptz not null default now(),

  -- One person has one zakat, one debt plan, and each company once.
  constraint saved_once unique (user_id, kind, key),

  constraint saved_key check (key ~ '^[A-Za-z0-9&_-]{1,30}$'),

  -- A real saved thing is far smaller than 60,000 letters.
  constraint saved_size check (length(data::text) <= 60000),

  -- Never a PAN (five letters, four digits, a letter), and never a long number
  -- in the pasted list of stocks (an Aadhaar, account or card number).
  constraint saved_no_pan check (data::text !~* '\m[a-z]{5}[0-9]{4}[a-z]\M'),
  constraint saved_no_long_number check (kind <> 'stocks' or data::text !~ '[0-9]([ -]?[0-9]){8,}')
);

-- Only the things /me/ knows. Anything else is refused. The last two are the
-- members' (rule 10). It is made anew each time, so a new kind is one word here.
alter table public.saved drop constraint if exists saved_kind;
alter table public.saved add constraint saved_kind check
  (kind in ('zakat', 'debt', 'interest', 'screen', 'stocks', 'zakatDate', 'company', 'gift', 'ribaCheck'));


-- 2. WHO MAY KNOCK AT ALL ==================================================
-- Supabase asks two questions. First: may this kind of visitor use this
-- table? ("grant") Then: which lines? ("policy", part 3.)
--   anon          = someone who is not signed in
--   authenticated = someone who is signed in
--   service_role  = the secret key

-- From here on, no line of a table can be read without a policy.
alter table public.profiles        enable row level security;
alter table public.saved           enable row level security;
alter table public.members_waiting enable row level security;

-- Take everything away, then give back only what is needed (rules 1, 2 and 11).
revoke all on table public.profiles, public.saved, public.members_waiting from anon, authenticated;
grant select on table public.profiles to authenticated;
grant select, insert, update, delete on table public.saved to authenticated;
grant all on table public.profiles, public.saved, public.members_waiting to service_role;


-- 3. WHICH LINES ===========================================================
-- auth.uid() is the number of the person who is asking.

-- Has this person agreed? (rule 4)
-- It reads their own profile, with their own rights.
create or replace function public.has_agreed()
returns boolean language sql stable set search_path = '' as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and consent_at is not null
  );
$$;

-- Today in India. A membership ends at midnight there.
create or replace function public.today_in_india()
returns date language sql stable set search_path = '' as $$
  select (now() at time zone 'Asia/Kolkata')::date;
$$;

-- Is this person a member today? (rule 10) Their own profile, their own rights.
create or replace function public.is_member()
returns boolean language sql stable set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and member_until >= public.today_in_india()
  );
$$;

-- Rule 2: read your own profile. (No rule for changing it, so nobody can.)
drop policy if exists "Read your own profile" on public.profiles;
create policy "Read your own profile" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

-- Rule 3, reading: only your own saved things.
drop policy if exists "Read your own saved things" on public.saved;
create policy "Read your own saved things" on public.saved
  for select to authenticated
  using ((select auth.uid()) = user_id);

-- Rules 3, 4 and 10, adding: only under your own number, only after you agreed,
-- and a member's thing only while you are a member.
drop policy if exists "Add your own saved things" on public.saved;
create policy "Add your own saved things" on public.saved
  for insert to authenticated
  with check ((select auth.uid()) = user_id and (select public.has_agreed())
    and (kind not in ('gift', 'ribaCheck') or (select public.is_member())));

-- Rules 3, 4 and 10, changing: only your own, and you can't hand one to another person.
drop policy if exists "Change your own saved things" on public.saved;
create policy "Change your own saved things" on public.saved
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id and (select public.has_agreed())
    and (kind not in ('gift', 'ribaCheck') or (select public.is_member())));

-- Rule 3, deleting: only your own.
drop policy if exists "Delete your own saved things" on public.saved;
create policy "Delete your own saved things" on public.saved
  for delete to authenticated
  using ((select auth.uid()) = user_id);


-- 4. THE DATE SOMEONE AGREED ===============================================
-- The site calls this when a person taps "Agree". It writes the database's own
-- date, once: a second call changes nothing. It gives back the date.
create or replace function public.agree()
returns timestamptz language plpgsql security definer set search_path = '' as $$
declare
  agreed timestamptz;
begin
  update public.profiles set consent_at = now()
    where id = (select auth.uid()) and consent_at is null;
  select consent_at into agreed from public.profiles where id = (select auth.uid());
  return agreed;
end;
$$;

-- The switch on /me/: "Email me when a saved company changes" (rule 12).
create or replace function public.set_news_emails(wanted boolean)
returns boolean language sql security definer set search_path = '' as $$
  update public.profiles set news_emails = wanted where id = (select auth.uid())
  returning news_emails;
$$;

revoke all on function public.agree(), public.has_agreed(), public.is_member(),
  public.today_in_india(), public.set_news_emails(boolean) from public, anon;
grant execute on function public.agree(), public.has_agreed(), public.is_member(),
  public.today_in_india(), public.set_news_emails(boolean) to authenticated;
grant execute on function public.today_in_india() to service_role;


-- 5. THE NEWER COPY WINS (rule 5) ==========================================
create or replace function public.keep_the_newer()
returns trigger language plpgsql set search_path = '' as $$
begin
  -- A phone whose clock runs ahead can't stamp a thing with a day to come.
  new.updated_at := least(new.updated_at, now());

  -- An older copy is left out, without an error.
  if tg_op = 'UPDATE' and new.updated_at < old.updated_at then
    return null;
  end if;

  -- 800 things are more than /me/ can hold. It stops someone filling the disk.
  if tg_op = 'INSERT' and (select count(*) from public.saved where user_id = new.user_id) >= 800 then
    raise exception 'Too many saved things';
  end if;
  return new;
end;
$$;

drop trigger if exists keep_the_newer on public.saved;
create trigger keep_the_newer before insert or update on public.saved
  for each row execute function public.keep_the_newer();


-- 6. A NEW SIGN-IN GETS ITS PROFILE ========================================
-- Supabase adds the person to auth.users. This adds their line to profiles,
-- with the email, and follows the email if it ever changes. Did the person pay
-- before they signed in? Then they are a member from the first moment.
create or replace function public.make_profile()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  paid_until date;
begin
  insert into public.profiles (id, email) values (new.id, new.email)
    on conflict (id) do update set email = excluded.email;
  if tg_op = 'INSERT' then
    delete from public.members_waiting where email = lower(new.email) returning until into paid_until;
    if paid_until is not null then
      update public.profiles set member_until = paid_until where id = new.id;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists make_profile on auth.users;
create trigger make_profile after insert or update of email on auth.users
  for each row execute function public.make_profile();


-- 7. ONLY THE EMAIL FROM GOOGLE (rule 7) ===================================
-- Google also sends the person's name and picture. These two throw them away
-- before Supabase writes them down.
create or replace function public.only_the_email_in_users()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.raw_user_meta_data := coalesce(new.raw_user_meta_data, '{}'::jsonb)
    - array['name', 'full_name', 'given_name', 'family_name', 'avatar_url', 'picture', 'custom_claims'];
  return new;
end;
$$;

create or replace function public.only_the_email_in_identities()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.identity_data := new.identity_data
    - array['name', 'full_name', 'given_name', 'family_name', 'avatar_url', 'picture', 'custom_claims'];
  return new;
end;
$$;

drop trigger if exists only_the_email on auth.users;
create trigger only_the_email before insert or update on auth.users
  for each row execute function public.only_the_email_in_users();

drop trigger if exists only_the_email on auth.identities;
create trigger only_the_email before insert or update on auth.identities
  for each row execute function public.only_the_email_in_identities();


-- 8. NO DIARY OF WHO SIGNED IN WHEN (rule 9) ==============================
-- Supabase likes to write down each sign-in with the person's internet
-- address and browser, and keeps that diary after an account is deleted. We
-- told people what we keep, and this is not on the list: so it is not kept.
create or replace function public.keep_no_diary()
returns trigger language plpgsql set search_path = '' as $$
begin
  return null;                            -- the line is not written
end;
$$;

create or replace function public.forget_the_device()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.ip := null;
  new.user_agent := null;
  return new;
end;
$$;

drop trigger if exists keep_no_diary on auth.audit_log_entries;
create trigger keep_no_diary before insert on auth.audit_log_entries
  for each row execute function public.keep_no_diary();

drop trigger if exists forget_the_device on auth.sessions;
create trigger forget_the_device before insert or update on auth.sessions
  for each row execute function public.forget_the_device();

-- Nobody may call these by hand. (The database itself still can.)
revoke all on function public.keep_the_newer(), public.make_profile(),
  public.only_the_email_in_users(), public.only_the_email_in_identities(),
  public.keep_no_diary(), public.forget_the_device()
  from public, anon, authenticated;


-- 9. SWITCHING A MEMBER ON (rule 11) =======================================
-- MAS's own page, purevesting.com/api/members, uses these two
-- (worker/members.js). Only the secret key may call them.

-- What do we know about this email? { "account": true, "until": "2027-12-26" }
create or replace function public.member_state(address text)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'account', exists (select 1 from public.profiles where lower(email) = lower(address)),
    'until', coalesce(
      (select max(member_until) from public.profiles where lower(email) = lower(address)),
      (select until from public.members_waiting where email = lower(address))));
$$;

-- Makes this email a member until this day; an empty day switches it off.
-- Calling it twice with the same day changes nothing the second time, and
-- "changed" in the answer then says false.
create or replace function public.set_member(address text, last_day date)
returns jsonb language plpgsql set search_path = '' as $$
declare
  before jsonb := public.member_state(address);
begin
  delete from public.members_waiting where email = lower(address) or until < public.today_in_india();
  if (before ->> 'account')::boolean then
    update public.profiles set member_until = last_day where lower(email) = lower(address);
  elsif last_day is not null then
    insert into public.members_waiting (email, until) values (lower(address), last_day);
  end if;
  return public.member_state(address)
    || jsonb_build_object('changed', (before ->> 'until')::date is distinct from last_day);
end;
$$;


-- 10. THE EMAILS TO MEMBERS ================================================
-- The helper looks each hour of the day (worker/members.js). Only the secret
-- key may call these.

-- The next few members with a saved company that was last compared with an
-- older list than the one of "list_day".
create or replace function public.members_to_tell(list_day date, most integer)
returns table (person uuid, email text, companies jsonb)
language sql stable set search_path = '' as $$
  select p.id, p.email, jsonb_agg(s.data || jsonb_build_object('key', s.key) order by s.key)
  from public.profiles p join public.saved s on s.user_id = p.id
  where p.member_until >= public.today_in_india() and p.news_emails and p.email is not null
    and s.kind = 'company' and coalesce(s.data ->> 'asOf', '') < list_day::text
  group by p.id order by p.id limit most;
$$;

-- Writes down the answer each company has now, so nobody is told twice. The
-- day it was saved stays, so no phone takes this for a newer copy.
create or replace function public.mark_told(answers jsonb)
returns void language sql set search_path = '' as $$
  update public.saved s set data = s.data || jsonb_build_object('answer', a.answer, 'asOf', a.as_of)
  from jsonb_to_recordset(answers) as a (person uuid, key text, answer text, as_of text)
  where s.user_id = a.person and s.kind = 'company' and s.key = a.key;
$$;

revoke all on function public.member_state(text), public.set_member(text, date),
  public.members_to_tell(date, integer), public.mark_told(jsonb)
  from public, anon, authenticated;
grant execute on function public.member_state(text), public.set_member(text, date),
  public.members_to_tell(date, integer), public.mark_told(jsonb) to service_role;
