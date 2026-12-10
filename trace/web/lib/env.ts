const REQUIRED_ENV_NAMES = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "NEXT_PUBLIC_PRIVY_APP_ID",
  "PRIVY_APP_SECRET",
  "NEXT_PUBLIC_BATCH_REGISTRY_ADDRESS",
] as const;

export function missingEnvNames(): string[] {
  return REQUIRED_ENV_NAMES.filter((name) => {
    const value = process.env[name];
    return !value || value.trim() === "";
  });
}
