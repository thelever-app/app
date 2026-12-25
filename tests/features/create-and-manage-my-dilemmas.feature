Feature: Create and manage my dilemmas
  As a player with an account
  I want to create dilemmas and decide who can play them
  So that my group and other players can enjoy them

  Background:
    Given a signed-in player

  @ui
  Scenario: The player creates a private dilemma
    When the player writes a question with between 2 and 4 options
    And the dilemma passes the automatic filter
    And the player saves it from the preview
    Then the dilemma is in the dilemmas of the player
    And only the player can put it in a round
    And it does not appear in the public catalog

  @ui
  Scenario: A private dilemma passes the automatic filter before it is saved
    When the player opens the preview of a new dilemma
    Then the dilemma goes through the automatic filter before the player can save it

  @ui
  Scenario: The app classifies the dilemma
    When the player opens the preview of a new dilemma
    Then the player sees its category, its tags, its language, its minimum age and whether it is compromising
    And the player cannot change any of them

  @ui
  Scenario Outline: The preview says where the dilemma can be played
    When the app classifies a new dilemma of the player as <classification>
    Then the preview says it is only played in rooms <rooms>

    Examples:
      | classification | rooms                             |
      | adults only    | with adults-only dilemmas         |
      | compromising   | that accept compromising dilemmas |

  @ui @screen
  Scenario: The preview shows the dilemma as the players will see it
    When the player opens the preview of a new dilemma
    Then the player sees the question and the options as the players will see them during the game
    And is told that each player reads it in their language
    And that the group will see it is theirs when it is revealed, except in anonymous rooms

  @ui
  Scenario: A public dilemma that passes the filter enters the exploration
    When the player creates a public dilemma
    And the dilemma and its tags pass the automatic filter
    Then the dilemma enters the exploration of new dilemmas
    And the player sees its status as "in exploration"

  @ui
  Scenario: A doubtful public dilemma goes to moderation
    When the player creates a public dilemma
    And the automatic filter marks it as doubtful
    Then an issue is created in the moderation repository
    And the player sees its status as "in review"

  @ui
  Scenario: A doubtful private dilemma waits for the curation team
    Given the automatic filter marks a new dilemma of the player as doubtful
    When the player saves it from the preview
    Then the dilemma is in the dilemmas of the player as "in review"
    And an issue is created in the moderation repository
    And the dilemma cannot be put in a round until the curation team approves it

  Scenario: The player gets an email when the curation team decides on a doubtful dilemma
    Given a private dilemma of the player in review
    When the curation team approves it
    Then the player gets an email with the decision
    And the dilemma can be put in a round

  @ui
  Scenario: A private dilemma rejected by the curation team comes with a statement of reasons
    Given a private dilemma of the player in review
    When the curation team rejects it
    Then the dilemma is in the dilemmas of the player as "rejected"
    And the player sees the reason, the facts it is based on, the rule applied, that a person decided it and how to appeal

  @ui
  Scenario: The dilemmas that need attention come first
    Given the player has an approved dilemma, one in review and one rejected
    When the player opens their dilemmas
    Then the rejected dilemma comes first, then the one in review and then the approved one

  @ui
  Scenario Outline: A rejected dilemma comes with a statement of reasons
    When the player saves a <visibility> dilemma
    And the automatic filter rejects it for "<reason>"
    Then the dilemma is not saved as available
    And the player sees the reason, the facts it is based on, the rule applied, that the decision was automatic and how to appeal

    Examples: Private dilemmas
      | visibility | reason            |
      | private    | offensive content |
      | private    | other             |

    Examples: Public dilemmas
      | visibility | reason                               |
      | public     | offensive content                    |
      | public     | mentions an identifiable real person |

  @ui
  Scenario Outline: A private dilemma about someone in the group has a stricter filter
    When the player saves a private dilemma with the gap "someone in the group" and <content> aimed at that person
    Then the automatic filter rejects it

    Examples:
      | content           |
      | sexual content    |
      | humiliation       |
      | targeted violence |

  Scenario Outline: Prohibited content is rejected even for adults
    When the player saves a <visibility> dilemma for adults that <content>
    Then the automatic filter rejects it

    Examples: Private dilemmas
      | visibility | content                                     |
      | private    | gives instructions about an eating disorder |
      | private    | promotes suicide                            |

    Examples: Public dilemmas
      | visibility | content              |
      | public     | promotes self-harm   |
      | public     | contains pornography |

  @ui
  Scenario: A player under 18 cannot create an adults-only dilemma
    Given the player declared a birth year that makes them 17
    When the app classifies a new dilemma of the player as adults only
    Then the dilemma is not saved
    And the player is told they cannot create adults-only dilemmas yet

  @ui
  Scenario: The daily limit of previews
    Given the player has opened 60 previews of dilemmas today
    When the player opens the preview of a new dilemma
    Then the dilemma does not go through the automatic filter
    And the player is told they reached the daily limit and can go on tomorrow

  @ui
  Scenario: The daily limit of saves
    Given the player has saved dilemmas 20 times today
    When the player saves a new dilemma from the preview
    Then the dilemma is not saved
    And the player is told they reached the daily limit and can go on tomorrow

  Scenario: The daily limit starts again the next day
    Given the player reached the daily limit of saves yesterday
    When the player saves a new dilemma from the preview
    Then the dilemma is in the dilemmas of the player

  @ui
  Scenario: The automatic filter is unavailable
    Given the automatic filter is unavailable
    When the player opens the preview of a new dilemma
    Then the dilemma is not saved
    And the player is told dilemmas cannot be reviewed now and what they wrote is kept

  @ui
  Scenario: The preview corrects the spelling of the dilemma
    When the player opens the preview of a dilemma with spelling mistakes
    And the player saves it from the preview
    Then the player was told its spelling was corrected
    And the dilemma is saved with its spelling corrected

  @ui
  Scenario: The player undoes the correction of the spelling
    When the player opens the preview of a dilemma with spelling mistakes
    And the player undoes the correction of the spelling
    And the player saves it from the preview
    Then the dilemma is saved as the player wrote it

  @ui @screen
  Scenario: The player is warned about the licence before publishing
    When the player is about to publish a dilemma in the catalog
    Then the player is told that TheLever gets a non-exclusive licence to use its text in the game and to publish it in the future under CC BY 4.0
    And that if it is ever published that way, that version cannot be withdrawn, even if the dilemma or the account is deleted

  @ui
  Scenario: Saving a private dilemma shows no licence warning
    When the player saves a private dilemma
    Then the player is not warned about the licence

  @ui
  Scenario: A public dilemma about someone in the group needs a human review
    Given a public dilemma with the gap "someone in the group" that passes the automatic filter
    Then the dilemma stays in review
    And it does not enter the catalog until a member of the curation team approves it

  @ui
  Scenario: A dilemma has between 2 and 4 options
    Given the player is creating a dilemma with 4 options
    When the player tries to add a fifth option
    Then the fifth option is not added

  @ui
  Scenario: New dilemmas are private and always translated
    When the player saves a new dilemma
    Then its visibility is private
    And it is translated automatically into the other languages, with no option to turn it off

  @ui
  Scenario: A dilemma can be about someone in the group
    When the player inserts the gap "someone in the group" in the question
    Then the dilemma is saved with the gap, without any real name

  Scenario: The app gives a dilemma at most 5 tags
    When the app classifies a new dilemma of the player
    Then the dilemma has at most 5 tags

  Scenario: The minimum age is either 16 or 18
    When the app classifies a new dilemma of the player
    Then its minimum age is 16 or 18

  Scenario: Editing a public dilemma creates a new version
    Given a public dilemma of the player with 40 likes
    When the player edits its question
    Then a new version of the dilemma is created
    And the new version goes through the automatic filter
    And the new version starts with no likes
    And the answers already given keep referring to the previous version

  Scenario: Editing a private dilemma also creates a new version
    Given a private dilemma of the player that has been played
    When the player edits its question
    Then a new version of the dilemma is created
    And the new version goes through the automatic filter
    And the app classifies it again
    And the answers already given keep referring to the previous version

  @ui
  Scenario: Changes the filter rejects are not saved
    Given a private dilemma of the player
    When the player edits its question
    And the automatic filter rejects the changes
    Then the changes are not saved
    And the dilemma stays as it was
    And the player sees the reason, the facts it is based on, the rule applied, that the decision was automatic and how to appeal

  @ui
  Scenario: Doubtful changes keep the previous version in play
    Given a private dilemma of the player
    When the player edits its question
    And the automatic filter marks the changes as doubtful
    And the player saves them
    Then the dilemma shows that it has changes in review
    And the games play the previous version until the curation team approves the new one

  @ui
  Scenario: The player discards the changes in review
    Given a private dilemma of the player with changes in review
    When the player discards the changes
    Then the dilemma has no changes in review
    And the games keep playing the previous version

  Scenario: Changes rejected by the curation team are discarded
    Given a private dilemma of the player with changes in review
    When the curation team rejects them
    Then the dilemma has no changes in review
    And the games keep playing the previous version
    And the player gets an email with the decision

  Scenario: A round of an open room plays the last approved version
    Given a private dilemma of "Luis" in round 3 of an open room
    When "Luis" edits it and the changes pass the automatic filter
    And the game starts
    Then round 3 plays the new version

  @ui @screen
  Scenario: The preview marks what changes in the classification
    Given a private dilemma of the player in the category "honesty"
    When the player edits it and the app classifies it in "loyalty"
    Then the preview marks the category as changed

  @ui @screen
  Scenario: An edit without changes cannot go on
    When the player opens one of their dilemmas to edit it
    Then the player cannot go on to the preview until they change something

  @ui @screen
  Scenario: Leaving an edit with unsaved changes asks to discard them
    Given the player has changed the question of one of their dilemmas without saving
    When the player goes back
    Then the player is asked whether to discard the changes

  @ui
  Scenario: A private dilemma is made public
    Given a private dilemma of the player
    When the player makes it public
    Then the player is warned about the licence
    And the dilemma goes through the automatic filter with its tags

  @ui
  Scenario: A public dilemma is made private
    Given a public dilemma of the player in the catalog with 40 likes
    When the player makes it private
    Then the dilemma leaves the catalog
    And it keeps its 40 likes

  @ui
  Scenario: Deleting a private dilemma empties its round in an open room
    Given a private dilemma of "Luis" in round 3 of an open room
    When "Luis" deletes the dilemma
    Then the dilemma is no longer in the dilemmas of "Luis"
    And round 3 has no dilemma

  Scenario: Deleting a reported private dilemma withdraws it
    Given a private dilemma of the player that has been reported
    When the player deletes it
    Then the dilemma is withdrawn and no longer linked to the player
    And its reported version is kept for the report

  Scenario: Deleting a dilemma does not withdraw a version published under CC BY
    Given a public dilemma whose current version has been published in an open dataset
    When the player deletes it
    Then it is not used in new games
    And the published version stays in the open dataset

  @ui
  Scenario: The creator sees the statistics of a private dilemma
    Given a private dilemma of the player played in 4 games with 19 answers
    When the player opens it in their dilemmas
    Then the player sees 4 games, 19 answers and its top reactions
    And the player does not see how the votes split

  @ui
  Scenario: The statistics add up every version except the vote split
    Given a private dilemma of the player with 4 games and 25 answers whose vote split is shown
    When the player edits its options and saves the changes
    Then its statistics show 4 games and 25 answers
    And the vote split is hidden until the new version reaches 20 answers

  @ui
  Scenario: The creator sees how a published dilemma is doing
    Given a public dilemma of the player that 35 people have answered
    When the player opens it in their dilemmas
    Then the player sees its games, answers, likes and top reactions for each language

  @ui
  Scenario: The creator sees the overall vote split from 20 answers
    Given a public dilemma of the player that 35 people have answered in two languages
    When the player opens it in their dilemmas
    Then the player sees how the votes split in total
    And the split is not broken down by language, room, date or age

  @ui
  Scenario: The vote split is hidden below 20 answers
    Given a public dilemma of the player that 19 people have answered
    When the player opens it in their dilemmas
    Then the player does not see how the votes split

  Scenario: The vote split only changes after 20 new answers
    Given the player saw the split of a dilemma calculated with 20 answers
    When the dilemma reaches 30 answers
    Then the split is still the one calculated with 20 answers
    When the dilemma reaches 40 answers
    Then the split is calculated again with 40 answers

  @ui
  Scenario: The vote split is hidden when almost everyone chose the same
    Given a public dilemma with 25 answers of which only 2 chose an option other than the majority
    When the player opens it in their dilemmas
    Then the player sees the number of answers but not how the votes split

  @ui
  Scenario: The dilemmas of the player are split into private and public
    Given the player has 2 private dilemmas and 1 public dilemma
    When the player opens their dilemmas
    Then the private tab shows the 2 private dilemmas
    And the public tab shows the public dilemma

  @ui
  Scenario: The player searches their dilemmas by text
    Given the player has a private dilemma about "hermano" and another about "examen"
    When the player searches their dilemmas for "hermano"
    Then the player only sees the dilemma about "hermano"

  @ui
  Scenario: The player filters their dilemmas by category
    Given the player has a private dilemma in "Loyalty" and another in "Honesty"
    When the player filters their dilemmas by the category "Loyalty"
    Then the player only sees the dilemma in "Loyalty"

  @ui
  Scenario: The home says how many dilemmas the player has
    Given the player has 6 dilemmas
    When the player opens the home
    Then the row of their dilemmas says 6 dilemmas

  @ui
  Scenario: A player without dilemmas does not see the row of their dilemmas
    Given the player has no dilemmas
    When the player opens the home
    Then the home does not show the row of their dilemmas
    And the home shows the row to create a dilemma

  @ui
  Scenario: A rejected dilemma is flagged on the home and on its tab
    Given a private dilemma of the player rejected by the curation team
    When the player opens the home
    Then the row of their dilemmas is flagged as needing their review
    And in their dilemmas, the private tab is flagged as needing their review

  @ui
  Scenario: The player plays a private dilemma from its page
    Given a private dilemma of the player
    When the player chooses to play it from its page
    And creates the room
    Then the room has that dilemma in round 1

  @ui
  Scenario: The player sends a private dilemma to a group from its page
    Given a private dilemma of the player
    When the player chooses to send it to a group from its page
    Then the game to send has that dilemma as its first round

  @ui
  Scenario Outline: A dilemma that is not approved cannot be played from its page
    Given a private dilemma of the player <status>
    When the player opens it in their dilemmas
    Then the player cannot play it or send it to a group

    Examples:
      | status                        |
      | in review                     |
      | rejected by the curation team |

  @ui
  Scenario: The player sees the status of their dilemmas
    When the player opens their dilemmas
    Then each dilemma shows its status: private, in review, in exploration, in catalog, withdrawn or hidden by reports

  @ui
  Scenario: A blocked player cannot create dilemmas
    Given the player has been blocked by the curation team
    When the player tries to create a dilemma
    Then the player sees the reason, the facts it is based on, the rule applied, that a person decided it and how to appeal
    And the player can still play

  Scenario: A dilemma is translated automatically into every language
    When the player saves a dilemma in Spanish
    Then the dilemma is translated into English, French, German, Italian, Portuguese and Catalan
    And each translation is a dilemma of its own, linked to the others
    And each translation is marked as an automatic translation

  @ui
  Scenario: The player reviews a translation before publishing
    Given the player has created a dilemma
    When the player corrects the French translation before publishing
    Then the French translation is marked as reviewed
    And the translations the player did not review remain marked as automatic

  Scenario: Each language version follows its own path
    When the player makes a dilemma public
    And the automatic filter approves every language except German, which it marks as doubtful
    Then every language except German enters the exploration
    And the German version goes to moderation

  Scenario: Language versions have their own likes
    Given a dilemma whose Spanish version has 40 likes
    Then its French version keeps its own count of likes

  Scenario: Editing a dilemma regenerates its translations
    Given a dilemma of the player translated into every language
    When the player edits its question
    Then a new version is created in every language

  @ui @screen
  Scenario: The player is warned before saving changes to a public dilemma
    Given a public dilemma of the player in the catalog with 40 likes
    When the player is about to save changes to its question
    Then the player is told that the new version leaves the catalog, goes back to the exploration and starts with no likes
    And the changes are not saved until the player confirms

  @ui @screen
  Scenario: The player keeps editing after the warning
    Given the player has been warned before saving changes to a public dilemma in the catalog
    When the player chooses to keep editing
    Then what the player wrote is kept
    And the dilemma stays in the catalog as it was

  Scenario: An edited public dilemma goes back to the exploration
    Given a public dilemma of the player in the catalog
    When the player edits its question and the changes pass the automatic filter
    Then the new version is in exploration
    And the previous version is not used in new games

  @ui
  Scenario: A dilemma that players like enters the general catalog
    Given a dilemma of the player in exploration that 50 players have played
    And someone other than the player has liked it
    When the exploration is evaluated
    Then the dilemma enters the general catalog
    And the player sees its status as "in catalog"

  @ui
  Scenario: A dilemma without likes stays in exploration
    Given a dilemma of the player in exploration that 50 players have played
    And nobody has liked it
    When the exploration is evaluated
    Then the dilemma stays in exploration

  Scenario: The like of its creator does not take a dilemma into the catalog
    Given a dilemma of the player in exploration that 50 players have played
    And only the player has liked it
    When the exploration is evaluated
    Then the dilemma stays in exploration

  Scenario: A dilemma that stayed in exploration enters the catalog once someone likes it
    Given a dilemma of the player that stayed in exploration without likes
    When someone other than the player has liked it
    And the exploration is evaluated
    Then the dilemma enters the general catalog

  Scenario: A dilemma with fewer than 50 players stays in exploration
    Given a dilemma of the player in exploration that 49 players have played
    And someone other than the player has liked it
    When the exploration is evaluated
    Then the dilemma stays in exploration

  @ui
  Scenario: A dilemma that left the exploration is edited before publishing it again
    Given a dilemma of the player that left the exploration
    When the player opens it in their dilemmas
    Then the player cannot publish it until they edit it

  @ui
  Scenario: A player under 18 cannot publish a dilemma
    Given the player declared a birth year that makes them 17
    And a private dilemma of the player
    When the player opens it in their dilemmas
    Then the player cannot publish it
    And the player is told that publishing is for players aged 18 or over
