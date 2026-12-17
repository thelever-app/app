Feature: Register and sign in
  As a player
  I want to register and sign in with a link sent to my email
  So that I can create dilemmas and keep my history, my consents and my dilemmas on any device

  @ui @screen
  Scenario: The sign-in screen says what the email is used for
    When the player opens "Sign in or create your account"
    Then the player is told the email is used to sign in, for notices about their data, to verify data requests and to tell them moderation decisions
    And that it is used for news or advertising only with their permission

  @ui @screen
  Scenario: The player requests a sign-in link
    Given a player who has completed the first access
    When the player enters their email to register
    Then a sign-in link is sent to that email

  @ui @screen
  Scenario: The player signs in by opening the link
    Given a player who has requested a sign-in link
    When the player opens the link on the same device
    Then the player is signed in
    And is told the account was created

  Scenario: Registering keeps everything from the device
    Given a player without an account who has played 3 games
    When the player registers an account
    Then the account keeps the declared age, the accepted terms, the game consent, the settings and the 3 games of the history

  @ui @screen
  Scenario: An email that already has an account signs in to it
    Given an account already exists for "ana@example.com"
    When the player requests a sign-in link for "ana@example.com" and opens it
    Then the player is signed in to that existing account
    And is told they signed in to their account

  Scenario: Signing in to an existing account from a device with its own data
    Given a device where a player declared an age of 19 and played 2 games
    And an existing account with a declared age of 25 and 3 games
    When the player signs in to that account on the device
    Then the age that applies is 25
    And the history shows the 5 games

  @ui
  Scenario: Registering is required to create a dilemma
    Given a player who is not signed in
    When the player tries to create a dilemma
    Then the player is asked to register or sign in

  @ui
  Scenario: A player who signs in to create the dilemma of a round comes back to it
    Given a player without an account in a lobby where round 8 is new and has no dilemma
    When the player opens "Sign in or create your account" from round 8 and signs in
    Then the player is back in the lobby with the form to create the dilemma of round 8

  @ui @screen
  Scenario: Without an account the dilemmas of the player are not offered
    Given a player without an account
    Then the home does not show the dilemmas of the player
    And the tab of their dilemmas in the picker of a round asks to sign in

  @ui @screen
  Scenario: Opening the link on another device asks to confirm the email
    Given a player who requested a sign-in link on their phone
    When the player opens the link on another device
    Then the player is asked to confirm their email on that device
    And is signed in after confirming it

  @ui @screen
  Scenario: An expired link cannot be used
    Given a sign-in link that has expired
    When the player opens it
    Then the player is told the link has expired
    And can request a new one

  @ui
  Scenario: The player signs out
    Given a player who is signed in and is in the league "Los del curro"
    When the player signs out
    Then the device is no longer linked to the account
    And the device no longer shows the history, the dilemmas played nor the leagues of the account
    And the device keeps the declared age, the accepted terms, the game consent and the objection to product analytics

  @ui @screen
  Scenario: While waiting for the link the player sees where it was sent
    Given a player who has requested a sign-in link for "ana@example.com"
    Then the player sees that the link was sent to "ana@example.com"
    And can send it again after 30 seconds

  @ui @screen
  Scenario: After signing in the player goes back to where they were
    Given a player who opened "Sign in or create your account" from the settings
    When the player signs in by opening the link
    Then the player is told they signed in to their account
    And is back in the settings

  @ui @screen
  Scenario Outline: The player can sign in from <place>
    Given a player without an account on <place>
    Then the player can open "Sign in or create your account"

    Examples:
      | place               |
      | the home            |
      | the end of the game |
      | the settings        |
      | the history         |

  Rule: Signing in from a device with its own data merges the device into the account

    Scenario: The leagues and the sent games of the device move to the account
      Given a device without an account that is in the league "Los del curro" and sent a game to the group
      When the player signs in to an existing account on the device
      Then the account is in "Los del curro" with the nickname, the points and the role of the device
      And the account can close the sent game as its sender

    Scenario: The device and the account are in the same league
      Given a device that is in the league "Los del curro" as "Luis"
      And an existing account that is in "Los del curro" as "Lucho"
      When the player signs in to that account on the device
      Then the player is in "Los del curro" as "Lucho"
      And "Luis" leaves the league as a member who deleted their data

    @ui
    Scenario: A league follows the account to another device
      Given a player with an account who founded the league "Los del curro"
      When the player signs in to the account on another device
      Then the player sees "Los del curro" on the home of that device
      And can take a member out of the league

    @ui
    Scenario: A sent game follows the account to another device
      Given a player with an account who sent a game to the group
      When the player signs in to the account on another device
      Then the player sees the sent game on the home of that device
      And can close it

    Scenario: The daily vote follows the account
      Given a player with an account who voted today's dilemma on their phone
      When the player signs in to the account on another device
      Then the player sees the result instead of the vote

    Scenario: A dilemma voted alone on the device is not voted again with the account
      Given a device without an account that voted a dilemma alone
      When the player signs in to an existing account on the device
      Then the account cannot vote that dilemma alone again

    Scenario: A like given on the device counts once for the account
      Given a device without an account that liked a dilemma
      And an existing account that liked the same dilemma
      When the player signs in to that account on the device
      Then the dilemma has one like of the account

    Scenario: The player sees the decision on a report made before signing in
      Given a device without an account that reported a dilemma
      When the player signs in to an existing account on the device
      And the report is decided
      Then the player sees the decision the next time they open the app

    Scenario: Signing in keeps the objection to product analytics
      Given a device without an account that objected to product analytics
      And an existing account that did not
      When the player signs in to that account on the device
      Then no analytics event of the account is recorded

    Scenario: The identity of the device is deleted after merging it into the account
      Given a device without an account that is in the league "Los del curro"
      When the player signs in to an existing account on the device
      Then the identity of the device no longer exists in the authentication provider
      And deleting the data of the account also deletes what stayed under the identity of the device

    @ui
    Scenario: A player who signs in at the end of the game stays in the room
      Given a room with players "Ana", "Luis" and "Marta" at the end of the game
      When "Luis" signs in to an existing account
      And "Ana" starts a rematch
      Then "Luis" is in the lobby of the rematch as "Luis"

    Scenario: The same account on two devices in a room is one player
      Given a room with players "Ana", "Luis" and "Marta", where "Luis" is signed in to an account
      When "Luis" opens the room on another device signed in to the same account
      Then the room has one "Luis"
      And "Luis" can play from either device
