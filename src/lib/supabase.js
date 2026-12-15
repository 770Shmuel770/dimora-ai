import { createClient } from '@supabase/supabase-js';

// These are public browser credentials. Never place a service-role key here.
export const supabase = createClient(
  'https://kxgmyzyymmygkmsbsxdy.supabase.co',
  'sb_publishable_A7NpabbAoKDSwlAsZZOzQw_NflpBD8M'
);
