
import { supabase } from "./supabase.js";

const menu = document.getElementById("menu");
const categories = document.getElementById("categories");

let foods = [];
let selectedCategory = "Hamısı";

// Supabase-dən yeməkləri gətir
async function loadFoods() {
    menu.textContent = "Menyu yüklənir...";

    const { data, error } = await supabase
        .from("foods")
        .select("*")
        .eq("is_available", true)
        .order("id", { ascending: true });

    if (error) {
        console.error("Menyu yükləmə xətası:", error);
        menu.textContent = "Menyu yüklənə bilmədi.";
        return;
    }

    foods = data || [];

    displayCategories();
    displayFoods();
}

// Kateqoriyaları yarat
function displayCategories() {
    categories.innerHTML = "";

    const categoryList = [
        "Hamısı",
        ...new Set(foods.map(food => food.category).filter(Boolean))
    ];

    categoryList.forEach(category => {
        const button = document.createElement("button");

        button.className = "category-btn";
        button.textContent = category;

        if (category === selectedCategory) {
            button.classList.add("active");
        }

        button.addEventListener("click", function() {
            selectedCategory = category;

            displayCategories();
            displayFoods();
        });

        categories.appendChild(button);
    });
}

// Yeməkləri göstər
function displayFoods() {
    menu.innerHTML = "";

    const filteredFoods = selectedCategory === "Hamısı"
        ? foods
        : foods.filter(food => food.category === selectedCategory);

    if (filteredFoods.length === 0) {
        menu.textContent = "Bu kateqoriyada yemək yoxdur.";
        return;
    }

    filteredFoods.forEach(food => {
        const card = document.createElement("article");
        card.className = "food-card";

        // Yemək şəkli
        if (food.image_url) {
            const image = document.createElement("img");

            image.src = food.image_url;
            image.alt = food.name;
            image.className = "food-image";
            image.loading = "lazy";

            card.appendChild(image);
        }

        const name = document.createElement("h3");
        name.textContent = food.name;

        const description = document.createElement("p");
        description.textContent = food.description || "";

        const price = document.createElement("div");
        price.className = "price";
        price.textContent = food.price + " GEL";

        card.append(name, description, price);
        menu.appendChild(card);
    });
}

// Başlat
loadFoods();
