Feature: Send a game to the group
  As a sender
  I want to send a game to my group with their nicknames
  So that we can play together even when we cannot meet

  Background:
    Given a device that has completed the first access

  @ui
  Scenario: The sender sends a game to the group
    Given a player on the home screen
    When the player sends to the group a game with "Luis", "Marta" and "Pablo" as "Ana"
    Then a sent game is created with "Ana", "Luis", "Marta" and "Pablo" as members
    And the share sheet opens with the message and the link of the sent game
    And "Ana" sees that the game has been sent

  Scenario: Every member but the sender gets a random avatar
    When "Ana" sends a game to "Luis", "Marta" and "Pablo"
    Then "Ana" keeps the avatar chosen before sending
    And no two members of the sent game have the same avatar

  @ui
  Scenario: A nickname cannot be added twice
    Given a sender who has added "Luis"
    When the sender tries to add "luis" again
    Then the nickname is not added

  Scenario: A sent game has at most 50 members
    Given a sender who has added 49 other people
    When the sender tries to add one more
    Then the nickname is not added

  @ui
  Scenario: An anonymous game needs 3 people
    Given a sender who has added only "Luis"
    When the sender reaches the ambience step
    Then Classic no filter and Spicy no filter are locked because they need 3 people
    And the settings do not allow an anonymous game

  @ui
  Scenario: A sender under 18 cannot choose dilemmas for adults
    Given a sender who declared being 17
    When the sender reaches the ambience step
    Then Spicy and Spicy no filter are locked for being only for adults

  @ui
  Scenario: The settings have a deadline instead of time per dilemma
    When the sender reaches the settings of the game
    Then the deadline is 3 days, with 24 hours and 1 week as the other options
    And there is no time per dilemma
    And no round can have the players origin

  @ui
  Scenario: A sent game plays 5 dilemmas unless the sender sets others, and 8 at most
    When the sender reaches the settings of the game
    Then the game plays 5 dilemmas, and the sender can set up to 8

  @ui
  Scenario: A nominal game of up to 6 people predicts everyone unless the sender sets otherwise
    Given a sender who has added 5 other people
    When the sender reaches the settings of the game
    Then the members predict everyone, and the sender can set 3 per dilemma

  @ui
  Scenario: A nominal game of 7 people or more predicts 3 per dilemma unless the sender sets otherwise
    Given a sender who has added 6 other people
    When the sender reaches the settings of the game
    Then the members predict 3 per dilemma, and the sender can set everyone

  @ui
  Scenario: An anonymous game has no setting of predictions
    Given a sender who has added 6 other people
    When the sender chooses an anonymous game
    Then there is no setting of predictions

  @ui
  Scenario: The message says who sends it, when it closes and that it is for adults
    Given a Spicy game of "Ana" with a deadline that ends tomorrow at 16:00
    When "Ana" sends it
    Then the message says that "Ana" sent it and that it closes tomorrow at 16:00
    And says that it is only for over 18

  @ui
  Scenario: The sender gives the game a name
    Given a sender who calls the game "Cena del viernes"
    When "Ana" sends it
    Then the message says that "Ana" sent "Cena del viernes"

  @ui
  Scenario: The sender sees the sent game even without sharing it
    When the sender closes the share sheet without sending
    Then the sender sees that the game has been sent
    And can share the link again

  @ui
  Scenario: Sending needs the game consent
    Given the player withdrew the game consent
    When the player tries to send a game to the group
    Then the player is asked for the game consent

  @ui
  Scenario: A member sends another game to the same group
    Given a sent game of "Ana" with "Luis", "Marta" and "Pablo" that has closed
    When "Luis" chooses to send another to the group from the end of the game
    Then "Luis" sees the first step with "Luis", "Ana", "Marta" and "Pablo" already written
    And "Luis" is the sender of the new game

  Rule: Sending a dilemma to a group

    @ui
    Scenario: The player sends the daily dilemma to a group
      Given a player who has voted today's classic dilemma
      When the player chooses to send it to a group from the result
      Then the player sees the first step of sending a game with no other nicknames written
      And the game is set to Classic with today's dilemma as its first round

    @ui
    Scenario: A player sends a dilemma of the room to a group when the game has ended
      Given a Spicy room of "Ana" with "Luis" whose game has ended
      When "Luis" chooses to send its second dilemma to a group
      Then "Luis" sees the first step of sending a game with no other nicknames written
      And the game is set to Spicy with that dilemma as its first round

    @ui
    Scenario: A member sends a dilemma of a sent game to a group from its result
      Given a Classic sent game of "Ana" with "Luis", "Marta" and "Pablo" that has closed
      When "Marta" chooses to send its second dilemma to a group from the end of the result
      Then "Marta" sees the first step of sending a game with no other nicknames written
      And the game is set to Classic with that dilemma as its first round

    @ui
    Scenario: The sender can change the dilemma chosen from a result
      Given a player sending today's classic dilemma to a group
      When the player reaches the settings of the game
      Then the first round has today's dilemma as its specific dilemma
      And the player can change it like any other round
