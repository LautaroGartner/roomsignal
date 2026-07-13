-- Common Ground production schema
-- Apply with `supabase db push` or paste into the Supabase SQL editor.

create extension if not exists pgcrypto;

create type public.event_status as enum ('draft', 'live', 'ended', 'deleted');
create type public.member_status as enum ('active', 'left', 'removed');
create type public.introduction_status as enum ('suggested', 'messaged', 'met', 'dismissed');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80),
  headline text not null default '' check (char_length(headline) <= 120),
  building text not null default '' check (char_length(building) <= 500),
  offering text not null default '' check (char_length(offering) <= 500),
  seeking text not null default '' check (char_length(seeking) <= 500),
  event_goal text not null default '' check (char_length(event_goal) <= 300),
  linkedin_url text check (linkedin_url is null or char_length(linkedin_url) <= 300),
  avatar_url text check (avatar_url is null or char_length(avatar_url) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete restrict,
  name text not null check (char_length(name) between 1 and 120),
  join_code text not null unique check (join_code ~ '^[A-Z0-9-]{4,32}$'),
  status public.event_status not null default 'draft',
  starts_at timestamptz,
  ends_at timestamptz,
  retention_days integer not null default 14 check (retention_days between 1 and 90),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.event_members (
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status public.member_status not null default 'active',
  is_host boolean not null default false,
  is_available boolean not null default true,
  joined_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

create table public.profile_tags (
  event_id uuid not null,
  user_id uuid not null,
  kind text not null check (kind in ('building', 'offering', 'seeking', 'goal')),
  tag text not null check (char_length(tag) between 1 and 60),
  created_at timestamptz not null default now(),
  primary key (event_id, user_id, kind, tag),
  foreign key (event_id, user_id) references public.event_members(event_id, user_id) on delete cascade
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_a uuid not null references auth.users(id) on delete cascade,
  user_b uuid not null references auth.users(id) on delete cascade,
  score smallint not null check (score between 0 and 100),
  explanation text not null check (char_length(explanation) <= 500),
  reasons jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (user_a < user_b),
  unique (event_id, user_a, user_b),
  foreign key (event_id, user_a) references public.event_members(event_id, user_id) on delete cascade,
  foreign key (event_id, user_b) references public.event_members(event_id, user_id) on delete cascade
);

create table public.introductions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  match_id uuid references public.matches(id) on delete set null,
  user_a uuid not null references auth.users(id) on delete cascade,
  user_b uuid not null references auth.users(id) on delete cascade,
  status public.introduction_status not null default 'suggested',
  met_at timestamptz,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (user_a < user_b),
  unique (event_id, user_a, user_b)
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  direct_user_a uuid references auth.users(id) on delete cascade,
  direct_user_b uuid references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((direct_user_a is null and direct_user_b is null) or direct_user_a < direct_user_b)
);

create table public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  last_read_at timestamptz,
  muted boolean not null default false,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  deleted_at timestamptz
);

create table public.blocks (
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reported_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (char_length(reason) between 1 and 500),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  check (reporter_id <> reported_id)
);

-- Foreign-key and hot-path indexes.
create index event_members_user_active_idx on public.event_members (user_id, event_id) where status = 'active';
create index profile_tags_event_kind_tag_idx on public.profile_tags (event_id, kind, tag);
create index matches_user_a_score_idx on public.matches (event_id, user_a, score desc);
create index matches_user_b_score_idx on public.matches (event_id, user_b, score desc);
create index introductions_event_status_idx on public.introductions (event_id, status);
create index conversations_event_updated_idx on public.conversations (event_id, updated_at desc);
create unique index conversations_direct_pair_idx on public.conversations (event_id, direct_user_a, direct_user_b) where direct_user_a is not null;
create index conversation_members_user_idx on public.conversation_members (user_id, conversation_id);
create index messages_conversation_created_idx on public.messages (conversation_id, created_at desc);
create index messages_sender_idx on public.messages (sender_id);
create index reports_reported_idx on public.reports (reported_id, created_at desc);

create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger events_updated_at before update on public.events for each row execute function public.set_updated_at();
create trigger matches_updated_at before update on public.matches for each row execute function public.set_updated_at();
create trigger introductions_updated_at before update on public.introductions for each row execute function public.set_updated_at();
create trigger conversations_updated_at before update on public.conversations for each row execute function public.set_updated_at();

create or replace function public.is_active_event_member(target_event uuid, target_user uuid default auth.uid())
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.event_members where event_id = target_event and user_id = target_user and status = 'active');
$$;
revoke all on function public.is_active_event_member(uuid, uuid) from public;
grant execute on function public.is_active_event_member(uuid, uuid) to authenticated;

create or replace function public.is_conversation_member(target_conversation uuid, target_user uuid default auth.uid())
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.conversation_members where conversation_id = target_conversation and user_id = target_user);
$$;
revoke all on function public.is_conversation_member(uuid, uuid) from public;
grant execute on function public.is_conversation_member(uuid, uuid) to authenticated;

alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.event_members enable row level security;
alter table public.profile_tags enable row level security;
alter table public.matches enable row level security;
alter table public.introductions enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;

create policy "profiles visible to shared rooms" on public.profiles for select to authenticated using (
  id = (select auth.uid()) or exists (
    select 1 from public.event_members mine join public.event_members theirs using (event_id)
    where mine.user_id = (select auth.uid()) and mine.status = 'active' and theirs.user_id = profiles.id and theirs.status = 'active'
  )
);
create policy "users create own profile" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "users update own profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "live event discoverable by code" on public.events for select to authenticated using (status = 'live' or owner_id = (select auth.uid()) or public.is_active_event_member(id));
create policy "owners create events" on public.events for insert to authenticated with check (owner_id = (select auth.uid()) and (select (auth.jwt()->>'is_anonymous')::boolean) is false);
create policy "owners update events" on public.events for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

create policy "room members visible to room" on public.event_members for select to authenticated using (public.is_active_event_member(event_id));
create policy "users join live events" on public.event_members for insert to authenticated with check (user_id = (select auth.uid()) and exists(select 1 from public.events where id = event_id and status = 'live'));
create policy "members update own presence" on public.event_members for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "tags visible to room" on public.profile_tags for select to authenticated using (public.is_active_event_member(event_id));
create policy "members manage own tags" on public.profile_tags for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and public.is_active_event_member(event_id));

create policy "matches visible to participants" on public.matches for select to authenticated using (user_a = (select auth.uid()) or user_b = (select auth.uid()));
create policy "introductions visible to participants" on public.introductions for select to authenticated using (user_a = (select auth.uid()) or user_b = (select auth.uid()));
create policy "participants update introductions" on public.introductions for update to authenticated using (user_a = (select auth.uid()) or user_b = (select auth.uid())) with check (user_a = (select auth.uid()) or user_b = (select auth.uid()));

create policy "conversations visible to members" on public.conversations for select to authenticated using (public.is_conversation_member(id));
create policy "room members create conversations" on public.conversations for insert to authenticated with check (created_by = (select auth.uid()) and public.is_active_event_member(event_id));
create policy "conversation roster visible to members" on public.conversation_members for select to authenticated using (public.is_conversation_member(conversation_id));
create policy "conversation creator adds members" on public.conversation_members for insert to authenticated with check (exists(select 1 from public.conversations where id = conversation_id and created_by = (select auth.uid())));
create policy "members update own read state" on public.conversation_members for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "messages visible to conversation" on public.messages for select to authenticated using (public.is_conversation_member(conversation_id));
create policy "members send messages" on public.messages for insert to authenticated with check (
  sender_id = (select auth.uid()) and public.is_conversation_member(conversation_id) and not exists(
    select 1 from public.conversation_members peer join public.blocks b on
      (b.blocker_id = sender_id and b.blocked_id = peer.user_id) or (b.blocked_id = sender_id and b.blocker_id = peer.user_id)
    where peer.conversation_id = messages.conversation_id and peer.user_id <> sender_id
  )
);
create policy "sender can soft-delete" on public.messages for update to authenticated using (sender_id = (select auth.uid())) with check (sender_id = (select auth.uid()));

create policy "users see own blocks" on public.blocks for select to authenticated using (blocker_id = (select auth.uid()));
create policy "users manage own blocks" on public.blocks for all to authenticated using (blocker_id = (select auth.uid())) with check (blocker_id = (select auth.uid()));
create policy "users create reports" on public.reports for insert to authenticated with check (reporter_id = (select auth.uid()) and public.is_active_event_member(event_id));
create policy "users see own reports" on public.reports for select to authenticated using (reporter_id = (select auth.uid()));

create or replace function public.get_or_create_direct_conversation(target_event uuid, other_user uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  user_a uuid;
  user_b uuid;
  result_id uuid;
begin
  if me is null or me = other_user then raise exception 'invalid conversation participants'; end if;
  if not public.is_active_event_member(target_event, me) or not public.is_active_event_member(target_event, other_user) then raise exception 'participants must share an active event'; end if;
  if exists(select 1 from public.blocks where (blocker_id = me and blocked_id = other_user) or (blocker_id = other_user and blocked_id = me)) then raise exception 'conversation unavailable'; end if;
  user_a := least(me, other_user); user_b := greatest(me, other_user);
  perform pg_advisory_xact_lock(hashtextextended(target_event::text || user_a::text || user_b::text, 0));
  select id into result_id from public.conversations where event_id = target_event and direct_user_a = user_a and direct_user_b = user_b;
  if result_id is null then
    insert into public.conversations(event_id, created_by, direct_user_a, direct_user_b) values(target_event, me, user_a, user_b) returning id into result_id;
    insert into public.conversation_members(conversation_id, user_id) values(result_id, me), (result_id, other_user);
  end if;
  return result_id;
end $$;
revoke all on function public.get_or_create_direct_conversation(uuid, uuid) from public;
grant execute on function public.get_or_create_direct_conversation(uuid, uuid) to authenticated;

-- Broadcast persisted changes over private topics. Realtime authorization is added below.
create or replace function public.broadcast_message_change() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform realtime.broadcast_changes('conversation:' || coalesce(new.conversation_id, old.conversation_id)::text, case when tg_op = 'INSERT' then 'message_created' else lower(tg_op) end, tg_op, tg_table_name, tg_table_schema, new, old);
  return coalesce(new, old);
end $$;
create trigger messages_broadcast after insert or update or delete on public.messages for each row execute function public.broadcast_message_change();

create or replace function public.can_access_realtime_topic(topic text)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare resource_id uuid;
begin
  if topic like 'conversation:%' then
    resource_id := split_part(topic, ':', 2)::uuid;
    return public.is_conversation_member(resource_id, auth.uid());
  end if;
  return false;
exception when invalid_text_representation then return false;
end $$;
revoke all on function public.can_access_realtime_topic(text) from public;
grant execute on function public.can_access_realtime_topic(text) to authenticated;

create policy "conversation members receive broadcasts" on realtime.messages for select to authenticated using (
  realtime.messages.extension = 'broadcast'
  and public.can_access_realtime_topic((select realtime.topic()))
);

-- The project disables automatic Data API grants. Expose only the operations
-- backed by the RLS policies above.
grant usage on schema public to authenticated;
grant usage on type public.event_status, public.member_status, public.introduction_status to authenticated;
grant select, insert, update on table public.profiles to authenticated;
grant select, insert, update on table public.events to authenticated;
grant select, insert, update on table public.event_members to authenticated;
grant select, insert, update, delete on table public.profile_tags to authenticated;
grant select on table public.matches to authenticated;
grant select, update on table public.introductions to authenticated;
grant select, insert on table public.conversations to authenticated;
grant select, insert, update on table public.conversation_members to authenticated;
grant select, insert, update on table public.messages to authenticated;
grant select, insert, delete on table public.blocks to authenticated;
grant select, insert on table public.reports to authenticated;

-- Trigger-only helpers are not public API endpoints.
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.broadcast_message_change() from public, anon, authenticated;

-- Seed an event after creating a permanent host account:
-- insert into public.events(owner_id, name, join_code, status) values ('HOST_UUID', 'Café Cursor Rosario', 'ROSARIO-26', 'live');
