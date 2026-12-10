-- Local Guy: Voice of the locals
-- Supabase schema (NOT YET APPLIED). Apply once a Supabase project is chosen.
--
-- Rules enforced in the database, not just the app:
--   * One account per mobile number (auth.users.phone is unique; profiles.phone UNIQUE)
--   * Only OTP-verified users can post, respond, vote or chat (phone_confirmed_at IS NOT NULL)
--   * One vote per user per item; owners cannot vote for their own business
--   * Businesses are invisible until an admin approves them (target: within 3 days)

create extension if not exists postgis;

-- ---------- helpers ----------

create or replace function public.is_verified() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from auth.users u where u.id = auth.uid() and u.phone_confirmed_at is not null);
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

-- ---------- profiles ----------

create type public.category as enum ('food','stays','shops','transport','medical','services','events','tips');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  phone text not null unique,                       -- one account per mobile number
  name text not null check (char_length(name) between 2 and 40),
  bio text not null default '' check (char_length(bio) <= 160),
  avatar_url text,
  area text not null,
  location geography(point, 4326) not null,
  interests public.category[] not null default '{}',
  notify_responses boolean not null default true,
  is_admin boolean not null default false,          -- set only via SQL / service role
  created_at timestamptz not null default now()
);

-- Phone is copied from the verified auth record, never typed by the client.
create or replace function public.profiles_set_phone() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  select u.phone into new.phone from auth.users u where u.id = new.id and u.phone_confirmed_at is not null;
  if new.phone is null then raise exception 'Phone must be OTP-verified before creating a profile'; end if;
  if tg_op = 'UPDATE' then new.is_admin := old.is_admin; end if;   -- clients can't promote themselves
  return new;
end $$;
create trigger profiles_set_phone before insert or update on public.profiles
  for each row execute function public.profiles_set_phone();

alter table public.profiles enable row level security;
create policy "profiles readable by verified users" on public.profiles for select using (public.is_verified());
create policy "create own profile" on public.profiles for insert with check (id = auth.uid() and not is_admin);
create policy "update own profile" on public.profiles for update using (id = auth.uid());

-- Public view hides phone numbers from everyone but the owner.
create view public.public_profiles with (security_invoker = true) as
  select id, name, bio, avatar_url, area, location, interests, created_at from public.profiles;

-- ---------- community: posts, responses, votes ----------

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('question','share')),
  body text not null check (char_length(body) between 10 and 500),
  category public.category not null,
  area text not null,
  location geography(point, 4326) not null,
  score integer not null default 0,                 -- maintained by trigger
  created_at timestamptz not null default now()
);
create index posts_location_idx on public.posts using gist (location);
create index posts_score_idx on public.posts (score desc, created_at desc);

create table public.responses (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 2 and 600),
  score integer not null default 0,
  created_at timestamptz not null default now()
);
create index responses_rank_idx on public.responses (post_id, score desc, created_at asc);

create table public.post_votes (
  post_id uuid references public.posts(id) on delete cascade,
  voter_id uuid references public.profiles(id) on delete cascade,
  value smallint not null check (value in (-1, 1)),
  primary key (post_id, voter_id)                   -- one vote per person
);

create table public.response_votes (
  response_id uuid references public.responses(id) on delete cascade,
  voter_id uuid references public.profiles(id) on delete cascade,
  value smallint not null check (value in (-1, 1)),
  primary key (response_id, voter_id)
);

create or replace function public.recount_post_score() returns trigger
language plpgsql security definer set search_path = public as $$
declare pid uuid := coalesce(new.post_id, old.post_id);
begin
  update public.posts set score = coalesce((select sum(value) from public.post_votes where post_id = pid), 0) where id = pid;
  return null;
end $$;
create trigger post_votes_score after insert or update or delete on public.post_votes
  for each row execute function public.recount_post_score();

create or replace function public.recount_response_score() returns trigger
language plpgsql security definer set search_path = public as $$
declare rid uuid := coalesce(new.response_id, old.response_id);
begin
  update public.responses set score = coalesce((select sum(value) from public.response_votes where response_id = rid), 0) where id = rid;
  return null;
end $$;
create trigger response_votes_score after insert or update or delete on public.response_votes
  for each row execute function public.recount_response_score();

alter table public.posts enable row level security;
alter table public.responses enable row level security;
alter table public.post_votes enable row level security;
alter table public.response_votes enable row level security;

create policy "read posts" on public.posts for select using (public.is_verified());
create policy "create posts" on public.posts for insert with check (public.is_verified() and author_id = auth.uid());
create policy "delete own posts" on public.posts for delete using (author_id = auth.uid() or public.is_admin());

create policy "read responses" on public.responses for select using (public.is_verified());
create policy "create responses" on public.responses for insert with check (public.is_verified() and author_id = auth.uid());
create policy "delete own responses" on public.responses for delete using (author_id = auth.uid() or public.is_admin());

create policy "read post votes" on public.post_votes for select using (voter_id = auth.uid());
create policy "cast post vote" on public.post_votes for insert with check (public.is_verified() and voter_id = auth.uid());
create policy "change post vote" on public.post_votes for update using (voter_id = auth.uid());
create policy "remove post vote" on public.post_votes for delete using (voter_id = auth.uid());

create policy "read response votes" on public.response_votes for select using (voter_id = auth.uid());
create policy "cast response vote" on public.response_votes for insert with check (public.is_verified() and voter_id = auth.uid());
create policy "change response vote" on public.response_votes for update using (voter_id = auth.uid());
create policy "remove response vote" on public.response_votes for delete using (voter_id = auth.uid());

-- ---------- businesses ----------

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles(id) on delete cascade,  -- null = public place listed by Local Guy
  name text not null check (char_length(name) between 3 and 60),
  category public.category not null,
  description text not null check (char_length(description) between 20 and 500),
  phone text,
  address text not null,
  area text not null,
  location geography(point, 4326) not null,         -- pinned on site by the owner
  hours text not null default '',
  subcategory text,                                 -- detailed category, e.g. 'chaat' under food
  gstin text check (gstin is null or gstin ~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$'),  -- optional
  photo_urls text[] not null default '{}',
  is_public_place boolean not null default false,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  submitted_at timestamptz not null default now(),
  review_due_at timestamptz not null default now() + interval '3 days',
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles(id),
  reject_reason text,
  vote_count integer not null default 0             -- maintained by trigger
);
create index businesses_location_idx on public.businesses using gist (location);
create index businesses_rank_idx on public.businesses (status, category, vote_count desc);
create unique index businesses_unique_name_area on public.businesses (lower(name), area) where status <> 'rejected';

-- Owners can't approve themselves: any owner edit resets status to pending.
create or replace function public.businesses_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then
    if new.status <> old.status then new.reviewed_at := now(); new.reviewed_by := auth.uid(); end if;
    return new;
  end if;
  new.status := 'pending';
  new.submitted_at := now();
  new.review_due_at := now() + interval '3 days';
  new.reviewed_at := null; new.reviewed_by := null; new.reject_reason := null;
  new.vote_count := old.vote_count;
  return new;
end $$;
create trigger businesses_guard before update on public.businesses
  for each row execute function public.businesses_guard();

create table public.business_votes (
  business_id uuid references public.businesses(id) on delete cascade,
  voter_id uuid references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (business_id, voter_id)               -- one verified vote per person
);

create or replace function public.business_vote_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare b public.businesses;
begin
  select * into b from public.businesses where id = new.business_id;
  if b.owner_id = new.voter_id then raise exception 'Owners cannot vote for their own business'; end if;
  if b.status <> 'approved' then raise exception 'Voting opens once the business is approved'; end if;
  return new;
end $$;
create trigger business_vote_guard before insert on public.business_votes
  for each row execute function public.business_vote_guard();

create or replace function public.recount_business_votes() returns trigger
language plpgsql security definer set search_path = public as $$
declare bid uuid := coalesce(new.business_id, old.business_id);
begin
  update public.businesses set vote_count = (select count(*) from public.business_votes where business_id = bid) where id = bid;
  return null;
end $$;
create trigger business_votes_count after insert or delete on public.business_votes
  for each row execute function public.recount_business_votes();

alter table public.businesses enable row level security;
alter table public.business_votes enable row level security;

create policy "approved businesses are public to verified users" on public.businesses for select
  using (public.is_verified() and (status = 'approved' or owner_id = auth.uid() or public.is_admin()));
create policy "verified users submit businesses" on public.businesses for insert
  with check (public.is_verified() and owner_id = auth.uid() and status = 'pending' and not is_public_place);
create policy "owners edit, admins review" on public.businesses for update
  using (owner_id = auth.uid() or public.is_admin());
create policy "owners delete" on public.businesses for delete using (owner_id = auth.uid() or public.is_admin());

create policy "see own business votes" on public.business_votes for select using (voter_id = auth.uid());
create policy "verified users vote" on public.business_votes for insert with check (public.is_verified() and voter_id = auth.uid());
create policy "remove own business vote" on public.business_votes for delete using (voter_id = auth.uid());

-- ---------- customer photos (verified customers, not owners) ----------

create table public.customer_photos (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  uploader_id uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null,                       -- Supabase Storage object in the 'customer-photos' bucket
  created_at timestamptz not null default now()
);
create index customer_photos_business_idx on public.customer_photos (business_id, created_at desc);

create or replace function public.customer_photo_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare b public.businesses;
begin
  select * into b from public.businesses where id = new.business_id;
  if b.owner_id = new.uploader_id then raise exception 'Owners add photos through their listing, not as customers'; end if;
  if b.status <> 'approved' then raise exception 'Photos can be added once the business is approved'; end if;
  if (select count(*) from public.customer_photos where business_id = new.business_id and uploader_id = new.uploader_id) >= 5 then
    raise exception 'Up to 5 photos per person per business';
  end if;
  return new;
end $$;
create trigger customer_photo_guard before insert on public.customer_photos
  for each row execute function public.customer_photo_guard();

alter table public.customer_photos enable row level security;
create policy "verified users see photos" on public.customer_photos for select using (public.is_verified());
create policy "verified users add photos" on public.customer_photos for insert with check (public.is_verified() and uploader_id = auth.uid());
create policy "uploader or admin removes" on public.customer_photos for delete using (uploader_id = auth.uid() or public.is_admin());

-- ---------- enquiries & callback requests ----------

create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  from_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('callback','question')),
  message text not null default '' check (char_length(message) <= 300),
  preferred_time text not null check (preferred_time in ('now','morning','afternoon','evening')),
  share_phone boolean not null,                     -- explicit consent to show the number to this business
  status text not null default 'new' check (status in ('new','contacted','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (kind <> 'callback' or share_phone)
);
-- One open enquiry per customer per business
create unique index enquiries_one_open on public.enquiries (business_id, from_id) where status <> 'closed';

create or replace function public.is_business_owner(bid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.businesses where id = bid and owner_id = auth.uid());
$$;

alter table public.enquiries enable row level security;
create policy "customer and owner see enquiry" on public.enquiries for select
  using (from_id = auth.uid() or public.is_business_owner(business_id));
create policy "verified customers enquire" on public.enquiries for insert
  with check (public.is_verified() and from_id = auth.uid() and status = 'new' and not public.is_business_owner(business_id));
create policy "owner updates status, customer withdraws" on public.enquiries for update
  using (public.is_business_owner(business_id) or from_id = auth.uid());

-- The owner sees the customer's phone only when share_phone is true (exposed via an RPC, not the public profile view).
create or replace function public.enquiry_contact(eid uuid) returns text
language sql stable security definer set search_path = public as $$
  select p.phone from public.enquiries e join public.profiles p on p.id = e.from_id
  where e.id = eid and e.share_phone and public.is_business_owner(e.business_id);
$$;
