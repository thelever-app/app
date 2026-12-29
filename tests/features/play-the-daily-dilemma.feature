Feature: Daily dilemma
  As a player
  I want to play a dilemma every day and see how the world voted
  So that I have a reason to come back and something to share with my friends

  Background:
    Given a device that has completed the first access
    And today's dilemma comes from the general catalog

  @ui
  Scenario: The home screen shows today's dilemma
    When the player reaches the home screen
    Then the player sees today's dilemma

  @ui
  Scenario: An adult sees the classic and the spicy dilemma of the day
    Given the player declared being 30
    When the player reaches the home screen
    Then the player sees today's classic dilemma and today's spicy dilemma

  @ui
  Scenario: A player under 18 only sees the classic dilemma of the day
    Given the player declared being 17
    When the player reaches the home screen
    Then the player sees today's classic dilemma
    And does not see today's spicy dilemma

  Scenario: Everyone gets the same dilemma on the same day
    Given two players with the app in Spanish and in English
    When both open the app on the same day
    Then both get the same dilemma, each in their language

  Scenario: Each player gets the next dilemma at their own midnight
    Given a player in Madrid and a player in Mexico City
    When it is midnight in Madrid
    Then the player in Madrid gets the next dilemma
    And the player in Mexico City still has today's dilemma

  @ui
  Scenario: The player votes and predicts how the world will split
    When the player votes today's dilemma
    And predicts that 40 % and 60 % of the world will vote each option
    Then the player sees how the world voted
    And how many voted the same as the player
    And how close the prediction was

  @ui
  Scenario: Few answers hide the world result
    Given today's dilemma has fewer than 5 answers
    When the player votes it
    Then the player sees that there are still few answers

  Scenario: The world result of today's dilemma is updated every hour
    Given 5 other players voted today's dilemma
    And the hourly job runs
    When the player votes it
    Then the player sees how the world voted

  @ui
  Scenario: A player votes the daily dilemma only once
    Given the player already voted today's dilemma
    When the player reaches the home screen
    Then the player sees the result instead of the vote

  @ui
  Scenario: The player shares the result without the vote
    Given 63 % of the world voted the same as the player
    When the player shares the result
    Then the card shows the dilemma and how the world voted
    And it shows nothing about how the player voted

  @ui
  Scenario: The player chooses to show the vote on the card
    Given 63 % of the world voted the same as the player
    When the player turns on showing the vote
    Then the card marks the option the player voted
    And says that the player thought like 63 %
    And the player is told that whoever sees the card will know the vote

  @ui @screen
  Scenario: The player shares the daily dilemma before voting it
    When the player shares today's dilemma before voting it
    Then the player has a message with the question of the dilemma and the link of the dilemma
    And the player can still vote it

  @ui @screen
  Scenario: The card of the result goes with the link of the dilemma
    Given 63 % of the world voted the same as the player
    When the player shares the result
    Then the card goes with the link of today's dilemma

  @ui @screen
  Scenario: The player shares the spicy daily dilemma before voting it
    Given the player declared being 30
    When the player shares today's spicy dilemma before voting it
    Then the player has a message with the question of the dilemma and the link of the dilemma

  @ui @screen
  Scenario: With few answers the player shares the dilemma instead of the result
    Given today's dilemma has fewer than 5 answers
    And the player already voted today's dilemma
    When the player shares today's dilemma from its result
    Then the player has a message with the question of the dilemma and the link of the dilemma

  @ui
  Scenario: The player takes the dilemma to the league
    Given the player is in the league "Los del insti"
    When the player chooses to play it with the league
    Then the player plays today's dilemma in "Los del insti"

  Scenario: Only the count is kept
    Given the player voted a daily dilemma 3 days ago
    Then the individual vote is no longer kept outside the player's history
    And the vote still counts in the world result

  @ui
  Scenario: Voting the daily dilemma alone is counted in the product analytics
    When the player votes today's dilemma
    Then the product analytics counts that the player voted the classic daily dilemma alone
    And it says neither what the player voted nor which dilemma

  Scenario: Voting the daily dilemma alone is not counted for a player who objects to product analytics
    Given the player objects to product analytics in the settings
    When the player votes today's dilemma
    Then the product analytics counts no vote alone of the player

  @ui
  Scenario: Voting needs the game consent
    Given the player withdrew the game consent
    When the player tries to vote today's dilemma
    Then the player is asked for the game consent

  @ui @screen @todo
  Scenario: The result shows a banner ad
    When the player sees the result of today's dilemma
    Then a 320 x 100 banner ad appears below the result

  @ui @screen @todo
  Scenario: No ad is shown before voting
    When the player sees today's dilemma before voting
    Then no ad is shown

  Rule: The daily reminder

    @ui
    Scenario: The daily reminder is offered the first time the player votes
      Given the player has never voted a daily dilemma
      When the player votes today's dilemma
      Then the player is offered the daily reminder

    @ui
    Scenario: The daily reminder is offered only once
      Given the player turned down the daily reminder
      When the player votes today's dilemma
      Then the player is not offered the daily reminder

    @ui
    Scenario: The player turns on the daily reminder when it is offered
      Given the player has never voted a daily dilemma
      When the player votes today's dilemma
      And accepts the daily reminder
      Then the player has the daily reminder on

    Scenario: A player who has not voted today gets a notice at 19:00
      Given the player has the daily reminder on in Madrid
      And has not voted any daily dilemma today
      When it is 19:00 in Madrid
      Then the player gets a notice of today's dilemma

    Scenario: A player who has voted today gets no notice
      Given the player has the daily reminder on in Madrid
      And has voted today's dilemma
      When it is 19:00 in Madrid
      Then the player gets no notice

    Scenario: Each player gets the notice at 19:00 in their time zone
      Given a player with the daily reminder on in Madrid and a player with the daily reminder on in Mexico City
      When it is 19:00 in Madrid
      Then the player in Madrid gets a notice of today's dilemma
      And the player in Mexico City gets no notice

    Scenario: The notice says the league is waiting
      Given the player has the daily reminder on in Madrid
      And is in the league "Los del insti" of "Ana"
      And has not voted any daily dilemma today
      When it is 19:00 in Madrid
      Then the notice says that "Los del insti" is waiting for the player

    Scenario: The notices stop after 7 notices in a row not opened
      Given the player has the daily reminder on in Madrid
      And did not open the last 7 notices
      When it is 19:00 in Madrid
      Then the player gets no notice

    Scenario: Opening a notice keeps the notices coming
      Given the player has the daily reminder on in Madrid
      And did not open 6 notices in a row
      When the player opens the next notice
      And does not open the 6 notices after it
      And it is 19:00 in Madrid
      Then the player gets a notice of today's dilemma

    @ui
    Scenario: The player turns off the daily reminder in Settings
      Given the player has the daily reminder on
      When the player turns off the daily reminder in Settings
      Then the player does not have the daily reminder on

    @ui
    Scenario: The player turns on the daily reminder in Settings
      Given the player turned down the daily reminder
      When the player turns on the daily reminder in Settings
      Then the player has the daily reminder on

    Scenario: Erasing the personal data erases the daily reminder
      Given the player has the daily reminder on in Madrid
      When the personal data of the player is erased
      And it is 19:00 in Madrid
      Then the player gets no notice

    @ui @screen
    Scenario: On an iPhone the app has to be on the home screen
      Given the player uses an iPhone without the app on the home screen
      When the player accepts the daily reminder
      Then the player is told how to add the app to the home screen

    @ui @screen
    Scenario: A browser that blocks the notices
      Given the browser of the player blocks the notices of TheLever
      When the player accepts the daily reminder
      Then the player is told that the browser blocks the notices

  Rule: The world ranking

    @ui
    Scenario: The result says when its points count in the world ranking
      When the player votes today's dilemma
      And predicts that 40 % and 60 % of the world will vote each option
      Then the player is told that the points of the prediction count in the world ranking when the day ends

    Scenario: The points of the world prediction count when the day ends
      Given the player predicted how the world will split today's classic dilemma
      And the prediction scores 77 points
      When today's dilemma ends everywhere in the world
      Then the player has 77 points this week in the classic world ranking

    Scenario: The points of the day count only when the day ends
      Given the player predicted how the world will split today's classic dilemma
      When the player opens the world ranking
      Then the points of today's prediction are not yet in the world ranking

    Scenario: Each daily dilemma counts in its own world ranking
      Given the player declared being 30
      And the predictions of the player score 77 points in today's classic dilemma and 40 points in today's spicy dilemma
      When today's dilemmas end everywhere in the world
      Then the player has 77 points this week in the classic world ranking
      And 40 points this week in the spicy world ranking

    Scenario: A daily dilemma with fewer than 5 answers gives no points
      Given today's classic dilemma ends with 4 answers
      Then nobody gets points for it in the world ranking

    @ui
    Scenario: The player sees their place and the first 20
      Given 412 players have points this week in the classic world ranking
      And the player is 37th
      When the player opens the world ranking
      Then the player sees that they are 37th of 412
      And sees the first 20 with their points

    Scenario: Players with the same points share the place
      Given "Lucía" and the player have 300 points this week in the classic world ranking
      Then "Lucía" and the player have the same place

    Scenario: The world ranking starts from zero every Monday
      Given the player has 312 points this week in the classic world ranking
      When the week ends everywhere in the world
      Then the player has no points in the new week

    @ui
    Scenario: The player sees their final place of last week
      Given the player finished 52nd of 380 last week in the classic world ranking
      When the player opens the world ranking
      Then the player sees that they finished 52nd of 380 last week

    Scenario: A closed week is kept 8 weeks
      Given a week of the world ranking ended 8 weeks ago
      Then that week is no longer kept

    @ui
    Scenario: An adult sees the classic and the spicy world ranking
      Given the player declared being 30
      When the player opens the world ranking
      Then the player can see the classic and the spicy world ranking

    @ui
    Scenario: A player under 18 only sees the classic world ranking
      Given the player declared being 17
      When the player opens the world ranking
      Then the player sees the classic world ranking
      And cannot see the spicy world ranking

    @ui
    Scenario: A player without a world nickname shows as anonymous
      Given the player has points this week in the classic world ranking
      And has not chosen a world nickname
      When the player opens the world ranking
      Then the player shows as anonymous

    @ui
    Scenario: The player chooses a world nickname and an avatar
      Given the player has points this week in the classic world ranking
      When the player chooses "Lucía" as world nickname and an avatar
      Then the player shows as "Lucía" with that avatar in the world ranking

    @ui
    Scenario: A player reports a world nickname
      Given "Lucía" is among the first 20 of the classic world ranking
      When the player reports the world nickname "Lucía"
      Then the team gets the report of the world nickname "Lucía"

    Scenario: The team withdraws a reported world nickname
      Given the world nickname "Lucía" was reported
      When the team withdraws the world nickname
      Then its player shows as anonymous in the world ranking
      And its player sees the reason, the facts, the rule applied, that a person decided it and how to appeal the next time they open the app

    Scenario: A vote in a league without a world prediction gives no points
      Given the player answered today's classic dilemma in the league "Los del insti" without predicting the world
      When today's dilemma ends everywhere in the world
      Then the player has no points of today in the world ranking

    @ui
    Scenario: After answering in the league the player can predict the world
      Given the player is in the league "Los del insti"
      When the player answers today's classic dilemma in the league
      Then the player is offered to predict how the world will split it

    Scenario: A world prediction after answering in the league counts
      Given the player answered today's classic dilemma in the league "Los del insti"
      And then predicted how the world will split it, scoring 77 points
      When today's dilemma ends everywhere in the world
      Then the player has 77 points this week in the classic world ranking

    Scenario: The world can no longer be predicted after seeing the world result
      Given the player answered today's classic dilemma in the league "Los del insti" without predicting the world
      And saw how the world voted it
      Then the player can no longer predict how the world will split it

    Scenario: Withdrawing the game consent takes the player out of the world ranking
      Given the player has points this week in the classic world ranking
      When the player withdraws the game consent
      Then the player is no longer in the world ranking

    Scenario: Erasing the personal data takes the player out of the world ranking
      Given the player has points this week in the classic world ranking
      When the personal data of the player is erased
      Then the player is no longer in the world ranking

    Scenario: The copy of the data has the points in the world ranking
      Given the player has points this week in the classic world ranking
      When the player asks for a copy of their data
      Then the copy has the points of each day, each week, the world nickname and the avatar
