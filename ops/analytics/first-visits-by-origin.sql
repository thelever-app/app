-- Where the first visits came from: the posters of the bars, each creator, the invitation to a room
-- (ref room) or to a sent game (ref sent-game), TheLever shared from the end of a game in a room
-- (ref room-end), a dilemma a player shared (ref dilemma), the card of a result (source card, with
-- the campaign daily or dilemma), or none, and how many of those visitors went on to
-- play: in a room, a sent game, a league, or alone, the daily dilemma, one of the catalog or one
-- from its link or its page of the public web.
-- The invitations to a room say so, and the votes alone count, only since the end of December 2026;
-- those from a link or a page of the public web, only since the 29th. The link of a dilemma for
-- adults or a compromising one leads to the catalog, so its vote is kept as one of the catalog.
-- Counted over the first visits of the last 30 days. Run it in DBeaver, read only.
with visits as (
  select
    identity,
    coalesce(fact->'origin'->>'source', '(none)') as source,
    coalesce(fact->'origin'->>'campaign', '(none)') as campaign,
    coalesce(fact->'origin'->>'content', '(none)') as content,
    coalesce(fact->'origin'->>'ref', '(none)') as ref
  from analytics_events
  where kind = 'first-visit' and occurred_at >= now() - interval '30 days'
)
select
  source,
  campaign,
  content,
  ref,
  count(*) as first_visits,
  count(*) filter (
    where exists (
      select 1 from analytics_events played
      where played.identity = visits.identity
        and played.kind in (
          'room-created', 'room-joined', 'sent-game-sent', 'sent-game-claimed',
          'sent-game-finished', 'sent-game-shared', 'league-founded', 'league-joined',
          'league-answered', 'league-reminded', 'daily-voted-alone', 'catalog-voted-alone',
          'dilemma-voted-alone'
        )
    )
  ) as went_on_to_play
from visits
group by source, campaign, content, ref
order by first_visits desc;
