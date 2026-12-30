Feature: Contribute my games to research
  As an adult player who has given the research consent
  I want my group games to enter the dataset without anything that names me
  So that they help research and I can take them out again

  Rule: Rooms

    Background:
      Given a room with players "Ana", "Luis" and "Marta"
      And the three are 18 or older
      And they have played a game of 3 dilemmas
      And the room has closed

    Scenario: The game of who has given the research consent enters the dataset 24 hours after the room closes
      Given "Ana" and "Luis" have given the research consent
      When 24 hours have passed since the room closed
      Then the dataset has the votes, predictions, reactions and response times of "Ana" and "Luis" in that game
      And the dataset has nothing of "Marta"
      And that game is in the dataset with 3 players, 1 of them outside the dataset

    Scenario: Nothing enters the dataset before the 24 hours
      Given "Ana" has given the research consent
      When 22 hours have passed since the room closed
      Then the dataset has nothing of that game
      And the game data of the room are still kept

    Scenario: The game data of the room are deleted once the game has entered the dataset
      Given "Ana" has given the research consent
      When 24 hours have passed since the room closed
      Then the game data of the room are deleted

    Scenario: A game where nobody has given the research consent leaves nothing in the dataset
      When 24 hours have passed since the room closed
      Then the dataset has nothing of that game
      And the game data of the room are deleted

    Scenario: The research consent given after the game counts for that game
      Given "Luis" gives the research consent one hour after the room closed
      When 24 hours have passed since the room closed
      Then the dataset has the votes of "Luis" in that game

    Scenario: The research consent withdrawn before the game enters the dataset leaves nothing of it
      Given "Ana" had given the research consent before the game
      And "Ana" withdraws the research consent one hour after the room closed
      When 24 hours have passed since the room closed
      Then the dataset has nothing of "Ana"

    Scenario: A player under 18 never enters the dataset
      Given "Marta" was 17 when she played
      And "Ana" has given the research consent
      When 24 hours have passed since the room closed
      Then the dataset has nothing of "Marta"
      And that game is in the dataset with 3 players, 2 of them outside the dataset

    Scenario: A research record carries nothing that names the player
      Given "Ana" has given the research consent
      When 24 hours have passed since the room closed
      Then the research records of "Ana" carry no nickname, avatar, identifier of her device or her account, email, IP address or region
      And they carry the date and the part of the day of the game, not the time
      And they carry no identifier that opens the room

    Scenario: The research records of a player share a research id that is not their identifier
      Given "Ana" has given the research consent
      And "Ana" has played a game in another room that has closed too
      When 24 hours have passed since both rooms closed
      Then the research records of "Ana" in both games carry the same research id
      And that research id is not the identifier of her device or her account

    Scenario: A research record keeps the version of the research consent it entered with
      Given "Ana" has given the research consent
      When 24 hours have passed since the room closed
      Then the research records of "Ana" carry the version of the research consent she has given

    Scenario: What a player outside the dataset did is not told through the others
      Given "Ana" has given the research consent
      And "Ana" predicted the vote of "Marta" and reacted to her
      And "Marta" was the person in the gap of the second dilemma
      When 24 hours have passed since the room closed
      Then the dataset has no prediction or reaction of "Ana" about "Marta"
      And the second dilemma is in the dataset with a member of the group outside the dataset in the gap

    Scenario: A player who did not vote enters with the reason
      Given "Ana" has given the research consent
      And "Ana" ran out of time in the first dilemma
      When 24 hours have passed since the room closed
      Then the dataset has that "Ana" did not vote the first dilemma because she ran out of time

    Scenario: A like given in the reveal enters the dataset
      Given "Ana" has given the research consent
      And "Ana" liked the first dilemma in its reveal
      When 24 hours have passed since the room closed
      Then the dataset has the like of "Ana" to the first dilemma

    Scenario: A vote on a private dilemma enters with the identifier of the dilemma and not its text
      Given "Ana" has given the research consent
      And the third dilemma of the game was a private dilemma of "Luis"
      When 24 hours have passed since the room closed
      Then the dataset has the vote of "Ana" on the third dilemma with the identifier of that dilemma
      And the dataset does not have the text of that dilemma

    Scenario: The rematch enters the dataset as another game of the same room
      Given "Ana" has given the research consent
      And the players played a rematch before the room closed
      When 24 hours have passed since the room closed
      Then the dataset has two games of the same room, the first and the second

    Scenario: A game enters the dataset only once
      Given "Ana" has given the research consent
      And the first try to delete the game data of the room fails
      When 24 hours have passed since the room closed
      Then the dataset has nothing of that game
      And the game data of the room are still kept
      When the next try deletes the game data of the room
      Then the dataset has the votes of "Ana" in that game only once

  Rule: Sent games

    Background:
      Given a sent game of "Ana" with members "Ana", "Luis" and "Marta"
      And the three are 18 or older
      And the three have answered it
      And the sent game has closed

    Scenario: A sent game enters the dataset 24 hours after it closes
      Given "Ana" and "Luis" have given the research consent
      When 24 hours have passed since the sent game closed
      Then the dataset has the votes and predictions of "Ana" and "Luis" in that sent game
      And the dataset has nothing of "Marta"
      And the answers of the sent game are deleted

    Scenario: The research records of a sent game do not carry its link
      Given "Ana" has given the research consent
      When 24 hours have passed since the sent game closed
      Then the research records of "Ana" carry no identifier that opens the sent game

  Rule: Leagues

    Background:
      Given a league with members "Ana", "Luis" and "Marta"
      And the three are 18 or older
      And the three have voted the daily dilemma of a day
      And that day has closed for the league

    Scenario: The day of a league enters the dataset 24 hours after it closes
      Given "Ana" and "Luis" have given the research consent
      When 24 hours have passed since that day closed for the league
      Then the dataset has the votes and predictions of "Ana" and "Luis" that day in that league
      And the dataset has nothing of "Marta"
      And the answers of that day are deleted from the league

    Scenario: The vote of a member of two leagues enters once for each league
      Given "Ana" has given the research consent
      And "Ana" is a member of another league that played the same day
      When 24 hours have passed since that day closed for both leagues
      Then the dataset has the vote of "Ana" that day once in each league

    Scenario: A member who has left the league contributes nothing of the days still to enter
      Given "Ana" has given the research consent
      And "Ana" leaves the league one hour after that day closed
      When 24 hours have passed since that day closed for the league
      Then the dataset has nothing of "Ana" that day in that league

  Rule: Votes given alone

    Scenario: The daily dilemma voted alone enters the dataset with what the player predicted of the world
      Given an adult player who has given the research consent
      When the player votes the daily dilemma alone predicting how the world will split
      Then the dataset has that vote as given alone in the daily dilemma, with that prediction

    Scenario Outline: A dilemma voted alone enters the dataset with where it was voted
      Given an adult player who has given the research consent
      When the player votes a dilemma alone from <place>
      Then the dataset has that vote as given alone from <place>, without a prediction

      Examples:
        | place       |
        | its link    |
        | the catalog |

    Scenario: A vote given alone without the research consent leaves nothing in the dataset, even if it is given later
      Given an adult player who has not given the research consent
      When the player votes the daily dilemma alone
      And the player gives the research consent in the settings
      Then the dataset has no vote given alone

    Scenario: A daily dilemma already voted alone from its link does not enter the dataset twice
      Given an adult player who has given the research consent
      And the player has voted the daily dilemma alone from its link
      When the player votes the daily dilemma alone
      Then the dataset has that vote only once

    Scenario: A vote given alone by a player under 18 never enters the dataset
      Given a player of 17
      When the player votes the daily dilemma alone
      Then the dataset has no vote given alone

  Rule: Taking my games out

    Background:
      Given "Ana" has given the research consent
      And the dataset has research records of "Ana"

    Scenario: Withdrawing the research consent deletes the research records within one month
      When "Ana" withdraws the research consent
      Then the research records of "Ana" are deleted within one month

    Scenario: Deleting my data deletes my research records
      When "Ana" requests the deletion of her data
      Then the research records of "Ana" are deleted within one month

    Scenario: Giving the research consent again starts with another research id
      Given "Ana" has withdrawn the research consent
      When "Ana" gives the research consent again
      And a game of "Ana" enters the dataset
      Then its research records carry a research id different from the one "Ana" had before

  Rule: Consent counters

    Scenario Outline: Each answer to the research consent is counted without identifying the player
      Given an adult player who uses the app in Spanish
      When the player <answer> <moment>
      Then the consent counters count one research consent <counted> <moment> in Spanish
      And the count carries nothing that identifies the player

      Examples:
        | answer                                        | moment               | counted   |
        | gives the research consent                    | in the first access  | given     |
        | continues without giving the research consent | in the first access  | not given |
        | gives the research consent                    | when opening the app | given     |
        | continues without giving the research consent | when opening the app | not given |
        | gives the research consent                    | at the reminder      | given     |
        | closes the reminder of the research consent   | at the reminder      | not given |
        | gives the research consent                    | in the settings      | given     |
        | withdraws the research consent                | in the settings      | withdrawn |

    Scenario: The commercial licence consent has its own counters
      Given an adult player who uses the app in Spanish
      When the player gives the research consent and the commercial licence consent in the first access
      Then the consent counters count one research consent given and one commercial licence consent given in the first access in Spanish

    Scenario: The consent counters do not count who objects to product analytics
      Given an adult player who objects to product analytics
      When the player gives the research consent in the settings
      Then the consent counters count nothing
