Feature: Explore the catalog
  As a player
  I want to browse and search the public dilemmas
  So that I discover good dilemmas and help the best ones reach more people

  Background:
    Given a player who has completed the first access

  @ui
  Scenario: The catalog shows the best valued dilemmas by default
    When the player opens the catalog
    Then the player sees the dilemmas of the general catalog ordered by their valuation

  @ui @todo
  Scenario: The player sees the newest dilemmas
    When the player switches the catalog to "New"
    Then the player sees the dilemmas in exploration from the newest to the oldest

  @ui
  Scenario: The player searches by category
    When the player searches the catalog for the category "Life and death"
    Then the player sees the public dilemmas of that category

  @ui
  Scenario: The player searches by tag
    When the player searches the catalog for the tag "family"
    Then the player sees the public dilemmas with that tag

  @ui
  Scenario: The player searches by text
    When the player searches the catalog for "hermano"
    Then the player sees the public dilemmas whose text contains it

  Scenario: A like from the catalog counts less than a like after playing
    When the player likes a dilemma from the catalog
    Then the like counts for the valuation of the dilemma with a lower weight

  Scenario: A like given from the catalog is upgraded after playing
    Given the player liked a dilemma from the catalog
    When the player likes it again in the reveal after playing it
    Then the dilemma has a single like from the player
    And that like counts with the weight of a like after playing

  @ui
  Scenario: The catalog shows how a dilemma is doing but never how people voted it
    Given a dilemma of the general catalog that 35 people have answered
    When the player opens it in the catalog
    Then the player sees its games, answers, likes and top reactions
    And the player does not see how people voted it
    And the player does not see the nickname of its creator

  @ui
  Scenario: The player plays a dilemma from the catalog
    When the player chooses to play a dilemma from its detail
    Then the player creates a room with that dilemma already chosen

  @ui
  Scenario: The player sends a dilemma from the catalog to a group
    When the player chooses to send a dilemma to a group from its detail
    Then the player sees the first step of sending a game with no other nicknames written
    And the game has that dilemma as its first round

  @ui
  Scenario: The player votes a dilemma alone from the catalog
    When the player chooses to vote a dilemma alone from its detail
    Then the player votes it alone in the app
    And the vote counts for the world result of that dilemma

  @ui
  Scenario: A dilemma with the gap cannot be voted alone from the catalog
    Given a dilemma with the gap in the general catalog
    When the player opens its detail in the catalog
    Then the player cannot vote it alone

  @ui
  Scenario: A player of 18 or over votes a dilemma for adults alone from the catalog
    Given a player who declared an age of 18
    And a dilemma for adults in the general catalog
    When the player chooses to vote it alone from its detail
    Then the player votes it alone in the app

  @ui
  Scenario: The player sees their own public dilemmas marked in the catalog
    Given a public dilemma of the player in the general catalog
    When the player opens the catalog
    Then that dilemma is marked as their own
    And the player cannot like it
    And opening it shows the player how it is doing

  @ui
  Scenario: A compromising dilemma is played from the catalog in an anonymous room
    Given a compromising dilemma in the general catalog
    When the player chooses to play it from its detail
    And creates the room
    Then the room is anonymous with compromising dilemmas on
    And its round 1 is that dilemma

  @ui
  Scenario: A compromising dilemma is sent from the catalog as an anonymous game
    Given a compromising dilemma in the general catalog
    When the player chooses to send it to a group from its detail
    Then the game to send is anonymous with compromising dilemmas on
    And the game has that dilemma as its first round

  @ui
  Scenario: A player under 18 only sees dilemmas suitable from 16
    Given a player who declared an age of 16
    When the player opens the catalog
    Then the player only sees dilemmas suitable from 16

  @ui @screen
  Scenario: The best valued dilemmas show a banner every 8 dilemmas
    When the player browses the best valued dilemmas of the catalog
    Then a banner ad appears after every 8 dilemmas

  @ui @screen @todo
  Scenario: The newest dilemmas show no ad
    When the player browses the newest dilemmas of the catalog
    Then no ad is shown
