import type { OwnPage } from '../site-texts.ts';

const UPDATED = '24 December 2026';
const COOKIES_UPDATED = '24 December 2026';
const PRIVACY_UPDATED = '30 December 2026';

/** The terms of use of the app, version 5, which the first access asks to accept. */
export const terms: OwnPage = {
  title: 'Terms of use',
  description: 'The terms to play TheLever: who can play, how it works and what the rules are.',
  updated: UPDATED,
  sections: [
    {
      heading: 'Who provides the service',
      paragraphs: [
        'TheLever is a service of {owner}. Their full details are in the legal notice. For anything, write to privacidad@thelever.app: we answer in Spanish and in English.',
      ],
    },
    {
      heading: 'What TheLever is',
      paragraphs: [
        'TheLever is a free game to play moral dilemmas with your group from the browser. It is paid for with ads. By accepting these terms you enter into an agreement with us; how we process your data is explained in the privacy policy of the app.',
      ],
    },
    {
      heading: 'Who can play',
      paragraphs: [
        'You must be at least 16 if you are in the European Economic Area and 18 if you are anywhere else. Declaring a false age breaches these terms.',
        'TheLever is not available in some countries: those under European Union sanctions that reach the whole country, Russia, China, Brazil and, for now, the United Kingdom.',
        'You can play without an account, with an anonymous identifier of your device, or create an account with your email, which you sign in to from any device with a link we send you. You are responsible for what is done from your device and from your account, so do not share that link. Whoever signs in to an account plays with the age declared in it, so do not let anyone who is not that age sign in to yours.',
      ],
    },
    {
      heading: 'How the game works',
      paragraphs: [
        'In each room, the group answers the same dilemmas at the same time and finds out the result of each one. In a nominal room, everyone sees what each person voted; in an anonymous room, only how many chose each option. What you answer in a game is deleted within 24 hours of the room closing, except what your history keeps.',
        'Dilemmas can deal with hard topics. 18+ dilemmas are only played in rooms with 18+ dilemmas, which only people 18 or over can join. Compromising dilemmas, whose honest answer could expose you to someone in the room, are only played in anonymous rooms and if whoever runs the room turns them on.',
        'With an account, you can write your own dilemmas. When you create them they are private: only you put them in the rounds of your rooms, and the players of those rooms read them when they play them. Before each dilemma is saved, and each time you change it, an automatic filter checks that it follows the rules, and the app classifies it (category, tags, whether it is 18+ and whether it is compromising) and translates it into all the languages of the app. If the filter is unsure, a person on our team decides before it can be played. If you are under 18, you cannot save an 18+ dilemma.',
        'If you are 18 or over, you can publish a dilemma of yours in the catalogue. When you publish it, the filter checks it again in every language, and a person on our team reviews it if the filter is unsure or if it uses the “someone in your group” gap. Once published, people all over the world can play it, and the catalogue does not say who wrote it: it first comes up in some games and, once 50 people have played it, it enters the catalogue when people have liked it enough. You can make it private again or delete it whenever you want. If you change its text, the new version goes through the same steps again.',
      ],
    },
    {
      heading: 'Rules',
      paragraphs: [
        'By using TheLever you agree not to use nicknames with illegal, hateful or harassing content, that humiliate anyone or that contain other people’s personal data; not to try to find out what each person voted in an anonymous room; and not to use automated programs, overload the service, get around the age or country restrictions, or access data or parts of the system that are not meant for you.',
        'In the dilemmas you write, you also agree not to include offensive, hateful or harassing content; content that is forbidden for adults too, such as sexual content involving minors, incitement to violence or terrorism and any other illegal content; sexual, humiliating or violent content aimed at someone in the group, not even through the “someone in your group” gap; or names or details that identify real people.',
      ],
    },
    {
      heading: 'Moderation and reports',
      paragraphs: [
        'Any player can report a dilemma or a nickname from the game, and our team reviews it. If you breach these terms, we can replace your nickname with a generic one, withdraw a dilemma of yours, stop you from creating more dilemmas or stop your access, and we will tell you the reason, the facts, the rule applied and how to appeal. If we stop you from creating dilemmas, you can still play and your public dilemmas stay.',
        'The automatic filter rejects a dilemma that breaches the rules when you save it, and tells you at that moment the rule and the facts: the dilemma is not saved, and you can change it. If the filter is unsure, the dilemma stays under review until a person on our team decides, and we send you an email with the decision. A dilemma that the filter or the team does not approve when you publish it stays private. If you disagree with a decision of the filter or of the team, write to privacidad@thelever.app and a person will review it.',
        'Anyone, whether they play or not, can report illegal content by writing to privacidad@thelever.app, which is also the point of contact for the authorities.',
      ],
    },
    {
      heading: 'Ads',
      paragraphs: [
        'TheLever shows ads, but not while you vote, and ads do not receive anything about how you vote. They are only personalised for people 18 or over who accept it in the cookie manager and whose browser does not send the Global Privacy Control signal. We are not responsible for the content of the ads or for the websites they lead to, but you can tell us about any inappropriate ad.',
      ],
    },
    {
      heading: 'What is ours',
      paragraphs: [
        'The name and brand TheLever, its design and the dilemmas our team writes are ours, unless another licence is stated. The code of the app is open, under the AGPL-3.0 licence, at github.com/thelever-app. Avatars are made with DiceBear.',
        'The dilemmas you write are yours. While we keep them, you allow us, free of charge, to store, review, classify, translate and show them to the players of the rooms you put them in, only to provide the service to you. If you delete a dilemma, we delete it; if someone had reported it, we withdraw it and keep its text, with no link to you, for as long as we keep reports.',
        'If you publish a dilemma in the catalogue, it is still yours, but you also give us, free of charge and worldwide, two non-exclusive permissions over each version you publish and its translations. The first is to use it in the game and show it to any player while it is public. The second is to publish it, alongside open results, under the Creative Commons Attribution 4.0 International licence (CC BY 4.0), which lets anyone copy and adapt it by crediting TheLever, without your name. So far we have not published any that way; if we are going to publish one of yours, we will let you know first. From that moment, that version can no longer be withdrawn, even if you delete the dilemma or your account.',
        'If you delete a public dilemma, we withdraw it from the game and keep its text, with no link to you. If you delete your data or your account while it is still published, it stays in the game, also without that link.',
      ],
    },
    {
      heading: 'Availability and liability',
      paragraphs: [
        'TheLever is free and provided as is. We try to make it work well, but it may have faults or interruptions, and we may change, pause or close the service, giving you reasonable notice if it closes.',
        'We are not liable for damage not caused by our wilful misconduct or gross negligence, as far as the law allows. Nothing here limits your rights under consumer law. You are responsible for the nicknames you use and the dilemmas you write.',
      ],
    },
    {
      heading: 'Stopping playing',
      paragraphs: [
        'You can stop using TheLever whenever you want and delete your data in Settings → Privacy and data → Delete my data; if you have an account, the account is deleted too. If you breach these terms seriously or repeatedly, we can stop your access, with the reasons explained in the section on moderation.',
      ],
    },
    {
      heading: 'Changes to these terms',
      paragraphs: [
        'If we change them significantly, we will tell you in the app and you will have to accept them again before you keep playing. If you do not accept them, you can ask us to delete your data.',
      ],
    },
    {
      heading: 'Governing law',
      paragraphs: [
        'These terms are governed by Spanish law. If you are a consumer, you can bring a claim before the courts where you live and you keep the protection of the consumer law of your country. Version 5.',
      ],
    },
  ],
};

/** The privacy policy of the app, which the game consent links to. */
export const appPrivacy: OwnPage = {
  title: 'App privacy',
  description:
    'What data the TheLever app processes to play, on what basis, for how long and what your rights are.',
  updated: PRIVACY_UPDATED,
  sections: [
    {
      heading: 'Who is responsible',
      paragraphs: [
        'TheLever is a project of {owner}. For anything about your data, write to privacidad@thelever.app. We answer in Spanish and in English.',
      ],
    },
    {
      heading: 'The essentials',
      paragraphs: [
        'Playing requires your explicit consent, because what you vote on moral dilemmas can reveal your beliefs and, in some dilemmas, something about your private life. What you answer in a game is deleted within 24 hours of the room closing, except what your history keeps, and, in a game sent to the group, between 24 and 25 hours after it closes. Your games and the votes you cast alone are only used in research, and your data only licensed, if you give a separate explicit consent for each, which is optional and asked from the age of 18. If you do not give it, what you vote is only used to play. Ads do not receive how you vote. Your vote on the daily dilemma is deleted 24 hours after that day ends everywhere in the world, and what you answer in a league between 24 and 25 hours after each day closes. You can play without an account or create one with your email: with an account, your history of games is also kept in it until you delete your data or withdraw the game consent. Your points in the world ranking of the daily dilemma are kept until 8 weeks after each week ends.',
      ],
    },
    {
      heading: 'What data we process, why and on what basis',
      paragraphs: [
        '- To play, with your explicit consent (art. 6.1.a and 9.2.a GDPR): your nickname and avatar; your votes, your predictions of the others’ votes or of the group’s split, your reactions and your points; whether a dilemma was about you; and the order in which you saw the options. In a game sent to the group, also its name if whoever sends it gives it one, the nicknames of its members, written by whoever sends it or, if it comes from a room, the ones they had there, which of them you chose on your device, its deadline, whether you finished answering it and whether you said you are not playing it or whoever sends it stopped waiting for you.',
        '- To play the daily dilemma, with the same consent: your vote, the day and its ambience and, if you vote it alone, your prediction of the share of the world that will vote each option. One vote counts for the world result and for all your leagues. In a league, also its name, which daily dilemmas it plays (the Classic, the Spicy or both) and the time zone of the device of whoever created it, which sets its midnight; the nicknames and avatars of its members, when each one joined, the last day they answered and whether they are taking a break; who manages it and whom they took out; what each member answers in each daily dilemma, including what they predict later about whoever joins after them; who did not answer each day; and the points of each day, with what the titles of the week count: whether each member voted with the minority or with the majority and whether each prediction was right or not, without the vote.',
        '- For the world ranking of the daily dilemma, with the same consent: your prediction of the world split also when you make it after answering in a league, and whether you already saw the world result of that day, because after that you can no longer make it from a league; the points of your prediction for each day, fixed when that day ends everywhere in the world, and their total for each week; and, if you choose them, the nickname and avatar you appear with in it.',
        '- To vote alone on a dilemma of the website, with the same consent: your vote adds to the world result without us keeping what you voted, except in the research data if you give the research consent.',
        '- Not to repeat dilemmas, with the same consent: your device keeps the list of dilemmas you have played, without your votes, and sends it when you join a room, which only uses it to put the games together and deletes it with the room, or when you send a game to the group, which only uses it to choose its dilemmas and does not keep it. It also sends it when you search the catalog with the filter “Only the ones you haven’t played”: we only use it to leave those dilemmas out of the results and do not keep it.',
        '- To rate which dilemmas people like and so that nobody counts twice in the world result, on the basis of legitimate interest (art. 6.1.f): your “Good dilemma” likes, with the version of the dilemma you liked, which are kept apart from the room, and the mark that you already voted alone on a dilemma, without your vote. They do not say what you chose nor reveal your beliefs, so they do not depend on the game consent and stay if you withdraw it. You can object by writing to us with your request code, and we delete them. That mark is also kept when you vote the daily dilemma, alone or in a league, under these same rules.',
        '- To keep your history of games, with the same consent: at the end of each game in a room, the date, the variant, the ranking with the nickname, avatar and position of each player, your votes and, in a nominal room, how many chose each option, without what each of the others voted. It is kept on your device and, if you have an account, also in your account, which keeps it even if the room is deleted. In a nominal room, that split also stays in the history of the other players and, in a small group or if you all voted the same, it shows what each one voted, as you all saw it in the game.',
        '- For research on how people decide in a group when facing moral dilemmas, only if you are 18 or older and give a separate explicit consent, which is optional (art. 6.1.a and 9.2.a GDPR): from your games in rooms, anonymous rooms included, in games sent to the group and in leagues, your votes or why you did not vote, your predictions, your reactions, how long you take to answer and your “Good dilemma” likes in the reveal, with the data of the game, such as how many of you played, and of each dilemma. The order in which you saw the options, the language, what those who have given this consent predict about you and how they react to your vote, and whether a dilemma had your name in it also go in. From sent games and leagues, no reactions, answer times or “Good dilemma” likes go in. From what you vote alone, on the daily dilemma, in the catalog, on the website or from a link, the dilemma, your vote, the language and where you voted from go in and, for the daily dilemma, your prediction of the world split. Each game goes in when its data are deleted from the game, about 24 hours after it closes, and only if you have given this consent by then and were 18 or older when you played it; that is why a game that closed in the 23 hours before you gave it also goes in. A vote cast alone goes in at the moment of voting, and only if you have already given this consent and are 18 or older. These research data are kept apart from the data of the game, with a random identifier that only we can link to you. They do not carry your nickname, your avatar, your email, the identifier of your device or of your account, your IP address or your region, and of when you played or voted only the date and the part of the day are kept. They are pseudonymous data, not anonymous. Of a private dilemma only its identifier goes in, not its text. Nothing goes in of someone who has not given this consent, not even what the others predicted about that person or how they reacted to them. We also count how many times each consent is given, not given or withdrawn, with the moment and the language and with nothing that identifies you; if you object to analytics, we do not count you.',
        '- To license your research data to companies that pay to use them to train and evaluate artificial intelligence models, only if you also give another explicit consent, optional too (art. 6.1.a and 9.2.a GDPR): those same data, under a different pseudonym for each company. This consent only exists while you give the research consent, and it is not offered if your browser sends the Global Privacy Control signal.',
        '- To recognise you, under the terms of use (art. 6.1.b): an anonymous identifier of your device and when you last opened the app.',
        '- If you create an account, to give you the account, under the terms of use (art. 6.1.b): your email, which Firebase Authentication (Google) keeps, and which anonymous identifiers of your devices have been joined in it. We use your email to send you the link to sign in, from noreply@thelever.app through Hostinger; to tell you about your data; to check it is you if you ask us something about them; and to tell you what we decide about your reports or your content. When you sign in to your account from a device, what that device had passes to the account, we delete its anonymous identifier from Firebase Authentication and the account keeps that it was yours.',
        '- For the daily reminder: each time you vote the daily dilemma, the time zone and language of your device and that we already offered you the reminder, to offer it only once and to notify you at your time and in your language, on the basis of legitimate interest (art. 6.1.f), which you can object to by writing to us with your request code; and, if you turn it on, because you ask us to (art. 6.1.b), the notice address your browser gives us with its keys, the last day we notified you and how many notices in a row you have not opened. Each notice goes encrypted through the notice service of your browser (Google, Apple or Mozilla, depending on which one you use), which cannot read what it says. You can turn it off whenever you want in Settings, and it turns itself off after 7 notices in a row not opened or if your browser stops accepting them.',
        '- If you write dilemmas, to keep them and let you play them, under the terms of use (art. 6.1.b): the text and options of each dilemma and of each version you save, its classification, its translations, that you wrote it and when, what the automatic filter said and, if it was unsure, the decision of our team with its reasons. From the games in which each dilemma is played we keep how many chose each option and what reactions it got, without who voted or who reacted, to show you its statistics. A dilemma may talk about other people: the rules ask that it not identify them, and the filter checks it.',
        '- If you publish a dilemma in the catalogue, to offer it to the players, under the terms of use (art. 6.1.b): where it stands (in review, being explored, in the catalogue or withdrawn) and what the filter and our team decided. To know whether people like it, we count how many people have played it and how many gave it a “Good dilemma”. If we stop you from creating dilemmas, we also keep that decision with its reasons.',
        '- To send you news or advertising by email, only with your consent (art. 6.1.a GDPR and art. 21 LSSI), which we would ask you for separately and you could withdraw whenever you wanted. Today we send none.',
        '- To protect the service from abuse and automated programs, on the basis of legitimate interest (art. 6.1.f): each time you come in, Firebase App Check checks with Google’s reCAPTCHA Enterprise that the request comes from the real app; to do so, Google analyses technical data of your browser and of how you use the page, and keeps a token and a cookie in it, as the cookies policy of the app explains.',
        '- To comply with the law on age (art. 6.1.c): your year of birth and, if you turn 18 this year or later, the month; and your region (European Economic Area, rest of the world or a country where TheLever is not available), which we work out from your IP address with a database on our own server, IP Geolocation by DB-IP (db-ip.com, CC BY 4.0 licence). TheLever does not keep your IP; our sign-in provider, Firebase Authentication (Google), logs it for a few weeks for security.',
        '- To be able to prove what you accepted (art. 6.1.c and 7.1): which version of the terms and of the consent you accepted and when, and when you withdrew it.',
        '- To measure use and improve the game, on the basis of legitimate interest (art. 6.1.f): when you first opened the app and which link brought you (for example, the one on a poster or the invitation to a room); when you create a room or join someone else’s; when a game starts and ends and with how many players; when we show you the offer to install the app at the end of a game in a room and whether you install it from that offer; when you choose to share TheLever with another group at the end of a game in a room and whether the message went out through your device’s share menu, was copied or did not go out, but not who you send it to; when you vote the daily dilemma alone and in which ambience; when you open the catalogue and when you vote alone on a dilemma of the catalogue, of the website or of a link shared with you; when you send a game to the group, with its deadline, whether it is another one to the same group and whether it comes from a room, choose your nickname in one, finish answering it, share the link of one that comes from a room or remind the group that votes are missing or that the result is ready, and when it closes, why, how long it took and with how many members, without the link of the game; and how long you and the group take to answer each dilemma, which is deleted with the game. Without your votes, your predictions or your reactions, and without cookies: our server records it. The first visit is recorded before you have been able to object. You can object in Settings → Privacy and data → Your permissions: we stop recording it and delete the events we had; the times of the games still kept are deleted with them. Also, when you open the app for the first time, we add one to the count of first entries from your country, the one we work out from your IP address for the age. That count carries neither your identifier nor your IP and we do not link it to you, so objecting or deleting your data does not change it.',
        '- On the same basis and with the same way to object, in the leagues: when you create one, with the daily dilemmas it plays; when you join one or are brought back, and when you leave or are taken out; when you answer one of its daily dilemmas, with how many members play it; and when you remind the league who is missing. Without the link of the league, your votes or your predictions.',
        '- For the ads, with your consent (art. 6.1.a GDPR and art. 22.2 LSSI): the cookies and identifiers of the ad network, according to what you choose in Google’s cookie manager. What the app keeps on your device, and how to change it, is in the cookies policy of the app (thelever.app/en/app-cookies).',
        '- To moderate (legal obligation under the Digital Services Act and legitimate interest in a safe service, art. 6.1.c and 6.1.f): the dilemma or nickname you report, the reason and your comment, without telling anyone in the group that you reported it; if your nickname is reported, the nickname and our decision; if you report illegal content from the website, what you tell us and, if you give them to us, your name and email so we can reply; and the notices of each decision.',
        '- To handle your requests (art. 6.1.c): your email, what you ask us and the request code we give you when you first open the app, which you can see in Settings → Privacy and data → Your data.',
        '- So that a deletion is not undone if we restore a backup (art. 6.1.c and 17): your anonymous identifier, the reason for the deletion, and when you asked for it and when it was completed.',
        '- To learn what you think of TheLever and improve it, on the basis of legitimate interest (art. 6.1.f): the rating, what you would improve and the comment you give us in “Give us your feedback”, where you gave it (at the end of a game, on the result of the daily dilemma or in Settings), the language, the ambience of the game or of the daily dilemma and the version of the app, linked to your identifier. Giving it is optional, and your comment does not need any personal data about you or anyone else. When we ask you for it is recorded with the usage data, on the same basis and with the same way to object. You can object to us keeping your feedback by writing to us with your request code, and we erase it.',
        '- If you support us with a donation on Ko-fi (Ko-fi Labs Limited, United Kingdom): Ko-fi gives us your name or username, your email, the amount and the message you write. We use them to handle and thank you for your donation, on the basis of legitimate interest (art. 6.1.f), and to meet our tax obligations (art. 6.1.c). We do not link them to your identifier or to anything you do in the app. Ko-fi and whoever processes the payment (PayPal or Stripe) process your data on their own account, under their own policies.',
      ],
    },
    {
      heading: 'What your group sees',
      paragraphs: [
        'In a nominal room, your group sees in the reveal what you voted, how many guessed your vote and your reactions, and at the end your position and the titles of the game, which come from the votes, the predictions and the reactions. In an anonymous room, nobody sees your vote or your prediction: only how many chose each option and, if fewer than 3 people voted, not even that. When you vote alone, nobody sees your vote: only the world count, without names, from 20 answers. On the daily dilemma, the count shows from 5 answers and is published every hour, only once there are at least 5 new answers, so nobody can tell a vote by comparing two publications.',
        'A game sent to the group can only be opened with its link, which carries a long code impossible to guess, and without an account: anyone who has the link can open it, see the nicknames and avatars of its members, who has finished and who is not playing, and choose a nickname nobody has chosen yet, even after it closes. Once it closes, whoever has chosen a nickname sees the result: in a nominal game, what each one voted; in an anonymous one, only how many chose each option. So share it only with your group. The link preview in a chat only shows its name if it has one, the nickname of whoever sends it, the ambience, how many dilemmas it has, whether it is only for people 18 or over and, while it is open, when it closes. Whoever sends it writes the nicknames of the others: if you appear in a sent game you have not opened, we only have that nickname and the avatar it got, and they are deleted with it. At the end of a game in a room, however, any player can send the group another one with “Go on tomorrow”. Its members are those who are in that room and those who have played in it and already left, with the nickname and the avatar they had. Until someone chooses each nickname, we also keep which player it belongs to, so that they find the game on their home and enter it without choosing.',
        'A league also opens only with its link, impossible to guess. Before joining, whoever has it sees its name, which daily dilemmas it plays, the nickname of whoever manages it and the nicknames and avatars of its members, unless the league plays the Spicy one and they declared being under 18. Inside, the members see each day who has answered, but not what, and who is taking a break. Once a member answers a daily dilemma, they see its reveal as it stands: what the members they predicted who have already answered voted, what those members predicted about each other, who guessed whom and the points so far; they see the vote of whoever joins later only after predicting it. At midnight in the league, every member sees the whole reveal with the final points. The ranking of the week can be seen at any time. When the week closes, every member also sees the titles of the week: which pair best guessed each other’s votes, who voted most often with the minority or with the majority and whose votes the others guessed most or least, with how many times out of how many and without any vote. The world result is not in the league: it is seen apart, in the daily dilemma. Your vote on the daily dilemma is the same in all your leagues, even if you gave it alone. Whoever manages the league also sees whom they took out; whoever is taken out stops playing and cannot come back from the link, but their nickname is kept in case they are brought back.',
        'In the world ranking of the daily dilemma, any player sees, for each week, how many players have points and the top 20, with their points and the nickname and avatar they chose, or “Anonymous” if they chose none. You also see your own position and points. The points only say how close each prediction came to the world split, not what anyone voted.',
        'If you put a dilemma of yours in a round, nobody in the room knows who put it there until the reveal. In a nominal room, the reveal says it is yours; in an anonymous one, it does not. Only you can share the card of a dilemma of yours. For each dilemma of yours you see how many games and answers it has had and its most used reactions, and the split of votes only from 20 answers and not when almost everyone chose the same, so that nobody can work out what each person voted. That split only changes every 20 new answers. If you publish a dilemma, any player can read it and play it, and the catalogue does not say who wrote it.',
        'Any player can share a card with the result outside the room: the personal one does not show the nicknames of the others unless whoever shares it chooses so, and the group one only shows the split, without names. The card of the daily dilemma shows the world result and only says what you voted if you choose so, and the card of the Mentalist of the week shows the name of the league and the nicknames and points of its ranking, without votes.',
        'Only you see your history. It keeps the nicknames and positions of the other players of each game, as you all saw them when it ended.',
        'Nobody in your group sees whether you have given the research consent or the consent to license your data.',
      ],
    },
    {
      heading: 'Minors',
      paragraphs: [
        'To play you must be at least 16 in the European Economic Area and 18 in the rest of the world. Players aged 16 and 17 only play dilemmas suited to their age, cannot join rooms with 18+ dilemmas and their ads are never personalised. If the age you declare is under the minimum, we only keep your year of birth, the month if you gave it, your region, when you last opened the app, your request code and the record of your first visit, so that you cannot play on that device, and, if you created an account, its email, and we delete it after 24 months without opening the app. If we learn in some other way that someone is under the minimum age, we delete their data. Nor do they see the Spicy daily dilemma, create Spicy leagues, join them, save 18+ dilemmas or publish dilemmas in the catalogue. Players aged 16 and 17 appear in the world ranking of the Classic, with the nickname and avatar they choose or as “Anonymous”, and do not see the one of the Spicy. The research consent and the consent to license your data are only asked from the age of 18, and nothing of a game you played under 18 goes into research.',
      ],
    },
    {
      heading: 'Automated decisions',
      paragraphs: [
        'The app does not let you play if the age you declare does not reach the minimum of your region or if you are in a country where it is not available. If you think it is a mistake, write to us and a person will review it.',
        'The automatic filter reviews each dilemma you write before saving it, and again if you publish it, and may reject it if it breaches the rules of the terms of use. It tells you at that moment the rule and the facts, and if it is unsure a person on our team decides. The decision only affects that dilemma. If you disagree, write to us and a person will review it. Whether a published dilemma enters the catalogue is decided by an automatic calculation, from how many people have played it and how many gave it a “Good dilemma”.',
        'We take no other automated decision about you.',
      ],
    },
    {
      heading: 'Who we share your data with',
      paragraphs: [
        'Your data are processed on our behalf, under contract and only to provide the service, by Google Cloud and Firebase (Google), which host the app, its database and the sign-in; Hostinger, which hosts our email and sends our emails, including the link to sign in to your account; and Anthropic, which reviews, classifies and translates the dilemmas you write and translates into your language the explanation of a moderation decision. Anthropic only receives the text and options of the dilemma, without who wrote it, and does not use it to train its models. The cookie manager is Google’s, and the ad network and its partners process their cookies as controllers on their own account, only if you accept it. We may also have to give data to the authorities when the law requires it.',
        'Only if you have given the research consent, we give your research data, under a pseudonym, to researchers, under an agreement that forbids them to try to identify anyone. Only totals in which nobody can be recognised are published openly. Only if you have also given the consent to license your data, we license them to companies that pay to use them to train and evaluate artificial intelligence models. Before a company receives them we tell you which one it is and what it wants them for, and it does not receive them unless you confirm. By contract they may not try to identify you, combine your data with other data, use them for advertising, surveillance or political persuasion, or resell them. Without those consents we do not sell your data or give them to anyone for research.',
        'If TheLever changes owner, for example when it becomes a company, your data will pass to the new owner to keep providing you the same service, with the same purposes and safeguards (art. 21 of the LOPDGDD). We will tell you in the app before the change and you can ask us to delete them before.',
      ],
    },
    {
      heading: 'Transfers outside the European Economic Area',
      paragraphs: [
        'Google and Anthropic may process data in the United States: Google under the EU-US Data Privacy Framework and the standard contractual clauses of the European Commission; Anthropic under those same clauses, which are part of its contract. Hostinger keeps our email in the European Union. The notice services of browsers may be outside the European Union, and they only receive the notice address of your browser and the encrypted notice. Researchers and companies that receive research data outside the European Economic Area receive them in a country with an adequacy decision of the European Commission or under its standard contractual clauses.',
      ],
    },
    {
      heading: 'How long we keep your data',
      paragraphs: [
        '- What you answer in a game: less than 24 hours from the room closing, except what your history keeps. Of a dilemma written by a player, only how many chose each option and its reactions remain, without names, for its statistics.',
        '- A game sent to the group, with the nicknames of its members and what you all answer: between 24 and 25 hours after it closes, when everyone has finished, when its deadline ends, which is one week at most, or when whoever sends it closes it earlier. While nobody else has answered, whoever sends it can delete it, and it is erased at once.',
        '- Your vote on the daily dilemma: until 24 hours after that day ends everywhere in the world; then it only stays in the world count, without names, together with the mark that you already voted it.',
        '- What you answer in a league and who did not answer: between 24 and 25 hours after each day closes, at its midnight. The points of each day and what the titles of the week count, until the next week closes. The league, with its name and the nicknames and avatars of its members, until 30 days go by without anyone answering. If you leave a league, your nickname and your answer of that day are deleted at once, and if you were the only person left in it, the whole league is deleted.',
        '- Your points in the world ranking: until 8 weeks after their week ends everywhere in the world. The nickname and avatar you appear with in it: until you change them, we withdraw them through moderation, you delete your data, you withdraw the game consent or you go 24 months without opening the app.',
        '- The daily reminder: until you delete your data or go 24 months without opening the app. The notice address of your browser, until you turn the reminder off or it turns itself off.',
        '- Your “Good dilemma” likes and the mark that you voted alone: until you ask to delete your data, object or spend 24 months without opening the app.',
        '- Your age, your region, your request code and what you accepted: while you use the app and, if you delete your data, a minimal record of what you accepted for 3 years.',
        '- Your account, with its email and the identifiers joined in it: until you delete your data or spend 24 months without opening the app.',
        '- Your history: on your device, until you delete your data or the data of the browser, or sign out of your account; in your account, until you delete your data, withdraw the game consent or spend 24 months without opening the app.',
        '- Your nickname and position in the history of the others: until you delete your data or withdraw the game consent; after that you appear as “Player”.',
        '- Your dilemmas, with their versions, their translations and their statistics: until you delete them, delete your data or spend 24 months without opening the app. If someone had reported one, when you delete it we withdraw it and keep its text, with no link to you, together with the report. If you delete a public one, we withdraw it from the game and keep its text; if it is still published when you delete your data or those 24 months go by, it stays in the game. In both cases, with no link to you. If we stop you from creating dilemmas, we keep the decision until we lift it, you delete your data or those 24 months go by.',
        '- Your research data: until you withdraw the research consent or delete your data, and at most 5 years from when each game or each vote cast alone goes in. When you withdraw it or delete them, they are deleted within one month at most. If you spend 24 months without opening the app, we delete what links the random identifier of those data to you, and they stay with no link to you. Totals already published stay. What you answered to the two consents and when is kept like the rest of what you accepted.',
        '- Usage data with your identifier: 13 months; after that, only totals that do not identify you.',
        '- Your feedback: 13 months from when you give it, unless you delete your data or object before then.',
        '- The count of first entries by country: 24 months.',
        '- Reports, notices of illegal content, moderation decisions and their notices, your requests with our answers and the record of your deletions: 3 years. If you delete your data, the reports and notices you made are left with no link to you.',
        '- Your cookie choices: what Google’s cookie manager sets, 13 months at most.',
        '- The data of a donation: as long as tax law requires, generally 4 years.',
        '- What we delete stays a few days in the backups: 7 days in ours and up to 180 in Firebase’s. Meanwhile it is not used for anything.',
      ],
    },
    {
      heading: 'Your rights',
      paragraphs: [
        'You can ask for access to your data, correct it, delete it, restrict its use, take it with you and object to its processing. In Settings → Privacy and data you can, yourself:',
        '- In “Your permissions”, withdraw the game consent whenever you want, without affecting what was already processed: you will not be able to create or join rooms until you give it again, and we delete what you answered in the games that have not been deleted yet and the history in your account; your “Good dilemma” likes and the marks of your solo votes stay. You can also object to analytics.',
        '- In “Delete my data”, delete it: your device is left as new at once and we delete everything linked to your identifier and, if you have an account, the account with its email and what is linked to it, within hours, and within one month at most, except the minimal record of what you accepted and the record of your deletion.',
        'In Settings → About → Research you can withdraw the research consent, or only the consent to license your data, whenever you want, without affecting what was already processed, and you play the same. If you withdraw the research consent, the licence is withdrawn too, your research data are deleted within one month at most and we tell those who already received them to delete them; totals already published cannot be withdrawn. If you withdraw only the licence, your data leave future licences and we tell those who already received them to delete them; a model already trained on them cannot be “untrained”. If you give the research consent again, your games and the votes you cast alone go in under another identifier.',
        'If you withdraw the game consent or delete your data, your nickname becomes “Player” in the rooms that are still kept, and in games sent to the group we delete what you answered and your nickname becomes “Player” and is free again. In your leagues we delete your nickname, what you answered, what the others predicted about you, your points and what the titles of the week count about you, and if you managed one, it passes to whoever has been in it longest. Your vote on the daily dilemma is deleted too, and keeps counting in the world count without a name. In the history of the others, your nickname becomes “Player”. You also leave the world ranking: we delete your points, your nickname and your avatar. Deleting your data also withdraws the research consent and the consent to license your data, with the same effects as when you withdraw them yourself.',
        'For anything else, such as asking for a copy of your data or correcting your age, write to privacidad@thelever.app with the code you see in Settings → Privacy and data → Your data: it is what lets us know the request is yours. If you only reported something to us from the website, write from the email you gave us. We answer within one month at most. The copy includes your points for each day and each week in the world ranking and the nickname and avatar you appear with in it. It also includes the feedback you gave us. And it includes what you answered to the research consent and to the consent to license your data, and your research data.',
        'If you think we have not handled your data properly, you can complain to the Spanish Data Protection Agency (aepd.es) or to the authority of your country.',
      ],
    },
    {
      heading: 'If you are outside the European Union',
      paragraphs: [
        'For now TheLever is not available in the United Kingdom. In the United States, we do not share your personal data for advertising or license them without your consent, and if your browser sends the Global Privacy Control signal, we do not personalise your ads or offer you the licence of your data.',
      ],
    },
    {
      heading: 'Security and changes',
      paragraphs: [
        'We encrypt data in transit and at rest, give as little access to it as possible, do not keep your IP in our databases and delete games on their own. If there were a breach that affects you, we would tell you and tell the AEPD when the law requires it.',
        'If we change this policy significantly, we will tell you in the app before it affects you, and if the change needs your consent, we will ask you for it again.',
      ],
    },
  ],
};

/** The cookies policy of the app: what it keeps on the device, which its privacy policy links to. */
export const appCookies: OwnPage = {
  title: 'App cookies',
  description:
    'What the TheLever app keeps on your device, what for and how to change what you accept.',
  updated: COOKIES_UPDATED,
  sections: [
    {
      heading: 'What they are',
      paragraphs: [
        'Cookies are small files that a website or an app keeps in your browser and reads again later. This policy also uses “cookies” for similar technologies, such as the browser’s local storage, which is what the app almost always uses.',
      ],
    },
    {
      heading: 'What it keeps without asking you',
      paragraphs: [
        'Only what is essential for the game to work or to remember what you choose, which the law does not subject to consent (art. 22.2 of the Spanish LSSI). Almost all of it belongs to TheLever. What belongs to Firebase and reCAPTCHA Enterprise, by Google, gives us the sign-in and protects the service from automated programs, and what you answer in the cookie manager is kept by Google’s manager.',
      ],
      table: {
        headers: ['Name', 'Whose', 'What for', 'How long'],
        rows: [
          [
            'firebaseLocalStorageDb',
            'Firebase Authentication (Google)',
            'Your session: the anonymous identifier of your device or, if you signed in to your account, the account with its email',
            'Until you delete your data or the data of the browser',
          ],
          [
            'firebase-app-check-database',
            'Firebase App Check (Google)',
            'The proof that requests come from the real app, and not from an automated program',
            'A few hours; then a new one is requested',
          ],
          [
            'firebase-heartbeat-database',
            'Firebase (Google)',
            'Which days the Firebase SDK was used and its version, which Google receives to maintain its service',
            'Until you delete the data of the browser',
          ],
          [
            '_GRECAPTCHA (on google.com)',
            'reCAPTCHA Enterprise (Google)',
            'Assessing the risk that whoever uses the app is an automated program',
            '6 months',
          ],
          ['thelever.language', 'TheLever', 'The language you chose', 'The same'],
          ['thelever.muted', 'TheLever', 'Whether you turned the sound off', 'The same'],
          [
            'thelever.cookieConsentAnswered',
            'TheLever',
            'That you already answered the cookie manager',
            'The same',
          ],
          [
            'thelever.personalisedAds',
            'TheLever',
            'Whether ads may be personalised, according to what you accepted',
            'The same',
          ],
          [
            'thelever.lastNickname',
            'TheLever',
            'The last nickname you played with, to suggest it to you',
            'The same',
          ],
          [
            'thelever.playedDilemmas',
            'TheLever',
            'The dilemmas you have played, without your votes, so they are not repeated and are left out of the catalog when you ask for it',
            'Until you delete your data or the data of the browser, or sign out of your account',
          ],
          [
            'thelever.history',
            'TheLever',
            'Your history of games, to show it to you',
            'Until you delete your data or the data of the browser, or sign out of your account',
          ],
          [
            'thelever.sentGameSeen.…',
            'TheLever',
            'Which results of games sent to the group you already saw, so we do not tell you again',
            'Until you delete your data or the data of the browser',
          ],
          [
            'thelever.sentGameRemoved.…',
            'TheLever',
            'The games sent to the group that you removed from the home, so we do not show them there',
            'Until you delete your data or the data of the browser',
          ],
          [
            'thelever.signInEmail',
            'TheLever',
            'The email you asked for the sign-in link, to sign in when you open it',
            'Until you open the link',
          ],
          [
            'thelever.signInReturn',
            'TheLever',
            'Where you were when you asked for the link, to go back there when you open it',
            'Until you delete your data or the data of the browser',
          ],
          [
            'thelever.pendingMerge and thelever.pendingSignOut',
            'TheLever',
            'The one-time permission to pass to your account what your device had, or what you accepted when signing out, if it could not be done at the time',
            'Until it is used, the next time you open the app',
          ],
          [
            'thelever.worldVote.…',
            'TheLever',
            'What you voted and predicted alone, to show you the world result',
            'Until you delete your data or the data of the browser',
          ],
          [
            'thelever.installOfferClosedAt and thelever.lastFinishedGameAt',
            'TheLever',
            'When you closed the offer to install the app and when you finished your last game, so it is not repeated too soon',
            'The same',
          ],
          [
            'sw.js and the notice subscription',
            'TheLever',
            'The program that shows the notices of the daily reminder and the notice address of your browser, only if you turn it on',
            'Until you delete the browser data',
          ],
          [
            'thelever.supportCardClosed',
            'TheLever',
            'That you closed the card to support TheLever',
            'The same',
          ],
          [
            'thelever.feedbackRequest',
            'TheLever',
            'Which game or daily dilemma you finished first and whether we already asked for your feedback, to ask for it from the second one on and not ask again',
            'The same',
          ],
          [
            'thelever.accessCode',
            'TheLever',
            'The access code, while the app is not open to everyone',
            'Until you delete the data of the browser',
          ],
          [
            'thelever.toldAnonymous',
            'TheLever',
            'That we already told you the room is anonymous',
            'Until you close the tab',
          ],
          [
            'thelever.historyPaths',
            'TheLever',
            'Where you have been in the tab, so that going back takes you to the right place',
            'The same',
          ],
          [
            'thelever.playApp',
            'TheLever',
            'That the tab was opened by the Google Play app',
            'The same',
          ],
          [
            'frimousse/data/…',
            'TheLever',
            'The emojis of the reaction picker, in your language, so they are not downloaded every time you open it',
            'Until you delete your data or the data of the browser',
          ],
          [
            'frimousse/metadata/…',
            'TheLever',
            'Which emojis your browser can show',
            'Until you close the tab',
          ],
          [
            'FCCDCF',
            'Google’s cookie manager',
            'Keeping what you answer in the manager',
            '13 months',
          ],
        ],
      },
    },
    {
      heading: 'What needs your consent',
      paragraphs: [
        'Everything else, and only if you accept it in Google’s cookie manager, which asks you the first time you come in:',
        '- The statistics of the manager itself (FCNEC, by Google, 365 days).',
        '- The ads. Today the app shows none. When it does, Google AdSense and its partners will use cookies to show and measure them and, if you are 18 or older and accept it, to personalise them; if your browser sends the Global Privacy Control signal, they are not personalised. They are not chosen from what you vote, and before they arrive this policy will add their cookies.',
        'We do not use analytics cookies: what we measure of the use is recorded by our server, as the privacy policy of the app explains. The Firebase SDK does keep which days it was used and its version, as the table says, without anything of what you do in the game.',
      ],
    },
    {
      heading: 'How to change what you accept',
      paragraphs: [
        'In Settings → Privacy and data → Cookies and ads you open Google’s cookie manager again and change what you accepted as easily as the first time.',
        'Everything else you delete with Settings → Privacy and data → Delete my data, which leaves your device as new: if you play without an account, the app will treat you as a new device. What Firebase App Check, the Firebase SDK, reCAPTCHA and the cookie manager keep, and the access code, stays until it expires or until you delete the data of the browser in its settings.',
      ],
    },
    {
      heading: 'Third parties and transfers',
      paragraphs: [
        'Firebase and reCAPTCHA Enterprise, by Google, process on our behalf your session and the check that you use the real app. Google and the advertising partners you accept use their cookies as controllers on their own account; the cookie manager follows the Transparency and Consent Framework of IAB Europe and shows you who they are and what each uses your data for.',
        'Google may process data outside the European Economic Area, under the EU-US Data Privacy Framework and the standard contractual clauses of the European Commission.',
      ],
    },
    {
      heading: 'More information',
      paragraphs: [
        'How we handle your data is in the privacy policy of the app. For any question, write to privacidad@thelever.app.',
      ],
    },
  ],
};
