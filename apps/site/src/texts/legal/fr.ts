import type { OwnPage } from '../site-texts.ts';

const UPDATED = '24 décembre 2026';
const COOKIES_UPDATED = '24 décembre 2026';
const PRIVACY_UPDATED = '31 décembre 2026';

/** The terms of use of the app, version 5, which the first access asks to accept. */
export const terms: OwnPage = {
  title: 'Conditions d’utilisation',
  description:
    'Les conditions pour jouer à TheLever : qui peut jouer, comment ça marche et quelles sont les règles.',
  updated: UPDATED,
  sections: [
    {
      heading: 'Qui fournit le service',
      paragraphs: [
        'TheLever est un service de {owner}. Ses coordonnées complètes figurent dans les mentions légales. Pour toute question, écris à privacidad@thelever.app : nous répondons en espagnol et en anglais.',
      ],
    },
    {
      heading: 'Ce qu’est TheLever',
      paragraphs: [
        'TheLever est un jeu gratuit pour jouer en groupe à des dilemmes moraux depuis le navigateur. Il est financé par la publicité. En acceptant ces conditions, tu acceptes un accord avec nous ; la façon dont nous traitons tes données est expliquée dans la politique de confidentialité de l’app.',
      ],
    },
    {
      heading: 'Qui peut jouer',
      paragraphs: [
        'Tu dois avoir au moins 16 ans si tu es dans l’Espace économique européen et 18 ans ailleurs. Déclarer un faux âge enfreint ces conditions.',
        'TheLever n’est pas disponible dans certains pays : ceux soumis à des sanctions de l’Union européenne visant tout le pays, la Russie, la Chine, le Brésil et, pour l’instant, le Royaume-Uni.',
        'Tu peux jouer sans compte, avec un identifiant anonyme de ton appareil, ou créer un compte avec ton e-mail, dans lequel tu entres depuis n’importe quel appareil avec un lien que nous t’envoyons. Tu es responsable de ce qui est fait depuis ton appareil et depuis ton compte, alors ne partage pas ce lien. Qui entre dans un compte joue avec l’âge qui y a été déclaré, alors ne laisse entrer dans le tien personne qui n’a pas cet âge.',
      ],
    },
    {
      heading: 'Comment fonctionne le jeu',
      paragraphs: [
        'Dans chaque salle, le groupe répond aux mêmes dilemmes en même temps et découvre le résultat de chacun. Dans une salle nominative, tout le monde voit ce que chacun a voté ; dans une salle anonyme, seulement combien ont choisi chaque option. Ce que tu réponds dans une partie est supprimé dans les 24 heures après la fermeture de la salle, sauf ce que garde ton historique.',
        'Les dilemmes peuvent aborder des sujets difficiles. Les dilemmes +18 ne se jouent que dans des salles avec des dilemmes +18, où seules les personnes de 18 ans ou plus peuvent entrer. Les dilemmes compromettants, dont la réponse sincère peut te mettre en porte-à-faux devant quelqu’un de la salle, ne se jouent que dans des salles anonymes et si la personne qui l’organise les active.',
        'Avec un compte, tu peux écrire tes propres dilemmes. À leur création, ils sont privés : toi seul·e les mets dans les manches de tes salles, et les joueurs de ces salles les lisent en les jouant. Avant l’enregistrement de chaque dilemme, et chaque fois que tu le modifies, un filtre automatique vérifie qu’il respecte les règles, et l’app le classe (catégorie, étiquettes, s’il est +18 et s’il est compromettant) et le traduit dans toutes les langues de l’app. Si le filtre a des doutes, une personne de notre équipe décide avant qu’il puisse être joué. Si tu as moins de 18 ans, tu ne peux pas enregistrer de dilemme +18.',
        'Si tu as 18 ans ou plus, tu peux publier un de tes dilemmes au catalogue. Quand tu le publies, le filtre le vérifie à nouveau dans toutes les langues, et une personne de notre équipe l’examine si le filtre a des doutes ou s’il utilise le trou « quelqu’un de ton groupe ». Une fois publié, des gens du monde entier peuvent y jouer, sans que le catalogue dise qui l’a écrit : il sort d’abord dans certaines parties et, à partir de 50 personnes qui y ont joué, il entre au catalogue dès qu’il a assez plu. Tu peux le rendre à nouveau privé ou le supprimer quand tu veux. Si tu modifies son texte, la nouvelle version repasse par les mêmes étapes.',
      ],
    },
    {
      heading: 'Règles',
      paragraphs: [
        'En utilisant TheLever, tu t’engages à ne pas utiliser de pseudos au contenu illégal, haineux ou harcelant, qui humilient quelqu’un ou qui contiennent des données d’autres personnes ; à ne pas essayer de découvrir ce que chacun a voté dans une salle anonyme ; et à ne pas utiliser de programmes automatiques, saturer le service, contourner les restrictions d’âge ou de pays, ni accéder à des données ou à des parties du système qui ne te sont pas destinées.',
        'Dans les dilemmes que tu écris, tu t’engages en outre à ne pas inclure de contenu offensant, haineux ou harcelant ; de contenu interdit même pour les adultes, comme le contenu sexuel impliquant des mineurs, l’incitation à la violence ou au terrorisme et tout autre contenu illégal ; de contenu sexuel, humiliant ou violent visant quelqu’un du groupe, pas même à travers le trou « quelqu’un de ton groupe » ; ni de noms ou de détails qui identifient des personnes réelles.',
      ],
    },
    {
      heading: 'Modération et signalements',
      paragraphs: [
        'Tout joueur peut signaler un dilemme ou un pseudo depuis la partie, et notre équipe l’examine. Si tu enfreins ces conditions, nous pouvons remplacer ton pseudo par un pseudo générique, retirer un de tes dilemmes, t’empêcher de créer d’autres dilemmes ou d’accéder au service, et nous te dirons le motif, les faits, la règle appliquée et comment contester. Si nous t’empêchons de créer des dilemmes, tu peux continuer à jouer et tes dilemmes publics restent.',
        'Le filtre automatique rejette, au moment de l’enregistrer, un dilemme qui enfreint les règles, et te dit sur le moment la règle et les faits : le dilemme n’est pas enregistré, et tu peux le modifier. Si le filtre a des doutes, le dilemme reste en cours d’examen jusqu’à ce qu’une personne de notre équipe décide, et nous t’envoyons un e-mail avec la décision. Un dilemme que le filtre ou l’équipe n’approuve pas au moment de le publier reste privé. Si tu n’es pas d’accord avec une décision du filtre ou de l’équipe, écris à privacidad@thelever.app et une personne l’examinera.',
        'Toute personne, qu’elle joue ou non, peut signaler un contenu illégal en écrivant à privacidad@thelever.app, qui est aussi le point de contact pour les autorités.',
      ],
    },
    {
      heading: 'Publicité',
      paragraphs: [
        'TheLever affiche des publicités, mais pas pendant que tu votes, et elles ne reçoivent rien de ce que tu votes. Elles ne sont personnalisées que pour les personnes de 18 ans ou plus qui l’acceptent dans le gestionnaire de cookies et dont le navigateur n’envoie pas le signal Global Privacy Control. Nous ne répondons pas du contenu des publicités ni des sites vers lesquels elles mènent, mais tu peux nous signaler toute publicité inappropriée.',
      ],
    },
    {
      heading: 'Ce qui nous appartient',
      paragraphs: [
        'Le nom et la marque TheLever, son design et les dilemmes écrits par notre équipe nous appartiennent, sauf indication d’une autre licence. Le code de l’app est ouvert, sous licence AGPL-3.0, sur github.com/thelever-app. Les avatars sont créés avec DiceBear.',
        'Les dilemmes que tu écris t’appartiennent. Tant que nous les conservons, tu nous permets, à titre gratuit, de les conserver, de les examiner, de les classer, de les traduire et de les montrer aux joueurs des salles dans lesquelles tu les mets, uniquement pour te fournir le service. Si tu supprimes un dilemme, nous le supprimons ; si quelqu’un l’avait signalé, nous le retirons et conservons son texte, sans aucun lien avec toi, le temps pendant lequel nous gardons les signalements.',
        'Si tu publies un dilemme au catalogue, il reste à toi, mais tu nous donnes en plus, à titre gratuit et pour le monde entier, deux autorisations non exclusives sur chaque version que tu publies et sur ses traductions. La première est de l’utiliser dans le jeu et de la montrer à tout joueur tant qu’elle est publique. La seconde est de la publier, avec des résultats ouverts, sous la licence Creative Commons Attribution 4.0 International (CC BY 4.0), qui permet à chacun de la copier et de l’adapter en citant TheLever, sans ton nom. Jusqu’ici, nous n’en avons publié aucune ainsi ; si nous allons en publier une de toi, nous te préviendrons avant. À partir de ce moment, cette version ne peut plus être retirée, même si tu supprimes le dilemme ou ton compte.',
        'Si tu supprimes un dilemme public, nous le retirons du jeu et conservons son texte, sans aucun lien avec toi. Si tu supprimes tes données ou ton compte alors qu’il est encore publié, il reste dans le jeu, lui aussi sans ce lien.',
      ],
    },
    {
      heading: 'Disponibilité et responsabilité',
      paragraphs: [
        'TheLever est gratuit et proposé tel quel. Nous faisons en sorte qu’il fonctionne bien, mais il peut connaître des erreurs ou des interruptions, et nous pouvons modifier, suspendre ou fermer le service, en te prévenant dans un délai raisonnable en cas de fermeture.',
        'Nous ne répondons pas des dommages qui ne sont pas dus à notre dol ou à notre faute lourde, dans la mesure permise par la loi. Rien de cela ne limite les droits que te reconnaît le droit de la consommation. Tu es responsable des pseudos que tu utilises et des dilemmes que tu écris.',
      ],
    },
    {
      heading: 'Arrêter de jouer',
      paragraphs: [
        'Tu peux arrêter d’utiliser TheLever quand tu veux et supprimer tes données dans Réglages → Confidentialité et données → Supprimer mes données ; si tu as un compte, le compte est supprimé aussi. Si tu enfreins ces conditions de façon grave ou répétée, nous pouvons t’empêcher d’accéder au service, avec la motivation prévue dans la partie sur la modération.',
      ],
    },
    {
      heading: 'Modifications de ces conditions',
      paragraphs: [
        'Si nous les modifions de façon importante, nous te le dirons dans l’app et tu devras les accepter à nouveau avant de continuer à jouer. Si tu ne les acceptes pas, tu peux nous demander de supprimer tes données.',
      ],
    },
    {
      heading: 'Droit applicable',
      paragraphs: [
        'Ces conditions sont régies par le droit espagnol. Si tu es consommateur, tu peux saisir les tribunaux de ton domicile et tu conserves la protection du droit de la consommation de ton pays. Version 5.',
      ],
    },
  ],
};

/** The privacy policy of the app, which the game consent links to. */
export const appPrivacy: OwnPage = {
  title: 'Confidentialité de l’app',
  description:
    'Les données que l’app TheLever traite pour jouer, sur quelle base, pendant combien de temps et quels sont tes droits.',
  updated: PRIVACY_UPDATED,
  sections: [
    {
      heading: 'Qui est responsable',
      paragraphs: [
        'TheLever est un projet de {owner}. Pour toute question sur tes données, écris à privacidad@thelever.app. Nous répondons en espagnol et en anglais.',
      ],
    },
    {
      heading: 'L’essentiel',
      paragraphs: [
        'Jouer exige ton consentement explicite, car ce que tu votes sur des dilemmes moraux peut révéler tes convictions et, dans certains dilemmes, quelque chose de ta vie privée. Ce que tu réponds dans une partie est supprimé dans les 24 heures après la fermeture de la salle, sauf ce que garde ton historique, et, dans une partie envoyée au groupe, dans les 24 heures après sa fermeture. Tes parties et tes votes en solo ne servent à la recherche, et tes données ne sont concédées sous licence, que si tu donnes pour chacune un consentement explicite à part, qui est facultatif et demandé à partir de 18 ans. Si tu ne le donnes pas, ce que tu votes ne sert qu’à jouer. La publicité ne reçoit pas ce que tu votes. Ton vote au dilemme du jour est supprimé 24 heures après la fin de ce jour partout dans le monde, et ce que vous répondez dans une ligue, dans les 24 heures après la clôture de chaque jour. Tu peux jouer sans compte ou en créer un avec ton e-mail : avec un compte, ton historique de parties est aussi gardé dans celui-ci jusqu’à ce que tu supprimes tes données ou retires le consentement du jeu. Tes points du classement mondial du dilemme du jour sont gardés jusqu’à 8 semaines après la fin de chaque semaine.',
      ],
    },
    {
      heading: 'Quelles données nous traitons, pourquoi et sur quelle base',
      paragraphs: [
        '- Pour jouer, avec ton consentement explicite (art. 6.1.a et 9.2.a RGPD) : ton pseudo et ton avatar ; tes votes, tes prédictions du vote des autres ou de la répartition du groupe, tes réactions et tes points ; si un dilemme portait sur toi ; et l’ordre dans lequel tu as vu les options. Dans une partie envoyée au groupe, en plus, son nom si la personne qui l’envoie lui en donne un, les pseudos de ses membres, que saisit la personne qui l’envoie ou qui, si elle vient d’une salle, sont ceux qu’ils y avaient, lequel d’entre eux tu as choisi sur ton appareil, sa date limite, si tu as fini d’y répondre et si tu as dit que tu ne joues pas ou si la personne qui l’envoie a cessé de t’attendre.',
        '- Pour jouer le dilemme du jour, avec le même consentement : ton vote, le jour et son ambiance et, si tu le votes seul, ta prédiction de la part du monde qui votera chaque option. Un même vote vaut pour le résultat du monde et pour toutes tes ligues. Dans une ligue, en plus, son nom, les dilemmes du jour qu’elle joue (le Classique, l’Épicé ou les deux) et le fuseau horaire du l’appareil de la personne qui l’a créée, qui fixe son minuit ; les pseudos et avatars de ses membres, quand chacun est entré, le dernier jour où il a répondu et s’il fait une pause ; qui la gère et qui en a été sorti ; ce que chaque membre répond à chaque dilemme du jour, y compris ce qu’il prédit ensuite de qui entre plus tard ; qui n’a pas répondu chaque jour ; et les points de chaque jour, avec ce que comptent les titres de la semaine : si chaque membre a voté avec la minorité ou avec la majorité et si chaque prédiction était juste ou non, sans le vote.',
        '- Pour le classement mondial du dilemme du jour, avec le même consentement : ta prédiction de la répartition du monde, aussi quand tu la fais après avoir répondu dans une ligue, et si tu as déjà vu le résultat mondial de ce jour, car ensuite tu ne peux plus la faire depuis une ligue ; les points de ta prédiction de chaque jour, fixés quand ce jour se termine partout dans le monde, et leur total de chaque semaine ; et, si tu les choisis, le pseudo et l’avatar sous lesquels tu y apparais.',
        '- Pour voter seul·e un dilemme du site, avec le même consentement : ton vote s’ajoute au résultat mondial sans que nous gardions ce que tu as voté, sauf dans les données de recherche si tu donnes le consentement à la recherche.',
        '- Pour ne pas te répéter les dilemmes, avec le même consentement : ton appareil garde la liste des dilemmes que tu as joués, sans tes votes, et l’envoie quand tu entres dans une salle, qui ne l’utilise que pour préparer les parties et la supprime avec la salle, ou quand tu envoies une partie au groupe, qui ne l’utilise que pour choisir ses dilemmes et ne la garde pas. Il l’envoie aussi quand tu cherches dans le catalogue avec le filtre « Seulement ceux que tu n’as pas joués » : nous ne l’utilisons que pour écarter ces dilemmes des résultats et nous ne la gardons pas.',
        '- Pour évaluer quels dilemmes plaisent et pour que personne ne compte deux fois dans le résultat mondial, sur la base de l’intérêt légitime (art. 6.1.f) : tes « Bon dilemme », avec la version du dilemme qui t’a plu, conservés à part de la salle, et la marque indiquant que tu as déjà voté seul·e un dilemme, sans ton vote. Ils ne disent pas ce que tu as choisi et ne révèlent pas tes convictions, donc ils ne dépendent pas du consentement du jeu et restent si tu le retires. Tu peux t’y opposer en nous écrivant avec ton code pour les demandes, et nous les supprimons. Cette marque est aussi gardée quand tu votes le dilemme du jour, seul ou dans une ligue, avec ces mêmes règles.',
        '- Pour garder ton historique de parties, avec le même consentement : à la fin de chaque partie dans une salle, la date, la variante, le classement avec le pseudo, l’avatar et la place de chaque joueur, tes votes et, dans une salle nominative, combien ont choisi chaque option, sans ce qu’a voté chacun des autres. Il est gardé sur ton appareil et, si tu as un compte, aussi dans ton compte, qui le conserve même si la salle est supprimée. Dans une salle nominative, cette répartition reste aussi dans l’historique des autres joueurs et, dans un petit groupe ou si vous avez tous voté la même chose, elle laisse voir ce qu’a voté chacun, comme vous l’avez tous vu dans la partie.',
        '- Pour la recherche sur la façon dont on décide en groupe face à des dilemmes moraux, seulement si tu as 18 ans ou plus et donnes un consentement explicite à part, qui est facultatif (art. 6.1.a et 9.2.a RGPD) : de tes parties dans les salles, y compris anonymes, dans les parties envoyées au groupe et dans les ligues, tes votes ou la raison pour laquelle tu n’as pas voté, tes prédictions, tes réactions, le temps que tu mets à répondre et tes « Bon dilemme » de la révélation, avec les données de la partie, comme le nombre de joueurs, et de chaque dilemme. Entrent aussi l’ordre dans lequel tu as vu les options, la langue, ce que ceux qui ont donné ce consentement prédisent de toi et comment ils réagissent à ton vote, et si un dilemme portait ton nom. Des parties envoyées et des ligues n’entrent ni réactions, ni temps de réponse, ni « Bon dilemme ». De ce que tu votes en solo, au dilemme du jour, dans le catalogue, sur le site ou depuis un lien, entrent le dilemme, ton vote, la langue et l’endroit d’où tu as voté et, pour le dilemme du jour, ta prédiction de la répartition du monde. Chaque partie entre au moment où ses données sont supprimées du jeu, environ 24 heures après sa fermeture, et seulement si tu as donné ce consentement à ce moment-là et avais 18 ans ou plus en la jouant ; c’est pourquoi une partie fermée dans les 23 heures précédant ton consentement entre aussi. Un vote en solo entre au moment où tu votes, et seulement si tu as déjà donné ce consentement et as 18 ans ou plus. Ces données de recherche sont gardées à part de celles du jeu, avec un identifiant aléatoire que nous seuls pouvons relier à toi. Elles ne portent ni ton pseudo, ni ton avatar, ni ton e-mail, ni l’identifiant de ton appareil ou de ton compte, ni ton adresse IP, ni ta région, et du moment où tu as joué ou voté il ne reste que la date et la tranche de la journée. Ce sont des données pseudonymisées, pas anonymes. D’un dilemme privé, seul son identifiant entre, sans le texte. De quelqu’un qui n’a pas donné ce consentement, rien n’entre, pas même ce que les autres ont prédit de cette personne ou leurs réactions à son égard. Nous comptons aussi combien de fois chaque consentement est donné, n’est pas donné ou est retiré, avec le moment et la langue et sans rien qui t’identifie ; si tu t’opposes à l’analyse d’usage, nous ne te comptons pas.',
        '- Pour concéder sous licence tes données de recherche à des entreprises qui paient pour les utiliser afin d’entraîner et d’évaluer des modèles d’intelligence artificielle, seulement si tu donnes en plus un autre consentement explicite, facultatif lui aussi (art. 6.1.a et 9.2.a RGPD) : ces mêmes données, avec un pseudonyme différent pour chaque entreprise. Ce consentement n’existe que tant que tu donnes celui de la recherche, et il n’est pas proposé si ton navigateur envoie le signal Global Privacy Control.',
        '- Pour te reconnaître, en vertu des conditions d’utilisation (art. 6.1.b) : un identifiant anonyme de ton appareil et la date de ta dernière ouverture de l’app.',
        '- Si tu crées un compte, pour te fournir ce compte, en vertu des conditions d’utilisation (art. 6.1.b) : ton e-mail, que garde Firebase Authentication (Google), et quels identifiants anonymes de tes appareils y ont été réunis. Nous utilisons ton e-mail pour t’envoyer le lien pour entrer, depuis noreply@thelever.app par l’intermédiaire de Hostinger ; pour te prévenir au sujet de tes données ; pour vérifier que c’est bien toi si tu nous demandes quelque chose à leur sujet ; et pour te dire ce que nous avons décidé sur tes signalements ou ton contenu. Quand tu entres dans ton compte depuis un appareil, ce que cet appareil avait passe au compte, nous supprimons son identifiant anonyme de Firebase Authentication et le compte garde qu’il était à toi.',
        '- Pour le rappel quotidien : chaque fois que tu votes le dilemme du jour, le fuseau horaire et la langue de ton appareil et le fait que nous t’avons déjà proposé le rappel, pour ne te le proposer qu’une fois et te prévenir à ton heure et dans ta langue, sur la base de l’intérêt légitime (art. 6.1.f), auquel tu peux t’opposer en nous écrivant avec ton code de demandes ; et, si tu l’actives, parce que tu nous le demandes (art. 6.1.b), l’adresse de notifications que te donne ton navigateur avec ses clés, le dernier jour où nous t’avons prévenu et combien de notifications d’affilée tu n’as pas ouvertes. Chaque notification passe chiffrée par le service de notifications de ton navigateur (de Google, Apple ou Mozilla, selon celui que tu utilises), qui ne peut pas lire ce qu’elle dit. Tu le désactives quand tu veux dans Réglages, et il se désactive tout seul après 7 notifications d’affilée non ouvertes ou si ton navigateur cesse de les accepter.',
        '- Si tu écris des dilemmes, pour les conserver et te permettre de les jouer, en vertu des conditions d’utilisation (art. 6.1.b) : le texte et les options de chaque dilemme et de chaque version que tu enregistres, sa classification, ses traductions, le fait que tu l’as écrit et quand, ce qu’a dit le filtre automatique et, s’il a eu des doutes, la décision de notre équipe avec ses motifs. Des parties où chaque dilemme est joué, nous gardons combien ont choisi chaque option et quelles réactions il a reçues, sans qui a voté ni qui a réagi, pour te montrer ses statistiques. Un dilemme peut parler d’autres personnes : les règles demandent qu’il ne les identifie pas, et le filtre le vérifie.',
        '- Si tu publies un dilemme au catalogue, pour le proposer aux joueurs, en vertu des conditions d’utilisation (art. 6.1.b) : où il en est (en révision, en exploration, au catalogue ou retiré) et ce qu’ont décidé le filtre et notre équipe. Pour savoir s’il plaît, nous comptons combien de personnes y ont joué et combien lui ont donné un « Bon dilemme ». Si nous t’empêchons de créer des dilemmes, nous conservons aussi cette décision avec ses motifs.',
        '- Pour t’envoyer des nouveautés ou de la publicité par e-mail, uniquement avec ton consentement (art. 6.1.a RGPD et art. 21 LSSI), que nous te demanderions à part et que tu pourrais retirer quand tu voudrais. Aujourd’hui, nous n’en envoyons aucune.',
        '- Pour protéger le service des abus et des programmes automatiques, sur la base de l’intérêt légitime (art. 6.1.f) : à chaque fois que tu entres, Firebase App Check vérifie avec reCAPTCHA Enterprise de Google que la requête vient de la vraie app ; pour cela, Google analyse des données techniques de ton navigateur et de ta façon d’utiliser la page, et y garde un jeton et un cookie, comme l’explique la politique de cookies de l’app.',
        '- Pour respecter la loi sur l’âge (art. 6.1.c) : ton année de naissance et, si tu as 18 ans cette année ou plus tard, le mois ; et ta région (Espace économique européen, reste du monde ou pays où TheLever n’est pas disponible), que nous déduisons de ton adresse IP avec une base de données sur notre propre serveur, IP Geolocation by DB-IP (db-ip.com, licence CC BY 4.0). TheLever ne garde pas ton IP ; notre fournisseur de connexion, Firebase Authentication (Google), l’enregistre quelques semaines pour la sécurité.',
        '- Pour pouvoir prouver ce que tu as accepté (art. 6.1.c et 7.1) : quelle version des conditions et du consentement tu as acceptée et quand, et quand tu l’as retiré.',
        '- Pour mesurer l’usage et améliorer le jeu, sur la base de l’intérêt légitime (art. 6.1.f) : quand tu as ouvert l’app pour la première fois et par quel lien tu es arrivé·e (par exemple, celui d’une affiche ou l’invitation à une salle) ; quand tu crées une salle ou entres dans celle de quelqu’un d’autre ; quand une partie commence et se termine et avec combien de joueurs ; quand nous te proposons d’installer l’app à la fin d’une partie dans une salle et si tu l’installes depuis cette offre ; quand tu choisis de partager TheLever avec un autre groupe à la fin d’une partie dans une salle et si le message est parti par le menu de partage de ton appareil, a été copié ou n’est pas parti, mais pas à qui tu l’envoies ; quand tu votes seul·e le dilemme du jour et dans quelle ambiance ; quand tu ouvres le catalogue et quand tu votes seul·e un dilemme du catalogue, du site ou d’un lien qu’on te partage ; quand tu envoies une partie au groupe, avec sa date limite, s’il s’agit d’une autre partie au même groupe et si elle vient d’une salle, choisis ton pseudo dans l’une d’elles, finis d’y répondre, partages le lien d’une partie qui vient d’une salle ou rappelles au groupe qu’il manque des votes ou que le résultat est prêt, et quand elle se ferme, pourquoi, combien de temps elle a duré et avec combien de membres, sans le lien de la partie ; et le temps que toi et le groupe mettez à répondre à chaque dilemme, supprimé avec la partie. Sans tes votes, tes prédictions ni tes réactions, et sans cookies : c’est notre serveur qui l’enregistre. La première visite est enregistrée avant que tu aies pu t’y opposer. Tu peux t’y opposer dans Réglages → Confidentialité et données → Tes autorisations : nous arrêtons de l’enregistrer et supprimons les événements que nous avions ; les temps des parties encore conservées sont supprimés avec elles. De plus, quand tu ouvres l’app pour la première fois, nous ajoutons un au compteur des premières entrées depuis ton pays, celui que nous déduisons de ton adresse IP pour l’âge. Ce compteur ne contient ni ton identifiant ni ton IP et nous ne le relions pas à toi ; t’y opposer ou supprimer tes données ne le change donc pas.',
        '- Avec la même base et la même façon de t’y opposer, dans les ligues : quand tu en crées une, avec les dilemmes du jour qu’elle joue ; quand tu en rejoins une ou y reviens, et quand tu la quittes ou en es sorti ; quand tu réponds à l’un de ses dilemmes du jour, avec le nombre de membres qui le jouent ; et quand tu préviens la ligue de qui manque. Sans le lien de la ligue, ni tes votes ni tes prédictions.',
        '- Pour la publicité, avec ton consentement (art. 6.1.a RGPD et art. 22.2 LSSI) : les cookies et identifiants du réseau publicitaire, selon ce que tu choisis dans le gestionnaire de cookies de Google. Ce que l’app garde sur ton appareil, et comment le changer, se trouve dans la politique de cookies de l’app (thelever.app/fr/cookies-de-l-app).',
        '- Pour modérer (obligation légale du règlement sur les services numériques et intérêt légitime à un service sûr, art. 6.1.c et 6.1.f) : le dilemme ou le pseudo que tu signales, le motif et ton commentaire, sans dire à personne du groupe que tu l’as signalé ; si ton pseudo est signalé, le pseudo et notre décision ; si tu signales un contenu illicite depuis le site, ce que tu nous racontes et, si tu nous les donnes, ton nom et ton e-mail pour te répondre ; et les avis de chaque décision.',
        '- Pour traiter tes demandes (art. 6.1.c) : ton e-mail, ce que tu nous demandes et le code pour les demandes que nous te donnons à ta première ouverture de l’app, que tu vois dans Réglages → Confidentialité et données → Tes données.',
        '- Pour qu’une suppression ne soit pas annulée si nous restaurons une sauvegarde (art. 6.1.c et 17) : ton identifiant anonyme, le motif de la suppression, quand tu l’as demandée et quand elle s’est terminée.',
        '- Pour connaître ton avis sur TheLever et l’améliorer, sur la base de l’intérêt légitime (art. 6.1.f) : la note, ce que tu améliorerais et le commentaire que tu nous donnes dans « Donne-nous ton avis », l’endroit d’où tu nous l’as donné (à la fin d’une partie, dans le résultat du dilemme du jour ou dans Réglages), la langue, l’ambiance de la partie ou du dilemme du jour et la version de l’app, liés à ton identifiant. Le donner est facultatif, et ton commentaire n’a besoin d’aucune donnée personnelle sur toi ni sur d’autres personnes. Le moment où nous te le demandons est enregistré avec les données d’usage, sur la même base et avec la même façon de t’y opposer. Tu peux t’opposer à ce que nous gardions ton avis en nous écrivant avec ton code pour les demandes, et nous le supprimons.',
        '- Si tu nous soutiens par un don sur Ko-fi (Ko-fi Labs Limited, Royaume-Uni) : Ko-fi nous donne ton nom ou ton nom d’utilisateur, ton e-mail, le montant et le message que tu écris. Nous les utilisons pour gérer ton don et te remercier, sur la base de l’intérêt légitime (art. 6.1.f), et pour respecter nos obligations fiscales (art. 6.1.c). Nous ne les lions pas à ton identifiant ni à rien de ce que tu fais dans l’app. Ko-fi et celui qui traite le paiement (PayPal ou Stripe) traitent tes données pour leur propre compte, selon leurs propres politiques.',
      ],
    },
    {
      heading: 'Ce que voit ton groupe',
      paragraphs: [
        'Dans une salle nominative, ton groupe voit dans la révélation ce que tu as voté, combien ont deviné ton vote et tes réactions, et à la fin ton classement et les titres de la partie, qui viennent des votes, des prédictions et des réactions. Dans une salle anonyme, personne ne voit ton vote ni ta prédiction : seulement combien ont choisi chaque option et, si moins de 3 personnes ont voté, même pas cela. Quand tu votes seul·e, personne ne voit ton vote : seulement le décompte mondial, sans noms, à partir de 20 réponses. Pour le dilemme du jour, le décompte s’affiche dès 5 réponses et est publié toutes les heures, seulement s’il y a au moins 5 nouvelles réponses, pour que personne ne puisse deviner un vote en comparant deux publications.',
        'Une partie envoyée au groupe ne s’ouvre qu’avec son lien, qui contient un code long impossible à deviner, et sans compte : toute personne qui a le lien peut l’ouvrir, voir les pseudos et les avatars de ses membres, qui a terminé et qui ne joue pas, et choisir un pseudo que personne n’a encore choisi, même après sa fermeture. À sa fermeture, toute personne qui a choisi un pseudo voit le résultat : dans une partie nominative, ce que chacun a voté ; dans une partie anonyme, seulement combien ont choisi chaque option. Partage-le donc uniquement avec ton groupe. L’aperçu du lien dans une discussion ne montre que son nom s’il en a un, le pseudo de la personne qui l’envoie, l’ambiance, le nombre de dilemmes, si elle est réservée aux personnes de 18 ans ou plus et, tant qu’elle est ouverte, quand elle se ferme. La personne qui l’envoie saisit les pseudos des autres : si tu apparais dans une partie envoyée que tu n’as pas ouverte, nous n’avons que ce pseudo et l’avatar qui lui a été attribué, et ils sont supprimés avec elle. En revanche, à la fin d’une partie dans une salle, n’importe quel joueur peut en envoyer une autre au groupe avec « Continuer demain ». Ses membres sont les personnes qui sont dans cette salle et celles qui y ont joué et sont déjà parties, avec le pseudo et l’avatar qu’elles avaient. Jusqu’à ce que quelqu’un choisisse chaque pseudo, nous conservons aussi à quel joueur il appartient, pour qu’il retrouve la partie sur son accueil et y entre sans le choisir.',
        'Une ligue s’ouvre aussi uniquement avec son lien, impossible à deviner. Avant d’entrer, qui l’a voit son nom, les dilemmes du jour qu’elle joue, le pseudo de la personne qui la gère et les pseudos et avatars de ses membres, sauf si la ligue joue l’Épicé et qu’il a déclaré moins de 18 ans. À l’intérieur, les membres voient chaque jour qui a répondu, mais pas quoi, et qui fait une pause. Une fois qu’un membre a répondu à un dilemme du jour, il en voit la révélation telle qu’elle avance : ce qu’ont voté les membres qu’il a prédits et qui ont déjà répondu, ce qu’ils ont prédit les uns des autres, qui a deviné qui et les points provisoires ; le vote de qui entre plus tard, il ne le voit qu’après l’avoir prédit. À minuit de la ligue, tous les membres voient la révélation complète avec les points définitifs. Le classement de la semaine se voit à tout moment. À la clôture de la semaine, tous les membres voient en plus les titres de la semaine : quel duo a le mieux deviné le vote l’un de l’autre, qui a le plus souvent voté avec la minorité ou avec la majorité et de qui on a le plus ou le moins deviné le vote, avec combien de fois sur combien et sans aucun vote. Le résultat du monde n’est pas dans la ligue : il se voit à part, dans le dilemme du jour. Ton vote au dilemme du jour est le même dans toutes tes ligues, même si tu l’as donné seul. La personne qui gère la ligue voit aussi qui elle a sorti ; qui est sorti ne joue plus et ne peut pas revenir par le lien, mais son pseudo est gardé au cas où on le réintègre.',
        'Dans le classement mondial du dilemme du jour, n’importe quel joueur voit, pour chaque semaine, combien de joueurs ont des points et les 20 premiers, avec leurs points et le pseudo et l’avatar qu’ils ont choisis, ou « Anonyme » s’ils n’en ont choisi aucun. Tu vois en plus ta place et tes points. Les points disent seulement à quel point chaque prédiction s’est approchée de la répartition du monde, pas ce que quelqu’un a voté.',
        'Si tu mets un de tes dilemmes dans une manche, personne dans la salle ne sait qui l’a mis jusqu’à la révélation. Dans une salle nominative, la révélation dit qu’il est de toi ; dans une salle anonyme, elle ne le dit pas. Toi seul·e peux partager la carte d’un de tes dilemmes. Pour chacun de tes dilemmes, tu vois combien de parties et de réponses il compte et ses réactions les plus utilisées, et la répartition des votes seulement à partir de 20 réponses et pas quand presque tout le monde a choisi la même chose, pour que personne ne puisse deviner ce qu’a voté chacun. Cette répartition ne change que toutes les 20 nouvelles réponses. Si tu publies un dilemme, tout joueur peut le lire et y jouer, et le catalogue ne dit pas qui l’a écrit.',
        'Tout joueur peut partager hors de la salle une carte avec le résultat : la carte personnelle ne montre pas les pseudos des autres sauf si la personne qui la partage le choisit, et celle du groupe ne montre que la répartition, sans noms. La carte du dilemme du jour montre le résultat du monde et ne dit ce que tu as voté que si tu le choisis, et celle du Mentaliste de la semaine montre le nom de la ligue et les pseudos et points de son classement, sans votes.',
        'Ton historique, toi seul·e le vois. Il garde les pseudos et les places des autres joueurs de chaque partie, tels que vous les avez tous vus à la fin.',
        'Personne dans ton groupe ne voit si tu as donné le consentement à la recherche ou celui de la licence de tes données.',
      ],
    },
    {
      heading: 'Mineurs',
      paragraphs: [
        'Pour jouer, il faut avoir au moins 16 ans dans l’Espace économique européen et 18 ans dans le reste du monde. Les joueurs de 16 et 17 ans ne jouent qu’à des dilemmes adaptés à leur âge, n’entrent pas dans les salles avec des dilemmes +18 et leurs publicités ne sont jamais personnalisées. Si l’âge que tu déclares n’atteint pas le minimum, nous ne gardons que ton année de naissance, le mois si tu l’as donné, ta région, la date à laquelle tu as ouvert l’app pour la dernière fois, ton code pour les demandes et la trace de ta première visite, pour que tu ne puisses pas jouer sur cet appareil, et, si tu as créé un compte, son e-mail, et nous les supprimons après 24 mois sans ouvrir l’app. Si nous apprenons par un autre moyen qu’une personne n’a pas l’âge minimum, nous supprimons ses données. Ils ne voient pas non plus le dilemme du jour Épicé et ne peuvent ni créer de ligues Épicées, ni y entrer, ni enregistrer de dilemmes +18, ni publier de dilemmes au catalogue. Les joueurs de 16 et 17 ans apparaissent dans le classement mondial du Classique, sous le pseudo et l’avatar qu’ils choisissent ou en « Anonyme », et ne voient pas celui de l’Épicé. Le consentement à la recherche et celui de la licence de tes données ne sont demandés qu’à partir de 18 ans, et rien d’une partie que tu as jouée avant 18 ans n’entre dans la recherche.',
      ],
    },
    {
      heading: 'Décisions automatisées',
      paragraphs: [
        'L’app ne te laisse pas jouer si l’âge que tu déclares n’atteint pas le minimum de ta région ou si tu es dans un pays où elle n’est pas disponible. Si tu penses que c’est une erreur, écris-nous et une personne l’examinera.',
        'Le filtre automatique examine chaque dilemme que tu écris avant de l’enregistrer, et à nouveau si tu le publies, et peut le rejeter s’il enfreint les règles des conditions d’utilisation. Il te dit sur le moment la règle et les faits, et s’il a des doutes, une personne de notre équipe décide. La décision ne concerne que ce dilemme. Si tu n’es pas d’accord, écris-nous et une personne l’examinera. L’entrée d’un dilemme publié au catalogue dépend d’un calcul automatique, à partir du nombre de personnes qui y ont joué et de celles qui lui ont donné un « Bon dilemme ».',
        'Nous ne prenons aucune autre décision automatisée à ton sujet.',
      ],
    },
    {
      heading: 'Avec qui nous partageons tes données',
      paragraphs: [
        'Tes données sont traitées pour notre compte, sous contrat et uniquement pour fournir le service, par Google Cloud et Firebase (Google), qui hébergent l’app, sa base de données et la connexion ; Hostinger, qui héberge notre messagerie et envoie nos e-mails, y compris le lien pour entrer dans ton compte ; et Anthropic, qui examine, classe et traduit les dilemmes que tu écris et traduit dans ta langue l’explication d’une décision de modération. Anthropic ne reçoit que le texte et les options du dilemme, sans l’indication de qui l’a écrit, et ne les utilise pas pour entraîner ses modèles. Le gestionnaire de cookies est celui de Google, et le réseau publicitaire et ses partenaires traitent leurs cookies en tant que responsables pour leur propre compte, uniquement si tu l’acceptes. Nous pouvons aussi devoir communiquer des données aux autorités lorsque la loi l’exige.',
        'Seulement si tu as donné le consentement à la recherche, nous remettons tes données de recherche, sous pseudonyme, à des chercheurs, avec un accord qui leur interdit d’essayer d’identifier qui que ce soit. En accès libre, seuls sont publiés des totaux dans lesquels personne n’est reconnaissable. Seulement si tu as aussi donné celui de la licence de tes données, nous les concédons sous licence à des entreprises qui paient pour les utiliser afin d’entraîner et d’évaluer des modèles d’intelligence artificielle. Avant qu’une entreprise les reçoive, nous te disons laquelle et pour quoi elle les veut, et elle ne les reçoit pas sans ta confirmation. Par contrat, elles ne peuvent pas essayer de t’identifier, croiser tes données avec d’autres, les utiliser pour la publicité, la surveillance ou la persuasion politique, ni les revendre. Sans ces consentements, nous ne vendons pas tes données et ne les remettons à personne pour la recherche.',
        'Si TheLever change de titulaire, par exemple en devenant une société, tes données passeront au nouveau titulaire pour continuer à te fournir le même service, avec les mêmes finalités et garanties (art. 21 de la LOPDGDD). Nous te préviendrons dans l’app avant le changement et tu pourras nous demander de les supprimer avant.',
      ],
    },
    {
      heading: 'Transferts hors de l’Espace économique européen',
      paragraphs: [
        'Google et Anthropic peuvent traiter des données aux États-Unis : Google, en vertu du cadre de protection des données UE-États-Unis et des clauses contractuelles types de la Commission européenne ; Anthropic, sur la base de ces mêmes clauses, qui font partie de son contrat. Hostinger conserve notre messagerie dans l’Union européenne. Les services de notifications des navigateurs peuvent se trouver hors de l’Union européenne, et ils ne reçoivent que l’adresse de notifications de ton navigateur et la notification chiffrée. Les chercheurs et les entreprises qui reçoivent des données de recherche hors de l’Espace économique européen les reçoivent dans un pays bénéficiant d’une décision d’adéquation de la Commission européenne ou avec ses clauses contractuelles types.',
      ],
    },
    {
      heading: 'Combien de temps nous gardons tes données',
      paragraphs: [
        '- Ce que tu réponds dans une partie : moins de 24 heures après la fermeture de la salle, sauf ce que garde ton historique. D’un dilemme écrit par un joueur, il ne reste que combien ont choisi chaque option et ses réactions, sans noms, pour ses statistiques.',
        '- Une partie envoyée au groupe, avec les pseudos de ses membres et ce que vous répondez : moins de 24 heures après sa fermeture, quand tout le monde a terminé, quand sa date limite arrive, qui est d’une semaine au maximum, ou quand la personne qui l’envoie la ferme plus tôt. Tant que personne d’autre n’a répondu, la personne qui l’envoie peut la supprimer, et elle est effacée aussitôt.',
        '- Ton vote au dilemme du jour : jusqu’à 24 heures après la fin de ce jour partout dans le monde ; ensuite il ne reste que dans le décompte du monde, sans noms, avec la marque que tu l’as déjà voté.',
        '- Ce que vous répondez dans une ligue et qui n’a pas répondu : moins de 24 heures après la clôture de chaque jour, à son minuit. Les points de chaque jour et ce que comptent les titres de la semaine, jusqu’à la clôture de la semaine suivante. La ligue, avec son nom et les pseudos et avatars de ses membres, jusqu’à ce que 30 jours passent sans que personne ne réponde. Si tu quittes une ligue, ton pseudo et ta réponse de ce jour sont supprimés aussitôt, et si tu étais la seule personne qui restait, toute la ligue est supprimée.',
        '- Tes points du classement mondial : jusqu’à 8 semaines après la fin de leur semaine partout dans le monde. Le pseudo et l’avatar sous lesquels tu y apparais : jusqu’à ce que tu les changes, que nous les retirions par modération, que tu supprimes tes données, que tu retires le consentement du jeu ou que tu passes 24 mois sans ouvrir l’app.',
        '- Le rappel quotidien : jusqu’à ce que tu effaces tes données ou que tu passes 24 mois sans ouvrir l’app. L’adresse de notifications de ton navigateur, jusqu’à ce que tu le désactives ou qu’il se désactive tout seul.',
        '- Tes « Bon dilemme » et la marque indiquant que tu as voté seul·e : jusqu’à ce que tu demandes la suppression de tes données, t’y opposes ou passes 24 mois sans ouvrir l’app.',
        '- Ton âge, ta région, ton code pour les demandes et ce que tu as accepté : tant que tu utilises l’app et, si tu supprimes tes données, une trace minimale de ce que tu as accepté pendant 3 ans.',
        '- Ton compte, avec son e-mail et les identifiants qui y ont été réunis : jusqu’à ce que tu supprimes tes données ou passes 24 mois sans ouvrir l’app.',
        '- Ton historique : sur ton appareil, jusqu’à ce que tu supprimes tes données ou celles du navigateur, ou que tu te déconnectes de ton compte ; dans ton compte, jusqu’à ce que tu supprimes tes données, retires le consentement du jeu ou passes 24 mois sans ouvrir l’app.',
        '- Ton pseudo et ta place dans l’historique des autres : jusqu’à ce que tu supprimes tes données ou retires le consentement du jeu ; ensuite, tu apparais comme « Joueur ».',
        '- Tes dilemmes, avec leurs versions, leurs traductions et leurs statistiques : jusqu’à ce que tu les supprimes, que tu supprimes tes données ou que tu passes 24 mois sans ouvrir l’app. Si quelqu’un en avait signalé un, quand tu le supprimes, nous le retirons et conservons son texte, sans aucun lien avec toi, avec le signalement. Si tu en supprimes un public, nous le retirons du jeu et conservons son texte ; s’il est encore publié quand tu supprimes tes données ou que ces 24 mois passent, il reste dans le jeu. Dans les deux cas, sans aucun lien avec toi. Si nous t’empêchons de créer des dilemmes, nous gardons la décision jusqu’à ce que nous la levions, que tu supprimes tes données ou que ces 24 mois passent.',
        '- Tes données de recherche : jusqu’à ce que tu retires le consentement à la recherche ou supprimes tes données, et au maximum 5 ans après l’entrée de chaque partie ou de chaque vote en solo. Quand tu le retires ou les supprimes, elles sont supprimées en un mois au maximum. Si tu passes 24 mois sans ouvrir l’app, nous supprimons ce qui relie à toi l’identifiant aléatoire de ces données, qui restent sans aucun lien avec toi. Les totaux déjà publiés restent. Ce que tu as répondu aux deux consentements, et quand, est gardé comme le reste de ce que tu as accepté.',
        '- Les données d’usage avec ton identifiant : 13 mois ; ensuite, seulement des totaux qui ne t’identifient pas.',
        '- Ton avis : 13 mois à partir du moment où tu nous le donnes, sauf si tu supprimes tes données ou t’y opposes avant.',
        '- Le compteur des premières entrées par pays : 24 mois.',
        '- Les signalements, les notifications de contenu illicite, les décisions de modération et leurs avis, tes demandes avec nos réponses et le registre de tes suppressions : 3 ans. Si tu supprimes tes données, les signalements et les notifications que tu as faits n’ont plus aucun lien avec toi.',
        '- Tes choix de cookies : ce que fixe le gestionnaire de cookies de Google, 13 mois au maximum.',
        '- Les données d’un don : le temps qu’exige la loi fiscale, en général 4 ans.',
        '- Ce que nous supprimons reste quelques jours dans les sauvegardes : 7 jours dans les nôtres et jusqu’à 180 dans celles de Firebase. Entre-temps, rien n’en est fait.',
      ],
    },
    {
      heading: 'Tes droits',
      paragraphs: [
        'Tu peux demander l’accès à tes données, les rectifier, les supprimer, en limiter l’usage, les emporter et t’opposer à leur traitement. Dans Réglages → Confidentialité et données, tu peux toi-même :',
        '- Dans « Tes autorisations », retirer le consentement du jeu quand tu veux, sans effet sur ce qui a déjà été traité : tu ne pourras plus créer de salle ni entrer dans une salle jusqu’à ce que tu le redonnes, et nous supprimons ce que tu as répondu dans les parties qui n’ont pas encore été supprimées et l’historique de ton compte ; tes « Bon dilemme » et les marques de tes votes en solo restent. Tu peux aussi t’opposer à l’analyse d’usage.',
        '- Dans « Supprimer mes données », les supprimer : ton appareil redevient comme neuf tout de suite et nous supprimons tout ce qui est lié à ton identifiant et, si tu as un compte, le compte avec son e-mail et ce qui y est lié, en quelques heures, et en un mois au maximum, sauf la trace minimale de ce que tu as accepté et celle de ta suppression.',
        'Dans Réglages → Confidentialité et données → Recherche, tu peux retirer quand tu veux le consentement à la recherche ou seulement celui de la licence de tes données, sans effet sur ce qui a déjà été traité, et tu joues pareil. Si tu retires celui de la recherche, la licence est retirée aussi, tes données de recherche sont supprimées en un mois au maximum et nous prévenons ceux qui les ont déjà reçues pour qu’ils les suppriment ; les totaux déjà publiés ne peuvent pas être retirés. Si tu ne retires que la licence, tes données sortent des licences futures et nous prévenons ceux qui les ont déjà reçues pour qu’ils les suppriment ; un modèle déjà entraîné avec elles ne peut pas être « désentraîné ». Si tu redonnes le consentement à la recherche, tes parties et tes votes en solo entrent avec un autre identifiant.',
        'Si tu retires le consentement du jeu ou supprimes tes données, ton pseudo devient « Joueur » dans les salles encore conservées, et dans les parties envoyées au groupe nous supprimons ce que tu as répondu et ton pseudo devient « Joueur » et est libéré. Dans tes ligues, nous supprimons ton pseudo, ce que tu as répondu, ce que les autres ont prédit de toi, tes points et ce que les titres de la semaine comptent de toi, et si tu en gérais une, elle passe à qui y est depuis le plus longtemps. Ton vote au dilemme du jour est aussi supprimé, et il continue de compter dans le décompte du monde sans nom. Dans l’historique des autres, ton pseudo devient « Joueur ». Tu quittes aussi le classement mondial : nous supprimons tes points, ton pseudo et ton avatar. Supprimer tes données retire aussi le consentement à la recherche et celui de la licence, avec les mêmes effets que si tu les retirais toi-même.',
        'Pour tout le reste, comme demander une copie de tes données ou corriger ton âge, écris à privacidad@thelever.app avec le code que tu vois dans Réglages → Confidentialité et données → Tes données : c’est ce qui nous permet de savoir que la demande vient de toi. Si tu nous as seulement signalé quelque chose depuis le site, écris-nous depuis l’e-mail que tu nous as donné. Nous répondons en un mois au maximum. La copie inclut tes points de chaque jour et de chaque semaine dans le classement mondial et le pseudo et l’avatar sous lesquels tu y apparais. Elle inclut aussi les avis que tu nous as donnés. Et elle inclut ce que tu as répondu au consentement à la recherche et à celui de la licence de tes données, ainsi que tes données de recherche.',
        'Si tu penses que nous n’avons pas bien traité tes données, tu peux saisir l’Agence espagnole de protection des données (aepd.es) ou l’autorité de ton pays.',
      ],
    },
    {
      heading: 'Si tu es hors de l’Union européenne',
      paragraphs: [
        'Pour l’instant, TheLever n’est pas disponible au Royaume-Uni. Aux États-Unis, nous ne partageons pas tes données personnelles à des fins publicitaires et ne les concédons pas sous licence sans ton consentement, et si ton navigateur envoie le signal Global Privacy Control, nous ne personnalisons pas tes publicités et ne te proposons pas la licence de tes données.',
      ],
    },
    {
      heading: 'Sécurité et modifications',
      paragraphs: [
        'Nous chiffrons les données en transit et au repos, en limitons l’accès au minimum, ne gardons pas ton IP dans nos bases de données et supprimons les parties automatiquement. En cas de violation qui te concerne, nous te préviendrions et préviendrions l’AEPD lorsque la loi l’exige.',
        'Si nous modifions cette politique de façon importante, nous te le dirons dans l’app avant que cela ne te concerne, et si la modification nécessite ton consentement, nous te le redemanderons.',
      ],
    },
  ],
};

/** The cookies policy of the app: what it keeps on the device, which its privacy policy links to. */
export const appCookies: OwnPage = {
  title: 'Cookies de l’app',
  description:
    'Ce que l’app TheLever garde sur ton appareil, pourquoi et comment changer ce que tu acceptes.',
  updated: COOKIES_UPDATED,
  sections: [
    {
      heading: 'Ce que c’est',
      paragraphs: [
        'Les cookies sont de petits fichiers qu’un site ou une app garde dans ton navigateur et relit ensuite. Cette politique appelle aussi « cookies » les technologies similaires, comme le stockage local du navigateur, que l’app utilise presque toujours.',
      ],
    },
    {
      heading: 'Ce qu’elle garde sans te demander',
      paragraphs: [
        'Seulement l’indispensable pour que le jeu fonctionne ou pour se souvenir de ce que tu choisis, que la loi ne soumet pas au consentement (art. 22.2 de la LSSI espagnole). Presque tout appartient à TheLever. Ce qui appartient à Firebase et à reCAPTCHA Enterprise, de Google, nous fournit la connexion et protège le service des programmes automatiques, et ce que tu réponds dans le gestionnaire de cookies est gardé par le gestionnaire de Google.',
      ],
      table: {
        headers: ['Nom', 'De qui', 'Pourquoi', 'Durée'],
        rows: [
          [
            'firebaseLocalStorageDb',
            'Firebase Authentication (Google)',
            'Ta session : l’identifiant anonyme de ton appareil ou, si tu es entré·e dans ton compte, le compte avec son e-mail',
            'Jusqu’à ce que tu supprimes tes données ou celles du navigateur',
          ],
          [
            'firebase-app-check-database',
            'Firebase App Check (Google)',
            'La preuve que les requêtes viennent de la vraie app, et non d’un programme automatique',
            'Quelques heures ; ensuite, une nouvelle est demandée',
          ],
          [
            'firebase-heartbeat-database',
            'Firebase (Google)',
            'Les jours où le SDK de Firebase a été utilisé et sa version, que Google reçoit pour maintenir son service',
            'Jusqu’à ce que tu supprimes les données du navigateur',
          ],
          [
            '_GRECAPTCHA (sur google.com)',
            'reCAPTCHA Enterprise (Google)',
            'Évaluer le risque que la personne qui utilise l’app soit un programme automatique',
            '6 mois',
          ],
          ['thelever.language', 'TheLever', 'La langue que tu as choisie', 'Idem'],
          ['thelever.muted', 'TheLever', 'Si tu as coupé le son', 'Idem'],
          [
            'thelever.cookieConsentAnswered',
            'TheLever',
            'Que tu as déjà répondu au gestionnaire de cookies',
            'Idem',
          ],
          [
            'thelever.personalisedAds',
            'TheLever',
            'Si les publicités peuvent être personnalisées, selon ce que tu as accepté',
            'Idem',
          ],
          [
            'thelever.lastNickname',
            'TheLever',
            'Le dernier pseudo avec lequel tu as joué, pour te le proposer',
            'Idem',
          ],
          [
            'thelever.playedDilemmas',
            'TheLever',
            'Les dilemmes que tu as joués, sans tes votes, pour ne pas te les répéter et pour les écarter du catalogue quand tu le demandes',
            'Jusqu’à ce que tu supprimes tes données ou celles du navigateur, ou que tu te déconnectes de ton compte',
          ],
          [
            'thelever.history',
            'TheLever',
            'Ton historique de parties, pour te le montrer',
            'Jusqu’à ce que tu supprimes tes données ou celles du navigateur, ou que tu te déconnectes de ton compte',
          ],
          [
            'thelever.sentGameSeen.…',
            'TheLever',
            'Quels résultats de parties envoyées au groupe tu as déjà vus, pour ne pas te prévenir à nouveau',
            'Jusqu’à ce que tu supprimes tes données ou celles du navigateur',
          ],
          [
            'thelever.sentGameRemoved.…',
            'TheLever',
            'Les parties envoyées au groupe que tu as retirées de l’accueil, pour ne pas te les y montrer',
            'Jusqu’à ce que tu supprimes tes données ou celles du navigateur',
          ],
          [
            'thelever.signInEmail',
            'TheLever',
            'L’e-mail auquel tu as demandé le lien pour entrer, pour entrer en l’ouvrant',
            'Jusqu’à ce que tu ouvres le lien',
          ],
          [
            'thelever.signInReturn',
            'TheLever',
            'Où tu étais en demandant le lien, pour y revenir en l’ouvrant',
            'Jusqu’à ce que tu supprimes tes données ou celles du navigateur',
          ],
          [
            'thelever.pendingMerge et thelever.pendingSignOut',
            'TheLever',
            'L’autorisation à usage unique pour passer à ton compte ce qu’avait ton appareil, ou ce que tu as accepté en te déconnectant, si cela n’a pas pu se faire sur le moment',
            'Jusqu’à son utilisation, la prochaine fois que tu ouvres l’app',
          ],
          [
            'thelever.worldVote.…',
            'TheLever',
            'Ce que tu as voté et prédit seul·e, pour te montrer le résultat mondial',
            'Jusqu’à ce que tu supprimes tes données ou celles du navigateur',
          ],
          [
            'thelever.installOfferClosedAt et thelever.lastFinishedGameAt',
            'TheLever',
            'Quand tu as fermé l’offre d’installer l’app et quand tu as fini ta dernière partie, pour ne pas te la reproposer trop tôt',
            'Idem',
          ],
          [
            'sw.js et l’abonnement aux notifications',
            'TheLever',
            'Le programme qui affiche les notifications du rappel quotidien et l’adresse de notifications de ton navigateur, seulement si tu l’actives',
            'Jusqu’à ce que tu effaces les données du navigateur',
          ],
          [
            'thelever.supportCardClosed',
            'TheLever',
            'Que tu as fermé la carte pour soutenir TheLever',
            'Idem',
          ],
          [
            'thelever.feedbackRequest',
            'TheLever',
            'Quelle partie ou quel dilemme du jour tu as terminé en premier et si nous t’avons déjà demandé ton avis, pour te le demander à partir du deuxième et ne pas te le redemander',
            'Idem',
          ],
          [
            'thelever.accessCode',
            'TheLever',
            'Le code d’accès, tant que l’app n’est pas ouverte à tous',
            'Jusqu’à ce que tu supprimes les données du navigateur',
          ],
          [
            'thelever.toldAnonymous',
            'TheLever',
            'Que nous t’avons déjà prévenu·e que la salle est anonyme',
            'Jusqu’à ce que tu fermes l’onglet',
          ],
          [
            'thelever.historyPaths',
            'TheLever',
            'Par où tu es passé·e dans l’onglet, pour que revenir en arrière te ramène au bon endroit',
            'Idem',
          ],
          [
            'thelever.playApp',
            'TheLever',
            'Que l’onglet a été ouvert par l’app de Google Play',
            'Idem',
          ],
          [
            'frimousse/data/…',
            'TheLever',
            'Les emojis du sélecteur de réactions, dans ta langue, pour ne pas les télécharger chaque fois que tu l’ouvres',
            'Jusqu’à ce que tu supprimes tes données ou celles du navigateur',
          ],
          [
            'frimousse/metadata/…',
            'TheLever',
            'Quels emojis ton navigateur sait afficher',
            'Jusqu’à ce que tu fermes l’onglet',
          ],
          [
            'FCCDCF',
            'Gestionnaire de cookies de Google',
            'Garder ce que tu réponds dans le gestionnaire',
            '13 mois',
          ],
        ],
      },
    },
    {
      heading: 'Ce qui demande ton consentement',
      paragraphs: [
        'Tout le reste, et seulement si tu l’acceptes dans le gestionnaire de cookies de Google, qui te le demande à ta première visite :',
        '- Les statistiques du gestionnaire lui-même (FCNEC, de Google, 365 jours).',
        '- Les publicités. Aujourd’hui, l’app n’en montre aucune. Quand elle en montrera, Google AdSense et ses partenaires utiliseront des cookies pour les montrer et les mesurer et, si tu as 18 ans ou plus et que tu l’acceptes, pour les personnaliser ; si ton navigateur envoie le signal Global Privacy Control, elles ne sont pas personnalisées. Elles ne sont pas choisies à partir de ce que tu votes, et avant qu’elles n’arrivent, cette politique ajoutera leurs cookies.',
        'Nous n’utilisons pas de cookies d’analyse : ce que nous mesurons de l’usage, c’est notre serveur qui l’enregistre, comme l’explique la politique de confidentialité de l’app. Le SDK de Firebase garde, lui, les jours où il a été utilisé et sa version, comme l’indique le tableau, sans rien de ce que tu fais dans le jeu.',
      ],
    },
    {
      heading: 'Comment changer ce que tu acceptes',
      paragraphs: [
        'Dans Réglages → Confidentialité et données → Cookies et publicités, tu rouvres le gestionnaire de cookies de Google et changes ce que tu as accepté aussi facilement que la première fois.',
        'Le reste, tu le supprimes avec Réglages → Confidentialité et données → Supprimer mes données, qui remet ton appareil à neuf : si tu joues sans compte, l’app te traitera comme un nouvel appareil. Ce que gardent Firebase App Check, le SDK de Firebase, reCAPTCHA et le gestionnaire de cookies, ainsi que le code d’accès, reste jusqu’à son expiration ou jusqu’à ce que tu supprimes les données du navigateur dans ses réglages.',
      ],
    },
    {
      heading: 'Tiers et transferts',
      paragraphs: [
        'Firebase et reCAPTCHA Enterprise, de Google, traitent pour notre compte ta session et la vérification que tu utilises la vraie app. Google et les partenaires publicitaires que tu acceptes utilisent leurs cookies en tant que responsables pour leur propre compte ; le gestionnaire de cookies suit le cadre de transparence et de consentement d’IAB Europe et te montre qui ils sont et à quoi chacun utilise tes données.',
        'Google peut traiter des données hors de l’Espace économique européen, en vertu du cadre de protection des données UE-États-Unis et des clauses contractuelles types de la Commission européenne.',
      ],
    },
    {
      heading: 'Plus d’informations',
      paragraphs: [
        'La façon dont nous traitons tes données se trouve dans la politique de confidentialité de l’app. Pour toute question, écris à privacidad@thelever.app.',
      ],
    },
  ],
};
