-- The funnel of «Seguir mañana», by the day, in Spain, of the last 28 days: the games in a room that
-- reached their end and the rooms they were played in; the games sent for tomorrow from there, and
-- those whose link was shared or copied at once; their members besides the sender, how many opened
-- the game and how many finished it; and how many of the senders finished it too.
--
-- A day goes from 06:00 to 06:00 of the next one: a room that plays past midnight, as on New Year's
-- Eve, counts once, on the day it began.
--
-- What the members do counts on the day the game was sent, whenever they do it: the last two days
-- are still filling in. Whoever objects to the analytics leaves no fact. Run it in DBeaver, read only.
with ended as (
  select
    fact->>'gameId' as game_id,
    fact->>'roomId' as room_id,
    (min(occurred_at) at time zone 'Europe/Madrid' - interval '6 hours')::date as day
  from analytics_events
  where kind = 'game-ended'
  group by 1, 2
),
ended_by_day as (
  select day, count(*) as games, count(distinct room_id) as rooms
  from ended
  group by day
),
sent as (
  select
    fact->>'sentGameId' as sent_game_id,
    identity as sender,
    (fact->>'members')::int as members,
    (occurred_at at time zone 'Europe/Madrid' - interval '6 hours')::date as day
  from analytics_events
  where kind = 'sent-game-sent' and (fact->>'fromRoom')::boolean
),
done as (
  select
    sent.sent_game_id,
    count(distinct events.identity) filter (
      where events.kind = 'sent-game-claimed' and events.identity <> sent.sender
    ) as opened,
    count(distinct events.identity) filter (
      where events.kind = 'sent-game-finished' and events.identity <> sent.sender
    ) as finished,
    bool_or(events.kind = 'sent-game-finished' and events.identity = sent.sender)
      as sender_finished,
    bool_or(events.kind = 'sent-game-shared' and events.fact->>'what' = 'invitation') as shared
  from sent
  join analytics_events events
    on events.fact->>'sentGameId' = sent.sent_game_id
    and events.kind in ('sent-game-claimed', 'sent-game-finished', 'sent-game-shared')
  group by sent.sent_game_id
),
sent_by_day as (
  select
    sent.day,
    count(*) as sent,
    count(*) filter (where done.shared) as shared,
    sum(sent.members - 1) as members,
    coalesce(sum(done.opened), 0) as opened,
    coalesce(sum(done.finished), 0) as finished,
    count(*) filter (where done.sender_finished) as senders_who_finished
  from sent
  left join done using (sent_game_id)
  group by sent.day
)
select
  day,
  coalesce(ended_by_day.games, 0) as room_games_ended,
  coalesce(ended_by_day.rooms, 0) as rooms_with_a_game_ended,
  coalesce(sent_by_day.sent, 0) as sent_for_tomorrow,
  round(100.0 * sent_by_day.sent / nullif(ended_by_day.rooms, 0), 1) as percent_of_rooms_that_send,
  coalesce(sent_by_day.shared, 0) as links_shared,
  coalesce(sent_by_day.members, 0) as members_besides_the_sender,
  coalesce(sent_by_day.opened, 0) as members_who_opened,
  coalesce(sent_by_day.finished, 0) as members_who_finished,
  round(100.0 * sent_by_day.finished / nullif(sent_by_day.members, 0), 1)
    as percent_of_members_who_finished,
  coalesce(sent_by_day.senders_who_finished, 0) as senders_who_finished
from ended_by_day
full join sent_by_day using (day)
where day >= (now() at time zone 'Europe/Madrid' - interval '6 hours')::date - 28
order by day;
