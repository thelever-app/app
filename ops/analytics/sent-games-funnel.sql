-- The funnel of the sent games, and the threshold of 4 weeks after opening them: at least 60 % of
-- the members answer the 8 dilemmas before the closing.
--
-- Of the sent games closed in the last 28 days: how many members they had, how many claimed a
-- nickname and how many finished; how many closed because everyone finished and how many by their
-- deadline; the median time to close and the deadline the senders chose. Run it in DBeaver, read only.
with sent as (
  select
    fact->>'sentGameId' as sent_game_id,
    (fact->>'members')::int as members,
    (fact->>'deadlineHours')::int as deadline_hours
  from analytics_events
  where kind = 'sent-game-sent'
),
closed as (
  select distinct on (fact->>'sentGameId')
    fact->>'sentGameId' as sent_game_id,
    fact->>'by' as closed_by,
    (fact->>'msToClose')::bigint as ms_to_close
  from analytics_events
  where kind = 'sent-game-closed' and occurred_at >= now() - interval '28 days'
),
claimed as (
  select fact->>'sentGameId' as sent_game_id, count(distinct identity) as claimed
  from analytics_events
  where kind = 'sent-game-claimed'
  group by 1
),
finished as (
  select fact->>'sentGameId' as sent_game_id, count(distinct identity) as finished
  from analytics_events
  where kind = 'sent-game-finished'
  group by 1
)
select
  count(*) as sent_games_closed,
  sum(sent.members) as members,
  -- The sender claimed theirs when sending it.
  sum(sent.members) - sum(coalesce(claimed.claimed, 0)) - count(*) as never_claimed,
  sum(coalesce(finished.finished, 0)) as members_who_finished,
  round(100.0 * sum(coalesce(finished.finished, 0)) / nullif(sum(sent.members), 0), 1)
    as percent_who_finished,
  count(*) filter (where closed.closed_by = 'everyone') as closed_by_everyone,
  count(*) filter (where closed.closed_by = 'deadline') as closed_by_deadline,
  round(
    (percentile_cont(0.5) within group (order by closed.ms_to_close) / 3600000)::numeric,
    1
  ) as median_hours_to_close,
  count(*) filter (where sent.deadline_hours = 24) as deadline_24_hours,
  count(*) filter (where sent.deadline_hours = 48) as deadline_48_hours,
  count(*) filter (where sent.deadline_hours = 168) as deadline_1_week
from closed
join sent using (sent_game_id)
left join claimed using (sent_game_id)
left join finished using (sent_game_id);
