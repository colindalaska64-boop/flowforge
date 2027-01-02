"use client";

import { useRef, useState } from "react";
import type { Plan } from "@/lib/faitsLoopflo";

const CONTACT = "loopflo.contact@gmail.com";

/** Ce que lib/faitsLoopflo ne dit pas : à qui s'adresse le plan, et ses limites hors quotas. */
const DETAILS: Record<string, { pour: string; workflows: string; support: string; bouton: string }> = {
  Free: { pour: "Pour essayer", workflows: "5 actifs", support: "Communauté", bouton: "Créer un compte" },
  Starter: { pour: "Freelances, indépendants", workflows: "Illimités", support: "Email prioritaire", bouton: "Choisir Starter" },
  Pro: { pour: "PME et équipes", workflows: "Illimités", support: "Chat en direct", bouton: "Choisir Pro" },
  Business: { pour: "Grandes équipes, agences", workflows: "Illimités", support: "Dédié, moins de 4 h", bouton: "Nous écrire" },
};

/** Même remise que /pricing : 20 % sur le prix mensuel. */
function prix(montant: string, annuel: boolean): string {
  const n = Number(montant) * (annuel ? 0.8 : 1);
  return n.toLocaleString("fr-FR", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }) + " €";
}

/** Majuscule initiale, et espace insécable normale : la fine disparaît presque en Archivo. */
function quota(valeur: string): string {
  return (valeur.charAt(0).toUpperCase() + valeur.slice(1)).replace(/\u202f/g, "\u00a0");
}

export default function Tarifs({ plans }: { plans: Plan[] }) {
  const [annuel, setAnnuel] = useState(false);
  const [choisi, setChoisi] = useState("");
  const dialogue = useRef<HTMLDialogElement>(null);

  function ouvrir(nom: string) {
    setChoisi(nom);
    dialogue.current?.showModal();
  }

  return (
    <>
      <fieldset className="acc-periode">
        <legend className="acc-sr">Période de facturation</legend>
        <label>
          <input type="radio" name="periode" checked={!annuel} onChange={() => setAnnuel(false)} />
          <span>Au mois</span>
        </label>
        <label>
          <input type="radio" name="periode" checked={annuel} onChange={() => setAnnuel(true)} />
          <span>À l’année, 20 % de moins</span>
        </label>
      </fieldset>

      <table className="acc-tarifs">
        <thead>
          <tr>
            <th scope="col">Plan</th>
            <th scope="col">Prix par mois</th>
            <th scope="col">Exécutions par mois</th>
            <th scope="col">Workflows</th>
            <th scope="col">Créations par Kixi</th>
            <th scope="col">Blocs IA</th>
            <th scope="col">Support</th>
            <th scope="col"><span className="acc-sr">Choisir</span></th>
          </tr>
        </thead>
        <tbody>
          {plans.map(p => {
            const d = DETAILS[p.nom];
            return (
              <tr key={p.nom}>
                <th scope="row">{p.nom}<small>{d.pour}</small></th>
                <td className="acc-prix" key={String(annuel)}>{prix(p.montant, annuel)}</td>
                <td data-titre="Exécutions par mois">{quota(p.executions)}</td>
                <td data-titre="Workflows">{d.workflows}</td>
                <td data-titre="Créations par Kixi">{quota(p.generations)}</td>
                <td data-titre="Blocs IA">{quota(p.blocs)}</td>
                <td data-titre="Support">{d.support}</td>
                <td className="acc-choisir">
                  {p.nom === "Free"
                    ? <a href="/register">{d.bouton}</a>
                    : <button type="button" onClick={() => ouvrir(p.nom)}>{d.bouton}</button>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <dialog
        ref={dialogue}
        className="acc-dialogue"
        aria-labelledby="acc-dialogue-titre"
        onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
      >
        <div>
          <h3 id="acc-dialogue-titre">Le paiement n’est pas encore ouvert</h3>
          <p>
            En attendant, écrivez-nous : on vous ouvre le plan{" "}
            <strong key={choisi}>{choisi}</strong> gratuitement pour le tester.
          </p>
          <a
            className="acc-bouton"
            href={`mailto:${CONTACT}?subject=${encodeURIComponent(`Accès bêta plan ${choisi}`)}&body=${encodeURIComponent(`Bonjour, je souhaite tester le plan ${choisi}.`)}`}
          >
            Demander l’accès
          </a>
          <button type="button" className="acc-lien" onClick={() => dialogue.current?.close()}>Fermer</button>
        </div>
      </dialog>
    </>
  );
}
