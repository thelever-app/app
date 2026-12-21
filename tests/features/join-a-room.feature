Feature: Join a room
  As a player
  I want to join a room someone else has created
  So that I can play with my group

  @ui
  Scenario Outline: The player joins with any invitation method
    Given a device that has completed the first access
    And an existing room in the lobby
    When the player uses the room's <method>
    And confirms a nickname
    Then the player enters the lobby
    And sees who is in the room

    Examples:
      | method          |
      | invitation link |
      | code            |
      | QR              |

  @ui
  Scenario: The player sees who is in the room before joining
    Given a room with "Ana" and "Marta"
    When a player opens its invitation link
    Then the player sees the avatars of "Ana" and "Marta" before entering

  @ui
  Scenario: The player sees the type of room before joining
    Given a nominal room created by "Ana"
    When a player opens its invitation link
    Then the player sees that the room belongs to "Ana" and is nominal before entering

  @ui
  Scenario: The player sees the ambience of the room before joining
    Given a room created with the ambience "Spicy no filter"
    When a player opens its invitation link
    Then the player sees that the room is "Spicy no filter", anonymous, with adults-only dilemmas and with compromising dilemmas before entering

  @ui
  Scenario Outline: The player sees the minimum number of players before joining
    Given a <room> room
    When a player opens its invitation link
    Then the player sees the badge "<badge>" next to the ambience before entering

    Examples:
      | room      | badge      |
      | nominal   | 2+ players |
      | anonymous | 3+ players |

  @ui
  Scenario: The player sees who is in an adults-only room before joining
    Given a room marked as adults only with 4 players
    When a player opens its invitation link
    Then the player sees that the room is for adults only and has 4 players before entering

  @ui
  Scenario: The code goes through only with the button
    Given a player on the join screen
    When the player types the 5 characters of the code of an existing room
    Then the player still sees the join screen
    And sees that room after pressing the button to enter

  @ui
  Scenario: Any player changes the rounds in the lobby
    Given "Luis" is in the lobby of the room of "Ana"
    When "Luis" adds a round and sets it as random from "honesty"
    Then everyone in the lobby sees the new round

  @ui
  Scenario: A player creates the dilemma of a new round
    Given round 3 is new and has no dilemma
    And "Luis" has an account
    When "Luis" creates a dilemma for round 3 from the lobby
    And it passes the automatic filter
    Then round 3 plays that dilemma
    And it is saved in the dilemmas of "Luis"

  @ui
  Scenario: A doubtful dilemma created for a round leaves the round free
    Given round 3 is new and has no dilemma
    And "Luis" has an account
    When "Luis" saves a dilemma for round 3 that the automatic filter marks as doubtful
    Then round 3 has no dilemma
    And the dilemma is in the dilemmas of "Luis" as "in review"

  @ui
  Scenario: A dilemma that fails the filter is not chosen
    Given round 3 is new and has no dilemma
    And "Luis" has an account
    When "Luis" creates a new dilemma for round 3 from the lobby that fails the automatic filter
    Then round 3 does not get it
    And "Luis" sees the reason, the facts it is based on, the rule applied, that the decision was automatic and how to appeal

  @ui
  Scenario: The player is offered the gap when naming a real person
    Given round 3 is new and has no dilemma
    And "Luis" has an account
    When "Luis" writes a new dilemma for round 3 that mentions a person by name
    Then "Luis" is offered to use the gap "someone in the group" instead

  @ui
  Scenario: Only catalog dilemmas suitable for the room are offered
    Given round 3 is specific and has no dilemma
    And a room not marked as adults only
    When "Luis" searches the catalog for the dilemma of round 3
    Then only dilemmas suitable for players from 16 are offered

  @ui
  Scenario: Only dilemmas suitable for the room can be chosen
    Given round 3 is specific and has no dilemma
    And a room not marked as adults only
    When "Luis" tries to choose one of his private dilemmas for adults for round 3
    Then round 3 does not get it

  @ui
  Scenario: A player chooses the dilemma of a specific round
    Given round 3 is specific and has no dilemma
    When "Luis" chooses "La cartera" from the catalog for round 3
    Then round 3 plays "La cartera"
    And the other players see that another player has put the dilemma of round 3, without its text

  @ui
  Scenario: A player chooses one of their dilemmas for a round
    Given round 3 is specific and has no dilemma
    And "Luis" has the private dilemma "El examen"
    When "Luis" chooses "El examen" from his dilemmas for round 3
    Then round 3 plays "El examen"

  @ui
  Scenario: A dilemma in review cannot be put in a round
    Given round 3 is specific and has no dilemma
    And "Luis" has a private dilemma in review
    Then "Luis" cannot choose it for round 3

  @ui @screen
  Scenario: The picker opens on the dilemmas of the player when they have any
    Given "Luis" has a private dilemma
    When "Luis" chooses the dilemma of a specific round
    Then the picker opens on his dilemmas

  @ui
  Scenario: Only the player who put the dilemma of a round sees it and changes it
    Given "Luis" has put the dilemma of round 3
    Then only "Luis" sees its text
    And only "Luis" can change it or remove it

  @ui
  Scenario: The host empties a round with the dilemma of another player
    Given "Luis" has put the dilemma of round 3 in the room of "Ana"
    When "Ana" empties round 3
    Then round 3 has no dilemma

  @ui
  Scenario: Nobody removes a round with the dilemma of another player
    Given "Luis" has put the dilemma of round 3 in the room of "Ana"
    Then "Marta" cannot remove round 3

  @ui
  Scenario: The first player to fill a round gets it
    Given round 3 is new and has no dilemma
    When "Luis" and "Marta" put a dilemma in round 3 at the same time
    Then round 3 gets the dilemma of the first of them
    And the other is told that another player has just put the dilemma of round 3

  @ui
  Scenario: Nobody knows who put the dilemma of a round before the reveal
    Given "Luis" has put the dilemma of round 3
    Then no player in the lobby sees who put it

  Scenario Outline: A round without its dilemma plays a random one
    Given round 3 is <origin> and has no dilemma
    When the game starts
    Then round 3 plays a random dilemma from every category

    Examples:
      | origin   |
      | specific |
      | new      |

  @ui @screen
  Scenario: The nickname is prefilled with the last one used
    Given a player who last played as "Ana"
    When the player opens an invitation link
    Then the nickname field shows "Ana"

  @ui
  Scenario: Each player gets a random avatar not used in the room
    Given a room where some avatars are already taken
    When a player opens its invitation link
    Then the player sees a random avatar that nobody in the room has
    And enters the room with it if they do not change it

  @ui
  Scenario: The player chooses another avatar before joining
    Given a player who has opened an invitation link
    When the player chooses another avatar
    And joins the room
    Then everyone in the lobby sees the player with that avatar

  @ui
  Scenario: The player changes the avatar in the lobby
    Given a player in the lobby
    When the player chooses another avatar
    Then everyone in the lobby sees the new avatar

  @ui
  Scenario: The player changes the nickname in the lobby
    Given "Luis" is in the lobby
    When "Luis" changes his nickname to "Lucho"
    Then everyone in the lobby sees "Lucho" with the avatar "Luis" had

  @ui
  Scenario: Nobody takes the nickname of a player with the same avatar in the lobby
    Given a lobby with "Ana" and "Luis", who have the same avatar
    When "Luis" tries to change his nickname to "ana"
    Then "Luis" keeps his nickname
    And is asked to choose another nickname or another avatar

  @ui @screen
  Scenario: The player sees that their nickname and avatar can be changed
    Given "Luis" is in the lobby
    Then "Luis" sees the edit mark on his own avatar
    And on nobody else's

  @ui @screen
  Scenario: The lobby shows the players in a grid
    Given a lobby with 15 players
    Then the lobby shows them in rows of 5 avatars with their nicknames below

  @ui @screen
  Scenario: The join screen and the lobby show the name of TheLever
    Given a room created by "Ana"
    When a player opens its invitation link
    Then the player sees the logo and the name of TheLever
    When the player joins the room
    Then the player sees the logo and the name of TheLever in the lobby

  @ui
  Scenario: Two players can share an avatar
    Given a lobby with a player called "Ana"
    When "Luis" joins with the avatar of "Ana"
    Then both players are in the room with the same avatar

  @ui @screen
  Scenario: The player is told the nickname is already in the room
    Given a lobby with a player called "Ana"
    When another player opens its invitation link and types the nickname "ana"
    Then the player is told that someone called "Ana" is already in the room
    And can still join

  @ui
  Scenario Outline: Nobody has both the nickname and the avatar of another player
    Given a lobby with a player called "Ana"
    When a player called "<nickname>" tries to take the avatar of "Ana" <moment>
    Then the player does not get that avatar
    And is asked to choose another one

    Examples:
      | nickname | moment       |
      | Ana      | when joining |
      | ana      | when joining |
      | Aná      | in the lobby |

  @ui
  Scenario: Two players can share a nickname
    Given a lobby with a player called "Ana"
    When another player joins as "Ana"
    Then both players are in the room
    And each one is distinguished by their avatar

  @ui
  Scenario: A player under 18 cannot join an adults-only room
    Given a room marked as adults only
    When a player who declared an age of 17 tries to join
    Then the player is told the room is for adults only
    And does not enter the room

  @ui
  Scenario: A full room cannot be joined
    Given a room with 50 players
    When another player tries to join
    Then the player is told the room is full
    And does not enter the room

  @ui
  Scenario: A code that does not match any room
    When a player enters a code that does not match any room
    Then the player is told the room does not exist

  @ui
  Scenario: The player reaches the code from the screen to create a room
    Given a player on the screen to create a room
    When the player chooses to join with a code
    Then the player sees the join screen

  @ui
  Scenario: An expelled player asks the host to come back
    Given "Luis" was expelled from the lobby of "Ana"
    When "Luis" tries to join that game again
    Then "Luis" does not enter the room
    And "Luis" waits for "Ana" to let him back in
    And "Ana" is asked whether to let "Luis" back in

  @ui
  Scenario: An expelled player who reconnects asks the host to come back
    Given "Luis" was expelled from the lobby of "Ana" while he was disconnected
    When "Luis" reconnects to the room
    Then "Luis" waits for "Ana" to let him back in
    And "Ana" is asked whether to let "Luis" back in

  @ui
  Scenario: The host lets an expelled player back in
    Given "Luis" has asked "Ana" to come back after being expelled
    When "Ana" lets "Luis" back in
    Then "Luis" enters the lobby

  @ui
  Scenario: The host lets an expelled player back in once the game has started
    Given "Luis" was expelled from the lobby of "Ana"
    And the game is on the decision phase of its second round
    And "Luis" has asked "Ana" to come back
    When "Ana" lets "Luis" back in
    Then "Luis" joins the second round like any player who joins late

  @ui
  Scenario: The host does not let an expelled player back in
    Given "Luis" has asked "Ana" to come back after being expelled
    When "Ana" does not let "Luis" back in
    Then "Luis" is told he cannot join this game again
    And "Luis" cannot ask again to come back to this game

  @ui
  Scenario: An expelled player cancels the request to come back
    Given "Luis" has asked "Ana" to come back after being expelled
    When "Luis" cancels the request
    Then "Ana" is no longer asked whether to let "Luis" back in

  @ui
  Scenario: Whoever has the host role answers the request to come back
    Given "Luis" was expelled from the lobby of "Ana"
    And "Ana" left the game voluntarily and "Marta" became the host
    When "Luis" asks to come back
    Then "Marta" is asked whether to let "Luis" back in

  @ui
  Scenario: Requests to come back are asked one after another
    Given "Luis" and "Pedro" were expelled from the lobby of "Ana"
    When both ask to come back at the same time
    Then "Ana" is asked about one of them
    And once she answers, about the other

  @ui
  Scenario: An expelled player can join the rematch
    Given a player who was expelled from a game
    When the host starts the rematch
    And the player joins the room
    Then the player enters the lobby of the rematch

  @ui
  Scenario: Joining a game that has already started
    Given a game on the decision phase of its third round
    When a player joins the room
    Then the player can answer the third dilemma
    And the player is recorded as "did not vote" for the first two dilemmas

  @ui
  Scenario: Joining a game during the reveal of a round
    Given a game on the reveal of its second round
    When a player joins the room
    Then the player sees the reveal of the second dilemma

  Scenario: A player who joins a nominal game late only votes in the round in progress
    Given a nominal game on the decision phase of its second round
    When "Pedro" joins the room
    Then "Pedro" makes no predictions in the second round
    And nobody predicts the vote of "Pedro" in the second round

  Scenario: A player who joins a nominal game late plays fully from the next round
    Given a nominal game on the decision phase of its second round
    When "Pedro" joins the room
    Then in the third round "Pedro" predicts the votes of the others
    And the others predict the vote of "Pedro" in the third round

  Scenario: A player who joins a nominal game late takes the gap from the next round like the others
    Given a nominal game of 4 rounds with the gap on the decision phase of its second round
    When "Pedro" joins the room
    Then "Pedro" is not the person in the gap of the second round
    And "Pedro" is the person in the gap of the third or the fourth round

  Scenario: A player who joined a nominal game late is ranked with their points
    Given "Pedro" joined a nominal game on its second round
    When the game reaches the game results
    Then "Pedro" appears in the ranking with the points of the third round

  @ui
  Scenario: Inviting once the game has started
    Given a game on the decision phase of its second round
    Then any player can share the invitation link of the room
    And any player can show the QR and the code of the room

  @ui
  Scenario: A player joining a room with compromising dilemmas is warned
    Given an anonymous room with compromising dilemmas turned on
    When "Luis" joins the room
    Then "Luis" is warned that the game includes compromising dilemmas before playing
    And "Luis" can stay in the room or leave it

  @ui
  Scenario: Players in the lobby are warned when the host turns on compromising dilemmas
    Given an anonymous room with "Ana" as host and "Luis" and "Marta" in the lobby
    When "Ana" turns on compromising dilemmas
    Then "Luis" and "Marta" are warned that the game includes compromising dilemmas
    And "Ana" is not warned

  @ui
  Scenario: A player who leaves from the warning is out of the room
    Given "Luis" sees the warning about compromising dilemmas
    When "Luis" leaves the room from the warning
    Then nobody in the lobby sees "Luis"

  @ui
  Scenario: A compromising dilemma cannot be chosen while they are off
    Given round 3 is specific and has no dilemma
    And compromising dilemmas are turned off
    When "Luis" tries to choose a compromising catalog dilemma for round 3
    Then round 3 does not get it
    And "Luis" is told why
