Feature: First access to the app
  As a player
  I want to get into the app the first time with as few steps as possible
  So that I can start playing while meeting the age and terms requirements

  @ui
  Scenario: The user accepts the terms, gives the game consent and reaches the home screen
    Given a device that has never used TheLever
    When the user opens the app
    And declares an age of 25
    And accepts the terms of use
    And gives the game consent
    And answers the cookie consent
    And continues without giving the research consent
    Then the user reaches the home screen

  @ui
  Scenario: The terms of use must be accepted to play
    Given a device that has never used TheLever
    When the user opens the app
    And declares an age of 25
    Then the user sees a summary of the terms of use and can open the full text and the privacy policy
    And the accepted version of the terms is recorded when the user accepts them

  @ui
  Scenario: The user does not accept the terms of use
    Given a device that has never used TheLever
    When the user opens the app
    And declares an age of 25
    And does not accept the terms of use
    Then the user cannot access any feature of the app
    And the user stays on the terms of use, able to accept them later

  @ui
  Scenario: The game consent must be given explicitly to play
    Given a device that has never used TheLever
    When the user opens the app
    And declares an age of 25
    And accepts the terms of use
    Then the user is asked for the explicit consent to process, to play, their votes, predictions and reactions and what others predict or react about them, in a separate statement that is not preselected
    And the user cannot access any feature of the app until giving it
    And the accepted version of the game consent is recorded

  @ui @screen
  Scenario: The game consent sums up what is and is not done with the votes
    Given the user is asked for the game consent
    Then before the checkboxes the user reads, in a few lines, that the votes are used only to play, are not sold or used for ads, are seen only by the group or the league, are deleted within 24 hours except the points and the history, and that the consent can be withdrawn
    And the checkboxes are in sight without reading everything

  @ui @screen
  Scenario: The game consent explains what is and is not done with the votes
    Given the user is asked for the game consent
    When the user chooses to read everything
    Then the user is told that the votes are used only to play and, under this consent, are not sold or used for ads, profiling or research, are seen only by the group, and are deleted within 24 hours except their history
    And that their history stays on the phone or in the account until they delete it or do not open the app for 24 months
    And why the consent is asked separately
    And the user can open the privacy policy, which explains that the ranking and, in nominal rooms, the split of the group stay in the history of the others

  @ui @screen
  Scenario: The button of the game consent takes the user to the checkboxes that are missing
    Given the user is asked for the game consent
    And the user has read everything, so the checkboxes are out of sight
    When the user taps the button without having ticked both checkboxes
    Then the screen scrolls to the checkboxes
    And the user is told which ones are missing

  @ui @screen
  Scenario: The game consent links to how TheLever is funded
    Given the user is asked for the game consent
    Then the user can open "How TheLever is funded"

  @ui
  Scenario: An adult is asked for the research consent after the cookie consent
    Given a device that has never used TheLever
    When the user opens the app
    And declares an age of 25
    And accepts the terms of use
    And gives the game consent
    And answers the cookie consent
    Then the user is asked for the research consent on its own screen, as optional and with nothing preselected
    And the user is told that they play the same whatever they answer and that nobody in the group sees it

  @ui
  Scenario: The user goes on without giving the research consent
    Given an adult user who is asked for the research consent
    When the user continues without giving the research consent
    Then the user reaches the home screen
    And no research consent and no commercial licence consent is recorded for the user
    And the user is not asked for the research consent when opening the app again

  @ui
  Scenario: The user gives the research consent
    Given an adult user who is asked for the research consent
    When the user gives the research consent and continues
    Then the version of the research consent given is recorded
    And no commercial licence consent is recorded for the user

  @ui @screen
  Scenario: The commercial licence consent is offered only to who gives the research consent
    Given an adult user who is asked for the research consent
    Then the commercial licence consent is not on the screen
    When the user ticks the research consent
    Then the commercial licence consent appears, not preselected
    When the user unticks the research consent
    Then the commercial licence consent is no longer on the screen

  @ui
  Scenario: The user gives the research consent and the commercial licence consent
    Given an adult user who is asked for the research consent
    When the user gives the research consent and the commercial licence consent and continues
    Then the version of each consent given is recorded on its own

  Scenario: The commercial licence consent cannot be given without the research consent
    Given an adult user who is asked for the research consent
    When the user tries to give the commercial licence consent without the research consent
    Then no commercial licence consent is recorded for the user

  @ui
  Scenario Outline: A user under 18 is never asked for the research consent
    Given a device in the EEA that has never used TheLever
    When the user opens the app
    And declares an age of <age>
    And accepts the terms of use
    And gives the game consent
    And answers the cookie consent
    Then the user reaches the home screen without being asked for the research consent

    Examples:
      | age |
      | 16  |
      | 17  |

  @ui
  Scenario Outline: Who comes in through a link to a game of the group is not asked for the research consent on the way
    Given a device that has never used TheLever
    And a link to <game>
    When the user opens that link
    And declares an age of 30
    And accepts the terms of use
    And gives the game consent
    And answers the cookie consent
    Then the user goes on to <game> without being asked for the research consent

    Examples:
      | game             |
      | an existing room |
      | a sent game      |
      | a league         |

  @ui
  Scenario: Who came in through a link is asked the first time they open the home screen
    Given an adult player who completed the first access through the invitation link to a room
    When the player opens the home screen
    Then the player is asked for the research consent

  Scenario: The research consent of a user under 18 is not recorded
    Given a user of 17 who has completed the first access
    When the user tries to give the research consent
    Then no research consent is recorded for the user

  @ui @screen
  Scenario: The research consent explains everything it implies
    Given an adult user who is asked for the research consent
    When the user opens everything the research consent implies
    Then the user reads what is used, who uses it, that only totals are published openly, how long it is kept and how to withdraw it
    When the user ticks the research consent and opens everything the commercial licence consent implies
    Then the user reads who the data are licensed to and what for, and that a model already trained cannot be untrained

  @ui @screen
  Scenario: Global Privacy Control makes the commercial licence consent unavailable
    Given a browser that sends the Global Privacy Control signal
    And an adult user who is asked for the research consent
    When the user ticks the research consent
    Then the commercial licence consent cannot be ticked
    And the user is told why

  Scenario: The commercial licence consent is not recorded for a browser that sends Global Privacy Control
    Given a browser that sends the Global Privacy Control signal
    And an adult user who is asked for the research consent
    When the user gives the research consent and the commercial licence consent and continues
    Then the version of the research consent given is recorded
    And no commercial licence consent is recorded for the user

  @ui
  Scenario: A player from before the research consent is asked once when opening the home screen
    Given an adult player who completed the first access before the research consent was asked
    When the player opens the app
    Then the player is asked for the research consent
    When the player continues without giving the research consent
    And opens the app again
    Then the player reaches the home screen without being asked for the research consent

  @ui
  Scenario: A player from before the research consent is not asked on the way to a game of the group
    Given an adult player who completed the first access before the research consent was asked
    And an invitation link to an existing room
    When the player opens the invitation link
    Then the player is asked for a nickname to join that room, without being asked for the research consent

  @ui
  Scenario: A player who has turned 18 is asked the next time they open the app
    Given a player who completed the first access at 17 and has turned 18
    When the player opens the app
    Then the player is asked for the research consent

  @ui @todo
  Scenario: Nothing from the ad network loads before the cookie consent
    Given a device that has never used TheLever
    When the user opens the app
    And has not answered the cookie consent yet
    Then no ad network script and no non-essential cookie is loaded

  @ui @todo
  Scenario: Rejecting cookies is as easy as accepting them
    Given the user is shown the cookie consent
    Then rejecting takes the same number of taps as accepting

  @ui @todo
  Scenario: The home screen never shows an ad
    Given a device that has completed the first access
    And the player has voted today's dilemma
    When the user reaches the home screen
    Then no ad is shown

  @ui
  Scenario: The age screen does not reveal the minimum age
    Given a device that has never used TheLever
    When the user opens the app
    Then the user is asked for a year of birth with no year preselected
    And the screen does not mention any minimum age

  @ui
  Scenario: A user arriving from an invitation link goes to that room
    Given a device that has never used TheLever
    And an invitation link to an existing room
    When the user opens the invitation link
    And declares an age of 30
    And accepts the terms of use
    And gives the game consent
    And answers the cookie consent
    Then the user is asked for a nickname to join that room

  @ui
  Scenario Outline: Minimum age depends on the region
    Given a device that has never used TheLever
    And the user is <region>
    When the user opens the app
    And declares an age of <age>
    Then the user <outcome>

    Examples:
      | region                   | age | outcome                              |
      | in the EEA               | 15  | cannot access any feature of the app |
      | in the EEA               | 16  | is shown the terms of use            |
      | in the EEA               | 17  | is shown the terms of use            |
      | in the EEA               | 18  | is shown the terms of use            |
      | in the rest of the world | 17  | cannot access any feature of the app |
      | in the rest of the world | 18  | is shown the terms of use            |

  @ui
  Scenario Outline: The month of birth is asked of whoever may be under 18
    Given a device <region> that has never used TheLever
    When the user opens the app
    And chooses the year of birth of someone who turns <age> this year
    Then the user is also asked for the month of birth, with no month preselected

    Examples:
      | region                   | age |
      | in the EEA               | 15  |
      | in the EEA               | 16  |
      | in the EEA               | 18  |
      | in the rest of the world | 17  |
      | in the rest of the world | 18  |

  @ui
  Scenario Outline: The app is not available in blocked countries
    Given a device that has never used TheLever
    And the user is in <country>
    When the user opens the app
    Then the user is told that TheLever is not available in their country
    And the user cannot access any feature of the app

    Examples:
      | country               |
      | a sanctioned country  |
      | the United Kingdom    |

  Scenario: Only the region is stored, not the IP address
    Given a device that has never used TheLever
    When the user completes the first access
    Then the region is stored with the declared age
    And the IP address is not stored

  Scenario: The first visit records where it came from
    Given a device that has never used TheLever
    When the user opens the app from a link with the source "cartel", the campaign "bares" and the content "tinder"
    Then the first visit is recorded with that source, that campaign and that content

  @ui @screen
  Scenario: The first visit from the invitation to a room records that it came from a room
    Given a device that has never used TheLever
    And an invitation link to an existing room
    When the user opens the invitation link
    Then the first visit is recorded as coming from the invitation to a room

  @ui
  Scenario: A user under the minimum age stays blocked on that device
    Given a device in the EEA where the user declared an age of 15
    When the user opens the app again
    Then the user cannot access any feature of the app

  @ui
  Scenario: A returning user skips age, terms and consent
    Given a device that has completed the first access
    When the user opens the app
    Then the user reaches the home screen without being asked for age, terms or the game consent

  @ui @screen @todo
  Scenario: A user with an account signs in instead of declaring the age
    Given a device that has never used TheLever
    And an account with a declared age, accepted terms and the game consent
    When the user opens the app
    And chooses to sign in to that account
    Then the region of the device is determined
    And the user answers the cookie consent
    And the Global Privacy Control signal of the browser is read
    And the user reaches the home screen without being asked for age, terms or the game consent

  @ui @todo
  Scenario: Signing in from a blocked country is not allowed
    Given an account with a declared age, accepted terms and the game consent
    And the user is in a blocked country
    When the user tries to sign in to that account on a new device
    Then the user is told that TheLever is not available in their country

  @ui @screen
  Scenario: Global Privacy Control rejects personalised ads
    Given a browser that sends the Global Privacy Control signal
    When the user answers the cookie consent
    Then personalised ads are not enabled
    And the user is told why

  @ui
  Scenario: Substantially changed terms must be accepted again
    Given a player who accepted a previous version of the terms of use
    And a new version marked as substantial has been published
    When the player opens the app
    Then the player is asked to accept the new terms before playing
    And the accepted version is recorded

  @ui
  Scenario: A changed game consent must be given again
    Given a player who gave a previous version of the game consent
    And a new version that requires new consent has been published
    When the player opens the app
    Then the player sees the game consent screen with a notice that it has changed, separate from the terms of use
    And the player cannot create or join a room until giving it
    And the accepted version is recorded when the player gives it

  Scenario: Game data is deleted within 24 hours of the room closing
    Given a room where the player played closed 24 hours ago
    Then no vote, prediction, reaction or point of any player from that game is kept

  @ui @screen
  Scenario: The app offers to be installed
    Given a device that has completed the first access
    And the app is not installed on the home screen
    When the user reaches the home screen
    Then the user is offered to install the app

  @ui @screen
  Scenario: A closed install offer comes back only after 30 days and a finished game
    Given the user closed the offer to install the app
    When the user reaches the home screen again before 30 days have passed
    Then the user is not offered to install the app
    When 30 days have passed and the user finishes a game
    Then the user is offered to install the app again
