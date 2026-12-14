-- The funnel of the leagues: how many founded in the last 28 days got someone besides their
-- founder, and how many answered some day and kept answering.
--
-- Members are everyone who ever joined, plus the founder: one who left, or was taken out, still
-- counts, and a founder who left and came back counts once. Whoever objects to the analytics
-- leaves no fact: a league they founded is missing, and so are they as a member. A day answered is
-- a day, in Spain, on which some member answered the day of the league.
-- Run it in DBeaver, read only.
with founded as (
  select
    fact->>'leagueId' as league_id,
    identity as founder,
    fact->'dailyDilemmas' as daily_dilemmas
  from analytics_events
  where kind = 'league-founded' and occurred_at >= now() - interval '28 days'
),
joined as (
  select founded.league_id, count(distinct events.identity) as joined
  from analytics_events events
  join founded on founded.league_id = events.fact->>'leagueId'
  where events.kind = 'league-joined' and events.identity <> founded.founder
  group by 1
),
answered as (
  select
    fact->>'leagueId' as league_id,
    count(distinct (occurred_at at time zone 'Europe/Madrid')::date) as days
  from analytics_events
  where kind = 'league-answered'
  group by 1
)
select
  count(*) as leagues_founded,
  count(*) filter (where daily_dilemmas @> '["spicy"]') as with_spicy,
  count(*) filter (where coalesce(joined.joined, 0) >= 1) as with_2_members_or_more,
  count(*) filter (where coalesce(joined.joined, 0) >= 2) as with_3_members_or_more,
  round(avg(1 + coalesce(joined.joined, 0)), 1) as average_members,
  count(*) filter (where coalesce(answered.days, 0) >= 1) as answered_some_day,
  count(*) filter (where coalesce(answered.days, 0) >= 7) as answered_7_days_or_more
from founded
left join joined using (league_id)
left join answered using (league_id);
