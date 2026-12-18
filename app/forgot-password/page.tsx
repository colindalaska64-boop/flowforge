"use client";
import { useRef, useState } from "react";
import Logo from "@/components/Logo";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  // Relit le champ à l'envoi : le remplissage automatique ne déclenche pas toujours onChange.
  const emailRef = useRef<HTMLInputElement>(null);

  async function handleSubmit() {
    const emailSaisi = (emailRef.current?.value ?? email).trim();
    if (!emailSaisi) {
      setError("Entrez votre adresse email.");
      return;
    }
    setEmail(emailSaisi);
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailSaisi }),
      });
      const data = await res.json();
      if (res.ok) {
        setSent(true);
      } else {
        setError(data.error || "Erreur serveur.");
      }
    } catch {
      setError("Erreur réseau.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        * { margin:0; padding:0; box-sizing:border-box; }
        body { font-family:'Plus Jakarta Sans',sans-serif; }
        .input { width:100%; padding:.75rem 1rem; border:1.5px solid #E5E7EB; border-radius:10px; font-size:.9rem; font-family:inherit; outline:none; background:#fff; color:#0A0A0A; }
        .input:focus { border-color:#4F46E5; box-shadow:0 0 0 3px #EEF2FF; }
        @media (max-width: 480px) {
          .auth-wrap { padding: 1rem !important; }
          .auth-card { padding: 1.5rem !important; }
        }
      `}</style>

      <div className="auth-wrap" style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", padding:"2rem" }}>
        <div style={{ width:"100%", maxWidth:400 }}>
          <div style={{ textAlign:"center", marginBottom:"2rem" }}>
            <Logo />
          </div>

          {sent ? (
            <div className="glass-panel glass-shimmer" style={{ padding:"2rem", textAlign:"center" }}>
              <div style={{ width:48, height:48, borderRadius:12, background:"#ECFDF5", border:"1px solid #A7F3D0", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 1rem" }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                  <polyline points="22,6 12,13 2,6"/>
                </svg>
              </div>
              <h2 style={{ fontSize:"1.1rem", fontWeight:800, marginBottom:".5rem", color:"#0A0A0A" }}>Email envoyé</h2>
              <p style={{ fontSize:".875rem", color:"#6B7280", lineHeight:1.7, marginBottom:"1.5rem" }}>
                Si un compte existe avec <strong style={{ color:"#0A0A0A" }}>{email}</strong>, vous recevrez un lien pour réinitialiser votre mot de passe.
              </p>
              <a href="/login" style={{ fontSize:".9rem", fontWeight:600, color:"#4F46E5", textDecoration:"none" }}>
                Retour à la connexion
              </a>
            </div>
          ) : (
            <div className="glass-panel glass-shimmer" style={{ padding:"2rem" }}>
              <h1 style={{ fontSize:"1.3rem", fontWeight:800, marginBottom:".5rem", letterSpacing:"-0.02em", color:"#0A0A0A" }}>
                Mot de passe oublié
              </h1>
              <p style={{ fontSize:".875rem", color:"#6B7280", marginBottom:"1.5rem", lineHeight:1.6 }}>
                Entrez votre email et on vous envoie un lien pour réinitialiser votre mot de passe.
              </p>

              <div style={{ marginBottom:"1rem" }}>
                <label style={{ fontSize:".82rem", fontWeight:600, color:"#374151", display:"block", marginBottom:".4rem" }}>
                  Email
                </label>
                <input
                  ref={emailRef}
                  type="email"
                  name="email"
                  autoComplete="email"
                  className="input glass-input"
                  placeholder="votre@email.com"
                  value={email}
                  onChange={e => { setEmail(e.target.value); setError(""); }}
                  onKeyDown={e => e.key === "Enter" && handleSubmit()}
                />
              </div>

              {error && (
                <p style={{ fontSize:".82rem", color:"#DC2626", marginBottom:"1rem", background:"#FEF2F2", padding:".6rem .75rem", borderRadius:8, border:"1px solid #FECACA" }}>
                  {error}
                </p>
              )}

              <button
                onClick={handleSubmit}
                disabled={loading}
                className="btn-primary"
                style={{ width:"100%", padding:".85rem", fontSize:".9rem", fontFamily:"inherit", marginBottom:"1rem" }}
              >
                {loading ? "Envoi..." : "Envoyer le lien"}
              </button>

              <p style={{ textAlign:"center", fontSize:".82rem", color:"#9CA3AF" }}>
                <a href="/login" style={{ color:"#4F46E5", textDecoration:"none", fontWeight:600 }}>
                  Retour à la connexion
                </a>
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}