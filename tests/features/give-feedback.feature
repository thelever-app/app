Feature: Give feedback
  As a player
  I want to tell TheLever what I think of it
  So that it gets better at what matters to me

  Background:
    Given a device that has completed the first access
    And today's dilemma comes from the general catalog

  Rule: The feedback request

    @ui @screen
    Scenario: The feedback request is not shown after the first game
      Given the player has never finished a game nor voted a daily dilemma on the device
      When the player finishes a game
      Then the player is not asked for feedback

    @ui @screen
    Scenario: The feedback request is shown at the end of the second game
      Given the player has finished a game on the device
      When the player finishes a game
      Then the player is asked for feedback

    @ui @screen
    Scenario: Games and daily dilemmas add up
      Given the player has finished a game on the device
      And the player turned down the daily reminder
      When the player votes today's dilemma
      Then the player is asked for feedback

    @ui @screen
    Scenario: The feedback request waits for a screen without another offer
      Given the player has finished a game on the device
      And the player has never voted a daily dilemma
      When the player votes today's dilemma
      Then the player is offered the daily reminder
      And the player is not asked for feedback

    @ui @screen
    Scenario: The feedback request is shown only once
      Given the player was asked for feedback and chose not now
      When the player finishes a game
      Then the player is not asked for feedback

    @ui
    Scenario: Asking for feedback is counted in the product analytics
      When the player is asked for feedback at the end of a game
      Then the product analytics counts that the player was asked for feedback at the end of a game

    Scenario: Asking for feedback is not counted for a player who objects to product analytics
      Given the player objects to product analytics in the settings
      When the player is asked for feedback at the end of a game
      Then the product analytics does not count that the player was asked for feedback

  Rule: Giving feedback

    @ui
    Scenario: The player gives a rating, what they would improve and a comment when asked
      When the player is asked for feedback at the end of a game
      And the player gives the rating 4, would improve "dilemmas, other" and comments "Que se pueda jugar con más gente"
      Then the team has the feedback of the player with the rating 4, the improvements "dilemmas, other" and that comment, given at the end of a game

    @ui
    Scenario: The player gives feedback from Settings
      When the player gives the rating 5 from Settings
      Then the team has the feedback of the player with the rating 5, no improvements and no comment, given in Settings

    Scenario: Feedback needs a rating
      When the player sends feedback without a rating
      Then the team has no feedback of the player

    Scenario: An improvement is one of the list
      When the player sends feedback with the improvement "everything"
      Then the team has no feedback of the player

    Scenario: A comment has at most 500 characters
      When the player sends feedback with a comment of 501 characters
      Then the team has no feedback of the player

    Scenario: A player who objects to product analytics can still give feedback
      Given the player objects to product analytics in the settings
      When the player gives the rating 3 from Settings
      Then the team has the feedback of the player with the rating 3, no improvements and no comment, given in Settings

    Scenario: The feedback is in the data the player downloads
      Given the player gave the rating 4, would improve "dilemmas" and commented "Más dilemas picantes"
      When the player asks for a copy of their data
      Then the copy has the feedback with the rating 4, the improvements "dilemmas" and the comment "Más dilemas picantes"

    Scenario: Erasing the personal data erases the feedback
      Given the player gave the rating 4, would improve "dilemmas" and commented "Más dilemas picantes"
      When the personal data of the player is erased
      Then the team has no feedback of the player
