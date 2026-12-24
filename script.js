import { supabase } from "./supabase.js";

const menu = document.getElementById("menu");
const categories = document.getElementById("categories");

let foods = [];
let categoryNames = [];
let selectedCategory = "Hamısı";
let currentLang = localStorage.getItem("elit-language") || "az";

const translations = {
    az: {
        all: "Hamısı",
        loading: "Menyu yüklənir...",
        error: "Menyu yüklənə bilmədi.",
        empty: "Bu kateqoriyada hələ yemək yoxdur.",
        menuTitle: "Menyumuz",
        menuHeading: "MENYUNU KƏŞF EDİN",
        footer: "Bütün hüquqlar qorunur",
        currency: "GEL"
    },

    ka: {
        all: "ყველა",
        loading: "მენიუ იტვირთება...",
        error: "მენიუს ჩატვირთვა ვერ მოხერხდა.",
        empty: "ამ კატეგორიაში კერძები ჯერ არ არის.",
        menuTitle: "ჩვენი მენიუ",
        menuHeading: "აღმოაჩინეთ მენიუ",
        footer: "ყველა უფლება დაცულია",
        currency: "GEL"
    }
};

function getCategoryAz(category) {
    return category.name_az || category.name || "";
}

function getCategoryName(category) {
    if (currentLang === "ka") {
        return category.name_ka || getCategoryAz(category);
    }

    return getCategoryAz(category);
}

function getFoodName(food) {
    if (currentLang === "ka") {
        return food.name_ka || food.name_az || food.name || "";
    }

    return food.name_az || food.name || "";
}

function getFoodDescription(food) {
    if (currentLang === "ka") {
        return food.description_ka ||
            food.description_az ||
            food.description ||
            "";
    }

    return food.description_az || food.description || "";
}

function createLanguageButtons() {
    if (document.getElementById("languageSwitcher")) return;

    const wrapper = document.createElement("div");
    wrapper.id = "languageSwitcher";

    wrapper.style.cssText = `
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        position: fixed;
        top: 16px;
        right: 16px;
        z-index: 1000;
    `;

    ["az", "ka"].forEach(lang => {
        const button = document.createElement("button");

        button.type = "button";
        button.textContent = lang === "az" ? "🇦🇿" : "🇬🇪";
        button.dataset.lang = lang;

        button.style.cssText = `
            padding: 6px 10px;
            border: 1px solid #c9a96e;
            border-radius: 8px;
            cursor: pointer;
            font-size: 20px;
            line-height: 1;
            background: #1b1a18;
            color: #e5cc9b;
        `;

        button.addEventListener("click", () => {
            currentLang = lang;

            localStorage.setItem("elit-language", lang);

            selectedCategory = "Hamısı";

            updateLanguageButtons();
            displayCategories();
            displayFoods();
            updateStaticTexts();
        });

        wrapper.appendChild(button);
    });

    document.body.appendChild(wrapper);

    updateLanguageButtons();
}

function updateLanguageButtons() {
    document.querySelectorAll("#languageSwitcher button").forEach(button => {
        const active = button.dataset.lang === currentLang;

        button.style.background = active ? "#c9a96e" : "#1b1a18";
        button.style.color = active ? "#10100f" : "#e5cc9b";
    });
}

function updateStaticTexts() {
    const heading = document.querySelector("main h2");

    if (heading) {
        heading.textContent = translations[currentLang].menuTitle;
    }
}

async function loadCategories() {
    const { data, error } = await supabase
        .from("categories")
        .select("*")
        .order("name", { ascending: true });

    if (error) {
        console.error("Kateqoriya yükləmə xətası:", error);
        return false;
    }

    categoryNames = data || [];
    return true;
}

async function loadFoods() {
    menu.textContent = translations[currentLang].loading;

    await loadCategories();

    const { data, error } = await supabase
        .from("foods")
        .select("*")
        .eq("is_available", true)
        .order("id", { ascending: true });

    if (error) {
        console.error("Menyu yükləmə xətası:", error);
        menu.textContent = translations[currentLang].error;
        return;
    }

    foods = data || [];

    createLanguageButtons();
    displayCategories();
    displayFoods();
    updateStaticTexts();
}

function displayCategories() {
    categories.innerHTML = "";

    const allButton = document.createElement("button");

    allButton.className = "category-btn";
    allButton.textContent = translations[currentLang].all;

    if (selectedCategory === "Hamısı") {
        allButton.classList.add("active");
    }

    allButton.addEventListener("click", () => {
        selectedCategory = "Hamısı";
        displayCategories();
        displayFoods();
    });

    categories.appendChild(allButton);

    categoryNames.forEach(category => {
        const categoryAz = getCategoryAz(category);
        const button = document.createElement("button");

        button.className = "category-btn";
        button.textContent = getCategoryName(category);

        if (selectedCategory === categoryAz) {
            button.classList.add("active");
        }

        button.addEventListener("click", () => {
            selectedCategory = categoryAz;
            displayCategories();
            displayFoods();
        });

        categories.appendChild(button);
    });
}

function displayFoods() {
    menu.innerHTML = "";

    const filteredFoods = selectedCategory === "Hamısı"
        ? foods
        : foods.filter(food => {
            const foodCategory = food.category_az || food.category;
            return foodCategory === selectedCategory;
        });

    if (filteredFoods.length === 0) {
        menu.textContent = translations[currentLang].empty;
        return;
    }

    filteredFoods.forEach(food => {
        const card = document.createElement("article");
        card.className = "food-card";

        if (food.image_url) {
            const image = document.createElement("img");

            image.src = food.image_url;
            image.alt = getFoodName(food);
            image.className = "food-image";
            image.loading = "lazy";

            card.appendChild(image);
        }

        const name = document.createElement("h3");
        name.textContent = getFoodName(food);

        const description = document.createElement("p");
        description.textContent = getFoodDescription(food);

        const price = document.createElement("div");
        price.className = "price";
        price.style.setProperty("color", "#00ff66", "important");
        price.style.fontWeight = "800";
        price.textContent = food.price + " " + translations[currentLang].currency;

        card.append(name, description, price);
        menu.appendChild(card);
    });
}

loadFoods();
