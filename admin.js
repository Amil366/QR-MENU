
import { supabase } from "./supabase.js";

const foodList = document.getElementById("foodList");
const foodForm = document.getElementById("foodForm");
const message = document.getElementById("message");

let editingFood = null;

const submitButton = foodForm.querySelector(
    'button[type="submit"], button:not([type]), input[type="submit"]'
);

// Redaktədən imtina düyməsi
const cancelButton = document.createElement("button");
cancelButton.type = "button";
cancelButton.textContent = "Redaktədən imtina et";
cancelButton.style.display = "none";
cancelButton.addEventListener("click", cancelEdit);

if (submitButton) {
    submitButton.insertAdjacentElement("afterend", cancelButton);
}

// Formu ilkin vəziyyətə qaytar
function resetForm() {
    editingFood = null;
    foodForm.reset();

    if (submitButton) {
        submitButton.textContent = "Yemək əlavə et";
    }

    cancelButton.style.display = "none";
}

// Şəkil yükləmə
async function uploadImage(imageFile) {
    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!allowedTypes.includes(imageFile.type)) {
        throw new Error(
            "Yalnız JPG, PNG və WEBP şəkilləri qəbul olunur."
        );
    }

    if (imageFile.size > 5 * 1024 * 1024) {
        throw new Error("Şəkil maksimum 5 MB ola bilər.");
    }

    const extension = imageFile.name.split(".").pop().toLowerCase();
    const fileName = `${crypto.randomUUID()}.${extension}`;

    const { data, error } = await supabase.storage
        .from("food-images")
        .upload(fileName, imageFile);

    if (error) throw error;

    const { data: publicData } = supabase.storage
        .from("food-images")
        .getPublicUrl(data.path);

    return {
        url: publicData.publicUrl,
        path: data.path
    };
}

// Yeməkləri göstər
async function loadFoods() {
    const { data, error } = await supabase
        .from("foods")
        .select("*")
        .order("id", { ascending: true });

    if (error) {
        console.error("Yükləmə xətası:", error);
        foodList.textContent = "Yeməklər yüklənmədi.";
        return;
    }

    foodList.innerHTML = "";

    if (!data || data.length === 0) {
        foodList.textContent = "Menyuda hələ yemək yoxdur.";
        return;
    }

    data.forEach(food => {
        const item = document.createElement("div");
        item.className = "food-card";

        if (food.image_url) {
            const image = document.createElement("img");
            image.src = food.image_url;
            image.alt = food.name;
            image.style.width = "150px";
            image.style.height = "120px";
            image.style.objectFit = "cover";
            image.style.borderRadius = "10px";

            item.appendChild(image);
        }

        const name = document.createElement("h3");
        name.textContent = food.name;

        const description = document.createElement("p");
        description.textContent = food.description || "";

        const price = document.createElement("p");
        price.textContent = food.price + " GEL";

        const category = document.createElement("p");
        category.textContent = food.category;

        // Redaktə düyməsi
        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.textContent = "Redaktə et";

        editButton.addEventListener("click", () => {
            editFood(food);
        });

        // Sil düyməsi
        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "Sil";

        deleteButton.addEventListener("click", () => {
            deleteFood(food.id);
        });

        item.append(
            name,
            description,
            price,
            category,
            editButton,
            deleteButton
        );

        foodList.appendChild(item);
    });
}

// Yeməyi redaktə et
function editFood(food) {
    editingFood = food;

    document.getElementById("name").value = food.name;
    document.getElementById("description").value =
        food.description || "";

    document.getElementById("price").value = food.price;
    document.getElementById("category").value = food.category;

    // Yeni şəkil seçilməsə, köhnə şəkil qalacaq
    document.getElementById("foodImage").value = "";

    if (submitButton) {
        submitButton.textContent = "Dəyişiklikləri yadda saxla";
    }

    cancelButton.style.display = "block";

    message.textContent = `"${food.name}" redaktə olunur.`;

    foodForm.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

// Redaktədən imtina
function cancelEdit() {
    resetForm();
    message.textContent = "Redaktə ləğv edildi.";
}

// Əlavə et və ya yenilə
foodForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    if (submitButton) {
        submitButton.disabled = true;
    }

    const wasEditing = editingFood !== null;

    message.textContent = wasEditing
        ? "Dəyişikliklər yadda saxlanılır..."
        : "Yeni yemək əlavə olunur...";

    let uploadedPath = null;

    try {
        const name = document.getElementById("name").value.trim();
        const description = document.getElementById("description").value.trim();
        const price = Number(document.getElementById("price").value);
        const category = document.getElementById("category").value.trim();
        const imageFile = document.getElementById("foodImage").files[0];

        if (!name || !category || !Number.isFinite(price) || price <= 0) {
            throw new Error("Məlumatları düzgün daxil et.");
        }

        // Əvvəlki şəkli qoruyuruq
        let imageUrl = wasEditing
            ? editingFood.image_url
            : null;

        // Yeni şəkil seçilibsə yükləyirik
        if (imageFile) {
            const uploaded = await uploadImage(imageFile);
            imageUrl = uploaded.url;
            uploadedPath = uploaded.path;
        }

        const foodData = {
            name,
            description,
            price,
            category,
            image_url: imageUrl
        };

        let error;

        if (wasEditing) {
            const result = await supabase
                .from("foods")
                .update(foodData)
                .eq("id", editingFood.id);

            error = result.error;
        } else {
            const result = await supabase
                .from("foods")
                .insert([foodData]);

            error = result.error;
        }

        if (error) throw error;

        // Uğurlu əməliyyatdan sonra formu sıfırlayırıq,
        // amma ləğv mesajını göstərmirik.
        resetForm();

        message.textContent = wasEditing
            ? "Yemək uğurla yeniləndi!"
            : "Yeni yemək uğurla əlavə edildi!";

        await loadFoods();

    } catch (error) {
        console.error("Əməliyyat xətası:", error);

        // Əməliyyat uğursuz olarsa yeni şəkli silirik
        if (uploadedPath) {
            await supabase.storage
                .from("food-images")
                .remove([uploadedPath]);
        }

        message.textContent = "Xəta: " + error.message;

    } finally {
        if (submitButton) {
            submitButton.disabled = false;
        }
    }
});

// Yeməyi sil
async function deleteFood(id) {
    const confirmed = confirm(
        "Bu yeməyi silmək istəyirsən?"
    );

    if (!confirmed) return;

    const { error } = await supabase
        .from("foods")
        .delete()
        .eq("id", id);

    if (error) {
        console.error("Silinmə xətası:", error);
        message.textContent = "Silinmə xətası: " + error.message;
        return;
    }

    if (editingFood && editingFood.id === id) {
        resetForm();
    }

    message.textContent = "Yemək silindi!";

    await loadFoods();
}

loadFoods();
