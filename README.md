# Bot Discord PVA

Bot Discord en Node.js pour préparer une audition question par question.

## Fonctionnalités

- La commande `/audition` affiche un panneau public avec le bouton **Commencer un PVA**.
- Le formulaire recueille le statut, le contexte et le nombre de questions (15 à 30).
- Le bot pose les questions une par une et adapte la question suivante aux réponses précédentes lorsque l’API IA est configurée.
- Les réponses et le compte rendu final sont envoyés en privé à la personne qui a lancé l’audition.
- Si l’IA est indisponible, le bot utilise une liste de questions locales et indique que celles-ci ne sont pas adaptées aux réponses.

## Installation

Prérequis : Node.js 18 ou ultérieur.

```powershell
npm install
Copy-Item .env.example .env
```

Renseigner ensuite les identifiants Discord et la clé IA dans `.env` :

- `DISCORD_TOKEN` : token du bot Discord.
- `CLIENT_ID` : identifiant de l’application Discord.
- `GUILD_ID` : identifiant du serveur Discord (enregistrement de commande limité à ce serveur).
- `AI_PROVIDER` : `groq` ou `openai`.
- `GROQ_API_KEY` et `AI_MODEL` : configuration Groq par défaut.
- Pour OpenAI, utiliser `AI_PROVIDER=openai`, `OPENAI_API_KEY` et `OPENAI_MODEL`.

Lancer le bot :

```powershell
npm start
```

La clé `.env` est ignorée par Git. Ne jamais ajouter de clé API ou de token Discord au dépôt.

Les faits d’audition transmis au bot sont envoyés au fournisseur IA configuré pour générer les questions et le compte rendu. Éviter les renseignements personnels identifiants lorsque cela n’est pas nécessaire.
