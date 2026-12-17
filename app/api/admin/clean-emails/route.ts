import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { validateEmail } from "@/lib/validateEmail";
import { getAdminOrNull } from "@/lib/adminAuth";
import { logAdminAction } from "@/lib/adminAudit";

export const dynamic = "force-dynamic";

// Seules ces deux tables sont autorisées. Le nom de table ne peut pas passer
// par un paramètre SQL ($1) : il est donc choisi dans cette liste, jamais
// recopié depuis la requête.
const TABLES = {
  waitlist: { table: "waitlist", colonnes: "email, created_at" },
  users:    { table: "users",    colonnes: "email, name, created_at" },
} as const;

type NomTable = keyof typeof TABLES;

function tableValide(valeur: unknown): valeur is NomTable {
  return valeur === "waitlist" || valeur === "users";
}

// GET — liste les emails suspects (sans supprimer)
export async function GET(req: NextRequest) {
  // Double facteur : session admin + code OTP validé.
  const admin = await getAdminOrNull("admin");
  if (!admin) return NextResponse.json({ error: "Accès refusé." }, { status: 403 });

  const demande = new URL(req.url).searchParams.get("table") || "waitlist";
  if (!tableValide(demande)) {
    return NextResponse.json({ error: "Table invalide." }, { status: 400 });
  }
  const { table, colonnes } = TABLES[demande];

  try {
    const rows = await pool.query(`SELECT ${colonnes} FROM ${table} ORDER BY created_at DESC`);
    const suspicious: unknown[] = [];
    const clean: unknown[] = [];

    for (const row of rows.rows) {
      const { valid } = validateEmail(row.email);
      if (!valid) suspicious.push(row);
      else clean.push(row);
    }

    return NextResponse.json({
      table: demande,
      total: rows.rows.length,
      suspicious_count: suspicious.length,
      clean_count: clean.length,
      suspicious,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}

// DELETE — supprime les emails suspects
export async function DELETE(req: NextRequest) {
  // Supprimer des comptes est irréversible : réservé au propriétaire.
  const admin = await getAdminOrNull("owner");
  if (!admin) return NextResponse.json({ error: "Accès refusé." }, { status: 403 });

  const { table: demande, emails } = await req.json().catch(() => ({}));
  if (!tableValide(demande) || !Array.isArray(emails) || emails.length === 0) {
    return NextResponse.json({ error: "Table valide et liste d'emails requises." }, { status: 400 });
  }
  const { table } = TABLES[demande];

  try {
    const result = await pool.query(
      `DELETE FROM ${table} WHERE email = ANY($1::text[]) RETURNING email`,
      [emails]
    );
    const deleted = result.rows.map((r: { email: string }) => r.email);

    await logAdminAction(admin.email, "clean_emails", null, `${deleted.length} email(s) supprimé(s) de ${table}`);

    return NextResponse.json({ deleted });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}
