-- A returning attendee must be able to see their own inactive membership in
-- order to reactivate it. Other attendees remain visible only while they are
-- active members of the same event.
drop policy "room members visible to room" on public.event_members;
create policy "room members visible to room" on public.event_members
for select to authenticated using (
  user_id = (select auth.uid())
  or private.is_active_event_member(event_id)
);
