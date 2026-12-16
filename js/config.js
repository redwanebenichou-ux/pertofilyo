// Supabase configuration
// Project: Red1 Studio portfolio (nempbwfjbxzzwxocnuio)
// The publishable (anon) key below is public by design — it ships in the
// browser; real protection comes from Row Level Security in supabase/setup.sql.
// NEVER put the service_role / secret key in this file.
window.APP_CONFIG = {
  SUPABASE_URL: "https://nempbwfjbxzzwxocnuio.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_G-lsuQLKOVhmqSZArM1_KQ_Wf6CtM29",

  // Admin path is intentionally not linked in public navigation.
  // Admin user lives in Supabase Auth (Authentication -> Users), and its
  // email is allow-listed in public.admin_users for finance/portal access.
  ADMIN_EMAIL_HINT: "redwanebenichou@gmail.com"
};
