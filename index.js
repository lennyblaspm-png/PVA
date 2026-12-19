require('dotenv').config();
const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  AttachmentBuilder
} = require('discord.js');
const { randomUUID } = require('node:crypto');

const client = new Client({ intents: [GatewayIntentBits.Guilds] });
const auditionSessions = new Map();
let aiUnavailableReason = null;

const roles = {
  mis_en_cause: {
    label: 'Mise en cause',
    questions: [
      'Quelle est votre version des faits ?',
      'Où étiez-vous au moment des faits et que faisiez-vous ?',
      'À quel moment êtes-vous arrivé sur les lieux, et quand en êtes-vous parti ?',
      'Quelles personnes étaient présentes ? Comment les connaissez-vous ?',
      'Quel a été votre rôle dans les événements décrits ?',
      'Que s’est-il passé juste avant les faits ?',
      'Que s’est-il passé juste après ?',
      'Y a-t-il un point des faits que vous contestez ou souhaitez préciser ?',
      'Avez-vous agi seul ou avec d’autres personnes ? Précisez ce que vous avez constaté.',
      'Comment expliquez-vous les éléments qui vous mettent en cause ?',
      'Avez-vous échangé des messages ou des appels en lien avec les faits ?',
      'Existe-t-il des images, documents ou autres éléments utiles à vérifier ?',
      'Avez-vous été blessé ou subi un dommage pendant les événements ?',
      'Souhaitez-vous ajouter un élément à votre déclaration ?'
    ]
  },
  temoin: {
    label: 'Témoin',
    questions: [
      'Que pouvez-vous relater de ce que vous avez personnellement vu ou entendu ?',
      'Où vous trouviez-vous lorsque les faits se sont déroulés ?',
      'À quelle distance étiez-vous et votre vue était-elle dégagée ?',
      'Pendant combien de temps avez-vous observé la scène ?',
      'À quel moment avez-vous remarqué les faits ?',
      'Quelles personnes avez-vous vues ? Pouvez-vous les décrire ?',
      'Avez-vous reconnu quelqu’un ? Sur quels éléments fondez-vous cette reconnaissance ?',
      'Quels gestes ou paroles avez-vous personnellement observés ?',
      'Dans quel ordre les événements se sont-ils déroulés ?',
      'Avez-vous entendu des échanges ? Quels mots avez-vous retenus ?',
      'Avez-vous parlé des faits avec quelqu’un avant cette audition ?',
      'Connaissez-vous les personnes concernées ? Depuis quand et dans quel cadre ?',
      'Avez-vous un lien ou un différend avec l’une des personnes concernées ?',
      'Avez-vous pris des photos, vidéos ou notes au moment des faits ?',
      'Y a-t-il un autre élément que vous souhaitez porter à notre connaissance ?'
    ]
  },
  victime: {
    label: 'Victime',
    questions: [
      'Pouvez-vous décrire les faits tels que vous les avez vécus ?',
      'Quand et où les faits se sont-ils produits ?',
      'Que faisiez-vous juste avant les faits ?',
      'Comment les événements ont-ils commencé et comment se sont-ils terminés ?',
      'Avez-vous vu ou reconnu la ou les personnes impliquées ? Décrivez-les.',
      'Connaissiez-vous ces personnes avant les faits ?',
      'Quels gestes, paroles ou comportements avez-vous constatés ?',
      'Y avait-il des témoins ? Comment peut-on les identifier ?',
      'Avez-vous subi des blessures ou ressenti des douleurs ? Lesquelles ?',
      'Avez-vous consulté un professionnel de santé ou reçu des soins ?',
      'Quels biens ou effets ont été perdus, pris ou endommagés ?',
      'Pouvez-vous préciser leur nature, leur valeur ou leurs caractéristiques ?',
      'Avez-vous conservé des justificatifs, photos, messages ou certificats utiles ?',
      'Avez-vous déjà signalé ces faits ou contacté un service de secours ?',
      'Quelles conséquences les faits ont-ils eues pour vous depuis ?',
      'Souhaitez-vous être informé(e) de la suite donnée à votre déclaration ?'
    ]
  }
};

const contexts = [
  {
    name: 'vente ou trafic de stupéfiants',
    match: /\b(stup(?:e?fiants?)?|drogue?s?|cannabis|coke|cocaine|h[eé]ro[iï]ne|meth|ecstasy|mdma|deal|dealer|trafic|vente de stup)\b/i,
    questions: {
      mis_en_cause: [
        'Avez-vous été en possession de produits pouvant être des stupéfiants ? Décrivez-les et précisez où ils se trouvaient.',
        'Avez-vous acheté, vendu, remis ou reçu de tels produits ? Décrivez chaque échange dont vous vous souvenez.',
        'À qui ces produits étaient-ils destinés et comment les personnes concernées étaient-elles mises en contact ?',
        'Des paiements ont-ils eu lieu ? Précisez les montants, moyens utilisés et personnes présentes.',
        'Avez-vous utilisé des messages, appels ou comptes en ligne pour organiser ces échanges ?',
        'D’où provenaient les produits et que savez-vous de leur nature ou de leur quantité ?'
      ],
      temoin: [
        'Avez-vous personnellement observé une remise de produit ou d’argent ? Décrivez ce que vous avez vu.',
        'Avez-vous entendu des échanges évoquant des produits, quantités, prix ou rendez-vous ?',
        'Avez-vous vu des emballages ou produits ? Décrivez leur apparence sans en déduire leur nature.',
        'À quelle fréquence et dans quelles circonstances avez-vous observé ces rencontres ?'
      ],
      victime: [
        'Avez-vous été sollicité(e), contraint(e) ou exposé(e) à une remise de produits ? Racontez les circonstances.',
        'Avez-vous remis de l’argent ou reçu un produit ? Précisez ce que vous avez personnellement constaté.',
        'Quels échanges ou messages liés à ces faits avez-vous conservés ?',
        'Avez-vous subi une pression, une menace ou un préjudice lié à ces événements ?'
      ]
    }
  },
  {
    name: 'vol ou tentative de vol de véhicule',
    match: /\b(vol(?:er|e|é)?|d[eé]rober|soustraire|tentative de vol)\b.{0,50}\b(v[ée]hicule|voiture|voiturette|vl|automobile|moto|scooter|utilitaire)\b|\b(v[ée]hicule|voiture|voiturette|vl|automobile|moto|scooter|utilitaire)\b.{0,50}\b(vol(?:er|e|é)?|d[eé]rober|soustraire|tentative de vol)\b/i,
    questions: {
      mis_en_cause: [
        'Quel lien avez-vous avec le véhicule concerné et son propriétaire ?',
        'Comment êtes-vous entré(e) en contact avec ce véhicule et que s’est-il passé ensuite ?',
        'Aviez-vous l’autorisation d’utiliser ou de déplacer le véhicule ? De qui et dans quelles circonstances ?',
        'Avez-vous pris les clés, forcé une serrure ou manipulé le véhicule ? Décrivez vos gestes.',
        'Où le véhicule a-t-il été déplacé et dans quel but ?',
        'Qui vous accompagnait ou vous a aidé, le cas échéant ?',
        'Que pouvez-vous expliquer au sujet des dommages ou objets retrouvés dans le véhicule ?'
      ],
      temoin: [
        'Avez-vous vu quelqu’un approcher, ouvrir, démarrer ou déplacer le véhicule ?',
        'Pouvez-vous décrire la personne, ses gestes, ses vêtements ou un éventuel moyen de transport ?',
        'Avez-vous relevé l’heure, la direction ou l’immatriculation du véhicule ?',
        'Avez-vous entendu un bruit ou vu une dégradation liée au véhicule ?'
      ],
      victime: [
        'À qui appartient le véhicule et qui était autorisé à l’utiliser ?',
        'Quand et où avez-vous vu le véhicule pour la dernière fois avant les faits ?',
        'Quand avez-vous constaté sa disparition ou sa dégradation ?',
        'Quelles sont sa marque, son modèle, sa couleur et son immatriculation ?',
        'Des clés, documents ou objets se trouvaient-ils dans le véhicule ?',
        'Avez-vous constaté des traces d’effraction ou d’autres dommages ?'
      ]
    }
  },
  {
    name: 'vol ou soustraction de biens',
    match: /\b(vol|voler|d[eé]rober|soustraction|cambriolage|larcin)\b/i,
    questions: {
      mis_en_cause: [
        'Comment expliquez-vous la présence ou la découverte de ces biens en votre possession ?',
        'Saviez-vous à qui appartenaient les biens et aviez-vous reçu l’autorisation de les prendre ?',
        'Quand et où avez-vous pris ou récupéré les biens ?',
        'Qu’avez-vous fait des biens après les événements ?',
        'Avez-vous agi avec une autre personne ou reçu une aide ?',
        'Avez-vous vendu, donné ou déplacé les biens ? À qui et quand ?'
      ],
      temoin: [
        'Avez-vous vu quelqu’un prendre, transporter ou remettre les biens ?',
        'Pouvez-vous décrire précisément les biens et la personne qui les manipulait ?',
        'Avez-vous vu comment la personne a accédé aux lieux ou quitté les lieux ?',
        'Avez-vous remarqué des traces ou objets déplacés après les faits ?'
      ],
      victime: [
        'Quels biens ont disparu ou ont été pris ? Décrivez-les et indiquez leur valeur estimée.',
        'Où se trouvaient-ils avant les faits et qui pouvait y accéder ?',
        'Quand les avez-vous vus pour la dernière fois puis quand avez-vous constaté leur disparition ?',
        'Disposez-vous de factures, numéros de série ou photos permettant de les identifier ?',
        'Avez-vous remarqué une entrée forcée, un accès inhabituel ou des dégradations ?'
      ]
    }
  },
  {
    name: 'violences ou menaces',
    match: /\b(violence?s?|frapper|frapp[eé]|coup?s?|agression|menace?s?|blessure?s?|bousculer|gifle?s?)\b/i,
    questions: {
      mis_en_cause: [
        'Décrivez les gestes et paroles que vous avez eus lors de l’altercation.',
        'Comment le différend a-t-il commencé et qu’est-ce qui a précédé les gestes ?',
        'Avez-vous touché ou tenté de toucher une personne ? De quelle manière ?',
        'Des blessures ont-elles été signalées ? Que pouvez-vous en dire ?',
        'Y a-t-il eu des menaces ou des propos échangés ? Lesquels, selon votre souvenir ?',
        'Comment l’altercation a-t-elle pris fin et qui est intervenu ?'
      ],
      temoin: [
        'Quels gestes avez-vous vus et dans quel ordre se sont-ils produits ?',
        'Quelles paroles avez-vous entendues ? Essayez de rapporter les termes dont vous vous souvenez.',
        'Qui a initié le contact physique, selon ce que vous avez personnellement observé ?',
        'Avez-vous vu des blessures ou une personne demander de l’aide ?',
        'Quelqu’un est-il intervenu pour séparer les personnes ?'
      ],
      victime: [
        'Quels gestes ou paroles avez-vous subis et combien de fois ?',
        'Où avez-vous été touché(e) et quelles douleurs ou blessures avez-vous ressenties ?',
        'Avez-vous reçu des soins ou fait constater vos blessures ? Quand et auprès de qui ?',
        'Des menaces ont-elles été formulées ? Pouvez-vous en préciser les termes et le contexte ?',
        'Y a-t-il eu des faits similaires auparavant ou des messages conservés à ce sujet ?'
      ]
    }
  },
  {
    name: 'escroquerie ou fraude',
    match: /\b(escroquerie|arnaque|fraude|faux|usurpation|paiement frauduleux|abus de confiance)\b/i,
    questions: {
      mis_en_cause: [
        'Quel accord ou échange aviez-vous avec la personne concernée ?',
        'Quelles informations lui avez-vous communiquées avant le paiement ou la remise du bien ?',
        'Avez-vous reçu de l’argent ou un bien ? Précisez la date, le montant et le moyen utilisé.',
        'Le bien ou service convenu a-t-il été fourni ? Si non, pour quelle raison ?',
        'Quels échanges ou justificatifs permettent de retracer la transaction ?',
        'Avez-vous utilisé un compte, une identité ou des coordonnées qui ne vous appartenaient pas ?'
      ],
      temoin: [
        'Avez-vous assisté aux échanges ou à la transaction ? Décrivez ce que vous avez vu.',
        'Avez-vous entendu des engagements ou informations donnés avant le paiement ?',
        'Avez-vous vu un transfert d’argent, une remise de bien ou des documents ?',
        'Quels messages, reçus ou autres éléments avez-vous personnellement consultés ?'
      ],
      victime: [
        'Comment avez-vous été mis(e) en contact avec la personne ou l’offre concernée ?',
        'Quelles informations vous ont été présentées avant que vous acceptiez ?',
        'Quel montant ou bien avez-vous remis, à quelle date et par quel moyen ?',
        'Qu’aviez-vous convenu de recevoir en échange et qu’avez-vous effectivement reçu ?',
        'Avez-vous conservé l’annonce, les messages, reçus ou coordonnées utilisés ?',
        'Avez-vous tenté de reprendre contact ou d’obtenir un remboursement ? Quelle réponse avez-vous reçue ?'
      ]
    }
  }
];

const followUps = {
  mis_en_cause: [
    'Quel était votre objectif au moment des faits ?',
    'Avez-vous pris une décision particulière pendant les événements ? Expliquez laquelle.',
    'Quels moyens avez-vous utilisés pour vous rendre sur place ou en repartir ?',
    'Avez-vous parlé des faits avec une autre personne ensuite ? Quand et dans quelles circonstances ?',
    'Votre version a-t-elle évolué depuis les faits ? Pour quelle raison ?',
    'Y avait-il un différend ou un événement antérieur entre les personnes concernées ?',
    'Avez-vous connaissance d’éléments qui pourraient confirmer ou contredire votre version ?',
    'Pouvez-vous situer les faits à l’aide d’un repère horaire ou d’un événement précis ?',
    'Certains éléments de votre déclaration reposent-ils sur ce qu’une autre personne vous a raconté ?',
    'Y a-t-il un point que vous ne pouvez pas confirmer avec certitude ?',
    'Qui pourrait apporter des précisions sur les circonstances que vous décrivez ?',
    'Avez-vous d’autres documents ou objets en lien avec les faits ?',
    'Souhaitez-vous corriger ou compléter une réponse donnée au cours de l’audition ?',
    'Avez-vous compris les questions et souhaitez-vous faire une pause avant de poursuivre ?',
    'Y a-t-il une précision importante qui ne vous a pas encore été demandée ?'
  ],
  temoin: [
    'La scène s’est-elle déroulée sans interruption ou avez-vous perdu de vue les personnes ?',
    'Quelles conditions d’éclairage, de météo ou de bruit pouvaient affecter votre observation ?',
    'Avez-vous noté l’heure sur un appareil ou vous fondez-vous sur une estimation ?',
    'Quels détails vous permettent de distinguer les personnes que vous avez vues ?',
    'Avez-vous vu un véhicule ou un autre moyen de déplacement ? Décrivez-le.',
    'Votre récit comprend-il des éléments que vous n’avez pas observés directement ?',
    'Quand avez-vous parlé pour la première fois des faits et à qui ?',
    'Avez-vous consulté des photos, vidéos ou publications au sujet des faits depuis ?',
    'Votre souvenir a-t-il changé ou certains détails sont-ils devenus moins certains avec le temps ?',
    'Avez-vous pris des notes au moment des faits ou peu après ?',
    'Une personne présente peut-elle confirmer votre emplacement ou ce que vous avez observé ?',
    'Avez-vous entendu des propos avant ou après la scène qui éclairent son contexte ?',
    'Avez-vous remarqué si les personnes se connaissaient ou se parlaient ?',
    'Y a-t-il une partie de la scène que vous n’avez pas pu voir ou entendre ?',
    'Souhaitez-vous préciser le degré de certitude de l’un des éléments de votre récit ?'
  ],
  victime: [
    'Comment avez-vous constaté les faits et quelles ont été vos premières démarches ?',
    'À qui avez-vous parlé des faits juste après leur découverte ?',
    'Avez-vous identifié des lieux équipés de caméras ou des personnes susceptibles d’avoir observé la scène ?',
    'Avez-vous conservé les originaux des messages, photos ou documents en lien avec les faits ?',
    'Avez-vous subi une perte financière ou des frais ? Pouvez-vous les détailler ?',
    'Avez-vous dû modifier vos habitudes ou prendre des mesures de protection depuis les faits ?',
    'Une personne peut-elle confirmer votre présence ou votre état au moment des faits ?',
    'Y avait-il eu un contact ou un différend avec la personne concernée avant les faits ?',
    'Avez-vous constaté de nouveaux contacts ou comportements depuis les événements ?',
    'Certains éléments de votre déclaration vous ont-ils été rapportés par quelqu’un d’autre ?',
    'Avez-vous déjà signalé des faits similaires concernant la même personne ou le même lieu ?',
    'Y a-t-il un élément matériel que vous souhaitez remettre ou faire examiner ?',
    'Quelles démarches restent à effectuer pour évaluer précisément votre préjudice ?',
    'Y a-t-il un point de votre récit dont l’heure ou le déroulement reste approximatif ?',
    'Souhaitez-vous apporter une précision sur les conséquences des faits pour votre quotidien ?'
  ]
};

function makeQuestions(roleKey, facts, count) {
  const role = roles[roleKey];
  const context = contexts.find(item => item.match.test(facts));
  const contextual = context?.questions[roleKey] || [];
  const questions = [...contextual, ...role.questions, ...followUps[roleKey]];
  const unique = [...new Set(questions)];
  return { context, questions: unique.slice(0, count) };
}

async function generateNextQuestion(roleKey, caseDetails, history, questionNumber, totalQuestions) {
  const role = roles[roleKey];
  const outputText = await requestAI(
    [
      'Tu aides à conduire une audition en français en proposant une seule question à la fois.',
      'La prochaine question doit tenir compte précisément des faits et des réponses déjà recueillies. Elle doit approfondir un détail nouveau ou clarifier une réponse précédente.',
      'Formule une question ouverte, neutre, compréhensible et directement adaptée au contexte.',
      'Respecte strictement le statut indiqué. Pour un témoin, distingue ce qu’il a observé de ce qui lui a été rapporté. Pour une victime, explore les faits et le préjudice. Pour une personne mise en cause, recueille sa version sans présumer sa culpabilité.',
      'N’invente aucun fait, nom, preuve ou détail absent du récit. Ne suggère pas les réponses et ne répète pas une question déjà posée.',
      `C’est la question ${questionNumber} sur ${totalQuestions}. Retourne une seule question, sans introduction ni conclusion.`
    ].join(' '),
    JSON.stringify({
      statut: role.label,
      faits: caseDetails,
      questions_deja_posees: history.map(item => item.question),
      questions_et_reponses_precedentes: history,
      format_attendu: 'Un objet JSON avec une propriété question contenant une seule chaîne.'
    }),
    {
      name: 'question_audition',
      schema: {
        type: 'object',
        properties: { question: { type: 'string' } },
        required: ['question'],
        additionalProperties: false
      }
    }
  );
  if (!outputText) return null;
  const parsed = JSON.parse(outputText);
  if (typeof parsed.question !== 'string' || !parsed.question.trim()) {
    throw new Error('La réponse de l’IA ne contient pas de question valide.');
  }
  return parsed.question.trim();
}

async function requestAI(instructions, input, jsonSchema = null) {
  if (aiUnavailableReason) return null;
  const provider = process.env.AI_PROVIDER || (process.env.GROQ_API_KEY ? 'groq' : 'openai');
  const apiKey = provider === 'groq' ? process.env.GROQ_API_KEY : process.env.OPENAI_API_KEY;
  if (!apiKey) {
    aiUnavailableReason = 'missing_key';
    return null;
  }

  const groq = provider === 'groq';
  const requestBody = groq
    ? {
        model: process.env.AI_MODEL || 'openai/gpt-oss-20b',
        messages: [
          { role: 'system', content: instructions },
          { role: 'user', content: input }
        ],
        ...(jsonSchema ? {
          response_format: {
            type: 'json_schema',
            json_schema: { name: jsonSchema.name, strict: true, schema: jsonSchema.schema }
          }
        } : {})
      }
    : {
        model: process.env.OPENAI_MODEL || 'gpt-6.2-sol',
        store: false,
        instructions,
        input,
        ...(jsonSchema ? {
          text: {
            format: {
              type: 'json_schema',
              name: jsonSchema.name,
              strict: true,
              schema: jsonSchema.schema
            }
          }
        } : {})
      };

  const endpoint = groq
    ? 'https://api.groq.com/openai/v1/chat/completions'
    : 'https://api.openai.com/v1/responses';
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    signal: AbortSignal.timeout(45000),
    body: JSON.stringify(requestBody)
  });
  if (!response.ok) {
    const details = await response.text();
    throw new Error(`${provider} API (${response.status}) : ${details.slice(0, 500)}`);
  }

  const payload = await response.json();
  if (groq) return payload.choices?.[0]?.message?.content?.trim() || null;
  return (payload.output || [])
    .flatMap(item => item.content || [])
    .filter(item => item.type === 'output_text')
    .map(item => item.text)
    .join('')
    .trim() || null;
}

function rememberAIError(error) {
  const message = String(error?.message || error);
  if (/credit_balance_exhausted|insufficient_quota/i.test(message)) {
    aiUnavailableReason = 'no_credits';
  }
}

async function generateFinalReport(session) {
  return requestAI(
    [
      'Rédige en français un compte rendu final, clair et factuel, d’une audition.',
      'Résume uniquement les faits communiqués et les réponses réellement données. Distingue les faits déclarés des éléments à vérifier.',
      'Ne conclus pas à la culpabilité, ne donne pas de qualification juridique et n’invente aucun détail.',
      'Signale explicitement les points restés sans réponse ou incertains. Reste neutre et concis.'
    ].join(' '),
    JSON.stringify({
      statut: roles[session.roleKey].label,
      contexte_initial: session.facts,
      echanges: session.history
    })
  );
}

function splitMessage(message, maxLength = 1800) {
  const pages = [];
  while (message.length > maxLength) {
    let splitAt = message.lastIndexOf('\n', maxLength);
    if (splitAt < 1) splitAt = maxLength;
    pages.push(message.slice(0, splitAt));
    message = message.slice(splitAt).trimStart();
  }
  if (message) pages.push(message);
  return pages;
}

function questionPrompt(session, usedFallback = false) {
  const questionNumber = session.history.length + 1;
  const fallbackMessage = aiUnavailableReason === 'no_credits'
    ? 'IA indisponible : crédits API épuisés. Question de secours locale ; elle ne tient pas compte des réponses précédentes.'
    : aiUnavailableReason === 'missing_key'
      ? 'IA non configurée : ajoute une clé GROQ_API_KEY dans .env pour activer les questions adaptées.'
      : 'IA momentanément indisponible : question de secours locale.';
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`pva_answer:${session.id}:${questionNumber}`)
      .setLabel('Répondre')
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId(`pva_cancel:${session.id}`)
      .setLabel('Annuler le PVA')
      .setStyle(ButtonStyle.Secondary)
  );
  return {
    content: `**PVA — ${roles[session.roleKey].label} — Question ${questionNumber}/${session.totalQuestions}**\n\n${session.currentQuestion}${usedFallback ? `\n\n_${fallbackMessage}_` : ''}`,
    components: [row]
  };
}

function normalizedQuestion(question) {
  return question.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

function nextLocalQuestion(session) {
  const { questions } = makeQuestions(session.roleKey, session.facts, session.totalQuestions);
  const asked = new Set(session.history.map(item => normalizedQuestion(item.question)));
  return questions.find(question => !asked.has(normalizedQuestion(question)))
    || 'Souhaitez-vous préciser un autre élément des faits qui n’a pas encore été abordé ?';
}

const commands = [
  new SlashCommandBuilder()
    .setName('audition')
    .setDescription('Ouvrir le formulaire de préparation d’une audition')
].map(command => command.toJSON());

client.once('ready', () => {
  console.log(`AUDITION BOT connecté : ${client.user.tag}`);
});

client.on('interactionCreate', async interaction => {
  if (interaction.isChatInputCommand() && interaction.commandName === 'audition') {
    const panel = new EmbedBuilder()
      .setColor(0x263b68)
      .setTitle('Préparation d’un procès-verbal d’audition')
      .setDescription('Prépare une série de questions adaptée au statut de la personne et aux faits décrits.\n\nClique sur le bouton ci-dessous pour ouvrir le formulaire.');
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('audition_start')
        .setLabel('Commencer un PVA')
        .setStyle(ButtonStyle.Primary)
    );

    await interaction.reply({ embeds: [panel], components: [row] });
    return;
  }

  if (interaction.isButton() && interaction.customId === 'audition_start') {
    const modal = new ModalBuilder()
      .setCustomId('audition_form')
      .setTitle('Préparer une audition')
      .addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('statut')
            .setLabel('Statut : mise en cause, témoin ou victime')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('Ex. témoin')
            .setMaxLength(30)
            .setRequired(true)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('faits')
            .setLabel('Faits et contexte')
            .setStyle(TextInputStyle.Paragraph)
            .setPlaceholder('Décris les faits utiles à l’audition')
            .setMaxLength(1000)
            .setRequired(true)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('nombre')
            .setLabel('Nombre de questions (15 à 30)')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('20')
            .setValue('20')
            .setMinLength(2)
            .setMaxLength(2)
            .setRequired(true)
        )
      );

    await interaction.showModal(modal);
    return;
  }

  if (interaction.isButton() && interaction.customId.startsWith('pva_cancel:')) {
    const [, sessionId] = interaction.customId.split(':');
    const session = auditionSessions.get(interaction.user.id);
    if (!session || session.id !== sessionId) {
      await interaction.reply({ content: 'Ce PVA n’est plus actif.', ephemeral: true });
      return;
    }
    auditionSessions.delete(interaction.user.id);
    await interaction.reply({ content: 'PVA annulé. Tu peux en démarrer un nouveau avec `/audition`.', ephemeral: true });
    return;
  }

  if (interaction.isButton() && interaction.customId.startsWith('pva_answer:')) {
    const [, sessionId, rawQuestionNumber] = interaction.customId.split(':');
    const questionNumber = Number(rawQuestionNumber);
    const session = auditionSessions.get(interaction.user.id);
    if (!session || session.id !== sessionId || questionNumber !== session.history.length + 1) {
      await interaction.reply({ content: 'Cette question n’est plus active. Relance `/audition` pour commencer un nouveau PVA.', ephemeral: true });
      return;
    }

    const modal = new ModalBuilder()
      .setCustomId(`pva_reply:${session.id}:${questionNumber}`)
      .setTitle(`Réponse à la question ${questionNumber}`)
      .addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('reponse')
            .setLabel('Votre réponse')
            .setStyle(TextInputStyle.Paragraph)
            .setPlaceholder(session.currentQuestion.slice(0, 100))
            .setMaxLength(1500)
            .setRequired(true)
        )
      );
    await interaction.showModal(modal);
    return;
  }

  if (!interaction.isModalSubmit()) return;

  if (interaction.customId === 'audition_form') {
    const rawRole = interaction.fields.getTextInputValue('statut').trim().toLocaleLowerCase('fr');
    const normalizedRole = rawRole.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const roleAliases = {
      'mise en cause': 'mis_en_cause',
      'mis en cause': 'mis_en_cause',
      'temoin': 'temoin',
      'victime': 'victime'
    };
    const roleKey = roleAliases[normalizedRole];
    if (!roleKey) {
      await interaction.reply({
        content: 'Statut non reconnu. Indique « mise en cause », « témoin » ou « victime », puis relance `/audition`.',
        ephemeral: true
      });
      return;
    }

    const facts = interaction.fields.getTextInputValue('faits').trim();
    const count = Number(interaction.fields.getTextInputValue('nombre').trim());
    if (!Number.isInteger(count) || count < 15 || count > 30) {
      await interaction.reply({
        content: 'Le nombre doit être compris entre 15 et 30. Relance `/audition` pour ouvrir un nouveau formulaire.',
        ephemeral: true
      });
      return;
    }
    if (auditionSessions.has(interaction.user.id)) {
      await interaction.reply({
        content: 'Tu as déjà un PVA en cours. Termine-le avant d’en commencer un autre.',
        ephemeral: true
      });
      return;
    }

    await interaction.deferReply({ ephemeral: true });
    const session = {
      id: randomUUID(),
      roleKey,
      facts,
      totalQuestions: count,
      history: [],
      currentQuestion: ''
    };
    auditionSessions.set(interaction.user.id, session);

    let usedFallback = false;
    try {
      session.currentQuestion = await generateNextQuestion(roleKey, facts, [], 1, count);
    } catch (error) {
      rememberAIError(error);
      console.error('Génération IA indisponible :', error.stack || error.message);
    }
    if (!session.currentQuestion) {
      session.currentQuestion = makeQuestions(roleKey, facts, count).questions[0];
      usedFallback = true;
    }
    await interaction.editReply(questionPrompt(session, usedFallback));
    return;
  }

  if (!interaction.customId.startsWith('pva_reply:')) return;

  const [, sessionId, rawQuestionNumber] = interaction.customId.split(':');
  const questionNumber = Number(rawQuestionNumber);
  const session = auditionSessions.get(interaction.user.id);
  if (!session || session.id !== sessionId || questionNumber !== session.history.length + 1) {
    await interaction.reply({ content: 'Cette audition n’est plus active. Relance `/audition` pour commencer un nouveau PVA.', ephemeral: true });
    return;
  }

  const answer = interaction.fields.getTextInputValue('reponse').trim();
  if (!answer) {
    await interaction.reply({ content: 'La réponse ne peut pas être vide.', ephemeral: true });
    return;
  }

  session.history.push({ question: session.currentQuestion, reponse: answer });
  await interaction.deferReply({ ephemeral: true });

  if (session.history.length >= session.totalQuestions) {
    auditionSessions.delete(interaction.user.id);
    let aiReport = null;
    try {
      aiReport = await generateFinalReport(session);
    } catch (error) {
      rememberAIError(error);
      console.error('Génération du compte rendu IA impossible :', error.message);
    }

    const report = [
      'COMPTE RENDU FINAL D’AUDITION',
      `Statut : ${roles[session.roleKey].label}`,
      `Faits communiqués au départ : ${session.facts}`,
      '',
      'SYNTHÈSE',
      aiReport || (aiUnavailableReason === 'no_credits'
        ? 'La synthèse narrative par IA n’a pas pu être générée, car le compte API n’a plus de crédits. La retranscription complète des déclarations figure ci-dessous.'
        : 'La synthèse narrative par IA n’a pas pu être générée. La retranscription complète des déclarations figure ci-dessous.'),
      '',
      'RETRANSCRIPTION DES QUESTIONS ET RÉPONSES',
      ...session.history.flatMap((item, index) => [
        `Question ${index + 1} : ${item.question}`,
        `Réponse : ${item.reponse}`,
        ''
      ])
    ].join('\n');
    const file = new AttachmentBuilder(Buffer.from(report, 'utf8'), { name: 'compte-rendu-pva.txt' });
    await interaction.editReply({
      content: `PVA terminé : ${session.totalQuestions} questions ont été posées. ${aiReport ? 'Le compte rendu final est joint en privé.' : 'La retranscription est jointe en privé ; la synthèse IA est indisponible.'}`,
      files: [file],
      components: []
    });
    return;
  }

  const nextQuestionNumber = session.history.length + 1;
  let usedFallback = false;
  try {
    session.currentQuestion = await generateNextQuestion(
      session.roleKey,
      session.facts,
      session.history,
      nextQuestionNumber,
      session.totalQuestions
    );
  } catch (error) {
    rememberAIError(error);
    console.error('Génération IA indisponible :', error.stack || error.message);
  }
  const alreadyAsked = new Set(session.history.map(item => normalizedQuestion(item.question)));
  if (session.currentQuestion && alreadyAsked.has(normalizedQuestion(session.currentQuestion))) {
    console.error('L’IA a renvoyé une question déjà posée ; utilisation d’une question de repli différente.');
    session.currentQuestion = null;
  }
  if (!session.currentQuestion) {
    session.currentQuestion = nextLocalQuestion(session);
    usedFallback = true;
  }
  await interaction.editReply(questionPrompt(session, usedFallback));
});

const token = process.env.DISCORD_TOKEN;
const clientId = process.env.CLIENT_ID;
const guildId = process.env.GUILD_ID;

if (!token || !clientId) {
  console.error('Variables DISCORD_TOKEN et CLIENT_ID manquantes.');
  process.exit(1);
}

const rest = new REST({ version: '10' }).setToken(token);

(async () => {
  try {
    const commandRoute = guildId
      ? Routes.applicationGuildCommands(clientId, guildId)
      : Routes.applicationCommands(clientId);
    await rest.put(commandRoute, { body: commands });
    await client.login(token);
  } catch (error) {
    console.error('Échec du démarrage du bot :', error);
    process.exit(1);
  }
})();
