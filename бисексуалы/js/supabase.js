const { createClient } = supabase;

window.db = window.supabase.createClient(
    "https://jqxuncltalrwtrecexho.supabase.co",
    "sb_publishable_XdgfkPK4gtC9olPkvfBpZQ_vT2sA__R"
);

const SUPABASE_URL = "https://jqxuncltalrwtrecexho.supabase.co";
const SUPABASE_KEY = "sb_publishable_XdgfkPK4gtC9olPkvfBpZQ_vT2sA__R";

const db = createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

console.log("Supabase подключён!", db);