
import { supabase } from "./supabase.js";

const loginForm = document.getElementById("loginForm");
const message = document.getElementById("message");

const submitButton = loginForm.querySelector(
    'button[type="submit"]'
);

// Əvvəlki sessiyanı yoxla
async function checkSession() {
    const { data, error } = await supabase.auth.getSession();

    if (error) {
        console.error("Session xətası:", error);
        return;
    }

    if (data.session) {
        window.location.replace("admin.html");
    }
}

checkSession();

// Login formu
loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    if (!email || !password) {
        message.textContent = "Email və şifrə daxil et.";
        return;
    }

    submitButton.disabled = true;
    message.textContent = "Giriş yoxlanılır...";

    try {
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password
        });

        if (error) {
            console.error("LOGIN ERROR:", error);
            message.textContent = "Email və ya şifrə yanlışdır.";
            return;
        }

        if (data.session) {
            message.textContent = "Giriş uğurludur!";

            window.location.replace("admin.html");
        }

    } catch (error) {
        console.error("Gözlənilməz xəta:", error);
        message.textContent = "Xəta baş verdi. Yenidən yoxla.";

    } finally {
        submitButton.disabled = false;
    }
});
