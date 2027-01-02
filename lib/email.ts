import { Resend } from "resend";
import { SITE as SITE_PUBLIC } from "./site";

// Instanciation paresseuse — évite le crash au build quand RESEND_API_KEY n'est pas défini
let _resend: Resend | null = null;
function getResend(): Resend {
  if (!_resend) _resend = new Resend(process.env.RESEND_API_KEY ?? "re_build_placeholder");
  return _resend;
}

// Adresse d'envoi. En local, mettre EMAIL_FROM=onboarding@resend.dev : une clé
// Resend personnelle n'a pas le droit d'envoyer depuis loopflo.app.
const FROM = process.env.EMAIL_FROM || "Loopflo <contact@loopflo.app>";

/**
 * Envoie un email via Resend et lève une erreur si Resend refuse.
 * Le SDK ne lève pas d'exception : il renvoie { error }, qu'il faut vérifier.
 */
async function envoyer(message: Parameters<Resend["emails"]["send"]>[0]): Promise<void> {
  const { error } = await getResend().emails.send(message);
  if (error) throw new Error(`Envoi d'email refusé par Resend : ${error.message}`);
}

/** Base publique, pour que les images des emails aient une URL absolue. */
const SITE = process.env.NEXTAUTH_URL ?? SITE_PUBLIC;

/**
 * L'en-tete des emails : la marque puis le mot.
 *
 * L'image pointe sur /logo.png, genere depuis lib/marque.ts — changer le logo
 * la met a jour partout, y compris ici. En PNG et pas en SVG parce que Gmail et
 * Outlook refusent d'afficher un SVG dans une balise img. Mise en page en
 * vertical-align plutot qu'en flex : les clients mail ne connaissent pas flex.
 */
function enteteMarque(taille: number): string {
  const image = Math.round(taille * 1.15);
  const rayon = Math.round(image * 0.25);
  return (
    `<img src="${SITE}/logo.png" width="${image}" height="${image}" alt="" ` +
    `style="vertical-align:middle;border:0;border-radius:${rayon}px;" />` +
    `<span style="vertical-align:middle;margin-left:8px;font-size:${taille}px;` +
    `font-weight:800;color:#0A0A0A;">Loop<span style="color:#4F46E5;">flo</span></span>`
  );
}

export async function sendWaitlistConfirmation(email: string) {
  try {
    await envoyer({
      from: FROM,
      to: email,
      subject: "Vous êtes sur la waitlist Loopflo !",
      html: `
        <div style="font-family:'Helvetica Neue',sans-serif;max-width:520px;margin:0 auto;padding:40px 24px;background:#FAFAFA;">
          <div style="text-align:center;margin-bottom:32px;">
            ${enteteMarque(24)}
          </div>
          <div style="background:#fff;border:1px solid #E5E7EB;border-radius:16px;padding:32px;">
            <h1 style="font-size:22px;font-weight:800;color:#0A0A0A;margin:0 0 16px;">Vous êtes sur la liste !</h1>
            <p style="font-size:15px;color:#6B7280;line-height:1.7;margin:0 0 24px;">
              Merci pour votre intérêt pour Loopflo. Vous serez parmi les premiers à accéder à la plateforme.
            </p>
            <div style="background:#EEF2FF;border:1px solid #C7D2FE;border-radius:10px;padding:16px 20px;">
              <p style="font-size:13px;color:#4F46E5;font-weight:600;margin:0 0 8px;">Ce qui vous attend :</p>
              <ul style="font-size:13px;color:#4338CA;margin:0;padding-left:16px;line-height:2;">
                <li>Automatisez vos workflows sans coder</li>
                <li>IA intégrée pour générer des flows en secondes</li>
                <li>Plan gratuit à vie disponible au lancement</li>
              </ul>
            </div>
          </div>
          <p style="text-align:center;font-size:12px;color:#D1D5DB;margin-top:24px;">© ${new Date().getFullYear()} Loopflo</p>
        </div>
      `,
    });
  } catch (error) {
    console.error("Email waitlist error:", error);
  }
}

export async function sendWelcomeEmail(email: string, name: string) {
  try {
    await envoyer({
      from: FROM,
      to: email,
      subject: "Bienvenue sur Loopflo !",
      html: `
        <div style="font-family:'Helvetica Neue',sans-serif;max-width:520px;margin:0 auto;padding:40px 24px;background:#FAFAFA;">
          <div style="text-align:center;margin-bottom:32px;">
            ${enteteMarque(24)}
          </div>
          <div style="background:#fff;border:1px solid #E5E7EB;border-radius:16px;padding:32px;">
            <h1 style="font-size:22px;font-weight:800;color:#0A0A0A;margin:0 0 16px;">Bienvenue ${echapper(name)} !</h1>
            <p style="font-size:15px;color:#6B7280;line-height:1.7;margin:0 0 24px;">
              Votre compte Loopflo est créé. Automatisez vos workflows dès maintenant.
            </p>
            <a href="${process.env.NEXTAUTH_URL}/dashboard" style="display:block;text-align:center;background:#4F46E5;color:#fff;font-size:15px;font-weight:700;padding:14px;border-radius:10px;text-decoration:none;">
              Accéder à mon dashboard →
            </a>
          </div>
          <p style="text-align:center;font-size:12px;color:#D1D5DB;margin-top:24px;">© ${new Date().getFullYear()} Loopflo</p>
        </div>
      `,
    });
  } catch (error) {
    console.error("Email welcome error:", error);
  }
}

export async function sendWorkflowEmail(to: string, subject: string, body: string) {
  await envoyer({
    from: FROM,
    to,
    subject,
    html: `
      <div style="font-family:'Helvetica Neue',sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;">
        <div style="margin-bottom:24px;">
          ${enteteMarque(18)}
        </div>
        <div style="background:#fff;border:1px solid #E5E7EB;border-radius:12px;padding:24px;">
          <h2 style="font-size:18px;font-weight:700;color:#0A0A0A;margin:0 0 12px;">${echapper(subject)}</h2>
          <p style="font-size:14px;color:#374151;line-height:1.7;white-space:pre-wrap;">${echapper(body)}</p>
        </div>
        <p style="font-size:11px;color:#D1D5DB;margin-top:16px;text-align:center;">Envoyé automatiquement par Loopflo</p>
      </div>
    `,
  });
}

export async function sendWorkflowErrorAlert(
  userEmail: string,
  workflowName: string,
  errors: { node: string; error: string }[]
) {
  try {
    const errorList = errors.map(e =>
      `<li style="margin-bottom:8px;"><strong>${echapper(e.node)}</strong> : ${echapper(e.error)}</li>`
    ).join("");

    await envoyer({
      from: FROM,
      to: userEmail,
      subject: `Erreur dans votre workflow "${workflowName}"`,
      html: `
        <div style="font-family:'Helvetica Neue',sans-serif;max-width:520px;margin:0 auto;padding:40px 24px;background:#FAFAFA;">
          <div style="text-align:center;margin-bottom:32px;">
            ${enteteMarque(24)}
          </div>
          <div style="background:#fff;border:1px solid #FECACA;border-radius:16px;padding:32px;">
            <div style="width:40px;height:40px;border-radius:10px;background:#FEF2F2;border:1px solid #FECACA;display:flex;align-items:center;justify-content:center;margin-bottom:16px;">
              <span style="font-size:20px;">⚠️</span>
            </div>
            <h1 style="font-size:20px;font-weight:800;color:#0A0A0A;margin:0 0 8px;">Votre workflow a rencontré une erreur</h1>
            <p style="font-size:14px;color:#6B7280;margin:0 0 20px;">
              Le workflow <strong style="color:#0A0A0A;">${echapper(workflowName)}</strong> s'est exécuté mais certains nœuds ont échoué.
            </p>
            <div style="background:#FEF2F2;border:1px solid #FECACA;border-radius:10px;padding:16px 20px;margin-bottom:20px;">
              <p style="font-size:13px;font-weight:700;color:#991B1B;margin:0 0 10px;">Nœuds en erreur :</p>
              <ul style="font-size:13px;color:#DC2626;margin:0;padding-left:16px;line-height:1.8;">
                ${errorList}
              </ul>
            </div>
            <a href="${process.env.NEXTAUTH_URL}/dashboard" style="display:block;text-align:center;background:#4F46E5;color:#fff;font-size:14px;font-weight:700;padding:12px;border-radius:10px;text-decoration:none;">
              Ouvrir le dashboard →
            </a>
          </div>
          <p style="text-align:center;font-size:12px;color:#D1D5DB;margin-top:24px;">© ${new Date().getFullYear()} Loopflo — <a href="${process.env.NEXTAUTH_URL}/dashboard/settings" style="color:#D1D5DB;">Gérer les notifications</a></p>
        </div>
      `,
    });
  } catch (error) {
    console.error("Email error alert error:", error);
  }
}

export async function sendLaunchAnnouncement(email: string, isUser: boolean) {
  try {
    const ctaUrl = isUser
      ? `${process.env.NEXTAUTH_URL}/dashboard`
      : `${process.env.NEXTAUTH_URL}/register`;
    const ctaLabel = isUser ? "Accéder à Loopflo →" : "Créer mon compte gratuit →";
    const intro = isUser
      ? "Votre compte est déjà créé — connectez-vous et découvrez toutes les nouvelles fonctionnalités."
      : "Vous étiez sur notre waitlist. Loopflo est maintenant disponible — créez votre compte gratuitement.";

    await envoyer({
      from: process.env.EMAIL_FROM || "Colin de Loopflo <contact@loopflo.app>",
      to: email,
      subject: "Loopflo est officiellement lancé !",
      html: `
        <div style="font-family:'Helvetica Neue',sans-serif;max-width:520px;margin:0 auto;padding:40px 24px;background:#FAFAFA;">
          <div style="text-align:center;margin-bottom:32px;">
            ${enteteMarque(28)}
          </div>
          <div style="background:#fff;border:1px solid #E5E7EB;border-radius:16px;padding:32px;">
            <h1 style="font-size:22px;font-weight:800;color:#0A0A0A;margin:0 0 16px;">Loopflo est en ligne !</h1>
            <p style="font-size:15px;color:#6B7280;line-height:1.7;margin:0 0 20px;">${intro}</p>
            <div style="background:#EEF2FF;border:1px solid #C7D2FE;border-radius:10px;padding:16px 20px;margin-bottom:24px;">
              <p style="font-size:13px;color:#4F46E5;font-weight:700;margin:0 0 10px;">Ce que vous pouvez faire avec Loopflo :</p>
              <ul style="font-size:13px;color:#4338CA;margin:0;padding-left:16px;line-height:2.1;">
                <li>Automatiser vos workflows sans écrire une ligne de code</li>
                <li>Utiliser l'IA pour configurer vos automatisations en quelques secondes</li>
                <li>Connecter Gmail, Notion, Slack, Google Sheets, et plus</li>
                <li>Plan gratuit disponible — pas besoin de carte bancaire</li>
              </ul>
            </div>
            <a href="${ctaUrl}" style="display:block;text-align:center;background:#4F46E5;color:#fff;font-size:15px;font-weight:700;padding:14px;border-radius:10px;text-decoration:none;margin-bottom:16px;">
              ${ctaLabel}
            </a>
            <p style="font-size:12px;color:#9CA3AF;text-align:center;margin:0;">Des questions ? Répondez directement à cet email.</p>
          </div>
          <p style="text-align:center;font-size:12px;color:#D1D5DB;margin-top:24px;">© ${new Date().getFullYear()} Loopflo · <a href="${process.env.NEXTAUTH_URL}" style="color:#D1D5DB;">loopflo.app</a></p>
        </div>
      `,
    });
  } catch (error) {
    console.error("Launch email error:", error);
  }
}

export async function sendBugReportToAdmin(
  workflowName: string,
  userEmail: string,
  testData: unknown,
  results: unknown,
  description?: string
) {
  const adminEmail = process.env.ADMIN_EMAIL || "contact@loopflo.app";
  try {
    const resultRows = Array.isArray(results)
      ? (results as { node: string; status: string; error?: string }[])
          .map(r => `<tr>
            <td style="padding:7px 10px;font-size:13px;border-bottom:1px solid #F3F4F6;">${echapper(r.node)}</td>
            <td style="padding:7px 10px;font-size:13px;font-weight:700;border-bottom:1px solid #F3F4F6;color:${r.status === "error" ? "#DC2626" : r.status === "success" ? "#059669" : "#6B7280"};">${r.status === "error" ? "Erreur" : r.status === "success" ? "OK" : "Ignoré"}</td>
            <td style="padding:7px 10px;font-size:12px;color:#6B7280;border-bottom:1px solid #F3F4F6;">${echapper(r.error || "")}</td>
          </tr>`).join("")
      : "";

    await envoyer({
      from: FROM,
      to: adminEmail,
      subject: `[Bug Report] "${workflowName}" — ${userEmail}`,
      html: `
        <div style="font-family:'Helvetica Neue',sans-serif;max-width:600px;margin:0 auto;padding:32px 24px;background:#FAFAFA;">
          <div style="margin-bottom:20px;">
            ${enteteMarque(20)}
            <span style="font-size:12px;color:#6B7280;margin-left:10px;background:#FEF2F2;border:1px solid #FECACA;border-radius:100px;padding:2px 10px;font-weight:600;">Bug Report</span>
          </div>
          <div style="background:#fff;border:1px solid #FECACA;border-radius:14px;padding:24px;margin-bottom:14px;">
            <h2 style="font-size:16px;font-weight:800;color:#0A0A0A;margin:0 0 6px;">Signalement de bug utilisateur</h2>
            <p style="font-size:13px;color:#6B7280;margin:0 0 18px;">
              Workflow : <strong style="color:#0A0A0A;">${echapper(workflowName)}</strong><br>
              Utilisateur : <strong style="color:#0A0A0A;">${echapper(userEmail)}</strong>
            </p>
            ${description ? `<div style="background:#FEF9C3;border:1px solid #FDE68A;border-radius:8px;padding:12px 14px;margin-bottom:18px;font-size:13px;color:#92400E;line-height:1.6;">${echapper(description)}</div>` : ""}
            <h3 style="font-size:12px;font-weight:700;color:#374151;margin:0 0 8px;text-transform:uppercase;letter-spacing:.05em;">Résultats du test</h3>
            <table style="width:100%;border-collapse:collapse;border:1px solid #E5E7EB;border-radius:8px;overflow:hidden;font-family:'Helvetica Neue',sans-serif;">
              <thead>
                <tr style="background:#F9FAFB;">
                  <th style="padding:8px 10px;text-align:left;font-size:11px;color:#6B7280;font-weight:600;text-transform:uppercase;">Bloc</th>
                  <th style="padding:8px 10px;text-align:left;font-size:11px;color:#6B7280;font-weight:600;text-transform:uppercase;">Statut</th>
                  <th style="padding:8px 10px;text-align:left;font-size:11px;color:#6B7280;font-weight:600;text-transform:uppercase;">Détail</th>
                </tr>
              </thead>
              <tbody>${resultRows}</tbody>
            </table>
          </div>
          <div style="background:#fff;border:1px solid #E5E7EB;border-radius:14px;padding:20px;">
            <h3 style="font-size:12px;font-weight:700;color:#374151;margin:0 0 8px;text-transform:uppercase;letter-spacing:.05em;">Données de test</h3>
            <pre style="font-size:11px;color:#374151;background:#F9FAFB;padding:12px;border-radius:6px;overflow-x:auto;white-space:pre-wrap;word-break:break-all;margin:0;">${JSON.stringify(testData, null, 2)}</pre>
          </div>
          <p style="font-size:11px;color:#D1D5DB;margin-top:16px;text-align:center;">Loopflo · Rapport de bug automatique</p>
        </div>
      `,
    });
  } catch (error) {
    console.error("Bug report email error:", error);
  }
}

export async function sendFeatureSuggestionToAdmin(
  workflowName: string,
  userEmail: string,
  blockName: string,
  prompt: string,
  aiResponse: string
) {
  const adminEmail = process.env.ADMIN_EMAIL || "contact@loopflo.app";
  try {
    await envoyer({
      from: FROM,
      to: adminEmail,
      subject: `[Feature Request] Bloc "${blockName}" — ${userEmail}`,
      html: `
        <div style="font-family:'Helvetica Neue',sans-serif;max-width:600px;margin:0 auto;padding:32px 24px;background:#FAFAFA;">
          <div style="margin-bottom:20px;">
            ${enteteMarque(20)}
            <span style="font-size:12px;color:#4338CA;margin-left:10px;background:#EEF2FF;border:1px solid #C7D2FE;border-radius:100px;padding:2px 10px;font-weight:600;">Fonctionnalité manquante</span>
          </div>
          <div style="background:#fff;border:1px solid #C7D2FE;border-radius:14px;padding:24px;">
            <div style="width:36px;height:36px;border-radius:8px;background:#EEF2FF;border:1px solid #C7D2FE;display:inline-flex;align-items:center;justify-content:center;margin-bottom:14px;font-size:18px;">💡</div>
            <h2 style="font-size:16px;font-weight:800;color:#0A0A0A;margin:0 0 6px;">L'IA a indiqué une fonctionnalité non disponible</h2>
            <p style="font-size:13px;color:#6B7280;margin:0 0 20px;">
              Workflow : <strong style="color:#0A0A0A;">${echapper(workflowName)}</strong> · Bloc : <strong style="color:#4F46E5;">${echapper(blockName)}</strong><br>
              Utilisateur : <strong style="color:#0A0A0A;">${echapper(userEmail)}</strong>
            </p>
            <div style="margin-bottom:16px;">
              <p style="font-size:11px;font-weight:700;color:#6B7280;margin:0 0 6px;text-transform:uppercase;letter-spacing:.05em;">Prompt envoyé à l'IA</p>
              <div style="background:#F9FAFB;border:1px solid #E5E7EB;border-radius:8px;padding:12px 14px;font-size:13px;color:#374151;line-height:1.6;white-space:pre-wrap;">${echapper(prompt)}</div>
            </div>
            <div>
              <p style="font-size:11px;font-weight:700;color:#6B7280;margin:0 0 6px;text-transform:uppercase;letter-spacing:.05em;">Réponse IA (fonctionnalité détectée comme manquante)</p>
              <div style="background:#EEF2FF;border:1px solid #C7D2FE;border-radius:8px;padding:12px 14px;font-size:13px;color:#374151;line-height:1.6;white-space:pre-wrap;">${echapper(aiResponse)}</div>
            </div>
          </div>
          <p style="font-size:11px;color:#D1D5DB;margin-top:16px;text-align:center;">Loopflo · Détection automatique des fonctionnalités manquantes</p>
        </div>
      `,
    });
  } catch (error) {
    console.error("Feature suggestion email error:", error);
  }
}

export async function sendForgotPasswordEmail(email: string, resetUrl: string) {
  try {
    await envoyer({
      from: FROM,
      to: email,
      subject: "Réinitialisation de votre mot de passe Loopflo",
      html: `
        <div style="font-family:'Helvetica Neue',sans-serif;max-width:520px;margin:0 auto;padding:40px 24px;background:#FAFAFA;">
          <div style="text-align:center;margin-bottom:32px;">
            ${enteteMarque(24)}
          </div>
          <div style="background:#fff;border:1px solid #E5E7EB;border-radius:16px;padding:32px;">
            <h1 style="font-size:22px;font-weight:800;color:#0A0A0A;margin:0 0 16px;">Réinitialisation du mot de passe</h1>
            <p style="font-size:15px;color:#6B7280;line-height:1.7;margin:0 0 24px;">
              Vous avez demandé à réinitialiser votre mot de passe. Ce lien expire dans 1 heure.
            </p>
            <a href="${resetUrl}" style="display:block;text-align:center;background:#4F46E5;color:#fff;font-size:15px;font-weight:700;padding:14px;border-radius:10px;text-decoration:none;margin-bottom:24px;">
              Réinitialiser mon mot de passe →
            </a>
            <p style="font-size:13px;color:#9CA3AF;margin:0;">Si vous n'avez pas demandé cela, ignorez cet email.</p>
          </div>
          <p style="text-align:center;font-size:12px;color:#D1D5DB;margin-top:24px;">© ${new Date().getFullYear()} Loopflo</p>
        </div>
      `,
    });
  } catch (error) {
    console.error("Email reset error:", error);
  }
}

export async function sendVerificationEmail(email: string, verifyUrl: string) {
  try {
    await envoyer({
      from: FROM,
      to: email,
      subject: "Confirmez votre adresse email Loopflo",
      html: `
        <div style="font-family:'Helvetica Neue',sans-serif;max-width:520px;margin:0 auto;padding:40px 24px;background:#FAFAFA;">
          <div style="text-align:center;margin-bottom:32px;">
            ${enteteMarque(24)}
          </div>
          <div style="background:#fff;border:1px solid #E5E7EB;border-radius:16px;padding:32px;">
            <h1 style="font-size:22px;font-weight:800;color:#0A0A0A;margin:0 0 16px;">Confirmez votre email</h1>
            <p style="font-size:15px;color:#6B7280;line-height:1.7;margin:0 0 24px;">
              Bienvenue sur Loopflo ! Cliquez ci-dessous pour activer votre compte.
            </p>
            <a href="${verifyUrl}" style="display:block;text-align:center;background:linear-gradient(135deg,#6366F1,#8B5CF6);color:#fff;font-size:15px;font-weight:700;padding:14px;border-radius:10px;text-decoration:none;margin-bottom:24px;">
              Confirmer mon adresse email
            </a>
            <p style="font-size:13px;color:#9CA3AF;margin:0;">Ce lien expire dans 24 heures.</p>
          </div>
          <p style="text-align:center;font-size:12px;color:#D1D5DB;margin-top:24px;">© ${new Date().getFullYear()} Loopflo</p>
        </div>
      `,
    });
  } catch (error) {
    console.error("Email verification error:", error);
  }
}

// ── Accusé de réception automatique du support ───────────────────────────────

/** Délais annoncés par plan. À garder aligné avec app/dashboard/support/page.tsx. */
const SUPPORT_DELAIS: Record<string, string> = {
  free: "dès que possible",
  starter: "sous 24h",
  pro: "sous 4h",
  business: "sous 1h",
};

type Categorie = {
  id: string;
  motsCles: string[];
  titre: string;
  message: string;
};

/**
 * Catégories testées dans l'ordre : la première qui correspond gagne.
 * Les mots-clés sont comparés sans accents ni casse.
 */
const CATEGORIES: Categorie[] = [
  {
    id: "facturation",
    motsCles: ["factur", "paiement", "abonnement", "rembours", "tarif", "resilier", "prelevement", "carte bancaire"],
    titre: "Question de facturation",
    message:
      "Votre demande concerne votre abonnement ou votre facturation. Aucune modification n'est effectuée automatiquement : un humain traitera votre demande avant tout changement sur votre compte.",
  },
  {
    id: "integration",
    motsCles: ["gmail", "slack", "notion", "airtable", "stripe", "webhook", "oauth", "connecter", "connexion a", "integration", "api", "discord", "telegram", "sheets"],
    titre: "Question sur une intégration",
    message:
      "Votre demande porte sur la connexion d'un service externe. La plupart de ces problèmes viennent d'une autorisation expirée : reconnecter le service depuis vos réglages résout souvent le souci en attendant notre réponse.",
  },
  {
    id: "bug",
    motsCles: ["bug", "erreur", "plante", "marche pas", "fonctionne pas", "casse", "echec", "bloque", "crash"],
    titre: "Signalement d'un dysfonctionnement",
    message:
      "Votre message a été identifié comme le signalement d'un dysfonctionnement. Pour accélérer le diagnostic, si ce n'est pas déjà fait, précisez-nous en réponse le nom du workflow concerné et l'heure approximative du problème : nous retrouverons la trace d'exécution correspondante.",
  },
  {
    id: "compte",
    motsCles: ["mot de passe", "supprimer mon compte", "rgpd", "mes donnees", "desinscrire", "acces a mon compte"],
    titre: "Question sur votre compte",
    message:
      "Votre demande concerne votre compte ou vos données personnelles. Ces demandes sont traitées manuellement, sans automatisation, conformément à notre politique de confidentialité.",
  },
];

const CATEGORIE_DEFAUT: Categorie = {
  id: "autre",
  motsCles: [],
  titre: "Demande reçue",
  message:
    "Votre message a bien été transmis à l'équipe. Aucune action de votre part n'est nécessaire pour le moment.",
};

function sansAccents(texte: string): string {
  return texte.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/** Détecte la catégorie d'une demande support à partir de son sujet et de son message. */
export function detecterCategorieSupport(sujet: string, message: string): Categorie {
  const texte = sansAccents(`${sujet} ${message}`);
  return CATEGORIES.find(c => c.motsCles.some(mot => texte.includes(mot))) || CATEGORIE_DEFAUT;
}

function echapper(texte: unknown): string {
  return String(texte ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Accusé de réception envoyé automatiquement à l'utilisateur après un message
 * au support. Il annonce le délai correspondant à son plan et adapte son
 * contenu au type de demande détecté.
 *
 * L'email indique explicitement qu'il est automatique : il ne doit jamais
 * laisser croire qu'un humain a déjà lu le message.
 */
export async function sendSupportAcknowledgement(
  to: string,
  sujet: string,
  message: string,
  plan: string
) {
  const categorie = detecterCategorieSupport(sujet, message);
  const delai = SUPPORT_DELAIS[plan] || SUPPORT_DELAIS.free;
  const annee = new Date().getFullYear();

  await envoyer({
    from: FROM,
    to,
    subject: `Nous avons bien reçu votre message — ${sujet}`,
    html: `
      <div style="font-family:'Helvetica Neue',Arial,sans-serif;max-width:560px;margin:0 auto;padding:32px 24px;background:#F7F7FB;">
        <div style="margin-bottom:20px;">
          ${enteteMarque(18)}
        </div>

        <div style="background:#fff;border:1px solid #E5E7EB;border-radius:14px;padding:26px;">
          <p style="display:inline-block;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#4F46E5;background:#EEF2FF;border:1px solid #C7D2FE;border-radius:100px;padding:4px 10px;margin:0 0 16px;">
            Réponse automatique
          </p>

          <h2 style="font-size:18px;font-weight:700;color:#0A0A0A;margin:0 0 12px;">${echapper(categorie.titre)}</h2>

          <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 14px;">
            Bonjour,<br><br>
            Votre demande a bien été enregistrée. Un membre de l'équipe la traitera personnellement
            et vous répondra <strong>${delai}</strong>, conformément à votre plan.
          </p>

          <p style="font-size:14px;color:#374151;line-height:1.7;margin:0 0 18px;">
            ${echapper(categorie.message)}
          </p>

          <div style="background:#FAFAFC;border:1px solid #F0F0F6;border-radius:10px;padding:14px 16px;margin-bottom:18px;">
            <p style="font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:#8E8EA6;margin:0 0 6px;">Votre message</p>
            <p style="font-size:13px;font-weight:600;color:#0A0A0A;margin:0 0 6px;">${echapper(sujet)}</p>
            <p style="font-size:13px;color:#55556B;line-height:1.6;margin:0;white-space:pre-wrap;">${echapper(message.slice(0, 1000))}</p>
          </div>

          <p style="font-size:13px;color:#8E8EA6;line-height:1.6;margin:0;">
            Ce message a été rédigé automatiquement par Kixi, l'assistant de Loopflo.
            Personne n'a encore lu votre demande — un humain s'en chargera dans le délai indiqué.
            Vous pouvez répondre directement à cet email pour ajouter des précisions.
          </p>
        </div>

        <p style="font-size:11px;color:#9CA3AF;line-height:1.6;margin-top:18px;text-align:center;">
          © ${annee} Loopflo. Tous droits réservés.<br>
          Vous recevez cet email parce que vous avez contacté le support depuis votre compte Loopflo.<br>
          <a href="${SITE}/confidentialite" style="color:#9CA3AF;">Politique de confidentialité</a> ·
          <a href="${SITE}/cgu" style="color:#9CA3AF;">CGU</a>
        </p>
      </div>
    `,
  });
}

/**
 * Envoie l'alerte d'échec seulement si l'utilisateur ne l'a pas désactivée
 * dans ses réglages. Par défaut, on prévient.
 */
export async function sendWorkflowErrorAlertSiActive(
  to: string,
  workflowName: string,
  errors: { node: string; error: string }[]
): Promise<void> {
  const { default: pool } = await import("./db");
  try {
    const res = await pool.query("SELECT notify_on_error FROM users WHERE email = $1", [to]);
    if (res.rows[0]?.notify_on_error === false) return;
  } catch {
    // Colonne absente ou base indisponible : on prévient quand même.
  }
  await sendWorkflowErrorAlert(to, workflowName, errors);
}
