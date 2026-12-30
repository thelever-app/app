Feature: After the game
  As a player
  I want to share how the game went and play again if we feel like it
  So that the fun continues and more people discover TheLever

  Rule: Nominal room

    Background:
      Given a nominal room with players "Ana", "Luis" and "Marta"
      And the game has ended

    @ui
    Scenario: A player shares a personal card
      Given "Luis" finished first, is El Mentalista and "Verso suelto" and is best known by "Marta"
      When "Luis" shares his card
      Then the card shows that he finished first
      And his titles El Mentalista and "Verso suelto"
      And that "Marta" knows him best

    @ui
    Scenario: The card shows the partner of Almas gemelas
      Given "Luis" and "Ana" are "Almas gemelas"
      When "Luis" shares his card
      Then the card shows the title "Almas gemelas" with the avatar of "Ana"
      And "Luis" can show the nickname of "Ana" before sharing

    @ui
    Scenario: The card hides the other nicknames unless the player shows them
      Given "Luis" is best known by "Marta"
      When "Luis" shares his card
      Then the card shows the avatar of "Marta" without her nickname
      When "Luis" shows the other nicknames on his card
      Then the card shows the nickname of "Marta"

    @ui
    Scenario: The end of the game sums up the game results
      Given "Luis" is El Mentalista and "Marta" is "Imán de reacciones"
      Then each player sees at the end of the game the ranking with the badges of the titles
      And each player sees at the end of the game every title of the game with who won it

    @ui @screen @todo
    Scenario: A player chooses to watch a rewarded ad to see how each player reads them
      Given a rewarded ad is ready
      When "Luis" chooses to watch the rewarded ad at the end of the game
      And the ad finishes
      Then only "Luis" sees how many of his votes each other player guessed
      And the dilemma where the fewest players guessed his vote

    @ui @todo
    Scenario: There is no reward when no rewarded ad is ready
      Given no rewarded ad is ready
      When "Luis" sees the end of the game
      Then he is not offered the reward

    @todo
    Scenario: A late player is counted only on the rounds they played
      Given "Marta" joined the game in the third of 6 rounds
      When "Marta" watches the rewarded ad
      Then the guesses about her votes count only the 4 rounds she played

    @ui @todo
    Scenario: The reward is not kept
      Given "Luis" has seen how each player reads him
      When "Luis" leaves the end of the game
      Then that reward is not in his history
      And it is not on his card

    @ui @todo
    Scenario: Nobody has to watch the rewarded ad
      When "Luis" does not choose the rewarded ad
      Then "Luis" can share his card and play the rematch as usual

  Rule: Anonymous room

    Background:
      Given an anonymous room with players "Ana", "Luis" and "Marta" and 8 dilemmas
      And the game has ended

    @ui
    Scenario: A player shares the group card
      When "Luis" shares the card
      Then the card shows that the group played 8 dilemmas
      And shows the dilemma that divided the group the most
      And shows no information about any player

    @ui
    Scenario: The end of the game shows the ranking of who reads the group best
      Then each player sees at the end of the game the ranking of who reads the group best

    @ui
    Scenario: The end of the game shows the titles of an anonymous room
      Given "Luis" is "Ojo de halcón" and "Marta" is "El Rayo"
      Then each player sees at the end of the game who got each title of an anonymous room
      And the ranking shows the badge of "Ojo de halcón" next to "Luis" and the badge of "El Rayo" next to "Marta"

    Scenario: The most divisive dilemma is the closest to an even split
      Given the third dilemma was voted 2 to 1
      And every other dilemma was voted 3 to 0
      When "Luis" shares the card
      Then the card shows the third dilemma as the one that divided the group the most

    Scenario: A tie for the most divisive dilemma goes to the first one
      Given the second and the fifth dilemmas were both voted 2 to 1
      And every other dilemma was voted 3 to 0
      When "Luis" shares the card
      Then the card shows the second dilemma as the one that divided the group the most

  Rule: Any room

    Background:
      Given a room with players "Ana", "Luis" and "Marta"
      And "Ana" is the host
      And the game has ended

    @ui @screen
    Scenario: A player goes back from the end of the game to the titles and the ranking
      Given the game has ended
      When "Luis" chooses to see the titles and the ranking
      Then "Luis" sees the ranking
      When "Luis" goes to the first title of the game
      Then "Luis" sees the first title of the game

    @ui
    Scenario: A player starts a rematch with the same group
      When "Luis" starts a rematch
      Then all players still in the room move to the lobby of a new game
      And the new game keeps the configuration of the previous one
      And "Ana" is still the host

    Scenario: Two players start the rematch at the same time
      When "Luis" and "Marta" start a rematch at the same time
      Then all players still in the room move to the lobby of one new game

    @ui @screen @todo
    Scenario: Each player sees one interstitial ad when leaving the game results
      When "Luis" leaves the game results for the end of the game
      Then "Luis" is shown one full screen ad from the ad network
      And then sees the end of the game
      And is not shown another full screen ad in that game

    @ui
    Scenario: The host is still disconnected when the rematch starts
      Given "Luis" has been in the room longer than "Marta"
      And "Ana" disconnected before the game ended
      When "Marta" starts a rematch
      Then "Luis" is the host

    @ui
    Scenario: The host recovers the role after reconnecting
      Given "Ana" disconnected and "Luis" became the host in the lobby of the rematch
      When "Ana" reconnects
      Then "Ana" is the host again

    @ui
    Scenario: The host changes the configuration before the rematch starts
      Given the players are in the lobby of the rematch
      When "Ana" changes the rounds
      Then the rematch uses the new rounds

    Scenario: The rematch keeps the rounds without their dilemmas
      Given round 1 had a specific dilemma and round 3 a new one
      When the players are in the lobby of the rematch
      Then round 1 is specific and has no dilemma
      And round 3 is new and has no dilemma

    Scenario: The rematch does not repeat dilemmas
      Given the room has already played 8 dilemmas
      When the rematch starts
      Then none of its dilemmas has been played before in that room

    @ui
    Scenario: The categories of a random round run out
      Given the room has played every dilemma of the categories of round 2
      When "Luis" starts a rematch
      Then "Ana" is told round 2 has no new dilemmas left
      And "Ana" can change its categories

    @ui @todo
    Scenario: The rematch lobby suggests the next ambience to the host
      Given the game was played with the ambience "Classic" unchanged
      And "Ana", "Luis" and "Marta" are 18 or older
      When the players are in the lobby of the rematch
      Then "Ana" is suggested the ambience "Spicy"
      And "Luis" and "Marta" see no suggestion
      When "Ana" accepts the suggestion
      Then the rematch has the configuration of "Spicy"

    @todo
    Scenario Outline: The suggestion only offers what the group can play
      Given the game was played with <configuration>
      And <group>
      When the players are in the lobby of the rematch
      Then "Ana" is suggested <suggestion>

      Examples:
        | configuration                        | group                                    | suggestion               |
        | the ambience "Spicy" unchanged       | the three players are 18 or older        | the ambience "No filter" |
        | the ambience "Classic" unchanged     | "Marta" is 17                            | no ambience              |
        | the ambience "Spicy" unchanged       | "Marta" has left the room                | no ambience              |
        | the ambience "No filter" unchanged   | the three players are 18 or older        | no ambience              |
        | a custom configuration               | the three players are 18 or older        | no ambience              |

    @ui
    Scenario: A player leaves instead of playing the rematch
      When "Marta" leaves the room
      And "Ana" starts a rematch
      Then the rematch lobby has "Ana" and "Luis"

    @ui
    Scenario: The end of the game takes the player back to the start
      When "Marta" goes back to the start from the end of the game
      Then "Marta" sees the home screen
      And "Marta" is no longer in the room

    @ui @screen
    Scenario: A player shares TheLever from the end of the game
      When "Luis" shares TheLever from the end of the game
      Then "Luis" has a message about TheLever with a link to send to another group
      And "Luis" is still in the room
      When someone who has never used TheLever opens that link
      Then their first visit is recorded as coming from the end of a game

    @ui @screen
    Scenario: The host is not offered to share TheLever at the end of the game
      When "Ana" sees the end of the game
      Then the end of the game does not offer "Ana" to share TheLever

    @ui @screen
    Scenario: The end of the game offers to install TheLever
      Given "Luis" can install TheLever on his device
      When "Luis" sees the end of the game
      Then the end of the game offers "Luis" to install TheLever

    @ui
    Scenario: Offering to install TheLever at the end of the game is counted in the product analytics
      When "Luis" is offered to install TheLever at the end of the game and installs it
      Then the product analytics counts that "Luis" was offered to install TheLever at the end of a game
      And that he installed it from there

    Scenario: Offering to install TheLever is not counted for a player who objects to product analytics
      Given "Luis" objects to product analytics in the settings
      When "Luis" is offered to install TheLever at the end of the game and installs it
      Then the product analytics counts nothing about installing TheLever for "Luis"

    @ui
    Scenario: Choosing to share TheLever at the end of the game is counted in the product analytics
      When "Luis" chooses to share TheLever at the end of the game
      Then the product analytics counts that "Luis" chose to share TheLever at the end of a game

    Scenario: Choosing to share TheLever is not counted for a player who objects to product analytics
      Given "Luis" objects to product analytics in the settings
      When "Luis" chooses to share TheLever at the end of the game
      Then the product analytics counts nothing about sharing TheLever for "Luis"

    @ui @todo
    Scenario: A player plays the dilemmas of a past game with another group
      Given "Luis" played a game hosted by "Ana" with 6 dilemmas from the catalog
      When "Luis" opens that game in his history
      And chooses to play these dilemmas with another group
      Then "Luis" is the host of a new room with those 6 dilemmas

    @todo
    Scenario: A room for another group keeps the settings of the original game
      Given "Luis" played an anonymous game with adults-only and compromising dilemmas
      When "Luis" plays these dilemmas with another group
      Then "Luis" is not asked for an ambience
      And the new room is anonymous, adults only and with compromising dilemmas
      And the lobby shows the room as "Custom"

    @todo
    Scenario: Private dilemmas of other players are not copied
      Given the game played a private dilemma of "Ana" and a private dilemma of "Luis"
      When "Luis" plays these dilemmas with another group
      Then the new room has the private dilemma of "Luis"
      And it does not have the private dilemma of "Ana"

    @ui @todo
    Scenario: The home screen suggests it once on another day
      Given "Luis" played a game hosted by "Ana" yesterday
      When "Luis" opens the app today
      Then the home screen suggests playing the dilemmas of the game with "Ana" with his own people
      When "Luis" closes the suggestion
      Then it is not shown again for that game

    @todo
    Scenario: The analytics counts rooms born from another room
      Given "Luis" has not objected to the usage analytics
      When "Luis" plays the dilemmas of a past game with another group
      Then the usage analytics counts one room born from another
      And it records no vote

    Scenario: The room closes when everyone has left
      When every player has left the room
      Then the room closes
      And its invitation link no longer lets anyone in

    Scenario: The room closes after 15 minutes with no player connected
      Given no player has been connected to the room for 15 minutes
      Then the room closes
      And its invitation link no longer lets anyone in

    Scenario: The room stays open while players are connected
      Given every player is still connected
      And nobody has done anything in the room for 20 minutes
      Then the room is still open

    @ui @screen @todo
    Scenario: The end of the game shows a banner ad
      When the players see the end of the game
      Then a 320 x 100 banner ad appears below the main actions
      And it does not cover any of them

    @ui @screen
    Scenario: An adult player is invited to support TheLever when chance picks the game
      Given "Luis" is 18 or older
      And chance picks this game to invite "Luis" to donate
      When "Luis" sees the end of the game
      Then the end of the game shows one line to support TheLever with a donation
      And it does not cover the main actions

    @ui @screen
    Scenario: The end of the game shows no invitation when chance does not pick it
      Given "Luis" is 18 or older
      And chance does not pick this game to invite "Luis" to donate
      When "Luis" sees the end of the game
      Then the end of the game shows no invitation to donate

    @ui @screen
    Scenario: The home screen invites an adult player to support TheLever until they close the card
      Given "Luis" is 18 or older
      When "Luis" opens the home screen
      Then the home screen shows a card to support TheLever with a donation
      When "Luis" closes the card
      Then it is not shown again on this device

    @ui @screen
    Scenario: A player under 18 is not invited to donate
      Given "Marta" is 17
      And chance picks this game to invite "Marta" to donate
      When "Marta" sees the end of the game
      And opens the home screen
      Then she sees no invitation to donate

    @ui
    Scenario: An adult who has not given the research consent is reminded of it at the end of a game
      Given "Luis" is 18 or older and has not given the research consent
      When "Luis" sees the end of the game
      Then the end of the game shows "Luis" one line that asks whether his games may help research
      And it is the only notice of that end of the game

    @ui
    Scenario: The reminder of the research consent is shown only once
      Given "Luis" is 18 or older and has not given the research consent
      And "Luis" has already seen the reminder of the research consent at the end of a game
      When "Luis" sees the end of the game
      Then the end of the game shows "Luis" no reminder of the research consent

    @ui
    Scenario: The reminder opens the research consent without leaving the end of the game
      Given "Luis" is 18 or older and has not given the research consent
      When "Luis" opens the reminder of the research consent at the end of the game
      And gives the research consent and continues
      Then the version of the research consent given by "Luis" is recorded
      And "Luis" sees the end of the game, still in the room

    @ui @screen
    Scenario: A player closes the reminder of the research consent
      Given "Luis" is 18 or older and has not given the research consent
      When "Luis" closes the reminder of the research consent at the end of the game
      Then the end of the game shows "Luis" no reminder of the research consent
      And no research consent is recorded for "Luis"
      And "Luis" is not asked for the research consent when he opens the home screen

    @ui
    Scenario Outline: The reminder is only for adults who have not given the research consent
      Given "Marta" <state>
      When "Marta" sees the end of the game
      Then the end of the game shows "Marta" no reminder of the research consent

      Examples:
        | state                          |
        | is 17                          |
        | has given the research consent |

  Rule: Going on tomorrow

    Background:
      Given a room with players "Ana", "Luis" and "Marta"
      And "Ana" is the host
      And the game has ended

    @ui
    Scenario: A player sends the group a game to go on tomorrow
      When "Luis" goes on tomorrow
      Then a sent game of "Luis" is created with "Ana", "Luis" and "Marta" as members
      And each member has the nickname and the avatar they had in the room
      And its deadline is 24 hours
      And the share sheet opens with the message and the link of the sent game

    @ui
    Scenario: The others see that the game for tomorrow has been sent
      When "Luis" goes on tomorrow
      Then "Ana" and "Marta" see that "Luis" has sent the game for tomorrow
      And "Ana" can share its link

    Scenario: Two players go on tomorrow at the same time
      When "Luis" and "Marta" go on tomorrow at the same time
      Then only one sent game is created
      And both can share its link

    @ui
    Scenario: A player who has left is a member too
      Given "Marta" has left the room
      When "Luis" goes on tomorrow
      Then a sent game of "Luis" is created with "Ana", "Luis" and "Marta" as members

    Scenario: A player who left before the rematch is a member too
      Given "Marta" has left the room
      And "Ana" and "Luis" have played the rematch
      When "Luis" goes on tomorrow
      Then a sent game of "Luis" is created with "Ana", "Luis" and "Marta" as members

    Scenario: An expelled player is not a member
      Given "Ana" has expelled "Marta" from the lobby of the rematch
      And "Ana" and "Luis" have played the rematch
      When "Luis" goes on tomorrow
      Then a sent game of "Luis" is created with "Ana" and "Luis" as members

    Scenario: Two players with the same nickname are told apart by a number
      Given another "Luis" has joined the room after the game ended
      When "Ana" goes on tomorrow
      Then a sent game of "Ana" is created with "Ana", "Luis", "Marta" and "Luis 2" as members

    Scenario: The game for tomorrow keeps the settings of the room
      Given the room is Spicy with a specific round
      When "Luis" goes on tomorrow
      Then the sent game is Spicy with 5 random dilemmas
      And none of its dilemmas has been played before in that room

    Scenario: There is only one game for tomorrow in a room
      Given "Luis" has gone on tomorrow
      When the players play the rematch
      Then the end of the game shows that "Luis" has sent the game for tomorrow
      And the rematch has played none of the dilemmas of the sent game

    @ui
    Scenario: A member goes straight in on the device they played with
      Given "Luis" has gone on tomorrow
      When "Marta" opens the link of the sent game
      Then "Marta" sees the first dilemma without choosing a nickname

    @ui
    Scenario: A member finds the game for tomorrow on the home even if nobody shares it
      Given "Luis" has gone on tomorrow
      When "Marta" goes back to the start from the end of the game
      Then the home shows "Marta" that it is her turn in the sent game of "Luis"

    Scenario: A member chooses their nickname on another device
      Given "Luis" has gone on tomorrow
      When "Marta" opens the link of the sent game on another device
      Then she chooses who she is among "Ana" and "Marta"

    Scenario: The nickname of who deletes their data is no longer kept for them
      Given "Luis" has gone on tomorrow
      When "Marta" deletes her data
      Then the sent game keeps no nickname for the device of "Marta"

    Scenario: The product analytics counts the games sent from a room and whether their link is shared
      When "Luis" goes on tomorrow and shares the link
      Then the product analytics counts a sent game that comes from a room
      And that "Luis" shared its link

  Rule: Restarting the game

    Background:
      Given a room with players "Ana", "Luis" and "Marta"
      And "Ana" is the host

    @ui
    Scenario: The host restarts a game in progress
      Given the game is on the decision phase of its third round
      When "Ana" restarts the game
      Then all players still in the room move to the lobby of a new game
      And the new game keeps the configuration of the previous one

    Scenario: Restarting keeps the votes given and records the game as stopped
      Given the game is on the decision phase of its second round
      And "Luis" has voted the second dilemma
      When "Ana" restarts the game
      Then the votes of the first and the second dilemmas are kept
      And the game is recorded as stopped before its end

    Scenario: Only the dilemmas revealed before restarting count as played
      Given the game is on the decision phase of its third round
      When "Ana" restarts the game
      Then the first two dilemmas count as played in the room
      And the third dilemma does not

    @ui
    Scenario: Only the host can restart the game
      Given the game is on the decision phase of its second round
      Then "Ana" can restart the game
      And neither "Luis" nor "Marta" can
