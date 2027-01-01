const { createClient } = supabase;


const SUPABASE_URL = "https://jqxuncltalrwtrecexho.supabase.co";
const SUPABASE_KEY = "sb_publishable_XdgfkPK4gtC9olPkvfBpZQ_vT2sA__R";

window.db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

console.log("Supabase подключён:", window.db);