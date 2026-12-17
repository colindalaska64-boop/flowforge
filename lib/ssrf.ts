import { lookup } from "dns";
import { isIP } from "net";
import { promisify } from "util";

const dnsLookup = promisify(lookup);

// Plages IPv4 privées / réservées — toute requête vers ces IPs est bloquée
type Range = { start: number; end: number };

function ip2long(ip: string): number {
  return ip.split(".").reduce((acc, p) => ((acc << 8) | parseInt(p, 10)) >>> 0, 0) >>> 0;
}

const BLOCKED: Range[] = [
  { start: ip2long("0.0.0.0"),       end: ip2long("0.255.255.255")   }, // "This" network
  { start: ip2long("10.0.0.0"),      end: ip2long("10.255.255.255")  }, // RFC1918 private
  { start: ip2long("100.64.0.0"),    end: ip2long("100.127.255.255") }, // Shared address space
  { start: ip2long("127.0.0.0"),     end: ip2long("127.255.255.255") }, // Loopback
  { start: ip2long("169.254.0.0"),   end: ip2long("169.254.255.255") }, // Link-local / AWS metadata
  { start: ip2long("172.16.0.0"),    end: ip2long("172.31.255.255")  }, // RFC1918 private
  { start: ip2long("192.0.0.0"),     end: ip2long("192.0.0.255")     }, // IETF Protocol Assignments
  { start: ip2long("192.168.0.0"),   end: ip2long("192.168.255.255") }, // RFC1918 private
  { start: ip2long("198.18.0.0"),    end: ip2long("198.19.255.255")  }, // Benchmarking
  { start: ip2long("224.0.0.0"),     end: ip2long("255.255.255.255") }, // Multicast + broadcast
];

function isPrivateIPv4(ip: string): boolean {
  const long = ip2long(ip);
  return BLOCKED.some(r => long >= r.start && long <= r.end);
}

/** IPv6 loopback, non spécifiée, privée (fc00::/7), link-local (fe80::/10) ou IPv4 mappée privée. */
function isPrivateIPv6(ip: string): boolean {
  const a = ip.toLowerCase().replace(/^\[|\]$/g, "");
  if (a === "::" || a === "::1") return true;
  if (/^f[cd]/.test(a)) return true;            // fc00::/7
  if (/^fe[89ab]/.test(a)) return true;         // fe80::/10
  const mapped = a.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isPrivateIPv4(mapped[1]);
  if (a.startsWith("::ffff:")) return true;     // forme hexadécimale (::ffff:7f00:1) : bloquée par précaution
  return false;
}

function isPrivateIP(ip: string): boolean {
  const version = isIP(ip.replace(/^\[|\]$/g, ""));
  if (version === 4) return isPrivateIPv4(ip);
  if (version === 6) return isPrivateIPv6(ip);
  return true; // format inconnu → bloqué
}

const LOCALHOST_NAMES = new Set(["localhost", "ip6-localhost", "ip6-loopback"]);

/**
 * Vérifie qu'une URL ne pointe pas vers une ressource interne (SSRF).
 * Lance une Error si l'URL est bloquée.
 * À appeler avant tout fetch() vers une URL fournie par l'utilisateur —
 * ou mieux : utiliser safeFetch(), qui revérifie aussi chaque redirection.
 */
export async function assertNoSSRF(rawUrl: string): Promise<void> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("URL invalide.");
  }

  const { protocol } = parsed;
  const hostname = parsed.hostname.toLowerCase();

  // Seuls http(s) autorisés
  if (protocol !== "http:" && protocol !== "https:") {
    throw new Error(`Protocole non autorisé: "${protocol}" — seuls http et https sont acceptés.`);
  }

  // Noms locaux évidents
  if (LOCALHOST_NAMES.has(hostname) || hostname.endsWith(".localhost")) {
    throw new Error("SSRF bloqué: hostname local.");
  }

  // IP écrite directement dans l'URL — pas de résolution DNS nécessaire
  const brut = hostname.replace(/^\[|\]$/g, "");
  if (isIP(brut)) {
    if (isPrivateIP(brut)) {
      throw new Error(`SSRF bloqué: IP privée/réservée (${brut}).`);
    }
    return;
  }

  // Résolution DNS — TOUTES les adresses retournées (IPv4 et IPv6) doivent être publiques
  let adresses: { address: string }[];
  try {
    adresses = await dnsLookup(hostname, { all: true });
  } catch {
    // Résolution impossible → bloquer par précaution
    throw new Error(`SSRF bloqué: impossible de résoudre "${hostname}".`);
  }
  if (adresses.length === 0) {
    throw new Error(`SSRF bloqué: impossible de résoudre "${hostname}".`);
  }
  for (const { address } of adresses) {
    if (isPrivateIP(address)) {
      throw new Error(`SSRF bloqué: "${hostname}" résout vers une IP privée (${address}).`);
    }
  }
}

const MAX_REDIRECTIONS = 3;

/**
 * fetch() sécurisé pour les URL fournies par l'utilisateur.
 *
 * Un fetch() classique suit les redirections tout seul : un serveur externe
 * peut répondre « 302 → http://169.254.169.254/ » et contourner assertNoSSRF.
 * Ici on suit les redirections à la main et chaque étape est revérifiée.
 */
export async function safeFetch(rawUrl: string, init: RequestInit = {}): Promise<Response> {
  let url = rawUrl;
  let options: RequestInit = { ...init };

  for (let etape = 0; etape <= MAX_REDIRECTIONS; etape++) {
    await assertNoSSRF(url);

    const res = await fetch(url, {
      ...options,
      redirect: "manual",
      signal: options.signal ?? AbortSignal.timeout(15_000),
    });

    if (res.status < 300 || res.status >= 400) return res;

    const location = res.headers.get("location");
    if (!location) return res;

    const suivante = new URL(location, url);
    // Ne jamais transmettre les identifiants à un autre domaine.
    if (suivante.host !== new URL(url).host) {
      const headers = new Headers(options.headers);
      headers.delete("authorization");
      headers.delete("cookie");
      options = { ...options, headers };
    }
    // 303 (et 301/302 sur POST, comme le font les navigateurs) → GET sans corps
    if (res.status === 303 || ((res.status === 301 || res.status === 302) && options.method && options.method !== "GET" && options.method !== "HEAD")) {
      options = { ...options, method: "GET", body: undefined };
    }
    url = suivante.toString();
  }

  throw new Error(`Trop de redirections (max ${MAX_REDIRECTIONS}).`);
}
