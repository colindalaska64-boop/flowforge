import { Archivo } from "next/font/google";
import CopyrightYear from "@/components/CopyrightYear";
import Logo from "@/components/Logo";
import Phrase from "@/components/accueil/Phrase";
import Tarifs from "@/components/accueil/Tarifs";
import { FAQ, PLANS } from "@/lib/faitsLoopflo";
import "./accueil.css";

/**
 * Page d'accueil.
 *
 * L'idée tient en une phrase, au sens propre : le visiteur compose son
 * automatisation en français et voit la ligne de blocs qui en sort. Le reste de
 * la page est volontairement plat : des listes, un tableau, pas de cartes.
 *
 * Règle de contenu : aucun chiffre d'usage inventé. Les quotas et la FAQ
 * viennent de lib/faitsLoopflo, les blocs de l'éditeur.
 *
 * Rendue côté serveur ; seules la phrase et la grille tarifaire sont
 * interactives (components/accueil).
 */

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], display: "swap" });

const CONTACT = "loopflo.contact@gmail.com";

const MENU = [
  ["Comment ça marche", "#fonctionnalites"],
  ["Modèles", "#templates"],
  ["Tarifs", "#pricing"],
  ["Questions", "#faq"],
];

/** Les blocs de l'éditeur, dans ses catégories. */
const BLOCS = [
  { titre: "Ça démarre avec", liste: ["Webhook", "Un horaire", "Slack", "GitHub", "Flux RSS", "Typeform"] },
  {
    titre: "Ça agit dans",
    large: true,
    liste: [
      "Gmail", "Google Sheets", "Google Calendar", "Notion", "Airtable", "Slack", "Discord", "Telegram",
      "WhatsApp", "SMS", "Stripe", "HubSpot", "LinkedIn", "Twitter / X", "Instagram", "TikTok", "YouTube",
      "Requête HTTP",
    ],
  },
  { titre: "Ça décide avec", liste: ["Condition", "Boucle", "Délai", "Transformer"] },
  { titre: "L’IA peut", liste: ["Filtrer", "Écrire un texte", "Créer une image", "Créer une voix", "Répondre aux emails"] },
];

const MODELES = [
  { phrase: "Quand un webhook arrive, envoie-moi un email.", blocs: "Webhook, Gmail" },
  { phrase: "À chaque nouveau lead, garde une trace dans Google Sheets.", blocs: "Webhook, Google Sheets" },
  { phrase: "Tous les matins à 9 h, fais écrire un rapport par l’IA et envoie-le.", blocs: "Planifié, Générer texte, Gmail" },
];

const QUESTIONS = [
  "Faut-il savoir coder pour utiliser Loopflo ?",
  "Qu'est-ce que Kixi ?",
  "Quelle est la différence entre Loopflo et Make ou Zapier ?",
  "Loopflo est-il gratuit ?",
  "Où sont hébergées les données ?",
  "Loopflo est-il conforme au RGPD ?",
];

const PIED = [
  ["Tarifs", "/pricing"], ["À propos", "/a-propos"], ["FAQ", "/faq"], ["Loopflo en bref", "/ia"], ["Contact", "/contact"],
  ["Mentions légales", "/mentions-legales"], ["Confidentialité", "/confidentialite"], ["CGU", "/cgu"], ["CGV", "/cgv"], ["Cookies", "/cookies"],
];

export default function Accueil() {
  return (
    <div className={`acc ${archivo.className}`}>
      <div className="acc-haut">
        <header className="acc-nav">
          <Logo />
          <nav aria-label="Navigation principale">
            {MENU.map(([nom, lien]) => <a key={lien} href={lien}>{nom}</a>)}
          </nav>
          <div className="acc-compte">
            <a href="/login">Connexion</a>
            <a href="/register" className="acc-bouton acc-petit">Créer un compte</a>
          </div>
          <details className="acc-menu">
            <summary>Menu</summary>
            <nav aria-label="Navigation mobile">
              {MENU.map(([nom, lien]) => <a key={lien} href={lien}>{nom}</a>)}
              <a href="/login">Connexion</a>
              <a href="/register">Créer un compte</a>
            </nav>
          </details>
        </header>

        <section className="acc-hero">
          <h1>Automatisez vos tâches en écrivant une phrase.</h1>
          <Phrase />
          <div className="acc-appel">
            <a href="/register" className="acc-bouton">Créer un compte gratuit</a>
            <p>Changez les mots encadrés pour essayer. Le plan gratuit ne demande pas de carte bancaire.</p>
          </div>
        </section>
      </div>

      <main>
        <section id="fonctionnalites" className="acc-section acc-etapes">
          <h2>Vous gardez la main du début à la fin</h2>
          <ol>
            <li>
              <h3>Décrivez</h3>
              <p>Écrivez à Kixi, l’assistant de Loopflo, ce que vous voulez voir arriver. Il pose les blocs et les relie.</p>
            </li>
            <li>
              <h3>Corrigez</h3>
              <p>Tout reste modifiable dans l’éditeur. Glissez un bloc, changez un réglage, ajoutez une condition. Vous pouvez aussi tout construire sans l’IA.</p>
            </li>
            <li>
              <h3>Vérifiez</h3>
              <p>Chaque passage est noté, étape par étape. Quand l’une d’elles échoue, vous voyez laquelle et pourquoi.</p>
            </li>
          </ol>

          <table className="acc-journal">
            <caption>Exemple d’historique pour un workflow à trois blocs</caption>
            <thead>
              <tr><th scope="col">Heure</th><th scope="col">Typeform</th><th scope="col">Google Sheets</th><th scope="col">Slack</th></tr>
            </thead>
            <tbody>
              <tr><td>09:12</td><td>Réussi</td><td>Réussi</td><td>Réussi</td></tr>
              <tr><td>10:47</td><td>Réussi</td><td>Réussi</td><td>Réussi</td></tr>
              <tr><td>11:03</td><td>Réussi</td><td className="acc-erreur">Erreur : feuille introuvable</td><td className="acc-ignore">Ignoré</td></tr>
            </tbody>
          </table>
        </section>

        <section className="acc-blocs" aria-labelledby="titre-blocs">
          <div className="acc-section">
            <h2 id="titre-blocs">Tout ce que vous pouvez relier</h2>
            <div className="acc-index">
              {BLOCS.map(g => (
                <div key={g.titre} className={g.large ? "acc-large" : undefined}>
                  <h3>{g.titre}</h3>
                  <ul>{g.liste.map(b => <li key={b}>{b}</li>)}</ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="templates" className="acc-section acc-modeles">
          <div>
            <h2>Ou partez d’un modèle</h2>
            <p>Importez un workflow déjà monté, branchez vos comptes, lancez-le. Vous pouvez aussi publier les vôtres.</p>
            <p>
              <a href="/dashboard/templates">Voir tous les modèles</a>
              <a href="/dashboard/templates/publish">Publier un modèle</a>
            </p>
          </div>
          <ul>
            {MODELES.map(m => (
              <li key={m.phrase}><strong>{m.phrase}</strong><span>{m.blocs}</span></li>
            ))}
          </ul>
        </section>

        <section id="pricing" className="acc-section">
          <h2>Tarifs</h2>
          <p className="acc-intro">Une exécution, c’est un passage complet de votre workflow, quel que soit son nombre de blocs.</p>
          <Tarifs plans={PLANS} />
        </section>

        <section id="faq" className="acc-section acc-faq">
          <h2>Questions</h2>
          <div>
            {FAQ.filter(f => QUESTIONS.includes(f.q)).map(f => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.r}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer id="contact" className="acc-pied">
        <div className="acc-section">
          <h2>Une question, un bug, une idée&nbsp;?</h2>
          <p className="acc-contact">
            <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
            <a href={`mailto:${CONTACT}?subject=Bug%20Loopflo`}>Signaler un bug</a>
          </p>
          <div className="acc-bas">
            <Logo size="sm" variante="blanc" />
            <nav aria-label="Pied de page">
              {PIED.map(([nom, lien]) => <a key={lien} href={lien}>{nom}</a>)}
            </nav>
            <p>© <CopyrightYear /> Loopflo</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
