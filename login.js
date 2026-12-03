
import { supabase } from "./supabase.js";

const loginForm = document.getElementById("loginForm");
const message = document.getElementById("message");

// Səhifə açılanda əvvəlki giriş yoxlanılır
async function checkSession() {
    const { data } = await supabase.auth.getSession();

    if (data.session) {
        window.location.href = "admin.html";
    }
}

checkSession();

// Admin giriş formu
loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    message.textContent = "Giriş yoxlanılır...";

    const { data, error } = await supabase.auth.signInWithPassword({
        email: email,
        password: password
    });
{
    if (error) {
    console.error("SUPABASE LOGIN ERROR:", error);
    message.textContent = error.message;
    return;
}
    }

    if (data.session) {
        message.textContent = "Giriş uğurludur!";
        window.location.href = "admin.html";
    }
});
