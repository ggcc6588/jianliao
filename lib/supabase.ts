import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://yxyayazckzuweejqyqld.supabase.co";
const supabasePublishableKey = "sb_publishable_XN9OP0cjXid0RDMzE7z-GQ_jV8vy0gT";

export const supabase = createClient(supabaseUrl, supabasePublishableKey);
