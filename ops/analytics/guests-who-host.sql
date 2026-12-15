-- The loop between the ways to play: of who played as a guest, in the room of someone else or in a
-- game someone else sent, how many then created a room or sent a game of their own.
--
-- Guests counted by the first time they were one, in the last 30 days; what they hosted, by the
-- way they were a guest first and the way they hosted first. The sent games that carry the dilemma
-- of a result say which one. Run it in DBeaver, read only.
with guests as (
  select distinct on (identity)
    identity,
    occurred_at as guest_at,
    case kind when 'room-joined' then 'room' else 'sent-game' end as guest_in
  from analytics_events
  where kind in ('room-joined', 'sent-game-claimed')
  order by identity, occurred_at
),
first_hosted as (
  select distinct on (guests.identity)
    guests.identity,
    case hosted.kind when 'room-created' then 'room' else 'sent-game' end as hosted_in,
    hosted.fact->>'fromDilemma' as from_dilemma
  from guests
  join analytics_events hosted
    on hosted.identity = guests.identity
    and hosted.kind in ('room-created', 'sent-game-sent')
    and hosted.occurred_at > guests.guest_at
  order by guests.identity, hosted.occurred_at
)
select
  guests.guest_in,
  count(*) as guests,
  count(first_hosted.identity) as hosted_later,
  round(1.0 * count(first_hosted.identity) / nullif(count(*), 0), 3) as share_who_host,
  count(*) filter (where first_hosted.hosted_in = 'room') as first_hosted_a_room,
  count(*) filter (where first_hosted.hosted_in = 'sent-game') as first_sent_a_game,
  count(*) filter (where first_hosted.from_dilemma = 'daily') as with_the_daily_dilemma,
  count(*) filter (where first_hosted.from_dilemma = 'room') as with_a_dilemma_of_a_room,
  count(*) filter (where first_hosted.from_dilemma = 'sent-game') as with_a_dilemma_of_a_sent_game
from guests
left join first_hosted on first_hosted.identity = guests.identity
where guests.guest_at >= now() - interval '30 days'
group by guests.guest_in
order by guests.guest_in;
