-- Revoke legacy automatic grants. RLS does not protect operations such as
-- TRUNCATE, so browser roles receive only the operations the app requires.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

alter default privileges for role postgres in schema public
  revoke select, insert, update, delete, truncate, references, trigger on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke usage, select, update on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke execute on functions from public, anon, authenticated;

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

-- Keep RLS-only helpers outside the exposed API schema. They remain executable
-- by authenticated queries when policies evaluate, but are not RPC endpoints.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

alter function public.is_active_event_member(uuid, uuid) set schema private;
alter function public.is_conversation_member(uuid, uuid) set schema private;
alter function public.can_access_realtime_topic(text) set schema private;

create or replace function private.is_active_event_member(target_event uuid, target_user uuid default auth.uid())
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.event_members where event_id = target_event and user_id = target_user and status = 'active');
$$;

create or replace function private.is_conversation_member(target_conversation uuid, target_user uuid default auth.uid())
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.conversation_members where conversation_id = target_conversation and user_id = target_user);
$$;

create or replace function private.can_access_realtime_topic(topic text)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare resource_id uuid;
begin
  if topic like 'conversation:%' then
    resource_id := split_part(topic, ':', 2)::uuid;
    return private.is_conversation_member(resource_id, auth.uid());
  end if;
  return false;
exception when invalid_text_representation then return false;
end $$;

grant execute on function private.is_active_event_member(uuid, uuid) to authenticated;
grant execute on function private.is_conversation_member(uuid, uuid) to authenticated;
grant execute on function private.can_access_realtime_topic(text) to authenticated;

-- This is the one intentional browser RPC. It validates the caller and both
-- memberships before its elevated writes.
create or replace function public.get_or_create_direct_conversation(target_event uuid, other_user uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  user_a uuid;
  user_b uuid;
  result_id uuid;
begin
  if me is null or me = other_user then raise exception 'invalid conversation participants'; end if;
  if not private.is_active_event_member(target_event, me) or not private.is_active_event_member(target_event, other_user) then raise exception 'participants must share an active event'; end if;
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
grant execute on function public.get_or_create_direct_conversation(uuid, uuid) to authenticated;

-- Lock down platform and trigger-only helpers.
alter function public.set_updated_at() set search_path = '';
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.broadcast_message_change() from public, anon, authenticated;
revoke all on function public.rls_auto_enable() from public, anon, authenticated;

-- Avoid re-evaluating JWT extraction for every candidate row.
drop policy "owners create events" on public.events;
create policy "owners create events" on public.events for insert to authenticated with check (
  owner_id = (select auth.uid())
  and (((select auth.jwt())->>'is_anonymous')::boolean is false)
);

-- Remove overlapping SELECT policies while keeping the same write behavior.
drop policy "members manage own tags" on public.profile_tags;
create policy "members insert own tags" on public.profile_tags for insert to authenticated with check (
  user_id = (select auth.uid()) and private.is_active_event_member(event_id)
);
create policy "members update own tags" on public.profile_tags for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and private.is_active_event_member(event_id));
create policy "members delete own tags" on public.profile_tags for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy "users manage own blocks" on public.blocks;
create policy "users create own blocks" on public.blocks for insert to authenticated
  with check (blocker_id = (select auth.uid()));
create policy "users delete own blocks" on public.blocks for delete to authenticated
  using (blocker_id = (select auth.uid()));

-- Cover foreign keys used by deletes and membership lookups.
create index blocks_blocked_idx on public.blocks (blocked_id);
create index conversations_created_by_idx on public.conversations (created_by);
create index conversations_direct_user_a_idx on public.conversations (direct_user_a) where direct_user_a is not null;
create index conversations_direct_user_b_idx on public.conversations (direct_user_b) where direct_user_b is not null;
create index events_owner_idx on public.events (owner_id);
create index introductions_match_idx on public.introductions (match_id) where match_id is not null;
create index introductions_updated_by_idx on public.introductions (updated_by) where updated_by is not null;
create index introductions_user_a_idx on public.introductions (user_a);
create index introductions_user_b_idx on public.introductions (user_b);
create index matches_user_a_idx on public.matches (user_a);
create index matches_user_b_idx on public.matches (user_b);
create index reports_event_idx on public.reports (event_id);
create index reports_reporter_idx on public.reports (reporter_id);
