import type { OwnPage } from '../site-texts.ts';

const UPDATED = '24 de dezembro de 2026';
const COOKIES_UPDATED = '24 de dezembro de 2026';
const PRIVACY_UPDATED = '31 de dezembro de 2026';

/** The terms of use of the app, version 5, which the first access asks to accept. */
export const terms: OwnPage = {
  title: 'Condições de utilização',
  description:
    'As condições para jogar o TheLever: quem pode jogar, como funciona e que regras há.',
  updated: UPDATED,
  sections: [
    {
      heading: 'Quem presta o serviço',
      paragraphs: [
        'O TheLever é um serviço de {owner}. Os dados completos estão no aviso legal. Para qualquer coisa, escreve para privacidad@thelever.app: respondemos em espanhol e em inglês.',
      ],
    },
    {
      heading: 'O que é o TheLever',
      paragraphs: [
        'O TheLever é um jogo gratuito para jogar em grupo dilemas morais a partir do navegador. É pago com anúncios. Ao aceitares estas condições aceitas um acordo connosco; a forma como tratamos os teus dados é explicada na política de privacidade da app.',
      ],
    },
    {
      heading: 'Quem pode jogar',
      paragraphs: [
        'Tens de ter pelo menos 16 anos se estiveres no Espaço Económico Europeu e 18 se estiveres noutro sítio. Declarar uma idade falsa viola estas condições.',
        'O TheLever não está disponível em alguns países: os sujeitos a sanções da União Europeia que abrangem todo o país, a Rússia, a China, o Brasil e, por agora, o Reino Unido.',
        'Podes jogar sem conta, com um identificador anónimo do teu dispositivo, ou criar uma conta com o teu email, na qual entras a partir de qualquer dispositivo com um link que te enviamos. És responsável pelo que se fizer a partir do teu dispositivo e da tua conta, por isso não partilhes esse link. Quem entra numa conta joga com a idade que nela foi declarada, por isso não deixes entrar na tua ninguém que não tenha essa idade.',
      ],
    },
    {
      heading: 'Como funciona o jogo',
      paragraphs: [
        'Em cada sala, o grupo responde aos mesmos dilemas ao mesmo tempo e descobre o resultado de cada um. Numa sala nominal, todos veem o que cada um votou; numa sala anónima, só quantos escolheram cada opção. O que respondes num jogo é apagado em menos de 24 horas desde que a sala fecha, exceto o que o teu histórico guarda.',
        'Os dilemas podem tratar temas duros. Os dilemas +18 só se jogam em salas com dilemas +18, onde só podem entrar maiores de 18 anos. Os dilemas comprometedores, cuja resposta sincera te pode expor perante alguém da sala, só se jogam em salas anónimas e se quem a organiza os ativar.',
        'Com conta, podes escrever os teus próprios dilemas. Ao criá-los são privados: só tu os pões nas rondas das tuas salas, e os jogadores dessas salas leem-nos ao jogá-los. Antes de guardar cada dilema, e sempre que o alteras, um filtro automático verifica se cumpre as regras, e a app classifica-o (categoria, etiquetas, se é +18 e se é comprometedor) e tradu-lo para todas as línguas da app. Se o filtro tiver dúvidas, uma pessoa da nossa equipa decide antes de poder ser jogado. Se tiveres menos de 18 anos, não podes guardar um dilema +18.',
        'Se tiveres 18 anos ou mais, podes publicar um dilema teu no catálogo. Ao publicá-lo, o filtro volta a verificá-lo em todas as línguas, e uma pessoa da nossa equipa revê-o se o filtro tiver dúvidas ou se usar o espaço «alguém do grupo». Depois de publicado, pode ser jogado por pessoas de todo o mundo, sem que o catálogo diga quem o escreveu: primeiro sai em alguns jogos e, a partir de 50 pessoas que o tenham jogado, entra no catálogo quando tiver agradado o suficiente. Podes voltar a torná-lo privado ou apagá-lo quando quiseres. Se alterares o texto, a versão nova volta a passar pelo mesmo.',
      ],
    },
    {
      heading: 'Regras',
      paragraphs: [
        'Ao usares o TheLever comprometes-te a não usar alcunhas com conteúdo ilegal, de ódio, de assédio, que humilhem alguém ou com dados de outras pessoas; a não tentar descobrir o que cada um votou numa sala anónima; e a não usar programas automáticos, sobrecarregar o serviço, contornar as restrições de idade ou de país, nem aceder a dados ou partes do sistema que não são para ti.',
        'Nos dilemas que escreveres, comprometes-te também a não incluir conteúdo ofensivo, de ódio ou de assédio; conteúdo proibido também para adultos, como o sexual com menores, o incitamento à violência ou ao terrorismo e qualquer outro conteúdo ilegal; conteúdo sexual, humilhante ou violento dirigido a alguém do grupo, nem através do espaço «alguém do grupo»; nem nomes ou detalhes que identifiquem pessoas reais.',
      ],
    },
    {
      heading: 'Moderação e denúncias',
      paragraphs: [
        'Qualquer jogador pode denunciar um dilema ou uma alcunha a partir do jogo, e a nossa equipa revê a denúncia. Se violares estas condições, podemos substituir a tua alcunha por uma genérica, retirar um dilema teu, impedir-te de criar mais dilemas ou impedir-te o acesso, e dizemos-te o motivo, os factos, a regra aplicada e como reclamar. Se te impedirmos de criar dilemas, podes continuar a jogar e os teus dilemas públicos ficam.',
        'O filtro automático rejeita, ao guardá-lo, um dilema que viole as regras, e diz-te nesse momento a regra e os factos: o dilema não é guardado, e podes alterá-lo. Se o filtro tiver dúvidas, o dilema fica em revisão até que uma pessoa da nossa equipa decida, e enviamos-te um email com a decisão. Um dilema que o filtro ou a equipa não aprovem ao publicá-lo continua a ser privado. Se não concordares com uma decisão do filtro ou da equipa, escreve-nos para privacidad@thelever.app e uma pessoa vai revê-la.',
        'Qualquer pessoa, jogue ou não, pode denunciar conteúdo ilegal escrevendo para privacidad@thelever.app, que é também o ponto de contacto para as autoridades.',
      ],
    },
    {
      heading: 'Anúncios',
      paragraphs: [
        'O TheLever mostra anúncios, mas não enquanto votas, e os anúncios não recebem nada do que votas. Só são personalizados para maiores de 18 anos que o aceitem no gestor de cookies e cujo navegador não envie o sinal Global Privacy Control. Não respondemos pelo conteúdo dos anúncios nem pelos sites para onde levam, mas podes avisar-nos de qualquer anúncio inadequado.',
      ],
    },
    {
      heading: 'O que é nosso',
      paragraphs: [
        'O nome e a marca TheLever, o seu design e os dilemas que a nossa equipa escreve são nossos, salvo indicação de outra licença. O código da app é aberto, com licença AGPL-3.0, em github.com/thelever-app. Os avatares são gerados com o DiceBear.',
        'Os dilemas que escreves são teus. Enquanto os tivermos guardados, permites-nos, a título gratuito, guardá-los, revê-los, classificá-los, traduzi-los e mostrá-los aos jogadores das salas em que os puseres, só para te prestar o serviço. Se apagares um dilema, apagamo-lo; se alguém o tinha denunciado, retiramo-lo e conservamos o seu texto, sem qualquer ligação a ti, durante o tempo em que guardamos as denúncias.',
        'Se publicares um dilema no catálogo, continua a ser teu, mas dás-nos também, a título gratuito e para todo o mundo, duas autorizações não exclusivas sobre cada versão que publicares e as suas traduções. A primeira é usá-la no jogo e mostrá-la a qualquer jogador enquanto for pública. A segunda é publicá-la, junto de resultados abertos, com a licença Creative Commons Atribuição 4.0 Internacional (CC BY 4.0), que permite a qualquer pessoa copiá-la e adaptá-la citando o TheLever, sem o teu nome. Até agora não publicámos nenhuma assim; se formos publicar uma tua, avisamos-te antes. A partir desse momento, essa versão já não pode ser retirada, mesmo que apagues o dilema ou a tua conta.',
        'Se apagares um dilema público, retiramo-lo do jogo e conservamos o seu texto, sem qualquer ligação a ti. Se apagares os teus dados ou a tua conta enquanto ele continua publicado, fica no jogo, também sem essa ligação.',
      ],
    },
    {
      heading: 'Disponibilidade e responsabilidade',
      paragraphs: [
        'O TheLever é gratuito e oferece-se tal como é. Tentamos que funcione bem, mas pode ter falhas ou interrupções, e podemos mudar, pausar ou encerrar o serviço, avisando-te com antecedência razoável se for um encerramento.',
        'Não respondemos pelos danos que não se devam a dolo ou culpa grave nossos, na medida em que a lei o permita. Nada disto limita os direitos que a lei de defesa do consumidor te reconhece. És responsável pelas alcunhas que usares e pelos dilemas que escreveres.',
      ],
    },
    {
      heading: 'Deixar de jogar',
      paragraphs: [
        'Podes deixar de usar o TheLever quando quiseres e apagar os teus dados em Definições → Privacidade e dados → Apagar os meus dados; se tiveres conta, a conta também é apagada. Se violares estas condições de forma grave ou repetida, podemos impedir-te o acesso, com a fundamentação prevista na parte da moderação.',
      ],
    },
    {
      heading: 'Alterações a estas condições',
      paragraphs: [
        'Se as alterarmos de forma importante, dizemos-te na app e terás de as aceitar de novo antes de continuares a jogar. Se não as aceitares, podes pedir-nos que apaguemos os teus dados.',
      ],
    },
    {
      heading: 'Lei aplicável',
      paragraphs: [
        'Estas condições regem-se pela lei espanhola. Se fores consumidor, podes reclamar nos tribunais do teu domicílio e manténs a proteção das normas de consumo do teu país. Versão 5.',
      ],
    },
  ],
};

/** The privacy policy of the app, which the game consent links to. */
export const appPrivacy: OwnPage = {
  title: 'Privacidade da app',
  description:
    'Que dados a app do TheLever trata para jogar, com que base, durante quanto tempo e quais são os teus direitos.',
  updated: PRIVACY_UPDATED,
  sections: [
    {
      heading: 'Quem é o responsável',
      paragraphs: [
        'O TheLever é um projeto de {owner}. Para qualquer coisa sobre os teus dados, escreve para privacidad@thelever.app. Respondemos em espanhol e em inglês.',
      ],
    },
    {
      heading: 'O essencial',
      paragraphs: [
        'Jogar exige o teu consentimento explícito, porque o que votas em dilemas morais pode revelar as tuas convicções e, em alguns dilemas, algo da tua vida privada. O que respondes num jogo é apagado em menos de 24 horas desde que a sala fecha, exceto o que o teu histórico guarda, e, num jogo enviado ao grupo, em menos de 24 horas desde que fecha. Os teus jogos e os teus votos individuais só são usados em investigação, e os teus dados só são licenciados, se deres para cada coisa um consentimento explícito à parte, que é opcional e se pede a partir dos 18 anos. Se não o deres, o que votas só serve para jogar. Os anúncios não recebem o que votas. O teu voto no dilema do dia é apagado 24 horas depois de esse dia terminar em todo o mundo, e o que respondem numa liga, em menos de 24 horas desde que cada dia fecha. Podes jogar sem conta ou criar uma com o teu email: com conta, o teu histórico de jogos fica guardado também nela até apagares os teus dados ou retirares o consentimento do jogo. Os teus pontos da classificação mundial do dilema do dia guardam-se até 8 semanas depois de cada semana acabar.',
      ],
    },
    {
      heading: 'Que dados tratamos, para quê e com que base',
      paragraphs: [
        '- Para jogar, com o teu consentimento explícito (art. 6.1.a e 9.2.a RGPD): a tua alcunha e o teu avatar; os teus votos, as tuas previsões do voto dos outros ou da distribuição do grupo, as tuas reações e os teus pontos; se um dilema era sobre ti; e a ordem em que viste as opções. Num jogo enviado ao grupo, além disso, o seu nome se quem o envia lhe der um, as alcunhas dos seus membros, que quem o envia escreve ou, se vier de uma sala, são as que lá tinham, qual delas escolheste no teu dispositivo, o seu prazo, se terminaste de lhe responder e se disseste que não jogas ou quem o envia deixou de esperar por ti.',
        '- Para jogar o dilema do dia, com o mesmo consentimento: o teu voto, o dia e o seu ambiente e, se votares sozinho, a tua previsão da percentagem do mundo que vai votar cada opção. Um mesmo voto vale para o resultado do mundo e para todas as tuas ligas. Numa liga, além disso, o seu nome, que dilemas do dia joga (o Clássico, o Picante ou os dois) e o fuso horário do dispositivo de quem a criou, que marca a sua meia-noite; as alcunhas e avatares dos membros, quando entrou cada um, o último dia em que respondeu e se está a descansar; quem a gere e quem tirou; o que cada membro responde em cada dilema do dia, incluindo o que prevê depois sobre quem entra mais tarde; quem não respondeu em cada dia; e os pontos de cada dia, com o que contam os títulos da semana: se cada membro votou com a minoria ou com a maioria e se acertou ou não cada previsão, sem o voto.',
        '- Para a classificação mundial do dilema do dia, com o mesmo consentimento: a tua previsão da distribuição do mundo também quando a fazes depois de responder numa liga, e se já viste o resultado mundial desse dia, porque depois já não a podes fazer a partir de uma liga; os pontos da tua previsão de cada dia, que ficam fixos quando esse dia termina em todo o mundo, e a sua soma de cada semana; e, se os escolheres, a alcunha e o avatar com que lá apareces.',
        '- Para votar sozinho um dilema do site, com o mesmo consentimento: o teu voto soma ao resultado mundial sem que guardemos o que votaste, exceto nos dados de investigação se deres o consentimento de investigação.',
        '- Para não te repetirmos dilemas, com o mesmo consentimento: o teu dispositivo guarda a lista de dilemas que jogaste, sem os teus votos, e envia-a ao entrares numa sala, que só a usa para preparar os jogos e a apaga com a sala, ou ao enviares um jogo ao grupo, que só a usa para escolher os seus dilemas e não a guarda. Também a envia quando pesquisas no catálogo com o filtro «Só os que ainda não jogaste»: só a usamos para deixar esses dilemas fora dos resultados e não a guardamos.',
        '- Para avaliar que dilemas agradam e para que ninguém conte duas vezes no resultado mundial, com base no interesse legítimo (art. 6.1.f): os teus «Bom dilema», com a versão do dilema de que gostaste, guardados à parte da sala, e a marca de que já votaste sozinho um dilema, sem o teu voto. Não dizem o que escolheste nem revelam as tuas convicções, por isso não dependem do consentimento do jogo e ficam se o retirares. Podes opor-te escrevendo-nos com o teu código para pedidos, e apagamo-los. Essa marca também é guardada quando votas no dilema do dia, sozinho ou numa liga, com estas mesmas regras.',
        '- Para guardar o teu histórico de jogos, com o mesmo consentimento: ao terminar cada jogo numa sala, a data, a variante, a classificação com a alcunha, o avatar e a posição de cada jogador, os teus votos e, numa sala nominal, quantos escolheram cada opção, sem o que votou cada um dos outros. Fica guardado no teu dispositivo e, se tiveres conta, também na tua conta, que o conserva mesmo que a sala seja apagada. Numa sala nominal, essa distribuição fica também no histórico dos outros jogadores e, num grupo pequeno ou se todos votaram o mesmo, deixa ver o que cada um votou, tal como todos o viram no jogo.',
        '- Para a investigação sobre como se decide em grupo perante dilemas morais, só se tiveres 18 anos ou mais e deres um consentimento explícito à parte, que é opcional (art. 6.1.a e 9.2.a RGPD): dos teus jogos em salas, também nas anónimas, em jogos enviados ao grupo e em ligas, os teus votos ou porque não votaste, as tuas previsões, as tuas reações, o tempo que demoras a responder e os teus «Bom dilema» da revelação, com os dados do jogo, como quantos jogavam, e de cada dilema. Também entram a ordem em que viste as opções, a língua, o que preveem de ti e como reagem ao teu voto as pessoas que deram este consentimento, e se um dilema tinha o teu nome. Dos jogos enviados e das ligas não entram reações, tempos de resposta nem «Bom dilema». Do que votas sozinho, no dilema do dia, no catálogo, no site ou a partir de um link, entram o dilema, o teu voto, a língua e de onde votaste e, no dilema do dia, a tua previsão da distribuição do mundo. Cada jogo entra quando os seus dados são apagados do jogo, cerca de 24 horas depois de fechar, e só se nesse momento tiveres dado este consentimento e tinhas 18 anos ou mais ao jogá-lo; por isso entra também um jogo que fechou nas 23 horas anteriores a dá-lo. Um voto individual entra no momento de votar, e só se já tiveres dado este consentimento e tiveres 18 anos ou mais. Estes dados de investigação ficam guardados à parte dos do jogo, com um identificador aleatório que só nós conseguimos relacionar contigo. Não levam a tua alcunha, o teu avatar, o teu email, o identificador do teu dispositivo nem o da tua conta, o teu IP nem a tua região, e de quando jogaste ou votaste só ficam a data e a parte do dia. São dados com pseudónimo, não anónimos. De um dilema privado só entra o identificador, sem o texto. De quem não deu este consentimento não entra nada, nem o que os outros previram sobre essa pessoa ou como reagiram a ela. Também contamos quantas vezes cada consentimento é dado, não é dado ou é retirado, com o momento e a língua e sem nada que te identifique; se te opuseres à análise de utilização, não te contamos.',
        '- Para licenciar os teus dados de investigação a empresas que pagam para os usar para treinar e avaliar modelos de inteligência artificial, só se deres além disso outro consentimento explícito, também opcional (art. 6.1.a e 9.2.a RGPD): esses mesmos dados, com um pseudónimo diferente para cada empresa. Este consentimento só existe enquanto deres o de investigação, e não é oferecido se o teu navegador enviar o sinal Global Privacy Control.',
        '- Para te reconhecer, pelas condições de utilização (art. 6.1.b): um identificador anónimo do teu dispositivo e quando abriste a app pela última vez.',
        '- Se criares uma conta, para te dar a conta, pelas condições de utilização (art. 6.1.b): o teu email, que o Firebase Authentication (Google) guarda, e que identificadores anónimos dos teus dispositivos se juntaram nela. Usamos o teu email para te enviar o link para entrar, a partir de noreply@thelever.app através da Hostinger; para te avisar sobre os teus dados; para verificar que és tu se nos pedires algo sobre eles; e para te contar o que decidimos sobre as tuas denúncias ou o teu conteúdo. Quando entras na tua conta a partir de um dispositivo, o que esse dispositivo tinha passa para a conta, apagamos o seu identificador anónimo do Firebase Authentication e a conta guarda que era teu.',
        '- Para o lembrete diário: sempre que votas o dilema do dia, o fuso horário e o idioma do teu dispositivo e que já te oferecemos o lembrete, para to oferecer uma só vez e te avisar à tua hora e no teu idioma, com base no interesse legítimo (art. 6.1.f), ao qual te podes opor escrevendo-nos com o teu código para pedidos; e, se o ativares, porque no-lo pedes (art. 6.1.b), o endereço de avisos que o teu navegador nos dá com as suas chaves, o último dia em que te avisámos e quantos avisos seguidos não abriste. Cada aviso passa cifrado pelo serviço de avisos do teu navegador (da Google, da Apple ou da Mozilla, conforme o que usares), que não consegue ler o que diz. Desativas o lembrete quando quiseres nas Definições, e ele desativa-se sozinho após 7 avisos seguidos por abrir ou se o teu navegador deixar de os aceitar.',
        '- Se escreveres dilemas, para os guardar e te deixar jogá-los, pelas condições de utilização (art. 6.1.b): o texto e as opções de cada dilema e de cada versão que guardas, a sua classificação, as suas traduções, que foste tu que o escreveste e quando, o que disse o filtro automático e, se teve dúvidas, a decisão da nossa equipa com os seus motivos. Dos jogos em que cada dilema é jogado guardamos quantos escolheram cada opção e que reações teve, sem quem votou nem quem reagiu, para te mostrar as suas estatísticas. Um dilema pode falar de outras pessoas: as regras pedem que não as identifique, e o filtro verifica-o.',
        '- Se publicares um dilema no catálogo, para o oferecer aos jogadores, pelas condições de utilização (art. 6.1.b): em que ponto está (em revisão, em exploração, no catálogo ou retirado) e o que decidiram o filtro e a nossa equipa. Para saber se agrada, contamos quantas pessoas o jogaram e quantas lhe deram «Bom dilema». Se te impedirmos de criar dilemas, guardamos também essa decisão com os seus motivos.',
        '- Para te enviar novidades ou publicidade por email, só com o teu consentimento (art. 6.1.a RGPD e art. 21 LSSI), que te pediríamos à parte e poderias retirar quando quisesses. Hoje não enviamos nenhuma.',
        '- Para proteger o serviço de abusos e de programas automáticos, com base no interesse legítimo (art. 6.1.f): sempre que entras, o Firebase App Check verifica com o reCAPTCHA Enterprise da Google que o pedido vem da app verdadeira; para isso, a Google analisa dados técnicos do teu navegador e de como usas a página, e guarda nele um token e um cookie, como explica a política de cookies da app.',
        '- Para cumprir a lei sobre a idade (art. 6.1.c): o teu ano de nascimento e, se fazes 18 anos este ano ou mais tarde, o mês; e a tua região (Espaço Económico Europeu, resto do mundo ou país onde o TheLever não está disponível), que deduzimos do teu endereço IP com uma base de dados no nosso próprio servidor, IP Geolocation by DB-IP (db-ip.com, licença CC BY 4.0). O TheLever não guarda o teu IP; o nosso fornecedor de acesso, o Firebase Authentication (Google), regista-o durante algumas semanas por segurança.',
        '- Para podermos provar o que aceitaste (art. 6.1.c e 7.1): que versão das condições e do consentimento aceitaste e quando, e quando o retiraste.',
        '- Para medir a utilização e melhorar o jogo, com base no interesse legítimo (art. 6.1.f): quando abriste a app pela primeira vez e por que link chegaste (por exemplo, o de um cartaz ou o convite para uma sala); quando crias uma sala ou entras na de outra pessoa; quando um jogo começa e acaba e com quantos jogadores; quando te propomos instalar a app no fim de um jogo numa sala e se a instalas a partir daí; quando escolhes partilhar o TheLever com outro grupo no fim de um jogo numa sala e se a mensagem saiu pelo menu de partilha do dispositivo, foi copiada ou não chegou a sair, mas não a quem a envias; quando votas sozinho o dilema do dia e em que ambiente; quando abres o catálogo e quando votas sozinho um dilema do catálogo, do site ou de um link que te partilham; quando envias um jogo ao grupo, com o seu prazo, se é outro ao mesmo grupo e se vem de uma sala, escolhes a tua alcunha num deles, terminas de lhe responder, partilhas o link de um que vem de uma sala ou lembras ao grupo que faltam votos ou que o resultado já está pronto, e quando fecha, porquê, quanto tempo demorou e com quantos membros, sem o link do jogo; e quanto tempo tu e o grupo demoram a responder a cada dilema, que se apaga com o jogo. Sem os teus votos, as tuas previsões nem as tuas reações, e sem cookies: é o nosso servidor que o regista. A primeira visita é registada antes de te poderes opor. Podes opor-te em Definições → Privacidade e dados → As tuas permissões: deixamos de o registar e apagamos os eventos que tínhamos; os tempos dos jogos que ainda se conservam apagam-se com eles. Além disso, quando abres a app pela primeira vez, somamos um à contagem de primeiras entradas do teu país, o que deduzimos do teu endereço IP para a idade. Essa contagem não leva o teu identificador nem o teu IP e não a ligamos a ti, por isso opores-te ou apagares os teus dados não a altera.',
        '- Com a mesma base e a mesma forma de te opores, nas ligas: quando crias uma, com os dilemas do dia que joga; quando entras numa ou voltas a ela, e quando sais ou te tiram; quando respondes a um dos seus dilemas do dia, com quantos membros o jogam; e quando avisas a liga de quem falta. Sem o link da liga, os teus votos nem as tuas previsões.',
        '- Para os anúncios, com o teu consentimento (art. 6.1.a RGPD e art. 22.2 LSSI): os cookies e identificadores da rede publicitária, conforme o que escolheres no gestor de cookies da Google. O que a app guarda no teu dispositivo, e como o mudar, está na política de cookies da app (thelever.app/pt/cookies-da-app).',
        '- Para moderar (obrigação legal do Regulamento dos Serviços Digitais e interesse legítimo num serviço seguro, art. 6.1.c e 6.1.f): o dilema ou a alcunha que denuncias, o motivo e o teu comentário, sem dizer a ninguém do grupo que o denunciaste; se denunciarem a tua alcunha, a alcunha e a nossa decisão; se denunciares conteúdo ilegal a partir do site, o que nos contas e, se nos deres, o teu nome e o teu email para te respondermos; e os avisos de cada decisão.',
        '- Para tratar os teus pedidos (art. 6.1.c): o teu email, o que nos pedires e o código para pedidos que te damos quando abres a app pela primeira vez, que vês em Definições → Privacidade e dados → Os teus dados.',
        '- Para que um apagamento não se desfaça se restaurarmos uma cópia de segurança (art. 6.1.c e 17): o teu identificador anónimo, o motivo do apagamento e quando o pediste e quando terminou.',
        '- Para conhecer a tua opinião sobre o TheLever e melhorá-lo, com base no interesse legítimo (art. 6.1.f): a pontuação, o que melhorarias e o comentário que nos dás em «Dá-nos a tua opinião», de onde no-la deste (ao terminar um jogo, no resultado do dilema do dia ou nas Definições), o idioma, o ambiente do jogo ou do dilema do dia e a versão da app, ligados ao teu identificador. Dá-la é voluntário, e o comentário não precisa de dados pessoais teus nem de outras pessoas. Quando ta pedimos fica registado com os dados de utilização, com a mesma base e a mesma forma de te opores. Podes opor-te a que guardemos a tua opinião escrevendo-nos com o teu código para pedidos, e apagamo-la.',
        '- Se nos apoiares com um donativo no Ko-fi (Ko-fi Labs Limited, Reino Unido): o Ko-fi dá-nos o teu nome ou nome de utilizador, o teu email, o montante e a mensagem que escreveres. Usamo-los para gerir e agradecer o teu donativo, com base no interesse legítimo (art. 6.1.f), e para cumprir as nossas obrigações fiscais (art. 6.1.c). Não os ligamos ao teu identificador nem a nada do que fazes na app. O Ko-fi e quem processa o pagamento (PayPal ou Stripe) tratam os teus dados por conta própria, segundo as suas políticas.',
      ],
    },
    {
      heading: 'O que o teu grupo vê',
      paragraphs: [
        'Numa sala nominal, o teu grupo vê na revelação o que votaste, quantos acertaram no teu voto e as tuas reações, e no fim a tua posição e os títulos do jogo, que saem dos votos, das previsões e das reações. Numa sala anónima, ninguém vê o teu voto nem a tua previsão: só quantos escolheram cada opção e, se votaram menos de 3 pessoas, nem isso. Quando votas sozinho, ninguém vê o teu voto: só a contagem mundial, sem nomes, a partir de 20 respostas. No dilema do dia, a contagem aparece a partir de 5 respostas e é publicada de hora a hora, só quando há pelo menos 5 respostas novas, para que ninguém possa deduzir um voto comparando duas publicações.',
        'Um jogo enviado ao grupo só se abre com o seu link, que leva um código longo impossível de adivinhar, e sem conta: qualquer pessoa que tenha o link pode abri-lo, ver as alcunhas e os avatares dos seus membros, quem terminou e quem não joga, e escolher uma alcunha que ninguém tenha escolhido ainda, também depois de fechar. Quando fecha, quem tiver escolhido uma alcunha vê o resultado: num jogo nominal, o que cada um votou; num anónimo, só quantos escolheram cada opção. Por isso, partilha-o só com o teu grupo. A pré-visualização do link num chat só mostra o seu nome se tiver um, a alcunha de quem o envia, o ambiente, quantos dilemas tem, se é só para maiores de 18 anos e, enquanto está aberto, quando fecha. Quem o envia escreve as alcunhas dos outros: se apareces num jogo enviado que não abriste, só temos essa alcunha e o avatar que lhe calhou, e apagam-se com ele. Já no fim de um jogo numa sala, qualquer jogador pode enviar outro ao grupo com «Continuar amanhã». Os seus membros são quem está nessa sala e quem lá jogou e já saiu, com a alcunha e o avatar que tinham. Até alguém escolher cada alcunha, guardamos também de que jogador é, para que encontre o jogo no seu início e entre sem a escolher.',
        'Uma liga também só se abre com o seu link, impossível de adivinhar. Antes de entrar, quem o tem vê o seu nome, que dilemas do dia joga, a alcunha de quem a gere e as alcunhas e avatares dos membros, exceto se a liga jogar o Picante e tiver declarado menos de 18 anos. Lá dentro, os membros veem cada dia quem respondeu, mas não o quê, e quem está a descansar. Quando um membro responde a um dilema do dia, vê a sua revelação tal como vai: o que votaram os membros que previu e que já responderam, o que previram uns dos outros, quem acertou em quem e os pontos provisórios; o voto de quem entra mais tarde só o vê depois de o prever. À meia-noite da liga, todos os membros veem a revelação completa com os pontos definitivos. A classificação da semana vê-se a qualquer momento. Ao fechar a semana, todos os membros veem também os títulos da semana: que par melhor adivinhou o voto um do outro, quem votou mais vezes com a minoria ou com a maioria e a quem mais ou menos acertaram o voto, com quantas vezes de quantas e sem nenhum voto. O resultado do mundo não está na liga: vê-se à parte, no dilema do dia. O teu voto no dilema do dia é o mesmo em todas as tuas ligas, mesmo que o tenhas dado sozinho. Quem gere a liga vê também quem tirou; quem é tirado deixa de jogar e não pode voltar pelo link, mas a sua alcunha fica guardada caso volte a ser posto.',
        'Na classificação mundial do dilema do dia, qualquer jogador vê, de cada semana, quantos jogadores têm pontos e os 20 primeiros, com os seus pontos e a alcunha e o avatar que escolheram, ou «Anónimo» se não escolheram nenhum. Tu vês também o teu lugar e os teus pontos. Os pontos só dizem quanto cada previsão se aproximou da distribuição do mundo, não o que alguém votou.',
        'Se puseres um dilema teu numa ronda, ninguém da sala sabe quem o pôs até à revelação. Numa sala nominal, a revelação diz que é teu; numa anónima, não o diz. Só tu podes partilhar o cartão de um dilema teu. De cada dilema teu vês quantos jogos e respostas leva e as suas reações mais usadas, e a distribuição de votos só a partir de 20 respostas e não quando quase todos escolheram o mesmo, para que ninguém possa deduzir o que votou cada um. Essa distribuição só muda a cada 20 respostas novas. Se publicares um dilema, qualquer jogador pode lê-lo e jogá-lo, e o catálogo não diz quem o escreveu.',
        'Qualquer jogador pode partilhar fora da sala um cartão com o resultado: o pessoal não mostra as alcunhas dos outros a menos que quem o partilha o escolha, e o do grupo só mostra a distribuição, sem nomes. O cartão do dilema do dia mostra o resultado do mundo e só diz o que votaste se o escolheres, e o do Mentalista da semana mostra o nome da liga e as alcunhas e pontos da sua classificação, sem votos.',
        'O teu histórico só tu o vês. Guarda as alcunhas e as posições dos outros jogadores de cada jogo, tal como todos as viram ao terminá-lo.',
        'Ninguém do teu grupo vê se deste o consentimento de investigação ou o da licença dos teus dados.',
      ],
    },
    {
      heading: 'Menores',
      paragraphs: [
        'Para jogar é preciso ter pelo menos 16 anos no Espaço Económico Europeu e 18 no resto do mundo. Os jogadores de 16 e 17 anos só jogam dilemas adequados à sua idade, não entram em salas com dilemas +18 e os seus anúncios nunca são personalizados. Se a idade que declaras não chega à mínima, só guardamos o teu ano de nascimento, o mês se o indicaste, a tua região, quando abriste a app pela última vez, o teu código para pedidos e o registo da tua primeira visita, para que não possas jogar nesse dispositivo, e, se criaste uma conta, o seu email, e apagamo-los após 24 meses sem abrir a app. Se soubermos por outra via que alguém não tem a idade mínima, apagamos os seus dados. Também não veem o dilema do dia Picante nem podem criar ligas Picantes ou entrar nelas, nem guardar dilemas +18, nem publicar dilemas no catálogo. Os de 16 e 17 anos aparecem na classificação mundial do Clássico, com a alcunha e o avatar que escolherem ou como «Anónimo», e não veem a do Picante. O consentimento de investigação e o da licença dos teus dados só se pedem a partir dos 18 anos, e de um jogo que jogaste com menos de 18 não entra nada na investigação.',
      ],
    },
    {
      heading: 'Decisões automatizadas',
      paragraphs: [
        'A app não te deixa jogar se a idade que declaras não chegar à mínima da tua região ou se estiveres num país onde não está disponível. Se achares que é um erro, escreve-nos e uma pessoa vai revê-lo.',
        'O filtro automático revê cada dilema que escreves antes de o guardar, e outra vez se o publicares, e pode rejeitá-lo se violar as regras das condições de utilização. Diz-te nesse momento a regra e os factos, e se tiver dúvidas decide uma pessoa da nossa equipa. A decisão só afeta esse dilema. Se não concordares, escreve-nos e uma pessoa vai revê-la. Se um dilema publicado entra no catálogo é decidido por um cálculo automático, com quantas pessoas o jogaram e quantas lhe deram «Bom dilema».',
        'Não tomamos nenhuma outra decisão automatizada sobre ti.',
      ],
    },
    {
      heading: 'Com quem partilhamos os teus dados',
      paragraphs: [
        'Os teus dados são tratados por nossa conta, com contrato e só para prestar o serviço, pela Google Cloud e pelo Firebase (Google), que alojam a app, a sua base de dados e o acesso; pela Hostinger, que aloja o nosso correio e envia os nossos emails, também o link para entrar na tua conta; e pela Anthropic, que revê, classifica e traduz os dilemas que escreves e traduz para a tua língua a explicação de uma decisão de moderação. A Anthropic só recebe o texto e as opções do dilema, sem quem o escreveu, e não os usa para treinar os seus modelos. O gestor de cookies é da Google, e a rede publicitária e os seus parceiros tratam os seus cookies como responsáveis por conta própria, só se o aceitares. Também podemos ter de dar dados às autoridades quando a lei o exigir.',
        'Só se tiveres dado o consentimento de investigação, entregamos os teus dados de investigação, com pseudónimo, a investigadores, com um acordo que os proíbe de tentar identificar alguém. Em aberto só se publicam totais em que ninguém é reconhecível. Só se tiveres dado também o da licença dos teus dados, licenciamo-los a empresas que pagam para os usar para treinar e avaliar modelos de inteligência artificial. Antes de uma empresa os receber dizemos-te qual é e para que os quer, e não os recebe sem a tua confirmação. Por contrato não podem tentar identificar-te, cruzar os teus dados com outros, usá-los para publicidade, vigilância ou persuasão política, nem revendê-los. Sem esses consentimentos não vendemos os teus dados nem os entregamos a ninguém para investigação.',
        'Se o TheLever mudar de titular, por exemplo ao passar a uma sociedade, os teus dados passam para o novo titular para continuar a prestar-te o mesmo serviço, com as mesmas finalidades e garantias (art. 21 da LOPDGDD). Avisamos-te na app antes da mudança e podes pedir-nos que os apaguemos antes.',
      ],
    },
    {
      heading: 'Transferências para fora do Espaço Económico Europeu',
      paragraphs: [
        'A Google e a Anthropic podem tratar dados nos Estados Unidos: a Google, ao abrigo do Quadro de Privacidade de Dados UE-EUA e das cláusulas contratuais-tipo da Comissão Europeia; a Anthropic, ao abrigo dessas mesmas cláusulas, que fazem parte do seu contrato. A Hostinger guarda o nosso correio na União Europeia. Os serviços de avisos dos navegadores podem estar fora da União Europeia, e só recebem o endereço de avisos do teu navegador e o aviso cifrado. Os investigadores e as empresas que recebem dados de investigação fora do Espaço Económico Europeu recebem-nos num país com decisão de adequação da Comissão Europeia ou com as suas cláusulas contratuais-tipo.',
      ],
    },
    {
      heading: 'Durante quanto tempo guardamos os teus dados',
      paragraphs: [
        '- O que respondes num jogo: menos de 24 horas desde que a sala fecha, exceto o que o teu histórico guarda. De um dilema escrito por um jogador fica só quantos escolheram cada opção e as suas reações, sem nomes, para as suas estatísticas.',
        '- Um jogo enviado ao grupo, com as alcunhas dos seus membros e o que respondem: menos de 24 horas desde que fecha, quando todos terminam, quando acaba o seu prazo, que é no máximo de uma semana, ou quando quem o envia o fecha antes. Enquanto mais ninguém tiver respondido, quem o envia pode eliminá-lo, e é apagado de imediato.',
        '- O teu voto no dilema do dia: até 24 horas depois de esse dia terminar em todo o mundo; depois só fica na contagem do mundo, sem nomes, com a marca de que já votaste.',
        '- O que respondem numa liga e quem não respondeu: menos de 24 horas desde que cada dia fecha, à sua meia-noite. Os pontos de cada dia e o que contam os títulos da semana, até fechar a semana seguinte. A liga, com o seu nome e as alcunhas e avatares dos membros, até passarem 30 dias sem ninguém responder. Se saíres de uma liga, a tua alcunha e a tua resposta desse dia são apagadas de imediato e, se eras a única pessoa que restava, é apagada a liga inteira.',
        '- Os teus pontos da classificação mundial: até 8 semanas depois de a sua semana terminar em todo o mundo. A alcunha e o avatar com que lá apareces: até os mudares, os retirarmos por moderação, apagares os teus dados, retirares o consentimento do jogo ou passares 24 meses sem abrir a app.',
        '- O lembrete diário: até apagares os teus dados ou passares 24 meses sem abrir a app. O endereço de avisos do teu navegador, até desativares o lembrete ou ele se desativar sozinho.',
        '- Os teus «Bom dilema» e a marca de que votaste sozinho: até pedires para apagar os teus dados, te opores ou passares 24 meses sem abrir a app.',
        '- A tua idade, a tua região, o teu código para pedidos e o que aceitaste: enquanto usares a app e, se apagares os teus dados, um registo mínimo do que aceitaste durante 3 anos.',
        '- A tua conta, com o seu email e os identificadores que nela se juntaram: até apagares os teus dados ou passares 24 meses sem abrir a app.',
        '- O teu histórico: no teu dispositivo, até apagares os teus dados ou os do navegador, ou terminares a sessão da tua conta; na tua conta, até apagares os teus dados, retirares o consentimento do jogo ou passares 24 meses sem abrir a app.',
        '- A tua alcunha e a tua posição no histórico dos outros: até apagares os teus dados ou retirares o consentimento do jogo; depois apareces como «Jogador».',
        '- Os teus dilemas, com as suas versões, as suas traduções e as suas estatísticas: até os apagares, apagares os teus dados ou passares 24 meses sem abrir a app. Se alguém tinha denunciado um, ao apagá-lo retiramo-lo e conservamos o seu texto, sem qualquer ligação a ti, com a denúncia. Se apagares um público, retiramo-lo do jogo e conservamos o seu texto; se continuar publicado quando apagares os teus dados ou passarem esses 24 meses, fica no jogo. Nos dois casos, sem qualquer ligação a ti. Se te impedirmos de criar dilemas, guardamos a decisão até a levantarmos, apagares os teus dados ou passarem esses 24 meses.',
        '- Os teus dados de investigação: até retirares o consentimento de investigação ou apagares os teus dados, e no máximo 5 anos desde que cada jogo ou cada voto individual entra. Quando o retiras ou os apagas, são apagados no máximo num mês. Se passares 24 meses sem abrir a app, apagamos o que liga a ti o identificador aleatório desses dados, que ficam sem qualquer ligação a ti. Os totais já publicados ficam. O que respondeste aos dois consentimentos e quando fica guardado como o resto do que aceitaste.',
        '- Os dados de utilização com o teu identificador: 13 meses; depois, só totais que não te identificam.',
        '- A tua opinião: 13 meses desde que no-la dás, salvo se antes apagares os teus dados ou te opuseres.',
        '- A contagem de primeiras entradas por país: 24 meses.',
        '- As denúncias, as decisões de moderação e os seus avisos, os teus pedidos com as nossas respostas e o registo dos teus apagamentos: 3 anos. Se apagares os teus dados, as denúncias que fizeste ficam sem qualquer ligação a ti.',
        '- As tuas escolhas de cookies: o que o gestor de cookies da Google definir, no máximo 13 meses.',
        '- Os dados de um donativo: o tempo que a lei fiscal exige, em geral 4 anos.',
        '- O que apagamos fica alguns dias nas cópias de segurança: 7 dias nas nossas e até 180 nas do Firebase. Entretanto não é usado para nada.',
      ],
    },
    {
      heading: 'Os teus direitos',
      paragraphs: [
        'Podes pedir acesso aos teus dados, retificá-los, apagá-los, limitar o seu uso, levá-los contigo e opor-te ao seu tratamento. Em Definições → Privacidade e dados podes, tu mesmo:',
        '- Em «As tuas permissões», retirar o consentimento do jogo quando quiseres, sem afetar o que já foi tratado: não poderás criar salas nem entrar nelas até o dares de novo, e apagamos o que respondeste nos jogos que ainda não foram apagados e o histórico da tua conta; os teus «Bom dilema» e as marcas dos teus votos sozinho ficam. Também te podes opor à análise de utilização.',
        '- Em «Apagar os meus dados», apagá-los: o teu dispositivo fica como novo no momento e apagamos tudo o que está ligado ao teu identificador e, se tiveres conta, a conta com o seu email e o que lhe está ligado, em poucas horas, e no máximo num mês, exceto o registo mínimo do que aceitaste e o do teu apagamento.',
        'Em Definições → Privacidade e dados → Investigação podes retirar quando quiseres o consentimento de investigação ou só o da licença dos teus dados, sem afetar o que já foi tratado, e jogas igual. Se retirares o de investigação, retira-se também a licença, os teus dados de investigação são apagados no máximo num mês e avisamos quem já os recebeu para que os apague; os totais já publicados não podem ser retirados. Se retirares só a licença, os teus dados saem das licenças futuras e avisamos quem já os recebeu para que os apague; um modelo já treinado com eles não pode ser «destreinado». Se voltares a dar o consentimento de investigação, os teus jogos e os teus votos individuais entram com outro identificador.',
        'Se retirares o consentimento do jogo ou apagares os teus dados, nas salas que ainda se conservam a tua alcunha passa a «Jogador» e, nos jogos enviados ao grupo, apagamos o que respondeste e a tua alcunha passa a «Jogador» e fica livre. Nas tuas ligas apagamos a tua alcunha, o que respondeste, o que os outros previram de ti, os teus pontos e o que contam de ti os títulos da semana, e se geria uma, passa a quem está nela há mais tempo. O teu voto no dilema do dia também é apagado e continua a contar na contagem do mundo sem nome. No histórico dos outros, a tua alcunha passa a «Jogador». Também sais da classificação mundial: apagamos os teus pontos, a tua alcunha e o teu avatar. Ao apagares os teus dados retiram-se também o consentimento de investigação e o da licença, com os mesmos efeitos de quando os retiras tu.',
        'Para tudo o resto, como pedir uma cópia dos teus dados ou corrigir a tua idade, escreve para privacidad@thelever.app com o código que vês em Definições → Privacidade e dados → Os teus dados: é o que nos permite saber que o pedido é teu. Se só nos denunciaste algo a partir do site, escreve-nos a partir do email que nos deste. Respondemos no máximo num mês. A cópia inclui os teus pontos de cada dia e de cada semana na classificação mundial e a alcunha e o avatar com que lá apareces. Também inclui as opiniões que nos deste. E inclui o que respondeste ao consentimento de investigação e ao da licença dos teus dados, e os teus dados de investigação.',
        'Se achares que não tratámos bem os teus dados, podes reclamar junto da Agência Espanhola de Proteção de Dados (aepd.es) ou da autoridade do teu país.',
      ],
    },
    {
      heading: 'Se estiveres fora da União Europeia',
      paragraphs: [
        'Por agora o TheLever não está disponível no Reino Unido. Nos Estados Unidos, não partilhamos os teus dados pessoais para publicidade nem os licenciamos sem o teu consentimento, e se o teu navegador enviar o sinal Global Privacy Control, não personalizamos os teus anúncios nem te oferecemos a licença dos teus dados.',
      ],
    },
    {
      heading: 'Segurança e alterações',
      paragraphs: [
        'Ciframos os dados em trânsito e em repouso, damos o acesso mínimo a eles, não guardamos o teu IP nas nossas bases de dados e apagamos os jogos sozinhos. Se houvesse uma violação que te afetasse, avisávamos-te a ti e à AEPD quando a lei o exigisse.',
        'Se alterarmos esta política de forma importante, dizemos-te na app antes de te afetar, e se a alteração exigir o teu consentimento, pedimos-to de novo.',
      ],
    },
  ],
};

/** The cookies policy of the app: what it keeps on the device, which its privacy policy links to. */
export const appCookies: OwnPage = {
  title: 'Cookies da app',
  description:
    'O que a app do TheLever guarda no teu dispositivo, para quê e como mudar o que aceitas.',
  updated: COOKIES_UPDATED,
  sections: [
    {
      heading: 'O que são',
      paragraphs: [
        'Os cookies são pequenos ficheiros que um site ou uma app guarda no teu navegador e volta a ler depois. Esta política chama também «cookies» às tecnologias parecidas, como o armazenamento local do navegador, que é o que a app usa quase sempre.',
      ],
    },
    {
      heading: 'O que guarda sem te pedir autorização',
      paragraphs: [
        'Só o imprescindível para que o jogo funcione ou para lembrar o que escolhes, que a lei não sujeita a consentimento (art. 22.2 da LSSI espanhola). Quase tudo é do TheLever. O que é do Firebase e do reCAPTCHA Enterprise, da Google, dá-nos o acesso e protege o serviço de programas automáticos, e o que respondes no gestor de cookies é guardado pelo gestor da Google.',
      ],
      table: {
        headers: ['Nome', 'De quem', 'Para quê', 'Duração'],
        rows: [
          [
            'firebaseLocalStorageDb',
            'Firebase Authentication (Google)',
            'A tua sessão: o identificador anónimo do teu dispositivo ou, se entraste na tua conta, a conta com o seu email',
            'Até apagares os teus dados ou os do navegador',
          ],
          [
            'firebase-app-check-database',
            'Firebase App Check (Google)',
            'A prova de que os pedidos vêm da app verdadeira e não de um programa automático',
            'Algumas horas; depois pede-se outra',
          ],
          [
            'firebase-heartbeat-database',
            'Firebase (Google)',
            'Em que dias se usou o SDK do Firebase e a sua versão, que a Google recebe para manter o seu serviço',
            'Até apagares os dados do navegador',
          ],
          [
            '_GRECAPTCHA (em google.com)',
            'reCAPTCHA Enterprise (Google)',
            'Avaliar o risco de quem usa a app ser um programa automático',
            '6 meses',
          ],
          ['thelever.language', 'TheLever', 'A língua que escolheste', 'Igual'],
          ['thelever.muted', 'TheLever', 'Se tiraste o som', 'Igual'],
          [
            'thelever.cookieConsentAnswered',
            'TheLever',
            'Que já respondeste ao gestor de cookies',
            'Igual',
          ],
          [
            'thelever.personalisedAds',
            'TheLever',
            'Se os anúncios podem ser personalizados, segundo o que aceitaste',
            'Igual',
          ],
          [
            'thelever.lastNickname',
            'TheLever',
            'A última alcunha com que jogaste, para ta propor',
            'Igual',
          ],
          [
            'thelever.playedDilemmas',
            'TheLever',
            'Os dilemas que jogaste, sem os teus votos, para não tos repetir e para os deixar fora do catálogo quando o pedes',
            'Até apagares os teus dados ou os do navegador, ou terminares a sessão da tua conta',
          ],
          [
            'thelever.history',
            'TheLever',
            'O teu histórico de jogos, para to mostrar',
            'Até apagares os teus dados ou os do navegador, ou terminares a sessão da tua conta',
          ],
          [
            'thelever.sentGameSeen.…',
            'TheLever',
            'Que resultados de jogos enviados ao grupo já viste, para não te avisar outra vez',
            'Até apagares os teus dados ou os do navegador',
          ],
          [
            'thelever.sentGameRemoved.…',
            'TheLever',
            'Os jogos enviados ao grupo que tiraste do início, para não tos mostrar aí',
            'Até apagares os teus dados ou os do navegador',
          ],
          [
            'thelever.signInEmail',
            'TheLever',
            'O email para o qual pediste o link para entrar, para entrar ao abri-lo',
            'Até abrires o link',
          ],
          [
            'thelever.signInReturn',
            'TheLever',
            'Onde estavas ao pedir o link, para voltar lá ao abri-lo',
            'Até apagares os teus dados ou os do navegador',
          ],
          [
            'thelever.pendingMerge e thelever.pendingSignOut',
            'TheLever',
            'A permissão de uso único para passar para a tua conta o que o teu dispositivo tinha, ou o que aceitaste ao terminar a sessão, se não foi possível no momento',
            'Até ser usada, da próxima vez que abrires a app',
          ],
          [
            'thelever.worldVote.…',
            'TheLever',
            'O que votaste e previste sozinho, para te mostrar o resultado mundial',
            'Até apagares os teus dados ou os do navegador',
          ],
          [
            'thelever.installOfferClosedAt e thelever.lastFinishedGameAt',
            'TheLever',
            'Quando fechaste a oferta de instalar a app e quando acabaste o teu último jogo, para não ta repetir antes do tempo',
            'Igual',
          ],
          [
            'sw.js e a subscrição de avisos',
            'TheLever',
            'O programa que mostra os avisos do lembrete diário e o endereço de avisos do teu navegador, só se o ativares',
            'Até apagares os dados do navegador',
          ],
          [
            'thelever.supportCardClosed',
            'TheLever',
            'Que fechaste o cartão para apoiar o TheLever',
            'Igual',
          ],
          [
            'thelever.feedbackRequest',
            'TheLever',
            'Que jogo ou dilema do dia terminaste primeiro e se já te pedimos a tua opinião, para ta pedir a partir do segundo e não ta voltar a pedir',
            'Igual',
          ],
          [
            'thelever.accessCode',
            'TheLever',
            'O código de acesso, enquanto a app não está aberta a todos',
            'Até apagares os dados do navegador',
          ],
          [
            'thelever.toldAnonymous',
            'TheLever',
            'Que já te avisámos de que a sala é anónima',
            'Até fechares o separador',
          ],
          [
            'thelever.historyPaths',
            'TheLever',
            'Por onde passaste no separador, para que voltar atrás te leve ao sítio certo',
            'Igual',
          ],
          [
            'thelever.playApp',
            'TheLever',
            'Que o separador foi aberto pela app do Google Play',
            'Igual',
          ],
          [
            'frimousse/data/…',
            'TheLever',
            'Os emojis do seletor de reações, na tua língua, para não os descarregar sempre que o abres',
            'Até apagares os teus dados ou os do navegador',
          ],
          [
            'frimousse/metadata/…',
            'TheLever',
            'Que emojis o teu navegador consegue mostrar',
            'Até fechares o separador',
          ],
          [
            'FCCDCF',
            'Gestor de cookies da Google',
            'Guardar o que respondes no gestor',
            '13 meses',
          ],
        ],
      },
    },
    {
      heading: 'O que precisa do teu consentimento',
      paragraphs: [
        'Tudo o resto, e só se o aceitares no gestor de cookies da Google, que te pergunta na primeira vez que entras:',
        '- As estatísticas do próprio gestor (FCNEC, da Google, 365 dias).',
        '- Os anúncios. Hoje a app não mostra nenhum. Quando os mostrar, o Google AdSense e os seus parceiros vão usar cookies para os mostrar e medir e, se tiveres 18 anos ou mais e o aceitares, para os personalizar; se o teu navegador enviar o sinal Global Privacy Control, não são personalizados. Não são escolhidos a partir do que votas, e antes de chegarem esta política vai acrescentar os seus cookies.',
        'Não usamos cookies de análise: o que medimos da utilização é registado pelo nosso servidor, como explica a política de privacidade da app. O SDK do Firebase guarda, sim, em que dias foi usado e a sua versão, como diz a tabela, sem nada do que fazes no jogo.',
      ],
    },
    {
      heading: 'Como mudar o que aceitas',
      paragraphs: [
        'Em Definições → Privacidade e dados → Cookies e anúncios voltas a abrir o gestor de cookies da Google e mudas o que aceitaste tão facilmente como na primeira vez.',
        'O resto apagas com Definições → Privacidade e dados → Apagar os meus dados, que deixa o teu dispositivo como novo: se jogas sem conta, a app vai tratar-te como um dispositivo novo. O que guardam o Firebase App Check, o SDK do Firebase, o reCAPTCHA e o gestor de cookies, e o código de acesso, fica até caducar ou até apagares os dados do navegador nas suas definições.',
      ],
    },
    {
      heading: 'Terceiros e transferências',
      paragraphs: [
        'O Firebase e o reCAPTCHA Enterprise, da Google, tratam por nossa conta a tua sessão e a verificação de que usas a app verdadeira. A Google e os parceiros publicitários que aceitares usam os seus cookies como responsáveis por conta própria; o gestor de cookies segue o Quadro de Transparência e Consentimento da IAB Europe e mostra-te quem são e para que usa cada um os teus dados.',
        'A Google pode tratar dados fora do Espaço Económico Europeu, ao abrigo do Quadro de Privacidade de Dados UE-EUA e das cláusulas contratuais-tipo da Comissão Europeia.',
      ],
    },
    {
      heading: 'Mais informação',
      paragraphs: [
        'Como tratamos os teus dados está na política de privacidade da app. Para qualquer dúvida, escreve para privacidad@thelever.app.',
      ],
    },
  ],
};
