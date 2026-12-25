/** Stands in for lib/supabase.ts: the real client, for a made-up project. Who is signed in and what its requests find is up to fakeServers.ts. */
import { createClient } from '@supabase/supabase-js';

export const supabase = createClient('https://made-up-project.supabase.test', 'made-up-publishable-key', {
  auth: { persistSession: false, autoRefreshToken: false },
});
