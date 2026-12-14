Feature: Daily dilemma widget
  As a website that wants to give its readers something to play
  I want to embed today's classic daily dilemma
  So that its readers discover TheLever by choosing an option

  Background:
    Given today's classic dilemma comes from the general catalog

  @ui
  Scenario: The widget shows today's classic dilemma
    When a visitor sees the widget on another website
    Then the visitor sees today's classic dilemma and its options
    And does not see how the world voted

  Scenario: The widget never shows the spicy dilemma
    Given today also has a spicy dilemma
    When a visitor sees the widget
    Then the visitor sees only today's classic dilemma

  Scenario: The widget shows the dilemma of the visitor's day
    Given a visitor in Madrid and a visitor in Mexico City
    When it is midnight in Madrid
    Then the visitor in Madrid sees the next dilemma in the widget
    And the visitor in Mexico City still sees today's dilemma

  @ui
  Scenario: Choosing an option opens the app with that option chosen
    Given the visitor already completed the first access
    When the visitor chooses an option in the widget
    Then the app opens today's classic dilemma with that option chosen, ready to predict and vote

  @ui
  Scenario: A first-time visitor goes through the first access and comes back to the dilemma
    Given the visitor has never opened the app
    When the visitor chooses an option in the widget
    Then the visitor goes through the first access
    And then sees today's classic dilemma with that option chosen

  @ui
  Scenario: The widget is shown in the language it is embedded with
    When a website embeds the widget in English
    Then the visitor sees today's classic dilemma in English

  @ui
  Scenario: The app tells which website the visitor came from
    When a visitor of "eldiestro" chooses an option in the widget
    Then the app is opened with "eldiestro" as the source of the campaign

  @ui
  Scenario: A day without a daily dilemma
    Given no classic dilemma is scheduled for today
    When a visitor sees the widget
    Then the visitor sees that there is no daily dilemma today
    And can open TheLever

  @ui @screen
  Scenario: The widget keeps nothing on the visitor's device
    When a visitor sees the widget
    Then nothing is stored on the visitor's device

  @ui @screen
  Scenario Outline: The widget fits the usual slots
    When a website embeds the widget in a <size> slot
    Then the widget shows its <size> layout without cutting the dilemma

    Examples:
      | size      |
      | 300 x 250 |
      | 728 x 90  |
