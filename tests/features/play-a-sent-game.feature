Feature: Play a sent game
  As a player
  I want to answer at my own pace the game my group sent me
  So that I can play with them even when we cannot meet

  Background:
    Given a device that has completed the first access
    And a sent game of "Ana" with "Luis", "Marta" and "Pablo" and a deadline of 24 hours

  Rule: Claiming a nickname

    @ui
    Scenario: The player claims a free nickname
      Given "Marta" has already been claimed on another device
      When the player opens the link of the sent game
      Then the player sees every member with their avatar
      And cannot claim "Ana" nor "Marta"
      When the player claims "Luis"
      Then the player answers the first dilemma as "Luis"

    @ui
    Scenario: The player changes the avatar when claiming a nickname
      When the player claims "Luis" with another avatar
      Then "Luis" has that avatar in the sent game

    @ui
    Scenario: A device that already claimed a nickname goes straight in
      Given the player claimed "Luis" on this device
      When the player opens the link of the sent game again
      Then the player is not asked who they are

    @ui
    Scenario: Every nickname has been claimed
      Given every member has been claimed on other devices
      When the player opens the link of the sent game
      Then the player is told that every nickname has been claimed

    Scenario: Two devices claim the same nickname at once
      When two devices claim "Luis" at the same time
      Then only one of them gets "Luis"
      And the other is told to choose another nickname

    @ui
    Scenario: A player under 18 cannot open a game for adults
      Given the sent game is Spicy
      And the player declared being 17
      When the player opens the link of the sent game
      Then the player is told that the game has dilemmas for adults
      And does not see the members

    @ui
    Scenario: A link that does not match any sent game
      When the player opens a link that does not match any sent game
      Then the player is told that the game is no longer there

  Rule: Answering at your own pace

    @ui
    Scenario: The member answers the dilemmas one after another without a timer
      Given the player claimed "Luis"
      When "Luis" answers the first dilemma
      Then "Luis" goes on to the second dilemma
      And no dilemma has a timer

    @ui
    Scenario: The member goes on where they left off
      Given "Luis" has answered 3 of the 5 dilemmas
      When "Luis" opens the link of the sent game again
      Then "Luis" goes on with the fourth dilemma

    @ui
    Scenario: A member predicts 3 people per dilemma
      Given the sent game has 8 members and predicts 3 per dilemma
      And the player claimed "Luis"
      When "Luis" answers the first dilemma
      Then "Luis" predicts the votes of 3 other members

    Scenario: The members to predict are spread across the game
      Given the sent game has 8 members, plays 5 dilemmas and predicts 3 per dilemma
      When "Luis" answers the 5 dilemmas
      Then "Luis" has predicted each other member 2 or 3 times

    @ui
    Scenario: The member changes the answers before the game closes
      Given "Luis" has answered the 5 dilemmas
      When "Luis" chooses to change the answers
      Then "Luis" sees the first dilemma with the answer already given
      And can change it

    @ui
    Scenario: The members see who is missing but not what anyone answered
      Given the sent game is anonymous
      And "Ana" and "Luis" have answered the 5 dilemmas
      When "Luis" finishes
      Then "Luis" sees that "Marta" and "Pablo" are missing
      And sees no answer of anyone

    @ui
    Scenario: The member reminds the group
      Given "Marta" and "Pablo" are missing
      When "Luis" chooses to remind the group
      Then the share sheet opens with who is missing, when the game closes and the link

  Rule: The sent game closes

    Scenario: The sent game closes when every member has finished
      Given "Ana", "Luis" and "Marta" have answered the 5 dilemmas
      When "Pablo" answers the 5 dilemmas
      Then the sent game closes
      And "Pablo" is told that the result is ready and can tell the group

    Scenario: The sent game closes when the deadline ends
      Given "Pablo" has answered 3 of the 5 dilemmas
      When the deadline ends
      Then the sent game closes
      And the last 2 dilemmas count as did not vote for "Pablo"
      And no member can answer or change anything

    @ui
    Scenario: The members see the result at their own pace
      Given the sent game has closed
      When "Luis" opens the link of the sent game
      Then "Luis" sees the reveal of each dilemma without reactions and without waiting for anyone
      And then the game results without "Imán de reacciones"
      And then the end of the game with when the result is deleted

    @ui @screen
    Scenario: A member goes back from the end of the result to the titles and the ranking
      Given the player claimed "Luis"
      And the sent game has closed
      And the player saw the result of the sent game to its end
      When the player chooses to see the titles and the ranking
      Then the player sees the ranking
      When the player goes to the first title of the game
      Then the player sees the first title of the game

    @ui @screen
    Scenario: A member reviews the dilemmas from the end of the result
      Given the player claimed "Luis"
      And the sent game has closed
      And the player saw the result of the sent game to its end
      When the player chooses to review the dilemmas
      Then the player sees the reveal of the first dilemma

    @ui @screen
    Scenario: A member moves freely between the reveals of the dilemmas
      Given the player claimed "Luis"
      And the sent game has closed
      And the player is seeing the reveal of the third dilemma
      When the player goes to the first dilemma
      Then the player sees the reveal of the first dilemma
      When the player goes on to the next dilemma
      Then the player sees the reveal of the second dilemma

    @ui @screen
    Scenario: The end of the result invites the group to play live when they are together
      Given the player claimed "Luis"
      And the sent game has closed
      And the player saw the result of the sent game to its end
      Then the player is invited to play live when the group is together

    @ui
    Scenario: A player who opens the link after the game closed is told so
      Given the sent game has closed
      When the player opens the link of the sent game
      Then the player is told that the game has closed
      And claiming a nickname leads to the result

    @ui
    Scenario: A member who never answered can still see the result
      Given the sent game has closed
      And "Pablo" never claimed their nickname
      When the player claims "Pablo"
      Then the player sees the result
      And every dilemma counts as did not vote for "Pablo"

    Scenario: The sent game is deleted 24 hours after it closes
      Given the sent game closed 24 hours ago
      Then nothing of the sent game is kept but what is kept when a room closes
      And its link says that the game is no longer there

  Rule: Leaving a sent game

    @ui
    Scenario: The player lets go of a nickname that is not theirs
      Given the player claimed "Luis"
      When the player says they are not "Luis"
      Then the player is asked who they are
      And "Luis" can be claimed again

    @ui
    Scenario: A member who has answered keeps their nickname
      Given "Luis" has answered 3 of the 5 dilemmas
      Then "Luis" can no longer say they are not "Luis"

    Scenario: The group stops waiting for a member who will not play
      Given "Ana", "Marta" and "Pablo" have answered the 5 dilemmas
      And "Luis" has answered 3 of the 5 dilemmas
      When "Luis" says they will not play
      Then the sent game closes
      And the last 2 dilemmas count as did not vote for "Luis"

    @ui
    Scenario: A member who will not play plays again while it is open
      Given "Luis" has answered 3 of the 5 dilemmas
      And "Luis" said they will not play
      When "Luis" plays again
      Then "Luis" goes on with the fourth dilemma

    @ui
    Scenario: Who will not play is shown apart from who has voted
      Given "Marta" has answered the 5 dilemmas
      And the player claimed "Luis"
      When "Luis" says they will not play
      Then "Luis" sees that "Marta" has voted
      And sees that "Luis" does not play

    @ui
    Scenario: The player says they will not play before answering anything
      When the player opens the link of the sent game
      And the player says that they are "Luis" and will not play
      Then the player is told that they do not play the game
      And the group no longer waits for "Luis"

  Rule: The sender manages the game

    @ui
    Scenario: The sender stops waiting for a member who does not answer
      Given "Luis" has answered 3 of the 5 dilemmas
      When "Ana" stops waiting for "Luis"
      Then "Luis" is told that the group no longer waits for them
      When "Luis" plays again
      Then "Luis" goes on with the fourth dilemma

    @ui
    Scenario: The sender waits again for a member
      Given "Luis" has answered 3 of the 5 dilemmas
      And "Ana" stopped waiting for "Luis"
      When "Ana" waits again for "Luis"
      Then the group waits for "Luis"

    Scenario: The sent game closes when the sender stops waiting for the last member missing
      Given "Ana", "Marta" and "Pablo" have answered the 5 dilemmas
      And "Luis" has answered 3 of the 5 dilemmas
      When "Ana" stops waiting for "Luis"
      Then the sent game closes
      And the last 2 dilemmas count as did not vote for "Luis"

    @ui
    Scenario: The sender deletes a game nobody else has answered
      Given "Ana" has answered the 5 dilemmas
      When "Ana" deletes the game
      And the player opens the link of the sent game
      Then the player is told that the game is no longer there

    Scenario: A game someone else has answered cannot be deleted
      Given "Luis" has answered 3 of the 5 dilemmas
      Then "Ana" can close the game but not delete it

    Scenario: The sender closes the game before the deadline
      Given "Luis" has answered 3 of the 5 dilemmas
      When "Ana" closes the game now
      Then the sent game closes
      And the last 2 dilemmas count as did not vote for "Luis"

    Scenario: Only the sender manages the game
      Given the player claimed "Luis"
      Then "Luis" can neither stop waiting for anyone nor close nor delete the game

  Rule: Going back to the home

    @ui
    Scenario: The member goes back to the home and finds the game there
      Given the player claimed "Luis"
      When the player goes back to the home from the sent game
      Then the home shows the game of "Ana" with 5 of the 5 dilemmas left to answer

    @ui @screen
    Scenario: Going back from a link opened from a chat leads to the home
      When the player opens the link of the sent game
      And the player goes back
      Then the player sees the home

  Rule: The sent games on the home

    @ui
    Scenario: The home shows the sent games where it is the player's turn to vote
      Given the player claimed "Luis"
      When the player goes to the home
      Then the home shows the game of "Ana" with 5 of the 5 dilemmas left to answer

    @ui
    Scenario: The home says who the player is waiting for
      Given "Luis" has answered the 5 dilemmas
      When the player goes to the home
      Then the home shows the game of "Ana" waiting for "Ana", "Marta" and "Pablo"

    @ui
    Scenario: The home says when the result is ready
      Given the player claimed "Luis"
      And the sent game has closed
      When the player goes to the home
      Then the home shows that the result of the game of "Ana" is ready

    @ui
    Scenario: A game the player will not play leaves the home until its result is out
      Given the player claimed "Luis"
      And "Luis" said they will not play
      When the player goes to the home
      Then the home shows no sent game

    @ui
    Scenario: The player says from the home that they will not play
      Given the player claimed "Luis"
      When the player says from the home that they will not play the game of "Ana"
      Then the home shows no sent game
      And the group no longer waits for "Luis"

    @ui @screen
    Scenario: The player removes from the home a game they have finished
      Given "Luis" has answered the 5 dilemmas
      When the player removes the game of "Ana" from the home
      Then the home shows no sent game
      When "Luis" opens the link of the sent game again
      Then "Luis" sees that "Ana", "Marta" and "Pablo" are missing

    @ui @screen
    Scenario: A result already seen leaves the home
      Given the player claimed "Luis"
      And the sent game has closed
      And the player saw the result of the sent game to its end
      When the player goes to the home
      Then the home shows no sent game
