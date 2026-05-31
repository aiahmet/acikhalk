export async function requireIdentity(ctx: { auth: { getUserIdentity: () => Promise<any> } }) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new Error("Kimlik doğrulaması gerekli.");
  }
  return identity;
}

export function isAdminEmail(email?: string | null) {
  const adminEmails = (process.env.NEXT_PUBLIC_ADMIN_EMAILS ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  if (!email) {
    return false;
  }
  return adminEmails.includes(email.toLowerCase());
}

export async function requireAdmin(ctx: { auth: { getUserIdentity: () => Promise<any> } }) {
  const identity = await requireIdentity(ctx);
  if (!isAdminEmail(identity.email)) {
    throw new Error("Bu işlem yalnızca admin kullanıcılar içindir.");
  }
  return identity;
}

