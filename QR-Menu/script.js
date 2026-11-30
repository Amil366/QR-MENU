
/* Restoranın menyusunda olan yeməklər */
const foods = [
    {
        id: 1,
        name: "Chicken Burger",
        description: "Toyuq əti, pendir və xüsusi sous",
        price: 15,
        category: "Burger",
        image: "images/burger.jpg"
    },
    {
        id: 2,
        name: "Beef Burger",
        description: "Mal əti, kahı, pomidor və sous",
        price: 18,
        category: "Burger",
        image: "images/beefburger.jpg"
    },
    {
        id: 3,
        name: "Margherita Pizza",
        description: "Pendir, pomidor və xüsusi xəmir",
        price: 22,
        category: "Pizza",
        image: "images/pizza.jpg"
    },
    {
        id: 4,
        name: "Cola",
        description: "Soyuq Coca-Cola",
        price: 4,
        category: "Drinks",
        image: "images/cola.jpg"
    },
    {
        id: 5,
        name: "French Fries",
        description: "Xırtıldayan kartof",
        price: 8,
        category: "Snacks",
        image: "images/kartof.jpg"
    }
];

/* HTML elementlərini tapırıq */
const menu = document.getElementById("menu");
const categories = document.getElementById("categories");

/* Kateqoriyalarımız */
const categoryList = [
    "Hamısı",
    "Burger",
    "Pizza",
    "Drinks",
    "Snacks"
];

/* Kateqoriya düymələrini yaradırıq */
function displayCategories() {
    categories.innerHTML = "";

    categoryList.forEach(function(category) {
        const button = document.createElement("button");

        button.className = "category-btn";
        button.textContent = category;

        button.addEventListener("click", function() {
            document.querySelectorAll(".category-btn").forEach(function(btn) {
                btn.classList.remove("active");
                btn.setAttribute("aria-pressed", "false");
            });

            button.classList.add("active");
            button.setAttribute("aria-pressed", "true");

            if (category === "Hamısı") {
                displayFoods(foods);
            } else {
                const filteredFoods = foods.filter(function(food) {
                    return food.category === category;
                });

                displayFoods(filteredFoods);
            }
        });

        categories.appendChild(button);
    });

    /* İlk düyməni avtomatik seçirik */
    categories.querySelector("button").click();
}

/* Yeməkləri ekrana çıxarırıq */
function displayFoods(foodList) {
    menu.innerHTML = "";

    if (foodList.length === 0) {
        menu.textContent = "Bu kateqoriyada yemək yoxdur.";
        return;
    }

    foodList.forEach(function(food) {
        menu.innerHTML += `
            <article class="food-card">
                <img
                    src="${food.image}"
                    alt="${food.name}"
                    class="food-image"
                >

                <h3>${food.name}</h3>
                <p>${food.description}</p>

                <div class="price">
                    ${food.price} GEL
                </div>
            </article>
        `;
    });
}

/* Sayt açıldıqda menyunu hazırlayırıq */
displayCategories();
