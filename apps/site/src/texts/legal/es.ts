import type { OwnPage } from '../site-texts.ts';

const UPDATED = '24 de diciembre de 2026';
const COOKIES_UPDATED = '24 de diciembre de 2026';
const PRIVACY_UPDATED = '30 de diciembre de 2026';

/** The terms of use of the app, version 5, which the first access asks to accept. */
export const terms: OwnPage = {
  title: 'Condiciones de uso',
  description:
    'Las condiciones para jugar a TheLever: quién puede jugar, cómo funciona y qué normas hay.',
  updated: UPDATED,
  sections: [
    {
      heading: 'Quién presta el servicio',
      paragraphs: [
        'TheLever es un servicio de {owner}. Sus datos completos están en el aviso legal. Para cualquier cosa, escribe a privacidad@thelever.app: respondemos en español y en inglés.',
      ],
    },
    {
      heading: 'Qué es TheLever',
      paragraphs: [
        'TheLever es un juego gratuito para jugar en grupo a dilemas morales desde el navegador. Se paga con anuncios. Al aceptar estas condiciones aceptas un acuerdo con nosotros; cómo tratamos tus datos lo explica la política de privacidad de la app.',
      ],
    },
    {
      heading: 'Quién puede jugar',
      paragraphs: [
        'Tienes que tener al menos 16 años si estás en el Espacio Económico Europeo y 18 si estás en otro sitio. Declarar una edad falsa incumple estas condiciones.',
        'TheLever no está disponible en algunos países: los sujetos a sanciones de la Unión Europea que alcanzan a todo el país, Rusia, China, Brasil y, por ahora, el Reino Unido.',
        'Puedes jugar sin cuenta, con un identificador anónimo de tu dispositivo, o crear una cuenta con tu email, en la que entras desde cualquier dispositivo con un enlace que te mandamos. Eres responsable de lo que se haga desde tu dispositivo y desde tu cuenta, así que no compartas ese enlace. Quien entra en una cuenta juega con la edad que se declaró en ella, así que no dejes entrar en la tuya a nadie que no tenga esa edad.',
      ],
    },
    {
      heading: 'Cómo funciona el juego',
      paragraphs: [
        'En cada sala, el grupo responde los mismos dilemas a la vez y descubre el resultado de cada uno. En una sala nominal, todos ven lo que votó cada uno; en una sala anónima, solo cuántos eligieron cada opción. Lo que respondes en una partida se borra antes de 24 horas desde que se cierra la sala, salvo lo que guarda tu historial.',
        'Los dilemas pueden tratar temas duros. Los dilemas +18 solo se juegan en salas con dilemas +18, en las que solo pueden entrar mayores de 18. Los dilemas comprometidos, cuya respuesta sincera puede dejarte en evidencia ante alguien de la sala, solo se juegan en salas anónimas y si quien la organiza los activa.',
        'Con cuenta, puedes escribir tus propios dilemas. Al crearlos son privados: solo tú los pones en las rondas de tus salas, y los jugadores de esas salas los leen al jugarlos. Antes de guardar cada dilema, y cada vez que lo cambias, un filtro automático comprueba que cumple las normas, y la app lo clasifica (categoría, etiquetas, si es +18 y si es comprometido) y lo traduce a todos los idiomas de la app. Si el filtro tiene dudas, una persona de nuestro equipo decide antes de que se pueda jugar. Si tienes menos de 18 años, no puedes guardar un dilema +18.',
        'Si tienes 18 años o más, puedes publicar un dilema tuyo en el catálogo. Al publicarlo, el filtro lo comprueba otra vez en todos los idiomas, y lo revisa una persona de nuestro equipo si el filtro tiene dudas o si usa el hueco de «alguien del grupo». Una vez publicado, puede jugarlo gente de todo el mundo, sin que el catálogo diga quién lo escribió: primero sale en algunas partidas y, a partir de 50 personas que lo han jugado, entra en el catálogo cuando ha gustado lo suficiente. Puedes volver a hacerlo privado o borrarlo cuando quieras. Si cambias su texto, la versión nueva pasa otra vez por lo mismo.',
      ],
    },
    {
      heading: 'Normas',
      paragraphs: [
        'Al usar TheLever te comprometes a no usar apodos con contenido ilegal, de odio, de acoso o que humillen a nadie, ni con datos de otras personas; a no intentar averiguar lo que votó cada uno en una sala anónima; y a no usar programas automáticos, saturar el servicio, saltarte las restricciones de edad o de país, ni acceder a datos o partes del sistema que no son para ti.',
        'En los dilemas que escribas, además, te comprometes a no incluir contenido ofensivo, de odio o de acoso; contenido prohibido también para adultos, como el sexual con menores, la incitación a la violencia o al terrorismo y cualquier otro contenido ilegal; contenido sexual, humillante o violento dirigido a alguien del grupo, tampoco a través del hueco de «alguien del grupo»; ni nombres o detalles que identifiquen a personas reales.',
      ],
    },
    {
      heading: 'Moderación y denuncias',
      paragraphs: [
        'Cualquier jugador puede reportar un dilema o un apodo desde la partida, y lo revisa nuestro equipo. Si incumples estas condiciones, podemos sustituir tu apodo por uno genérico, retirar un dilema tuyo, impedirte crear más dilemas o impedirte el acceso, y te diremos el motivo, los hechos, la norma aplicada y cómo reclamar. Si te impedimos crear dilemas, puedes seguir jugando y tus dilemas públicos se quedan.',
        'El filtro automático rechaza al guardarlo un dilema que incumple las normas, y te dice en ese momento la norma y los hechos: el dilema no se guarda, y puedes cambiarlo. Si el filtro tiene dudas, el dilema queda en revisión hasta que decide una persona de nuestro equipo, y te mandamos un email con la decisión. Un dilema que el filtro o el equipo no aprueban al publicarlo sigue siendo privado. Si no estás de acuerdo con una decisión del filtro o del equipo, escríbenos a privacidad@thelever.app y la revisará una persona.',
        'Cualquier persona, juegue o no, puede denunciar contenido ilegal escribiendo a privacidad@thelever.app, que es también el punto de contacto para las autoridades.',
      ],
    },
    {
      heading: 'Anuncios',
      paragraphs: [
        'TheLever muestra anuncios, pero no mientras votas, y los anuncios no reciben nada de lo que votas. Solo se personalizan para mayores de 18 que lo aceptan en el gestor de cookies y cuyo navegador no envía la señal Global Privacy Control. No respondemos del contenido de los anuncios ni de las webs a las que llevan, pero puedes avisarnos de cualquier anuncio inapropiado.',
      ],
    },
    {
      heading: 'Lo que es nuestro',
      paragraphs: [
        'El nombre y la marca TheLever, su diseño y los dilemas que escribe nuestro equipo son nuestros, salvo que se indique otra licencia. El código de la app es abierto, con licencia AGPL-3.0, en github.com/thelever-app. Los avatares se generan con DiceBear.',
        'Los dilemas que escribes son tuyos. Mientras los tengamos guardados, nos permites, sin pago, guardarlos, revisarlos, clasificarlos, traducirlos y mostrarlos a los jugadores de las salas en que los pongas, solo para prestarte el servicio. Si borras un dilema, lo borramos; si alguien lo había reportado, lo retiramos y conservamos su texto, sin ningún vínculo contigo, el tiempo que guardamos los reportes.',
        'Si publicas un dilema en el catálogo, sigue siendo tuyo, pero nos das además, sin pago y para todo el mundo, dos permisos no exclusivos sobre cada versión que publiques y sus traducciones. El primero es usarla en el juego y mostrarla a cualquier jugador mientras sea pública. El segundo es publicarla, junto a resultados abiertos, con la licencia Creative Commons Atribución 4.0 Internacional (CC BY 4.0), que permite a cualquiera copiarla y adaptarla citando a TheLever, sin tu nombre. Hasta ahora no hemos publicado ninguna así; si vamos a publicar una tuya, te avisaremos antes. Desde ese momento, esa versión ya no se puede retirar, aunque borres el dilema o tu cuenta.',
        'Si borras un dilema público, lo retiramos del juego y conservamos su texto, sin ningún vínculo contigo. Si borras tus datos o tu cuenta mientras sigue publicado, se queda en el juego, también sin ese vínculo.',
      ],
    },
    {
      heading: 'Disponibilidad y responsabilidad',
      paragraphs: [
        'TheLever es gratuito y se ofrece tal cual. Intentamos que funcione bien, pero puede tener fallos o interrupciones, y podemos cambiar, pausar o cerrar el servicio, avisándote con antelación razonable si es un cierre.',
        'No respondemos de los daños que no se deban a nuestro dolo o culpa grave, en la medida en que la ley lo permita. Nada de esto limita los derechos que te reconoce la ley de consumidores. Eres responsable de los apodos que uses y de los dilemas que escribas.',
      ],
    },
    {
      heading: 'Dejar de jugar',
      paragraphs: [
        'Puedes dejar de usar TheLever cuando quieras y borrar tus datos en Ajustes → Privacidad y datos → Borrar mis datos; si tienes cuenta, se borra también la cuenta. Si incumples estas condiciones de forma grave o repetida, podemos impedirte el acceso, con la motivación del apartado de moderación.',
      ],
    },
    {
      heading: 'Cambios en estas condiciones',
      paragraphs: [
        'Si las cambiamos de forma importante, te lo diremos en la app y tendrás que aceptarlas de nuevo antes de seguir jugando. Si no las aceptas, puedes pedirnos que borremos tus datos.',
      ],
    },
    {
      heading: 'Ley aplicable',
      paragraphs: [
        'Estas condiciones se rigen por la ley española. Si eres consumidor, puedes reclamar ante los tribunales de tu domicilio y conservas la protección de las normas de consumo de tu país. Versión 5.',
      ],
    },
  ],
};

/** The privacy policy of the app, which the game consent links to. */
export const appPrivacy: OwnPage = {
  title: 'Privacidad de la app',
  description:
    'Qué datos trata la app de TheLever para jugar, con qué base, cuánto tiempo y cuáles son tus derechos.',
  updated: PRIVACY_UPDATED,
  sections: [
    {
      heading: 'Quién es el responsable',
      paragraphs: [
        'TheLever es un proyecto de {owner}. Para cualquier cosa sobre tus datos, escribe a privacidad@thelever.app. Respondemos en español y en inglés.',
      ],
    },
    {
      heading: 'Lo esencial',
      paragraphs: [
        'Jugar exige tu consentimiento explícito, porque lo que votas en dilemas morales puede revelar tus convicciones y, en algunos dilemas, algo de tu vida privada. Lo que respondes en una partida se borra antes de 24 horas desde que se cierra la sala, salvo lo que guarda tu historial, y, en una partida enviada al grupo, entre 24 y 25 horas después de que se cierre. Tus partidas y tus votos a solas solo se usan en investigación, y tus datos solo se licencian, si das para cada cosa un consentimiento explícito aparte, que es opcional y se pide a partir de los 18 años. Si no lo das, lo que votas solo se usa para jugar. Los anuncios no reciben lo que votas. El voto del dilema del día se borra 24 horas después de que ese día termine en todo el mundo, y lo que respondéis en una liga, entre 24 y 25 horas después de que se cierre cada día. Puedes jugar sin cuenta o crear una con tu email: con cuenta, tu historial de partidas se guarda también en ella hasta que borres tus datos o retires el consentimiento del juego. Tus puntos de la clasificación mundial del dilema del día se guardan hasta 8 semanas después de que acabe cada semana.',
      ],
    },
    {
      heading: 'Qué datos tratamos, para qué y con qué base',
      paragraphs: [
        '- Para jugar, con tu consentimiento explícito (art. 6.1.a y 9.2.a RGPD): tu apodo y tu avatar; tus votos, tus predicciones del voto de los demás o del reparto del grupo, tus reacciones y tus puntos; si un dilema trataba sobre ti; y el orden en que viste las opciones. En una partida enviada al grupo, además, su nombre si quien la envía le pone uno, los apodos de sus miembros, que escribe quien la envía o, si sale de una sala, son los que tenían en ella, cuál de ellos elegiste en tu dispositivo, su plazo, si terminaste de responderla y si dijiste que no la juegas o quien la envía dejó de esperarte.',
        '- Para jugar el dilema del día, con el mismo consentimiento: tu voto, el día y su ambiente y, si lo votas a solas, tu predicción del porcentaje del mundo que votará cada opción. Un mismo voto vale para el resultado mundial y para todas tus ligas. En una liga, además, su nombre, qué dilemas del día juega (el Clásico, el Picante o los dos) y la zona horaria del dispositivo de quien la creó, que marca su medianoche; los apodos y avatares de sus miembros, cuándo entró cada uno, el último día que respondió y si descansa; quién la gestiona y a quién sacó; lo que responde cada miembro en cada dilema del día, también lo que predice después de quien entra más tarde; quién no respondió cada día; y los puntos de cada día, con lo que cuentan los títulos de la semana: si cada miembro votó con la minoría o con la mayoría y si acertó o no cada predicción, sin el voto.',
        '- Para la clasificación mundial del dilema del día, con el mismo consentimiento: tu predicción del reparto del mundo también cuando la haces después de responder en una liga, y si ya viste el resultado mundial de ese día, porque después ya no puedes hacerla desde una liga; los puntos de tu predicción de cada día, que se fijan cuando ese día termina en todo el mundo, y su suma de cada semana; y, si los eliges, el apodo y el avatar con que sales en ella.',
        '- Para votar a solas un dilema de la web, con el mismo consentimiento: tu voto suma al resultado mundial sin que guardemos qué votaste, salvo en los datos de investigación si das el consentimiento de investigación.',
        '- Para no repetirte dilemas, con el mismo consentimiento: tu dispositivo guarda la lista de dilemas que has jugado, sin tus votos, y la envía al entrar en una sala, que solo la usa para preparar las partidas y la borra con la sala, o al enviar una partida al grupo, que solo la usa para elegir sus dilemas y no la guarda. También la envía cuando buscas en el catálogo con el filtro «Solo los que no has jugado»: la usamos solo para dejar esos dilemas fuera de los resultados y no la guardamos.',
        '- Para valorar qué dilemas gustan y para que nadie cuente dos veces en el resultado mundial, por interés legítimo (art. 6.1.f): tus «Buen dilema», con la versión del dilema que te gustó, que se guardan aparte de la sala, y la marca de que ya votaste a solas un dilema, sin tu voto. No dicen qué elegiste ni revelan tus convicciones, así que no dependen del consentimiento del juego y se quedan si lo retiras. Puedes oponerte escribiéndonos con tu código para peticiones, y los borramos. Esa marca también se guarda al votar el dilema del día, a solas o en una liga, con estas mismas reglas.',
        '- Para guardar tu historial de partidas, con el mismo consentimiento: al terminar cada partida en una sala, la fecha, la variante, la clasificación con el apodo, el avatar y el puesto de cada jugador, tus votos y, en una sala nominal, cuántos eligieron cada opción, sin lo que votó cada uno de los demás. Se guarda en tu dispositivo y, si tienes cuenta, también en tu cuenta, que lo conserva aunque se borre la sala. En una sala nominal, ese reparto queda también en el historial de los demás jugadores y, en un grupo pequeño o si todos votasteis lo mismo, deja ver lo que votó cada uno, como lo visteis todos en la partida.',
        '- Para la investigación sobre cómo se decide en grupo ante dilemas morales, solo si tienes 18 años o más y das un consentimiento explícito aparte, que es opcional (art. 6.1.a y 9.2.a RGPD): de tus partidas en salas, también en las anónimas, en partidas enviadas al grupo y en ligas, tus votos o por qué no votaste, tus predicciones, tus reacciones, lo que tardas en responder y tus «Buen dilema» de la revelación, con los datos de la partida, como cuántos jugabais, y de cada dilema. También entran el orden en que viste las opciones, el idioma, lo que predicen de ti y cómo reaccionan a tu voto quienes han dado este consentimiento, y si un dilema llevaba tu nombre. De las partidas enviadas y de las ligas no entran reacciones, tiempos de respuesta ni «Buen dilema». De lo que votas a solas, en el dilema del día, en el catálogo, en la web o desde un enlace, entran el dilema, tu voto, el idioma y desde dónde votaste y, en el dilema del día, tu predicción del reparto del mundo. Cada partida entra cuando sus datos se borran del juego, unas 24 horas después de cerrarse, y solo si en ese momento tienes dado este consentimiento y tenías 18 años o más al jugarla; por eso entra también una partida que se cerró en las 23 horas anteriores a darlo. Un voto a solas entra en el momento de votar, y solo si ya tienes dado este consentimiento y tienes 18 años o más. Estos datos de investigación se guardan aparte de los del juego, con un identificador al azar que solo nosotros podemos relacionar contigo. No llevan tu apodo, tu avatar, tu email, el identificador de tu dispositivo ni el de tu cuenta, tu IP ni tu región, y de cuándo jugaste o votaste solo quedan la fecha y la franja del día. Son datos con seudónimo, no anónimos. De un dilema privado solo entra su identificador, sin el texto. De quien no ha dado este consentimiento no entra nada, tampoco lo que los demás predijeron de esa persona o reaccionaron a ella. También contamos cuántas veces se da, no se da o se retira cada consentimiento, con el momento y el idioma y sin nada que te identifique; si te opones a la analítica, no te contamos.',
        '- Para licenciar tus datos de investigación a empresas que pagan por usarlos para entrenar y evaluar modelos de inteligencia artificial, solo si además das otro consentimiento explícito, también opcional (art. 6.1.a y 9.2.a RGPD): esos mismos datos, con un seudónimo distinto para cada empresa. Este consentimiento solo existe mientras das el de investigación, y no se ofrece si tu navegador envía la señal Global Privacy Control.',
        '- Para reconocerte, por las condiciones de uso (art. 6.1.b): un identificador anónimo de tu dispositivo y cuándo abriste la app por última vez.',
        '- Si creas una cuenta, para darte la cuenta, por las condiciones de uso (art. 6.1.b): tu email, que guarda Firebase Authentication (Google), y qué identificadores anónimos de tus dispositivos se han juntado en ella. Usamos tu email para mandarte el enlace para entrar, desde noreply@thelever.app por medio de Hostinger; para avisarte sobre tus datos; para comprobar que eres tú si nos pides algo sobre ellos; y para contarte qué decidimos sobre tus reportes o tu contenido. Cuando entras en tu cuenta desde un dispositivo, lo que ese dispositivo tenía pasa a la cuenta, borramos su identificador anónimo de Firebase Authentication y la cuenta guarda que era tuyo.',
        '- Para el recordatorio diario: cada vez que votas el dilema del día, la zona horaria y el idioma de tu dispositivo y que ya te ofrecimos el recordatorio, para ofrecértelo una sola vez y avisarte a tu hora y en tu idioma, por interés legítimo (art. 6.1.f), al que puedes oponerte escribiéndonos con tu código para peticiones; y, si lo activas, porque nos lo pides (art. 6.1.b), la dirección de avisos que te da tu navegador con sus claves, el último día que te avisamos y cuántos avisos seguidos no has abierto. Cada aviso pasa cifrado por el servicio de avisos de tu navegador (de Google, Apple o Mozilla, según cuál uses), que no puede leer lo que dice. Lo desactivas cuando quieras en Ajustes, y se desactiva solo tras 7 avisos seguidos sin abrir o si tu navegador deja de aceptarlos.',
        '- Si escribes dilemas, para guardarlos y dejarte jugarlos, por las condiciones de uso (art. 6.1.b): el texto y las opciones de cada dilema y de cada versión que guardas, su clasificación, sus traducciones, que tú lo escribiste y cuándo, lo que dijo el filtro automático y, si tuvo dudas, la decisión de nuestro equipo con sus motivos. De las partidas en que se juega cada dilema guardamos cuántos eligieron cada opción y qué reacciones tuvo, sin quién votó ni quién reaccionó, para enseñarte sus estadísticas. Un dilema puede hablar de otras personas: las normas piden que no las identifique, y el filtro lo comprueba.',
        '- Si publicas un dilema en el catálogo, para ofrecerlo a los jugadores, por las condiciones de uso (art. 6.1.b): en qué punto está (en revisión, en exploración, en el catálogo o retirado) y lo que decidieron el filtro y nuestro equipo. Para saber si gusta, contamos cuántas personas lo han jugado y cuántas le dieron «Buen dilema». Si te impedimos crear dilemas, guardamos también esa decisión con sus motivos.',
        '- Para mandarte novedades o publicidad por email, solo con tu consentimiento (art. 6.1.a RGPD y art. 21 LSSI), que te pediríamos aparte y podrías retirar cuando quisieras. Hoy no mandamos ninguna.',
        '- Para proteger el servicio de abusos y de programas automáticos, por interés legítimo (art. 6.1.f): cada vez que entras, Firebase App Check comprueba con reCAPTCHA Enterprise de Google que la petición viene de la app de verdad; para ello Google analiza datos técnicos de tu navegador y de cómo usas la página, y guarda en él un token y una cookie, como explica la política de cookies de la app.',
        '- Para cumplir la ley sobre la edad (art. 6.1.c): tu año de nacimiento y, si cumples 18 este año o después, el mes; y tu región (Espacio Económico Europeo, resto del mundo o país donde TheLever no está disponible), que deducimos de tu dirección IP con una base de datos en nuestro propio servidor, IP Geolocation by DB-IP (db-ip.com, licencia CC BY 4.0). TheLever no guarda tu IP; nuestro proveedor de acceso, Firebase Authentication (Google), la registra unas semanas por seguridad.',
        '- Para poder demostrar lo que aceptaste (art. 6.1.c y 7.1): qué versión de las condiciones y del consentimiento aceptaste y cuándo, y cuándo lo retiraste.',
        '- Para medir el uso y mejorar el juego, por interés legítimo (art. 6.1.f): cuándo abriste la app por primera vez y desde qué enlace llegaste (por ejemplo, el de un cartel o la invitación a una sala); cuándo creas una sala o entras en la de otro; cuándo empieza y termina una partida y con cuántos jugadores; cuándo te ofrecemos instalar la app al terminar una partida en una sala y si la instalas desde esa oferta; cuándo eliges compartir TheLever con otro grupo al terminar una partida en una sala y si el mensaje salió por el menú de compartir del dispositivo, se copió o no llegó a salir, pero no a quién se lo envías; cuándo votas a solas el dilema del día y en qué ambiente; cuándo abres el catálogo y cuándo votas a solas un dilema del catálogo, de la web o de un enlace que te comparten; cuándo envías una partida al grupo, con su plazo, si es otra al mismo grupo y si sale de una sala, eliges tu apodo en una, terminas de responderla, compartes el enlace de una que sale de una sala o recuerdas al grupo que falta votar o que ya está el resultado, y cuándo se cierra, por qué, cuánto tardó y con cuántos miembros, sin el enlace de la partida; y cuánto tardáis tú y el grupo en responder cada dilema, que se borra con la partida. Sin tus votos, tus predicciones ni tus reacciones, y sin cookies: lo registra nuestro servidor. La primera visita se registra antes de que hayas podido oponerte. Puedes oponerte en Ajustes → Privacidad y datos → Tus permisos: dejamos de registrarlo y borramos los eventos que teníamos; los tiempos de las partidas que aún se conservan se borran con ellas. Además, cuando abres la app por primera vez sumamos uno al recuento de primeras entradas de tu país, el que deducimos de tu dirección IP para la edad. Ese recuento no lleva tu identificador ni tu IP y no lo unimos a ti, así que oponerte o borrar tus datos no lo cambia.',
        '- Con la misma base y la misma forma de oponerte, en las ligas: cuándo creas una, con los dilemas del día que juega; cuándo entras en una o vuelves a ella, y cuándo sales o te sacan; cuándo respondes uno de sus dilemas del día, con cuántos miembros lo juegan; y cuándo avisas a la liga de quién falta. Sin el enlace de la liga, tus votos ni tus predicciones.',
        '- Para los anuncios, con tu consentimiento (art. 6.1.a RGPD y art. 22.2 LSSI): las cookies e identificadores de la red publicitaria, según lo que elijas en el gestor de cookies de Google. Qué guarda la app en tu dispositivo, y cómo cambiarlo, está en la política de cookies de la app (thelever.app/es/cookies-de-la-app).',
        '- Para moderar (obligación legal del Reglamento de Servicios Digitales e interés legítimo en un servicio seguro, art. 6.1.c y 6.1.f): el dilema o el apodo que reportas, el motivo y tu comentario, sin decir a nadie del grupo que lo reportaste; si reportan tu apodo, el apodo y nuestra decisión; si denuncias contenido ilegal desde la web, lo que nos cuentas y, si nos los das, tu nombre y tu email para responderte; y los avisos de cada decisión.',
        '- Para atender tus peticiones (art. 6.1.c): tu email, lo que nos pidas y el código para peticiones que te damos al entrar por primera vez, que ves en Ajustes → Privacidad y datos → Tus datos.',
        '- Para que un borrado no se deshaga si restauramos una copia de seguridad (art. 6.1.c y 17): tu identificador anónimo, el motivo del borrado y cuándo lo pediste y cuándo terminó.',
        '- Para conocer tu opinión sobre TheLever y mejorarlo, por interés legítimo (art. 6.1.f): la puntuación, lo que mejorarías y el comentario que nos das en «Danos tu opinión», desde dónde nos la diste (al terminar una partida, en el resultado del dilema del día o en Ajustes), el idioma, el ambiente de la partida o del dilema del día y la versión de la app, ligados a tu identificador. Darla es voluntario, y en el comentario no hace falta que escribas datos tuyos ni de otras personas. Cuándo te la pedimos se registra con los datos de uso, con su misma base y su misma forma de oponerte. Puedes oponerte a que guardemos tu opinión escribiéndonos con tu código para peticiones, y la borramos.',
        '- Si nos apoyas con una donación en Ko-fi (Ko-fi Labs Limited, Reino Unido): Ko-fi nos da tu nombre o tu usuario, tu email, el importe y el mensaje que escribas. Los usamos para gestionar y agradecer tu donación, por interés legítimo (art. 6.1.f), y para cumplir nuestras obligaciones fiscales (art. 6.1.c). No los unimos a tu identificador ni a nada de lo que haces en la app. Ko-fi y quien procesa el pago (PayPal o Stripe) tratan tus datos por su cuenta, según sus propias políticas.',
      ],
    },
    {
      heading: 'Qué ve tu grupo',
      paragraphs: [
        'En una sala nominal, tu grupo ve en la revelación lo que votaste, cuántos acertaron tu voto y tus reacciones, y al final tu puesto y los títulos de la partida, que salen de los votos, las predicciones y las reacciones. En una sala anónima, nadie ve tu voto ni tu predicción: solo cuántos eligieron cada opción y, si votaron menos de 3 personas, ni eso. Al votar a solas, nadie ve tu voto: solo el recuento mundial, sin nombres, desde 20 respuestas. En el dilema del día, el recuento se muestra desde 5 respuestas y se publica cada hora, solo cuando hay al menos 5 respuestas nuevas, para que nadie pueda deducir un voto comparando dos publicaciones.',
        'Una partida enviada al grupo se abre solo con su enlace, que lleva un código largo imposible de adivinar, y sin cuenta: cualquiera que tenga el enlace puede abrirla, ver los apodos y los avatares de sus miembros, quién ha terminado y quién no juega, y elegir un apodo que nadie haya elegido aún, también después de que se cierre. Al cerrarse, quien haya elegido un apodo ve el resultado: en una partida nominal, qué votó cada uno; en una anónima, solo cuántos eligieron cada opción. Por eso, compártelo solo con tu grupo. La vista previa del enlace en un chat solo muestra su nombre si lo tiene, el apodo de quien la envía, el ambiente, cuántos dilemas tiene, si es solo para mayores de 18 y, mientras está abierta, cuándo se cierra. Quien la envía escribe los apodos de los demás: si apareces en una partida enviada que no has abierto, solo tenemos ese apodo y el avatar que le tocó, y se borran con ella. En cambio, al acabar una partida en una sala, cualquier jugador puede enviar otra al grupo con «Seguir mañana». Sus miembros son quienes están en esa sala y quienes han jugado en ella y ya se han ido, con el apodo y el avatar que tenían. Hasta que alguien elige cada apodo, guardamos además de qué jugador es, para que encuentre la partida en su inicio y entre sin elegirlo.',
        'Una liga también se abre solo con su enlace, imposible de adivinar. Antes de entrar, quien lo tenga ve su nombre, qué dilemas del día juega, el apodo de quien la gestiona y los apodos y avatares de sus miembros, salvo que la liga juegue el Picante y haya declarado menos de 18 años. Dentro, los miembros ven cada día quién ha respondido, pero no qué, y quién descansa. Al responder un dilema del día, cada miembro ve su revelación tal como va: qué votaron los miembros que ha predicho y ya han respondido, qué predijeron unos de otros, quién acertó a quién y los puntos provisionales; el voto de quien entra más tarde solo lo ve después de predecirlo. A la medianoche de la liga, todos los miembros ven la revelación completa con los puntos definitivos. La clasificación de la semana se ve en todo momento. Al cerrarse la semana, todos los miembros ven además los títulos de la semana: qué pareja se adivinó mejor el voto, quién votó más veces con la minoría o con la mayoría y a quién le acertaron más o menos el voto, con cuántas veces de cuántas y sin ningún voto. El resultado mundial no está en la liga: se ve aparte, en el dilema del día. Tu voto del dilema del día es el mismo en todas tus ligas, aunque lo dieras a solas. Quien gestiona la liga ve además a quién sacó; a quien sacan deja de jugar y no puede volver por el enlace, pero su apodo se guarda por si le vuelven a meter.',
        'En la clasificación mundial del dilema del día, cualquier jugador ve, de cada semana, cuántos jugadores tienen puntos y los 20 primeros, con sus puntos y el apodo y el avatar que eligieron, o «Anónimo» si no eligieron ninguno. Tú ves además tu puesto y tus puntos. Los puntos solo dicen cuánto se acercó cada predicción al reparto del mundo, no qué votó nadie.',
        'Si pones un dilema tuyo en una ronda, nadie de la sala sabe quién lo puso hasta la revelación. En una sala nominal, la revelación dice que es tuyo; en una anónima, no lo dice. Solo tú puedes compartir la tarjeta de un dilema tuyo. De cada dilema tuyo ves cuántas partidas y respuestas lleva y sus reacciones más usadas, y el reparto de votos solo desde 20 respuestas y no cuando casi todos eligieron lo mismo, para que nadie pueda deducir lo que votó cada uno. Ese reparto solo cambia cada 20 respuestas nuevas. Si publicas un dilema, cualquier jugador puede leerlo y jugarlo, y el catálogo no dice quién lo escribió.',
        'Cualquier jugador puede compartir fuera de la sala una tarjeta con el resultado: la personal no muestra los apodos de los demás salvo que quien la comparte lo elija, y la del grupo solo muestra el reparto, sin nombres. La tarjeta del dilema del día muestra el reparto mundial y solo dice qué votaste si lo eliges, y la del Mentalista de la semana muestra el nombre de la liga y los apodos y puntos de su clasificación, sin votos.',
        'Tu historial solo lo ves tú. Guarda los apodos y los puestos de los demás jugadores de cada partida, tal como los visteis todos al terminarla.',
        'Nadie de tu grupo ve si has dado el consentimiento de investigación o el de la licencia de tus datos.',
      ],
    },
    {
      heading: 'Menores',
      paragraphs: [
        'Para jugar hay que tener al menos 16 años en el Espacio Económico Europeo y 18 en el resto del mundo. Los jugadores de 16 y 17 años solo juegan dilemas aptos para su edad, no entran en salas con dilemas +18 y sus anuncios nunca se personalizan. Si la edad que declaras no llega a la mínima, solo guardamos tu año de nacimiento, el mes si lo diste, tu región, cuándo abriste la app por última vez, tu código para peticiones y el registro de tu primera visita, para que no puedas jugar en ese dispositivo, y, si creaste una cuenta, su email, y lo borramos tras 24 meses sin abrir la app. Si sabemos por otra vía que alguien no tiene la edad mínima, borramos sus datos. Tampoco ven el dilema del día Picante ni pueden crear ligas Picante ni entrar en ellas, ni guardar dilemas +18 ni publicar dilemas en el catálogo. Los de 16 y 17 años salen en la clasificación mundial del Clásico, con el apodo y el avatar que elijan o como «Anónimo», y no ven la del Picante. El consentimiento de investigación y el de la licencia de tus datos solo se piden a partir de los 18 años, y de una partida que jugaste con menos de 18 no entra nada en la investigación.',
      ],
    },
    {
      heading: 'Decisiones automáticas',
      paragraphs: [
        'La app no te deja jugar si la edad que declaras no llega a la mínima de tu región o si estás en un país donde no está disponible. Si crees que es un error, escríbenos y lo revisará una persona.',
        'El filtro automático revisa cada dilema que escribes antes de guardarlo, y otra vez si lo publicas, y puede rechazarlo si incumple las normas de las condiciones de uso. Te dice en ese momento la norma y los hechos, y si tiene dudas decide una persona de nuestro equipo. La decisión solo afecta a ese dilema. Si no estás de acuerdo, escríbenos y la revisará una persona. Que un dilema publicado entre en el catálogo lo decide un cálculo automático, con cuántas personas lo han jugado y cuántas le dieron «Buen dilema».',
        'No tomamos ninguna otra decisión automática sobre ti.',
      ],
    },
    {
      heading: 'Con quién compartimos tus datos',
      paragraphs: [
        'Tus datos los tratan por nuestra cuenta, con contrato y solo para prestar el servicio: Google Cloud y Firebase (Google), que alojan la app, su base de datos y el acceso; Hostinger, que aloja nuestro correo y envía nuestros emails, también el enlace para entrar en tu cuenta; y Anthropic, que revisa, clasifica y traduce los dilemas que escribes y traduce a tu idioma la explicación de una decisión de moderación. Anthropic solo recibe el texto y las opciones del dilema, sin quién lo escribió, y no lo usa para entrenar sus modelos. El gestor de cookies es de Google, y la red publicitaria y sus socios tratan sus cookies como responsables por su cuenta, solo si lo aceptas. También podemos tener que dar datos a las autoridades cuando la ley nos obligue.',
        'Solo si has dado el consentimiento de investigación, entregamos tus datos de investigación, con seudónimo, a investigadores, con un acuerdo que les prohíbe intentar identificar a nadie. En abierto solo se publican totales en los que nadie es reconocible. Solo si además has dado el de la licencia de tus datos, los licenciamos a empresas que pagan por usarlos para entrenar y evaluar modelos de inteligencia artificial. Antes de que una empresa los reciba te decimos cuál es y para qué los quiere, y no los recibe sin que lo confirmes. Por contrato no pueden intentar identificarte, cruzar tus datos con otros, usarlos para publicidad, vigilancia o persuasión política, ni revenderlos. Sin esos consentimientos no vendemos tus datos ni se los entregamos a nadie para investigar.',
        'Si TheLever cambia de titular, por ejemplo al pasar a una sociedad, tus datos pasarán al nuevo titular para seguir prestándote el mismo servicio, con las mismas finalidades y garantías (art. 21 de la LOPDGDD). Te avisaremos en la app antes del cambio y podrás pedir que los borremos antes.',
      ],
    },
    {
      heading: 'Transferencias fuera del Espacio Económico Europeo',
      paragraphs: [
        'Google y Anthropic pueden tratar datos en Estados Unidos: Google, amparado en el Marco de Privacidad de Datos UE-EE. UU. y en las cláusulas contractuales tipo de la Comisión Europea; Anthropic, en esas mismas cláusulas, que forman parte de su contrato. Hostinger guarda nuestro correo en la Unión Europea. Los servicios de avisos de los navegadores pueden estar fuera de la Unión Europea, y solo reciben la dirección de avisos de tu navegador y el aviso cifrado. Los investigadores y las empresas que reciben datos de investigación fuera del Espacio Económico Europeo los reciben en un país con decisión de adecuación de la Comisión Europea o con sus cláusulas contractuales tipo.',
      ],
    },
    {
      heading: 'Cuánto tiempo guardamos tus datos',
      paragraphs: [
        '- Lo que respondes en una partida: menos de 24 horas desde que se cierra la sala, salvo lo que guarda tu historial. De un dilema escrito por un jugador queda solo cuántos eligieron cada opción y sus reacciones, sin nombres, para sus estadísticas.',
        '- Una partida enviada al grupo, con los apodos de sus miembros y lo que respondéis: entre 24 y 25 horas después de que se cierre, cuando terminan todos, cuando acaba su plazo, que es como mucho de una semana, o cuando quien la envía la cierra antes. Mientras nadie más haya respondido, quien la envía puede eliminarla, y se borra al momento.',
        '- Tu voto del dilema del día: hasta 24 horas después de que ese día termine en todo el mundo; después solo queda en el recuento mundial, sin nombres, y la marca de que ya lo votaste.',
        '- Lo que respondéis en una liga y quién no respondió: entre 24 y 25 horas después de que se cierre cada día, a su medianoche. Los puntos de cada día y lo que cuentan los títulos de la semana, hasta que se cierra la semana siguiente. La liga, con su nombre y los apodos y avatares de sus miembros, hasta que pasan 30 días sin que nadie responda. Si sales de una liga, tu apodo y tu respuesta de ese día se borran al momento, y si eras la única persona que quedaba en ella, se borra la liga entera.',
        '- Tus puntos de la clasificación mundial: hasta 8 semanas después de que su semana termine en todo el mundo. El apodo y el avatar con que sales en ella: hasta que los cambies, los retiremos por moderación, borres tus datos, retires el consentimiento del juego o pases 24 meses sin abrir la app.',
        '- El recordatorio diario: hasta que borres tus datos o pases 24 meses sin abrir la app. La dirección de avisos de tu navegador, hasta que lo desactives o se desactive solo.',
        '- Tus «Buen dilema» y la marca de que votaste a solas: hasta que pidas borrar tus datos, te opongas o pases 24 meses sin abrir la app.',
        '- Tu edad, tu región, tu código para peticiones y lo que aceptaste: mientras uses la app y, si borras tus datos, un registro mínimo de lo que aceptaste durante 3 años.',
        '- Tu cuenta, con su email y los identificadores que se juntaron en ella: hasta que borres tus datos o pases 24 meses sin abrir la app.',
        '- Tu historial: en tu dispositivo, hasta que borres tus datos o los del navegador, o cierres la sesión de tu cuenta; en tu cuenta, hasta que borres tus datos, retires el consentimiento del juego o pases 24 meses sin abrir la app.',
        '- Tu apodo y tu puesto en el historial de los demás: hasta que borres tus datos o retires el consentimiento del juego; después apareces como «Jugador».',
        '- Tus dilemas, con sus versiones, sus traducciones y sus estadísticas: hasta que los borres, borres tus datos o pases 24 meses sin abrir la app. Si alguien había reportado uno, al borrarlo lo retiramos y conservamos su texto, sin ningún vínculo contigo, con el reporte. Si borras uno público, lo retiramos del juego y conservamos su texto; si sigue publicado cuando borras tus datos o pasan esos 24 meses, se queda en el juego. En los dos casos, sin ningún vínculo contigo. Si te impedimos crear dilemas, guardamos la decisión hasta que la levantemos, borres tus datos o pasen esos 24 meses.',
        '- Tus datos de investigación: hasta que retires el consentimiento de investigación o borres tus datos, y como máximo 5 años desde que entra cada partida o cada voto a solas. Al retirarlo o borrarlos, se borran en un mes como máximo. Si pasas 24 meses sin abrir la app, borramos lo que une contigo el identificador al azar de esos datos, que quedan sin ningún vínculo contigo. Los totales ya publicados se quedan. Qué respondiste a los dos consentimientos y cuándo se guarda como el resto de lo que aceptaste.',
        '- Los datos de uso con tu identificador: 13 meses; después, solo totales que no te identifican.',
        '- Tu opinión: 13 meses desde que nos la das, salvo que antes borres tus datos o te opongas.',
        '- El recuento de primeras entradas por país: 24 meses.',
        '- Los reportes, las denuncias, las decisiones de moderación y sus avisos, tus peticiones con nuestras respuestas y el registro de tus borrados: 3 años. Si borras tus datos, los reportes y las denuncias que hiciste se quedan sin ningún vínculo contigo.',
        '- Tus elecciones de cookies: lo que fije el gestor de cookies de Google, como mucho 13 meses.',
        '- Los datos de una donación: el tiempo que exige la ley fiscal, en general 4 años.',
        '- Lo que borramos sigue unos días en las copias de seguridad: 7 días en las nuestras y hasta 180 en las de Firebase. Mientras tanto no se usa para nada.',
      ],
    },
    {
      heading: 'Tus derechos',
      paragraphs: [
        'Puedes pedir acceso a tus datos, rectificarlos, borrarlos, limitar su uso, llevártelos y oponerte a su tratamiento. En Ajustes → Privacidad y datos puedes, tú mismo:',
        '- En «Tus permisos», retirar el consentimiento del juego cuando quieras, sin que afecte a lo que ya se trató: no podrás crear ni entrar en salas hasta darlo de nuevo, y borramos lo que respondiste en las partidas que aún no se han borrado y el historial de tu cuenta; tus «Buen dilema» y las marcas del voto a solas se quedan. También oponerte a la analítica.',
        '- En «Borrar mis datos», borrarlos: tu dispositivo queda como nuevo al momento y borramos todo lo ligado a tu identificador y, si tienes cuenta, la cuenta con su email y lo ligado a ella, en unas horas, y como mucho en un mes, salvo el registro mínimo de lo que aceptaste y el de tu borrado.',
        'En Ajustes → Acerca de → Investigación puedes retirar cuando quieras el consentimiento de investigación o solo el de la licencia de tus datos, sin que afecte a lo que ya se trató, y sigues jugando igual. Si retiras el de investigación, se retira también la licencia, tus datos de investigación se borran en un mes como máximo y avisamos a quienes ya los recibieron para que los borren; los totales ya publicados no se pueden retirar. Si retiras solo la licencia, tus datos salen de las licencias futuras y avisamos a quienes ya los recibieron para que los borren; un modelo ya entrenado con ellos no se puede «desentrenar». Si vuelves a dar el consentimiento de investigación, tus partidas y tus votos a solas entran con otro identificador.',
        'Si retiras el consentimiento del juego o borras tus datos, en las salas que aún se conservan tu apodo pasa a «Jugador», y en las partidas enviadas al grupo borramos lo que respondiste y tu apodo pasa a «Jugador» y queda libre. En tus ligas borramos tu apodo, lo que respondiste, lo que los demás predijeron de ti, tus puntos y lo que cuentan de ti los títulos de la semana, y si gestionabas una, pasa a quien lleva más tiempo en ella. Tu voto del dilema del día también se borra, y sigue contando en el recuento mundial sin nombre. En el historial de los demás, tu apodo pasa a «Jugador». También sales de la clasificación mundial: borramos tus puntos, tu apodo y tu avatar. Al borrar tus datos se retiran además el consentimiento de investigación y el de la licencia, con los mismos efectos que al retirarlos tú.',
        'Para todo lo demás, como pedir una copia de tus datos o corregir tu edad, escribe a privacidad@thelever.app con el código que ves en Ajustes → Privacidad y datos → Tus datos: es lo que nos permite saber que la petición es tuya. Si solo nos denunciaste algo desde la web, escríbenos desde el email que nos diste. Respondemos en un mes como máximo. La copia incluye tus puntos de cada día y de cada semana en la clasificación mundial y el apodo y el avatar con que sales en ella. También incluye las opiniones que nos diste. E incluye qué respondiste al consentimiento de investigación y al de la licencia de tus datos, y tus datos de investigación.',
        'Si crees que no hemos tratado bien tus datos, puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es) o ante la autoridad de tu país.',
      ],
    },
    {
      heading: 'Si estás fuera de la Unión Europea',
      paragraphs: [
        'Por ahora TheLever no está disponible en el Reino Unido. En Estados Unidos, no compartimos tus datos personales para publicidad ni los licenciamos sin tu consentimiento, y si tu navegador envía la señal Global Privacy Control, no personalizamos tus anuncios ni te ofrecemos la licencia de tus datos.',
      ],
    },
    {
      heading: 'Seguridad y cambios',
      paragraphs: [
        'Ciframos los datos en tránsito y en reposo, damos el acceso mínimo a ellos, no guardamos tu IP en nuestras bases de datos y borramos las partidas solas. Si hubiera una brecha que te afecte, te avisaremos y avisaremos a la AEPD cuando la ley lo pida.',
        'Si cambiamos esta política de forma importante, te lo diremos en la app antes de que te afecte, y si el cambio requiere tu consentimiento, te lo pediremos de nuevo.',
      ],
    },
  ],
};

/** The cookies policy of the app: what it keeps on the device, which its privacy policy links to. */
export const appCookies: OwnPage = {
  title: 'Cookies de la app',
  description:
    'Qué guarda la app de TheLever en tu dispositivo, para qué y cómo cambiar lo que aceptas.',
  updated: COOKIES_UPDATED,
  sections: [
    {
      heading: 'Qué son',
      paragraphs: [
        'Las cookies son pequeños archivos que una web o una app guarda en tu navegador y vuelve a leer después. Esta política llama también «cookies» a las tecnologías parecidas, como el almacenamiento local del navegador, que es lo que usa casi siempre la app.',
      ],
    },
    {
      heading: 'Lo que guarda sin pedirte permiso',
      paragraphs: [
        'Solo lo imprescindible para que el juego funcione o para recordar lo que tú eliges, que la ley no somete a consentimiento (art. 22.2 LSSI). Casi todo es propio de TheLever. Lo de Firebase y reCAPTCHA Enterprise, de Google, nos da el acceso y protege el servicio de programas automáticos, y lo que respondes en el gestor de cookies lo guarda el gestor de Google.',
      ],
      table: {
        headers: ['Nombre', 'De quién', 'Para qué', 'Duración'],
        rows: [
          [
            'firebaseLocalStorageDb',
            'Firebase Authentication (Google)',
            'Tu sesión: el identificador anónimo de tu dispositivo o, si entraste en tu cuenta, la cuenta con su email',
            'Hasta que borres tus datos o los del navegador',
          ],
          [
            'firebase-app-check-database',
            'Firebase App Check (Google)',
            'La prueba de que las peticiones vienen de la app de verdad, y no de un programa automático',
            'Unas horas; después se pide otra',
          ],
          [
            'firebase-heartbeat-database',
            'Firebase (Google)',
            'Qué días se usó el SDK de Firebase y su versión, que Google recibe para mantener su servicio',
            'Hasta que borres los datos del navegador',
          ],
          [
            '_GRECAPTCHA (en google.com)',
            'reCAPTCHA Enterprise (Google)',
            'Analizar el riesgo de que quien usa la app sea un programa automático',
            '6 meses',
          ],
          ['thelever.language', 'TheLever', 'El idioma que elegiste', 'Igual'],
          ['thelever.muted', 'TheLever', 'Si quitaste el sonido', 'Igual'],
          [
            'thelever.cookieConsentAnswered',
            'TheLever',
            'Que ya respondiste al gestor de cookies',
            'Igual',
          ],
          [
            'thelever.personalisedAds',
            'TheLever',
            'Si los anuncios pueden personalizarse, según lo que aceptaste',
            'Igual',
          ],
          [
            'thelever.lastNickname',
            'TheLever',
            'El último apodo con el que jugaste, para proponértelo',
            'Igual',
          ],
          [
            'thelever.playedDilemmas',
            'TheLever',
            'Los dilemas que has jugado, sin tus votos, para no repetírtelos y dejarlos fuera del catálogo cuando lo pides',
            'Hasta que borres tus datos o los del navegador, o cierres la sesión de tu cuenta',
          ],
          [
            'thelever.history',
            'TheLever',
            'Tu historial de partidas, para enseñártelo',
            'Hasta que borres tus datos o los del navegador, o cierres la sesión de tu cuenta',
          ],
          [
            'thelever.sentGameSeen.…',
            'TheLever',
            'Qué resultados de partidas enviadas al grupo ya viste, para no avisarte otra vez',
            'Hasta que borres tus datos o los del navegador',
          ],
          [
            'thelever.sentGameRemoved.…',
            'TheLever',
            'Las partidas enviadas al grupo que quitaste del inicio, para no enseñártelas ahí',
            'Hasta que borres tus datos o los del navegador',
          ],
          [
            'thelever.signInEmail',
            'TheLever',
            'El email al que pediste el enlace para entrar, para entrar al abrirlo',
            'Hasta que abras el enlace',
          ],
          [
            'thelever.signInReturn',
            'TheLever',
            'Dónde estabas al pedir el enlace, para volver ahí al abrirlo',
            'Hasta que borres tus datos o los del navegador',
          ],
          [
            'thelever.pendingMerge y thelever.pendingSignOut',
            'TheLever',
            'El permiso de un solo uso para pasar a tu cuenta lo que tenía tu dispositivo, o lo que aceptaste al cerrar sesión, si no se pudo en el momento',
            'Hasta que se usa, la próxima vez que abres la app',
          ],
          [
            'thelever.worldVote.…',
            'TheLever',
            'Lo que votaste y predijiste a solas, para enseñarte el resultado mundial',
            'Hasta que borres tus datos o los del navegador',
          ],
          [
            'thelever.installOfferClosedAt y thelever.lastFinishedGameAt',
            'TheLever',
            'Cuándo cerraste la oferta de instalar la app y cuándo terminaste tu última partida, para no repetírtela antes de tiempo',
            'Igual',
          ],
          [
            'sw.js y la suscripción a avisos',
            'TheLever',
            'El programa que muestra los avisos del recordatorio diario y la dirección de avisos de tu navegador, solo si lo activas',
            'Hasta que borres los datos del navegador',
          ],
          [
            'thelever.supportCardClosed',
            'TheLever',
            'Que cerraste la tarjeta para apoyar TheLever',
            'Igual',
          ],
          [
            'thelever.feedbackRequest',
            'TheLever',
            'Qué partida o dilema del día terminaste primero y si ya te pedimos tu opinión, para pedírtela a partir de la segunda y no repetírtela',
            'Igual',
          ],
          [
            'thelever.accessCode',
            'TheLever',
            'El código de acceso, mientras la app no está abierta a todos',
            'Hasta que borres los datos del navegador',
          ],
          [
            'thelever.toldAnonymous',
            'TheLever',
            'Que ya te avisamos de que la sala es anónima',
            'Hasta que cierres la pestaña',
          ],
          [
            'thelever.historyPaths',
            'TheLever',
            'Por dónde has pasado en la pestaña, para que volver atrás te lleve al sitio correcto',
            'Igual',
          ],
          [
            'thelever.playApp',
            'TheLever',
            'Que la pestaña la abrió la app de Google Play',
            'Igual',
          ],
          [
            'frimousse/data/…',
            'TheLever',
            'Los emojis del selector de reacciones, en tu idioma, para no descargarlos cada vez que lo abres',
            'Hasta que borres tus datos o los del navegador',
          ],
          [
            'frimousse/metadata/…',
            'TheLever',
            'Qué emojis sabe mostrar tu navegador',
            'Hasta que cierres la pestaña',
          ],
          [
            'FCCDCF',
            'Gestor de cookies de Google',
            'Guardar lo que respondes en el gestor',
            '13 meses',
          ],
        ],
      },
    },
    {
      heading: 'Lo que necesita tu consentimiento',
      paragraphs: [
        'Todo lo demás, y solo si lo aceptas en el gestor de cookies de Google, que te pregunta al entrar por primera vez:',
        '- Las estadísticas del propio gestor (FCNEC, de Google, 365 días).',
        '- Los anuncios. Hoy la app no muestra ninguno. Cuando los muestre, Google AdSense y sus socios usarán cookies para mostrarlos y medirlos y, si tienes 18 años o más y lo aceptas, para personalizarlos; si tu navegador envía la señal Global Privacy Control, no se personalizan. No se eligen a partir de lo que votas, y antes de que lleguen esta política añadirá sus cookies.',
        'No usamos cookies de analítica: lo que medimos del uso lo registra nuestro servidor, como explica la política de privacidad de la app. El SDK de Firebase sí guarda qué días se usó y su versión, como dice la tabla, sin nada de lo que haces en el juego.',
      ],
    },
    {
      heading: 'Cómo cambiar lo que aceptas',
      paragraphs: [
        'En Ajustes → Privacidad y datos → Cookies y anuncios vuelves a abrir el gestor de cookies de Google y cambias lo que aceptaste tan fácilmente como la primera vez.',
        'Lo demás lo borras con Ajustes → Privacidad y datos → Borrar mis datos, que deja tu dispositivo como nuevo: si juegas sin cuenta, la app te tratará como un dispositivo nuevo. Lo que guardan Firebase App Check, el SDK de Firebase, reCAPTCHA y el gestor de cookies, y el código de acceso, se queda hasta que caduque o hasta que borres los datos del navegador desde sus ajustes.',
      ],
    },
    {
      heading: 'Terceros y transferencias',
      paragraphs: [
        'Firebase y reCAPTCHA Enterprise, de Google, tratan por nuestra cuenta tu sesión y la comprobación de que usas la app de verdad. Google y los socios publicitarios que aceptes usan sus cookies como responsables por su cuenta; el gestor de cookies sigue el Marco de Transparencia y Consentimiento de IAB Europe y te muestra quiénes son y para qué usa cada uno tus datos.',
        'Google puede tratar datos fuera del Espacio Económico Europeo, amparado en el Marco de Privacidad de Datos UE-EE. UU. y en las cláusulas contractuales tipo de la Comisión Europea.',
      ],
    },
    {
      heading: 'Más información',
      paragraphs: [
        'Cómo tratamos tus datos está en la política de privacidad de la app. Para cualquier duda, escribe a privacidad@thelever.app.',
      ],
    },
  ],
};
