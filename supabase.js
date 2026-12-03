
import { createClient } from
"https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://jylbdkggbcorsoighjzq.supabase.co";
const SUPABASE_KEY = "sb_publishable_qf9SPkHN5q8XSnUsGTEwvA_yzbf5Izk";

export const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

