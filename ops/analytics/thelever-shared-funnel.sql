-- The funnel of «Compartir TheLever», by the day, in Spain, of the last 28 days: the players who
-- reached the end of a game in a room they did not create, who are offered it; how many of them
-- chose to share TheLever, and how it ended on their device, sent with the share sheet, copied,
-- closed or refused by the browser; and the first visits that came from that link (ref room-end),
-- with how many of those visitors went on to play.
--
-- A day goes from 06:00 to 06:00 of the next one: a room that plays past midnight, as on New Year's
-- Eve, counts once, on the day it began.
--
-- Who is offered it is who was not the host when the end of the game opened, which the analytics
-- does not keep: who created the room stands for the host, so a player who took the role of a host
-- who left counts as offered, and so does whoever left the room before the end of the game: the
-- share who chose is a floor. The first visits count on the day they came, whoever sent the link.
-- Whoever objects to the analytics leaves no fact. Counted since the end of December 2026.
-- Run it in DBeaver, read only.
with days as (
  select
    identity,
    kind,
    fact,
    (occurred_at at time zone 'Europe/Madrid' - interval '6 hours')::date as day
  from analytics_events
  where kind in ('game-ended', 'thelever-shared', 'first-visit')
    and occurred_at >= (
      (now() at time zone 'Europe/Madrid' - interval '6 hours')::date - 28 + time '06:00'
    ) at time zone 'Europe/Madrid'
),
offered as (
  select distinct days.day, days.identity
  from days
  where days.kind = 'game-ended'
    and not exists (
      select 1 from analytics_events created
      where created.kind = 'room-created'
        and created.identity = days.identity
        and created.fact->>'roomId' = days.fact->>'roomId'
    )
),
offered_by_day as (
  select day, count(*) as players_offered
  from offered
  group by day
),
chosen_by_day as (
  select
    day,
    count(distinct identity) as players_who_chose,
    count(*) as times_chosen,
    count(*) filter (where fact->>'outcome' = 'shared') as sent_with_the_share_sheet,
    count(*) filter (where fact->>'outcome' = 'copied') as copied,
    count(*) filter (where fact->>'outcome' = 'dismissed') as share_sheet_closed,
    count(*) filter (where fact->>'outcome' = 'refused') as copy_refused
  from days
  where kind = 'thelever-shared'
  group by day
),
visits_by_day as (
  select
    day,
    count(*) as first_visits,
    count(*) filter (
      where exists (
        select 1 from analytics_events played
        where played.identity = days.identity
          and played.kind in (
            'room-created', 'room-joined', 'sent-game-sent', 'sent-game-claimed',
            'sent-game-finished', 'league-founded', 'league-joined', 'league-answered',
            'daily-voted-alone', 'catalog-voted-alone', 'dilemma-voted-alone'
          )
      )
    ) as went_on_to_play,
    count(*) filter (
      where exists (
        select 1 from analytics_events created
        where created.identity = days.identity and created.kind = 'room-created'
      )
    ) as created_a_room
  from days
  where kind = 'first-visit' and fact->'origin'->>'ref' = 'room-end'
  group by day
)
select
  day,
  coalesce(players_offered, 0) as players_offered,
  coalesce(players_who_chose, 0) as players_who_chose,
  round(1.0 * coalesce(players_who_chose, 0) / nullif(players_offered, 0), 3) as share_who_chose,
  coalesce(times_chosen, 0) as times_chosen,
  coalesce(sent_with_the_share_sheet, 0) as sent_with_the_share_sheet,
  coalesce(copied, 0) as copied,
  coalesce(share_sheet_closed, 0) as share_sheet_closed,
  coalesce(copy_refused, 0) as copy_refused,
  coalesce(first_visits, 0) as first_visits,
  coalesce(went_on_to_play, 0) as went_on_to_play,
  coalesce(created_a_room, 0) as created_a_room
from offered_by_day
full join chosen_by_day using (day)
full join visits_by_day using (day)
order by day;
