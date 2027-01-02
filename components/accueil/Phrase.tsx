"use client";

import { useId, useState } from "react";

/**
 * La phrase à trous de l'accueil.
 *
 * Trois morceaux se choisissent, et la ligne dessinée en dessous montre les
 * blocs que Loopflo enchaîne pour cette phrase. Les noms et descriptions de
 * blocs sont ceux de l'éditeur (app/dashboard/workflows/new/page.tsx) : ne rien
 * proposer ici qui n'y existe pas.
 */

type Choix = { texte: string; bloc: string; role: string };

const DECLENCHEURS: Choix[] = [
  { texte: "un formulaire Typeform est rempli", bloc: "Typeform", role: "Nouveau formulaire soumis" },
  { texte: "un flux RSS publie un article", bloc: "RSS Feed", role: "Nouveau contenu RSS" },
  { texte: "un message arrive sur Slack", bloc: "Slack Event", role: "Nouveau message Slack" },
  { texte: "il se passe quelque chose sur GitHub", bloc: "GitHub", role: "Événement GitHub" },
  { texte: "mon site appelle un webhook", bloc: "Webhook", role: "Requête HTTP entrante" },
];

const ACTIONS: Choix[] = [
  { texte: "ajoute une ligne dans Google Sheets", bloc: "Google Sheets", role: "Ajouter une ligne" },
  { texte: "crée une page dans Notion", bloc: "Notion", role: "Créer une page" },
  { texte: "crée un contact dans HubSpot", bloc: "HubSpot", role: "Créer un contact" },
  { texte: "ajoute une entrée dans Airtable", bloc: "Airtable", role: "Ajouter une entrée" },
  { texte: "fais rédiger un résumé par l’IA", bloc: "Générer texte", role: "Créer du contenu IA" },
];

const SUITES: Choix[] = [
  { texte: "préviens-moi sur Slack", bloc: "Slack", role: "Envoyer un message" },
  { texte: "envoie un email avec Gmail", bloc: "Gmail", role: "Envoyer un email" },
  { texte: "écris à l’équipe sur Discord", bloc: "Discord", role: "Envoyer un message" },
  { texte: "envoie-moi un Telegram", bloc: "Telegram", role: "Envoyer un message" },
];

function Trou({
  nom,
  ponctuation = "",
  options,
  valeur,
  onChange,
}: {
  nom: string;
  /** Dans le trou, sinon elle peut se retrouver seule en début de ligne. */
  ponctuation?: string;
  options: Choix[];
  valeur: number;
  onChange: (i: number) => void;
}) {
  const id = useId();
  return (
    <span className="acc-trou">
      {/* Le texte visible donne sa largeur au trou ; le vrai <select>, transparent, est posé dessus. */}
      <span aria-hidden="true" key={valeur}>{options[valeur].texte + ponctuation}</span>
      <svg aria-hidden="true" viewBox="0 0 12 8"><path d="M1 1.5 6 6.5 11 1.5" /></svg>
      <label htmlFor={id} className="acc-sr">{nom}</label>
      <select id={id} value={valeur} onChange={e => onChange(Number(e.target.value))}>
        {options.map((o, i) => <option key={o.texte} value={i}>{o.texte}</option>)}
      </select>
    </span>
  );
}

export default function Phrase() {
  const [quand, setQuand] = useState(0);
  const [action, setAction] = useState(0);
  const [suite, setSuite] = useState(0);

  const arrets = [DECLENCHEURS[quand], ACTIONS[action], SUITES[suite]];

  return (
    <>
      <div className="acc-phrase" role="group" aria-label="Composez votre automatisation">
        Quand <Trou nom="Déclencheur" options={DECLENCHEURS} valeur={quand} onChange={setQuand} ponctuation="," />{" "}
        <Trou nom="Première action" options={ACTIONS} valeur={action} onChange={setAction} /> puis{" "}
        <Trou nom="Seconde action" options={SUITES} valeur={suite} onChange={setSuite} ponctuation="." />
      </div>

      {/* La clé relance le passage du point à chaque changement de phrase. */}
      <div className="acc-ligne" key={`${quand}-${action}-${suite}`}>
        <span className="acc-passage" aria-hidden="true" />
        <ol aria-label="Blocs du workflow">
          {arrets.map((a, i) => (
            <li key={i}>
              <strong>{a.bloc}</strong>
              <span>{a.role}</span>
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}
