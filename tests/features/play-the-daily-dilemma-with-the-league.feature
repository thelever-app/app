Feature: Play the daily dilemma with the league
  As a player
  I want to play the daily dilemma every day with my league, guessing what each one votes
  So that we have a reason to play together every day and find out who knows us best

  Background:
    Given a device that has completed the first access
    And today's dilemma comes from the general catalog

  Rule: Creating and joining a league

    @ui
    Scenario: The player creates a league from the daily dilemma
      Given the player is in no league
      When the player chooses to play today's dilemma with the league
      And creates the league "Los del insti" as "Ana"
      Then "Ana" is the only member of "Los del insti"
      And the share sheet opens with the invitation and the link of the league

    @ui
    Scenario: A player joins a league from its link
      Given the league "Los del insti" of "Ana"
      When the player opens the link of the league
      And joins as "Luis"
      Then "Ana" and "Luis" are the members of "Los del insti"

    @ui
    Scenario: A nickname cannot be taken twice in a league
      Given the league "Los del insti" of "Ana" with "Luis"
      When the player tries to join as "luis"
      Then the player cannot join with that nickname

    @ui
    Scenario: A member changes their nickname and avatar in the league
      Given the league "Los del insti" of "Ana" with "Luis"
      When "Luis" changes their nickname in the league to "Luisito" and their avatar
      Then the members of "Los del insti" see "Luisito" with the new avatar

    @ui
    Scenario: A member cannot change to the nickname of another member
      Given the league "Los del insti" of "Ana" with "Luis"
      When "Luis" tries to change their nickname in the league to "ana"
      Then "Luis" cannot change to that nickname

    @ui
    Scenario: The founder chooses the daily dilemmas of the league
      Given the player is in no league
      When the player creates a league that plays the classic and the spicy dilemma
      Then the league plays today's classic and spicy dilemmas every day
      And its daily dilemmas cannot be changed

    @ui
    Scenario: A league plays only the daily dilemmas chosen
      Given the player is in no league
      When the player creates a league that plays only the spicy dilemma
      Then the league plays today's spicy dilemma every day
      And does not play today's classic dilemma

    @ui
    Scenario: A league plays at least one daily dilemma
      Given the player is in no league
      When the player creates a league without choosing any daily dilemma
      Then the player cannot create the league

    @ui
    Scenario: A player under 18 cannot join a league with the spicy dilemma
      Given the league "Los del insti" of "Ana" that plays the spicy dilemma
      And the player declared being 17
      When the player opens the link of the league
      Then the player is told that the league has dilemmas for adults
      And does not see the members of the league

    @ui
    Scenario: A player under 18 can only create a league with the classic dilemma
      Given the player declared being 17
      When the player creates a league
      Then the spicy dilemma is locked for being only for adults

    Scenario: A league has at most 50 members
      Given a league with 50 members
      When the player tries to join it
      Then the player is told that the league is full

    @ui
    Scenario: Joining a league needs the game consent
      Given the player withdrew the game consent
      When the player tries to join a league
      Then the player is asked for the game consent

    @ui
    Scenario: A link that does not match any league
      When the player opens a link that does not match any league
      Then the player is told that the league is no longer there

  Rule: The league home

    Background:
      Given the league "Los del insti" of "Ana" with "Luis" and "Marta"

    @ui
    Scenario: The league opens in its home
      When "Luis" opens the league from the home
      Then "Luis" sees the league home
      And sees today's dilemma to answer and the ranking of the week

    @ui
    Scenario: The league home shows where each dilemma of the day is
      Given the league "Familia" of "Ana" with "Luis" that plays the classic and the spicy dilemma
      And "Luis" has answered today's classic dilemma in the league
      When "Luis" opens the league
      Then "Luis" sees the reveal in progress of today's classic dilemma
      And sees today's spicy dilemma to answer

    @ui
    Scenario: The reveal leads back to the league home
      Given "Luis" has answered today's dilemma in the league
      When "Luis" leaves the reveal of today's dilemma
      Then "Luis" sees the league home

    Scenario: The league home shows the Mentalist of the week on Monday
      Given the week has closed with "Marta" as the Mentalist of the week
      When "Luis" opens the league on Monday
      Then "Luis" sees that "Marta" is the Mentalist of the week

    Scenario: The league home shows the Mentalist of the week only on Monday
      Given the week has closed with "Marta" as the Mentalist of the week
      When "Luis" opens the league on Tuesday
      Then "Luis" does not see the Mentalist of the week

    @ui
    Scenario: The league home on a day without daily dilemma
      Given there is no daily dilemma today
      When "Luis" opens the league
      Then "Luis" is told that there is no daily dilemma today
      And sees the ranking of the week

  Rule: Playing the day

    Background:
      Given the league "Los del insti" of "Ana" with "Luis" and "Marta"

    @ui
    Scenario: The member votes and predicts every other member
      When "Luis" votes today's dilemma in the league
      Then "Luis" predicts the votes of "Ana" and "Marta"

    @ui
    Scenario: The vote given alone counts in the league
      Given "Luis" voted today's dilemma alone
      When "Luis" plays today's dilemma in the league
      Then "Luis" only predicts
      And the vote of "Luis" in the league is the one given alone

    Scenario: The vote in the league counts for the world
      When "Luis" votes today's dilemma in the league
      Then the vote counts in the world result
      And "Luis" cannot vote today's dilemma alone

    Scenario: The answer of the day cannot be changed
      Given "Luis" has answered today's dilemma in the league
      Then "Luis" cannot change the answer

    Scenario: A player in two leagues votes once
      Given "Luis" is also in the league "Familia"
      When "Luis" votes today's dilemma in "Los del insti"
      Then in "Familia" "Luis" only predicts

    @ui
    Scenario: The members see who has answered but not what
      Given "Ana" has answered today's dilemma in the league
      When "Luis" opens the league
      Then "Luis" sees that "Ana" has answered
      And sees nothing of what "Ana" answered

    @ui
    Scenario: The member tells the league who is missing
      Given "Luis" has answered today's dilemma in the league
      When "Luis" chooses to tell the league
      Then the share sheet opens with "Ana" and "Marta" as missing and the link of the league

    @ui
    Scenario: A member reports today's dilemma
      When "Luis" reports today's dilemma in the league as "offensive"
      Then an issue is created in the moderation repository with the id and text of the dilemma and the reason
      And the other members of the league do not know about the report
      And "Luis" cannot report today's dilemma in the league again

    @ui
    Scenario: Each dilemma of the day is played on its own
      Given the league "Familia" of "Ana" with "Luis" that plays the classic and the spicy dilemma
      When "Luis" answers today's classic dilemma in the league
      Then "Luis" sees the reveal of today's classic dilemma in the league
      And from the reveal "Luis" goes on to answer today's spicy dilemma in the league

    @ui
    Scenario: A player who joins during the day plays it
      Given "Ana" and "Luis" have answered today's dilemma in the league
      When "Pablo" joins the league
      Then "Pablo" votes today's dilemma in the league
      And "Pablo" predicts the votes of "Ana", "Luis" and "Marta"

    @ui
    Scenario: A member who has answered predicts who joins later
      Given "Luis" has answered today's dilemma in the league
      And "Pablo" joined the league after that
      When "Luis" opens the league
      Then "Luis" predicts the vote of "Pablo"

    @ui
    Scenario: The vote of a member is not seen before predicting them
      Given "Luis" has answered today's dilemma in the league
      And "Pablo" joined the league and answered today's dilemma
      When "Luis" opens the league
      Then "Luis" sees nothing of what "Pablo" answered until predicting the vote of "Pablo"

    @ui
    Scenario: The daily reminder is offered the first time the member answers in a league
      When "Luis" answers today's dilemma in the league
      Then "Luis" is offered the daily reminder

  Rule: The reveal of the day

    Background:
      Given the league "Los del insti" of "Ana" with "Luis" and "Marta"

    @ui
    Scenario: The member sees the reveal once they answer
      Given "Ana" has answered today's dilemma in the league
      When "Luis" answers today's dilemma in the league
      Then "Luis" sees what "Ana" and "Luis" voted and who guessed whom
      And the points "Luis" has so far that day

    @ui
    Scenario: The reveal fills in as the others answer
      Given "Ana" and "Luis" have answered today's dilemma in the league
      When "Marta" answers today's dilemma in the league
      Then "Luis" sees what "Marta" voted and who guessed whom
      And the points "Luis" has so far that day count the prediction about "Marta"

    Scenario: The day stays open when every member has answered
      Given "Ana" and "Luis" have answered today's dilemma in the league
      When "Marta" answers today's dilemma in the league
      Then the day of the league is still open

    Scenario: The day closes at midnight in the time zone of the league
      Given the league was founded in Madrid
      And "Ana" and "Luis" have answered today's dilemma in the league
      When it is midnight in Madrid
      Then the day of the league closes
      And "Marta" did not answer that day
      And nobody can answer that day any more

    Scenario: A member in another time zone plays the day of the league
      Given the league was founded in Madrid
      And "Luis" is in Mexico City
      When it is midnight in Madrid
      Then "Luis" plays the next dilemma in the league

    @ui
    Scenario: The members see the reveal of the day
      Given the day of the league has closed
      When "Luis" opens the reveal of that day from the league home
      Then "Luis" sees what each member voted and who guessed whom
      And the points "Luis" got that day

    @ui
    Scenario: A member who has not answered for 7 days is not shown as missing
      Given "Marta" has not answered in the league for 7 days
      When "Luis" answers today's dilemma in the league
      Then "Luis" sees that "Ana" is missing
      And does not see "Marta" as missing

    @ui
    Scenario: Nobody predicts a member who has not answered for 7 days
      Given "Marta" has not answered in the league for 7 days
      When "Luis" votes today's dilemma in the league
      Then "Luis" predicts the vote of "Ana" only

    @ui @screen @todo
    Scenario: The reveal of the day shows a banner ad
      Given "Luis" has answered today's dilemma in the league
      When "Luis" sees the reveal of the day
      Then a 320 x 100 banner ad appears below the reveal

    @ui
    Scenario: The world result is seen apart from the league
      Given "Luis" has answered today's dilemma in the league
      When "Luis" opens today's dilemma from the home
      Then "Luis" sees how the world voted
      And the reveal of the day in the league does not show it

  Rule: The weekly ranking

    Background:
      Given the league "Los del insti" of "Ana" with "Luis" and "Marta"

    @ui
    Scenario: The weekly ranking adds up the points of each day
      Given "Luis" got 60 points on Monday and 40 points on Tuesday in the league
      When "Luis" sees the ranking of the week
      Then "Luis" has 100 points

    Scenario: The weekly ranking adds up both dilemmas of each day
      Given the league "Familia" of "Ana" with "Luis" that plays the classic and the spicy dilemma
      And "Luis" got 60 points with today's classic dilemma and 40 points with today's spicy dilemma in the league
      When "Luis" sees the ranking of the week
      Then "Luis" has 100 points

    Scenario: A member who joins in the middle of the week counts from that day
      Given "Pablo" joined the league on Wednesday
      Then "Pablo" is in the ranking of the week with the points from Wednesday on

    @ui
    Scenario: The week closes with the Mentalist of the week
      Given "Marta" got the most points of the week in the league
      When the week closes on Sunday at midnight in the time zone of the league
      Then every member sees that "Marta" is the Mentalist of the week
      And sees the final ranking of the week
      And the ranking of the new week starts at 0

    @ui
    Scenario: The week closes with the titles of the week
      Given "Marta" voted with the minority in 3 of the 4 dilemmas of the week and the others always with the majority
      When the week closes on Sunday at midnight in the time zone of the league
      Then every member sees that "Marta" is the Verso suelto of the week, with the minority in 3 of 4 dilemmas

    Scenario: Only who answered at least 3 dilemmas of the week gets a title of the week
      Given "Marta" answered only 2 dilemmas of the week, both with the minority, and the others always with the majority
      When the week closes on Sunday at midnight in the time zone of the league
      Then "Marta" has no title of the week

    @ui @screen @todo
    Scenario: The Mentalist of the week shows a banner ad
      Given the week has closed with "Marta" as the Mentalist of the week
      When "Luis" sees the Mentalist of the week
      Then a 320 x 100 banner ad appears on the screen

    @ui @screen @todo
    Scenario: The league home shows no ad
      When "Luis" opens the league
      Then no ad is shown

    @ui
    Scenario: The member shares the Mentalist of the week
      Given the week has closed with "Marta" as the Mentalist of the week
      When "Luis" shares it
      Then the card shows the league, the Mentalist of the week and the ranking
      And shows no vote of anyone

  Rule: Leaving a league

    Background:
      Given the league "Los del insti" of "Ana" with "Luis" and "Marta"

    @ui
    Scenario: A member leaves the league
      Given "Luis" has answered today's dilemma in the league
      When "Luis" leaves the league
      Then "Luis" is no longer a member of the league
      And the answer of "Luis" of today is no longer kept in the league
      And "Luis" is not in the ranking of the week

    @ui
    Scenario: The founder takes a member out of the league
      When "Ana" takes "Luis" out of the league
      Then "Luis" is told that they are no longer in the league and that "Ana" can bring them back
      And "Luis" cannot join the league again from its link
      And "Luis" is not in the ranking of the week

    @ui
    Scenario: The founder brings back a member who was taken out
      Given "Ana" took "Luis" out of the league
      When "Ana" brings "Luis" back
      Then "Luis" is a member of the league again with the same nickname and points

    Scenario: Only the founder takes members out
      Then "Luis" cannot take anyone out of the league

    Scenario: A member taken out keeps the answer of the day
      Given "Luis" has answered today's dilemma in the league
      And "Ana" took "Luis" out of the league
      When "Ana" brings "Luis" back before midnight
      Then the answer of "Luis" of today counts in the league

    Scenario: The founder role passes on when the founder leaves
      Given "Luis" joined the league before "Marta"
      When "Ana" leaves the league
      Then "Luis" is the founder of the league

    Scenario: A member who left comes back with no points
      Given "Luis" got 60 points on Monday and 40 points on Tuesday in the league
      And "Luis" left the league
      When "Luis" joins the league again from its link
      Then "Luis" has 0 points in the ranking of the week

    @ui
    Scenario: The last member deletes the league
      Given "Luis" and "Marta" left the league
      When "Ana" deletes the league
      Then the league is deleted
      And its link says that the league is no longer there

  Rule: Resting

    Background:
      Given the league "Los del insti" of "Ana" with "Luis" and "Marta"

    @ui
    Scenario: The league does not wait for a member who rests
      Given "Marta" rests in the league
      When "Luis" answers today's dilemma in the league
      Then "Luis" sees that "Ana" is missing
      And does not see "Marta" as missing

    @ui
    Scenario: Nobody predicts a member who rests
      Given "Marta" rests in the league
      When "Luis" votes today's dilemma in the league
      Then "Luis" predicts the vote of "Ana" only

    @ui
    Scenario: A member who rests comes back by answering
      Given "Luis" rests in the league
      When "Luis" answers today's dilemma in the league
      Then "Luis" no longer rests in the league

    Scenario: A member who rests keeps their points
      Given "Luis" got 60 points on Monday and 40 points on Tuesday in the league
      When "Luis" rests in the league
      Then "Luis" has 100 points in the ranking of the week

    Scenario: A dilemma already answered counts after resting
      Given "Luis" has answered today's dilemma in the league
      When "Luis" rests in the league
      And "Marta" votes today's dilemma in the league
      Then "Marta" predicts the votes of "Ana" and "Luis"

    @ui
    Scenario: The home does not ask a member who rests to answer
      Given "Luis" rests in the league
      When "Luis" goes to the home
      Then the home shows that "Luis" rests in "Los del insti"

    Scenario: The daily reminder does not name a league where the player rests
      Given "Luis" rests in the league
      Then no league waits for "Luis" today

  Rule: What is kept

    Background:
      Given the league "Los del insti" of "Ana" with "Luis" and "Marta"

    Scenario: The answers of a day are deleted 24 hours after it closes
      Given the day of the league closed 24 hours ago
      Then nothing of the answers of that day is kept in the league but the points and what the titles of the week count

    Scenario: The points of a week are deleted when the next week closes
      Given the week after a week has closed
      Then the points of that week are no longer kept

    Scenario: A league without answers for 30 days is deleted
      Given nobody has answered in the league for 30 days
      Then the league is deleted
      And its link says that the league is no longer there
