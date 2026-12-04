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
