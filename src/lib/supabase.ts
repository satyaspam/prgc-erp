import { createClient } from '@supabase/supabase-js';

// These two values are public by design; the database access rules protect the data.
const url = import.meta.env.NEXT_PUBLIC_SUPABASE_URL as string | undefined;
const key = (import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) as string | undefined;

export const supabase = url && key ? createClient(url, key) : null;
