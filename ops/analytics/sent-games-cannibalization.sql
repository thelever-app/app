-- Whether the sent games take players away from the rooms played at once, and its threshold of 4
-- weeks after opening them: the rooms do not drop more than 20 % unless all the games go up.
--
-- By week: rooms created, sent games sent, how many senders also created a room that week, and how
-- many who came in through a sent game later created a room. Run it in DBeaver, read only.
with weeks as (
  select date_trunc('week', occurred_at) as week, kind, identity
  from analytics_events
  where kind in ('room-created', 'sent-game-sent', 'sent-game-claimed')
    and occurred_at >= now() - interval '12 weeks'
)
select
  week,
  count(*) filter (where kind = 'room-created') as rooms_created,
  count(*) filter (where kind = 'sent-game-sent') as sent_games,
  count(distinct identity) filter (
    where kind = 'sent-game-sent' and exists (
      select 1 from weeks other
      where other.week = weeks.week and other.identity = weeks.identity and other.kind = 'room-created'
    )
  ) as senders_who_created_a_room,
  count(distinct identity) filter (
    where kind = 'sent-game-claimed' and exists (
      select 1 from analytics_events later
      where later.identity = weeks.identity and later.kind = 'room-created'
        and date_trunc('week', later.occurred_at) >= weeks.week
    )
  ) as members_who_later_created_a_room
from weeks
group by week
order by week;
