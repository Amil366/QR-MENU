
import { supabase } from "./supabase.js";

const foodList = document.getElementById("foodList");
const foodForm = document.getElementById("foodForm");
const message = document.getElementById("message");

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

        // Şəkil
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

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Sil";

        deleteButton.addEventListener("click", () => {
            deleteFood(food.id);
        });

        item.append(name, description, price, category, deleteButton);
        foodList.appendChild(item);
    });
}

// Yeni yemək əlavə et
foodForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    message.textContent = "Yemək əlavə olunur...";

    const name = document.getElementById("name").value.trim();
    const description = document.getElementById("description").value.trim();
    const price = Number(document.getElementById("price").value);
    const category = document.getElementById("category").value.trim();
    const imageFile = document.getElementById("foodImage").files[0];

    if (!name || !category || !Number.isFinite(price) || price <= 0) {
        message.textContent = "Məlumatları düzgün daxil et.";
        return;
    }

    let imageUrl = null;
    let uploadedPath = null;

    // Şəkil seçilibsə Storage-ə yüklə
    if (imageFile) {
        const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

        if (!allowedTypes.includes(imageFile.type)) {
            message.textContent = "Yalnız JPG, PNG və WEBP şəkilləri qəbul olunur.";
            return;
        }

        if (imageFile.size > 5 * 1024 * 1024) {
            message.textContent = "Şəkil maksimum 5 MB ola bilər.";
            return;
        }

        const extension = imageFile.name.split(".").pop().toLowerCase();
        const fileName = `${crypto.randomUUID()}.${extension}`;

        const { data: uploadData, error: uploadError } = await supabase.storage
            .from("food-images")
            .upload(fileName, imageFile);

        if (uploadError) {
            console.error("Şəkil yükləmə xətası:", uploadError);
            message.textContent = "Şəkil yüklənmədi: " + uploadError.message;
            return;
        }

        uploadedPath = uploadData.path;

        const { data: publicData } = supabase.storage
            .from("food-images")
            .getPublicUrl(uploadedPath);

        imageUrl = publicData.publicUrl;
    }

    const newFood = {
        name,
        description,
        price,
        category,
        image_url: imageUrl
    };

    const { error } = await supabase
        .from("foods")
        .insert([newFood]);

    if (error) {
        console.error("Yemək əlavə etmə xətası:", error);

        // Database-ə əlavə olunmadıqda yüklənmiş şəkli sil
        if (uploadedPath) {
            await supabase.storage
                .from("food-images")
                .remove([uploadedPath]);
        }

        message.textContent = "Xəta: " + error.message;
        return;
    }

    message.textContent = "Yemək və şəkli uğurla əlavə edildi!";
    foodForm.reset();

    await loadFoods();
});

// Yeməyi sil
async function deleteFood(id) {
    const confirmed = confirm("Bu yeməyi silmək istəyirsən?");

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

    message.textContent = "Yemək silindi!";
    await loadFoods();
}

loadFoods();
