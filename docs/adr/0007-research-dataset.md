# 0007. The research dataset and the consent gate

- Status: accepted
- Date: 2026-12-30
- Notion: [ADR 0007: el dataset de investigación y la puerta del consentimiento](https://app.notion.com/p/44695e6919c5813396eade16b94aad98)

## Context

TheLever builds a dataset of moral judgement in its social setting. What a player votes can reveal their beliefs, a special category of data (art. 9 GDPR), so nothing may enter without a separate explicit consent, and only from adults. The game data are deleted within a day of the game closing, and the game must not know that the dataset exists.

## Options considered

1. **Record research events live, as the game is played.** Simple to write, but the consent that counts is the one that stands when the game data are deleted: every event of who withdraws it, or never gives it, would have to be kept first and deleted later.
2. **Read the saved state of the game when it is deleted.** The gate is applied once, with the consent of that moment, and nothing of who has not given it is ever written to the dataset.

## Decision

- **Two stores.** The data to play live in Game and are deleted within a day. The research records are a minimal, pseudonymous copy in the schema `research` of the same PostgreSQL, which hangs from no room.
- **From the saved state, on deletion** (option 2). Game declares the ports `PlayedRooms`, `PlayedSentGames` and `PlayedLeagueDays` and calls them just before deleting, in the same transaction: if the dataset cannot take a game, the game stays for the next run, so each one enters once or not yet. A vote given alone goes to the gate as it is given, in a command of its own that never costs the player the vote.
- **One gate.** `packages/research` holds the consent gate, the only way into the dataset. It lets in what did each player who was an adult when playing and whose research consent stands now. Of the others nothing enters, not even what was predicted about them or how they were reacted to. It logs how many events entered or were left out, and why, never whose.
- **No points.** What a prediction scored is counted against the whole group, so it would tell the vote of who is outside. Whoever studies the dataset can score again the predictions about players who are inside.
- **A public contract.** `packages/events` holds only the schema of the events, versioned with semver. The table keeps each event as JSON, validated against it on writing.
- **Research ids.** Random, never derived from the identity. The link between the two lives in Consent. Withdrawing the consent retires the id, the hourly job deletes its records, and giving the consent again starts another. The deletion log keeps each withdrawal, so that a restored backup does not bring the consent back.
- **Database users.** `research@` runs the hourly job and keeps the dataset. The room server can only add to it, and `moderation@`, which prepares the copy of the data of a player, can only read it.
- **Five years at most.** The same job deletes the records that entered five years ago.

## Consequences

- Easier: nothing has to be cleaned up when a player does not give the consent, and the rules of who enters live in one pure function.
- Harder: a change in what Game saves can change the dataset, so the translation has its own tests and any change of the contract bumps its version.
- The dataset is pseudonymous, not anonymous: it is still personal data, with its copy, its deletion and its impact assessment.
- To watch: the consent rate, the objections to the usage analytics, and the reasons in the log of the gate.
- Later, with the first delivery: the gate is asked again on each export, each recipient gets its own pseudonyms, and their mapping is encrypted with Cloud KMS.
