-- The reminders of the sent games: how many times the members reminded the group who is missing or
-- told it the result is ready, and how many nicknames were claimed in the 2 hours after a reminder.
-- Since the end of December 2026 a reminder or a result counts only when the player really shares or
-- copies it; before, closing the menu to share without choosing anything counted too, so the numbers
-- drop there without a change of use. Over the last 28 days. Run it in DBeaver, read only.
with shared as (
  select fact->>'sentGameId' as sent_game_id, fact->>'what' as what, occurred_at
  from analytics_events
  where kind = 'sent-game-shared' and occurred_at >= now() - interval '28 days'
),
claimed as (
  select fact->>'sentGameId' as sent_game_id, occurred_at
  from analytics_events
  where kind = 'sent-game-claimed'
)
select
  count(*) filter (where what = 'reminder') as reminders,
  count(*) filter (where what = 'result') as results_shared,
  (
    select count(*) from claimed
    where exists (
      select 1 from shared
      where shared.what = 'reminder'
        and shared.sent_game_id = claimed.sent_game_id
        and claimed.occurred_at > shared.occurred_at
        and claimed.occurred_at <= shared.occurred_at + interval '2 hours'
    )
  ) as claimed_within_2_hours_of_a_reminder
from shared;
