-- Repeating and spreading the sent games, and the thresholds of 4 weeks after opening them: more
-- than 0.3 new sent games per sent game and more than 30 % of groups that come back.
--
-- Of the sent games sent between 58 and 30 days ago, so each had its 30 days: how many led to
-- another one, sent with «Enviar otra al grupo» by one of its members within 30 days, and how
-- many members later sent one of their own. The first visits that came from the link of a sent
-- game are in first-visits-by-origin.sql, with origin ref = sent-game. Run it in DBeaver, read only.
with sent as (
  select identity, fact->>'sentGameId' as sent_game_id, occurred_at,
    (fact->>'fromAnother')::boolean as from_another
  from analytics_events
  where kind = 'sent-game-sent'
),
members as (
  select fact->>'sentGameId' as sent_game_id, identity
  from analytics_events
  where kind = 'sent-game-claimed'
  union
  select sent_game_id, identity from sent
),
window_games as (
  select * from sent
  where occurred_at >= now() - interval '58 days' and occurred_at < now() - interval '30 days'
)
select
  count(*) as sent_games,
  count(*) filter (
    where exists (
      select 1 from sent later
      join members on members.identity = later.identity
        and members.sent_game_id = window_games.sent_game_id
      where later.from_another
        and later.occurred_at > window_games.occurred_at
        and later.occurred_at <= window_games.occurred_at + interval '30 days'
    )
  ) as groups_that_came_back,
  (
    select count(*) from sent later
    where later.occurred_at >= now() - interval '58 days'
      and exists (
        select 1 from members
        join window_games on window_games.sent_game_id = members.sent_game_id
        where members.identity = later.identity
          and members.identity <> window_games.identity
          and later.occurred_at > window_games.occurred_at
      )
  ) as sent_by_members_of_another
from window_games;
