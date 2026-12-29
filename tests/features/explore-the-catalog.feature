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

  @ui
  Scenario: The player sees the newest dilemmas
    When the player switches the catalog to "Most recent"
    Then the player sees the dilemmas of the general catalog from the newest to the oldest
    And the catalog has as many dilemmas as ordered by their valuation

  @ui
  Scenario: The player filters the catalog by several categories
    When the player filters the catalog by the categories "Honesty" and "Loyalty"
    Then the player only sees dilemmas of those categories

  @ui
  Scenario Outline: The player filters the catalog by tone
    Given a player who declared an age of 18
    When the player filters the catalog by the tone "<tone>"
    Then the player only sees dilemmas with a minimum age of <minimum age>

    Examples:
      | tone    | minimum age |
      | Classic | 16          |
      | Spicy   | 18          |

  @ui
  Scenario: The player leaves the compromising dilemmas out of the catalog
    Given a compromising dilemma in the general catalog
    When the player filters the catalog to exclude the compromising dilemmas
    Then the player sees no compromising dilemma

  @ui
  Scenario: The player only sees the compromising dilemmas of the catalog
    Given a compromising dilemma in the general catalog
    When the player filters the catalog to only the compromising dilemmas
    Then the player only sees compromising dilemmas

  @ui
  Scenario: The player only sees the dilemmas they have not played
    Given the player has played a dilemma of the general catalog
    When the player filters the catalog to only the dilemmas they have not played
    Then the player does not see that dilemma

  Scenario: A player under 18 never receives the dilemmas for adults
    Given a player who declared an age of 16
    And a dilemma for adults in the general catalog
    When the player asks the catalog for the tone "Spicy"
    Then the player receives no dilemma for adults

  @ui @screen
  Scenario: A player under 18 cannot filter the catalog by tone
    Given a player who declared an age of 16
    When the player opens the filters of the catalog
    Then the player cannot filter by tone

  @ui @screen
  Scenario: The filters say how many dilemmas the player will see
    When the player chooses the category "Honesty" in the filters of the catalog
    Then the filters say how many dilemmas match

  @ui @screen
  Scenario: The player removes one of the filters of the catalog
    Given the player filtered the catalog by the categories "Honesty" and "Loyalty"
    When the player removes the filter "Loyalty"
    Then the only filter of the catalog is "Honesty"

  @ui @screen
  Scenario: The player removes the filters when no dilemma matches
    Given the player filtered the catalog and no dilemma matches
    When the player removes the filters from the empty list
    Then the player sees the dilemmas of the general catalog again

  @ui @screen
  Scenario: Without filters, an empty search offers no filters to remove
    When the player searches the catalog for a word that no dilemma has
    Then the catalog suggests another word or tag
    And the catalog offers no filters to remove

  @ui @screen
  Scenario: The catalog keeps its filters when the player comes back from a dilemma
    Given the player filtered the catalog by the categories "Honesty" and "Loyalty"
    When the player opens a dilemma of the list and goes back
    Then the catalog is still filtered by those categories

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

  @ui @screen
  Scenario: The player shares a dilemma from the catalog
    When the player shares a dilemma from its detail
    Then the player has a message with the question of the dilemma and the link of the dilemma

  @ui @screen
  Scenario: The player shares a dilemma for adults from the catalog
    Given a player who declared an age of 18
    And a dilemma for adults in the general catalog
    When the player shares a dilemma from its detail
    Then the player has a message with the question of the dilemma and the link of the dilemma

  @ui
  Scenario: Opening the catalog is counted in the product analytics
    When the player opens the catalog
    Then the product analytics counts that the player opened the catalog once

  @ui @screen
  Scenario: Coming back from a dilemma does not count as opening the catalog again
    When the player opens a dilemma of the catalog and goes back to the list
    Then the product analytics counts that the player opened the catalog once

  @ui
  Scenario: Voting a dilemma alone from the catalog is counted in the product analytics
    When the player chooses to vote a dilemma alone from its detail
    Then the product analytics counts that the player voted alone in the catalog
    And it says neither what the player voted nor which dilemma

  Scenario: The use of the catalog is not counted for a player who objects to product analytics
    Given the player objects to product analytics in the settings
    When the player opens the catalog
    And the player chooses to vote a dilemma alone from its detail
    Then the product analytics counts nothing about the catalog for the player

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

  @ui @screen
  Scenario: The newest dilemmas show no ad
    When the player browses the newest dilemmas of the catalog
    Then no ad is shown
