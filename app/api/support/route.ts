import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { sendWorkflowEmail, sendSupportAcknowledgement } from "@/lib/email";
import pool from "@/lib/db";
import { rateLimit } from "@/lib/ratelimit";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return NextResponse.json({ error: "Non connecté." }, { status: 401 });

  // 5 messages support / 10 min / utilisateur
  const { allowed, retryAfter } = rateLimit(`support:${session.user.email}`, 5, 10 * 60 * 1000);
  if (!allowed) {
    return NextResponse.json(
      { error: "Trop de messages. Réessayez plus tard." },
      { status: 429, headers: { "Retry-After": String(retryAfter) } }
    );
  }

  try {
    const { subject, message } = await req.json();

    if (!subject || !message) {
      return NextResponse.json({ error: "Sujet et message requis." }, { status: 400 });
    }

    if (subject.length > 200 || message.length > 5000) {
      return NextResponse.json({ error: "Message trop long." }, { status: 400 });
    }

    const userEmail = session.user?.email || "inconnu";
    const userName = session.user?.name || "inconnu";

    // On enregistre d'abord la demande : elle reste visible dans le panel admin
    // même si l'email au support échoue.
    const enregistre = await pool.query(
      "INSERT INTO support_messages (email, subject, message) VALUES ($1, $2, $3)",
      [userEmail, subject, message]
    ).then(() => true, () => false);

    try {
      await sendWorkflowEmail(
        "loopflo.contact@gmail.com",
        `[Support] ${subject}`,
        `De : ${userName} (${userEmail})\n\n${message}`
      );
    } catch (err) {
      console.error("SUPPORT EMAIL ERROR:", err);
      // Ni enregistrée ni envoyée : l'utilisateur doit réessayer.
      if (!enregistre) throw err;
    }

    // Accusé de réception automatique, adapté au type de demande et au plan.
    // Ne doit jamais faire échouer l'envoi du message au support : si Resend
    // tombe, la demande est déjà transmise et enregistrée.
    try {
      const planRes = await pool.query("SELECT plan FROM users WHERE email = $1", [userEmail]);
      const plan = planRes.rows[0]?.plan || "free";
      await sendSupportAcknowledgement(userEmail, subject, message, plan);
    } catch (err) {
      console.error("SUPPORT ACK ERROR:", err);
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("SUPPORT ERROR:", error);
    return NextResponse.json({ error: "Erreur lors de l'envoi." }, { status: 500 });
  }
}
