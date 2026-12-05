
import { supabase } from "./supabase.js";

async function initializeAdmin() {
    // 1. Admin sessiyasını yoxla
    const { data, error } = await supabase.auth.getSession();

    if (error || !data.session) {
        window.location.replace("login.html");
        return;
    }

    // 2. HTML elementləri
    const foodList = document.getElementById("foodList");
    const foodForm = document.getElementById("foodForm");
    const message = document.getElementById("message");
    const logoutButton = document.getElementById("logoutButton");

    const categoryForm = document.getElementById("categoryForm");
    const categoryNameInput = document.getElementById("categoryName");
    const categoryList = document.getElementById("categoryList");
    const categorySelect = document.getElementById("category");

    if (
        !foodList || !foodForm || !message || !logoutButton ||
        !categoryForm || !categoryNameInput || !categoryList ||
        !categorySelect
    ) {
        console.error("Admin HTML elementləri tapılmadı.");
        return;
    }

    let editingFood = null;

    const submitButton = foodForm.querySelector(
        'button[type="submit"], button:not([type]), input[type="submit"]'
    );

    // 3. Hesabdan çıxış
    logoutButton.addEventListener("click", async function () {
        logoutButton.disabled = true;

        const { error } = await supabase.auth.signOut();

        if (error) {
            message.textContent = "Çıxış xətası: " + error.message;
            logoutButton.disabled = false;
            return;
        }

        window.location.replace("login.html");
    });

    // 4. Kateqoriyaları Supabase-dən yüklə
    async function loadCategories(selectedValue = "") {
        const { data, error } = await supabase
            .from("categories")
            .select("*")
            .order("name", { ascending: true });

        if (error) {
            console.error("Kateqoriya yükləmə xətası:", error);
            message.textContent = "Kateqoriyalar yüklənmədi: " + error.message;
            return;
        }

        // ComboBox-u yenilə
        categorySelect.innerHTML = "";

        const defaultOption = document.createElement("option");
        defaultOption.value = "";
        defaultOption.textContent = "Kateqoriya seç";
        categorySelect.appendChild(defaultOption);

        // Kateqoriyaları ComboBox-a əlavə et
        (data || []).forEach(category => {
            const option = document.createElement("option");
            option.value = category.name;
            option.textContent = category.name;

            categorySelect.appendChild(option);
        });

        categorySelect.value = selectedValue;

        // Kateqoriya siyahısını yenilə
        categoryList.innerHTML = "";

        if (!data || data.length === 0) {
            categoryList.textContent = "Hələ kateqoriya yoxdur.";
            return;
        }

        data.forEach(category => {
            const item = document.createElement("div");
            item.className = "category-admin-item";

            const name = document.createElement("span");
            name.textContent = category.name;

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.textContent = "Sil";
            deleteButton.className = "admin-delete-btn";

            deleteButton.addEventListener("click", () => {
                deleteCategory(category);
            });

            item.append(name, deleteButton);
            categoryList.appendChild(item);
        });
    }

    // 5. Yeni kateqoriya əlavə et
    categoryForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const name = categoryNameInput.value.trim();

        if (!name) {
            message.textContent = "Kateqoriya adını daxil et.";
            return;
        }

        const categoryButton = categoryForm.querySelector(
            'button[type="submit"]'
        );

        if (categoryButton) categoryButton.disabled = true;

        message.textContent = "Kateqoriya əlavə olunur...";

        try {
            const { error } = await supabase
                .from("categories")
                .insert([{ name }]);

            if (error) {
                if (error.code === "23505") {
                    throw new Error("Bu kateqoriya artıq mövcuddur.");
                }

                throw error;
            }

            categoryForm.reset();

            await loadCategories();

            message.textContent = "Kateqoriya uğurla əlavə edildi!";

        } catch (error) {
            console.error("Kateqoriya əlavə etmə xətası:", error);
            message.textContent = "Xəta: " + error.message;

        } finally {
            if (categoryButton) categoryButton.disabled = false;
        }
    });

    // 6. Kateqoriyanı sil
    async function deleteCategory(category) {
        // Əvvəlcə bu kateqoriyada yemək olub-olmadığını yoxla
        const { count, error: checkError } = await supabase
            .from("foods")
            .select("id", { count: "exact", head: true })
            .eq("category", category.name);

        if (checkError) {
            message.textContent = "Yoxlama xətası: " + checkError.message;
            return;
        }

        if (count > 0) {
            message.textContent =
                `"${category.name}" kateqoriyasında yeməklər var. Əvvəlcə onları başqa kateqoriyaya keçir.`;
            return;
        }

        const confirmed = confirm(
            `"${category.name}" kateqoriyasını silmək istəyirsən?`
        );

        if (!confirmed) return;

        const { error } = await supabase
            .from("categories")
            .delete()
            .eq("id", category.id);

        if (error) {
            message.textContent = "Silinmə xətası: " + error.message;
            return;
        }

        await loadCategories();

        message.textContent = "Kateqoriya uğurla silindi!";
    }

    // 7. Redaktədən imtina düyməsi
    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.textContent = "Redaktədən imtina et";
    cancelButton.style.display = "none";

    cancelButton.addEventListener("click", cancelEdit);

    if (submitButton) {
        submitButton.insertAdjacentElement("afterend", cancelButton);
    }

    // 8. Formu sıfırla
    function resetForm() {
        editingFood = null;
        foodForm.reset();

        if (submitButton) {
            submitButton.textContent = "Yeməyi əlavə et";
        }

        cancelButton.style.display = "none";
    }

    // 9. Şəkil yükləmə
    async function uploadImage(imageFile) {
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(imageFile.type)) {
            throw new Error("Yalnız JPG, PNG və WEBP şəkilləri qəbul olunur.");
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

    // 10. Yeməkləri göstər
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
                image.className = "food-image";
                image.loading = "lazy";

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

            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.textContent = "Redaktə et";
            editButton.className = "admin-edit-btn";

            editButton.addEventListener("click", () => {
                editFood(food);
            });

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.textContent = "Sil";
            deleteButton.className = "admin-delete-btn";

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

    // 11. Yeməyi redaktə et
    async function editFood(food) {
        editingFood = food;

        await loadCategories(food.category);

        document.getElementById("name").value = food.name;
        document.getElementById("description").value =
            food.description || "";
        document.getElementById("price").value = food.price;
        document.getElementById("category").value = food.category;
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

    // 12. Redaktədən imtina
    function cancelEdit() {
        resetForm();
        message.textContent = "Redaktə ləğv edildi.";
    }

    // 13. Yemək əlavə et və ya yenilə
    foodForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        if (submitButton) submitButton.disabled = true;

        const wasEditing = editingFood !== null;
        let uploadedPath = null;

        message.textContent = wasEditing
            ? "Dəyişikliklər yadda saxlanılır..."
            : "Yeni yemək əlavə olunur...";

        try {
            const name = document.getElementById("name").value.trim();
            const description =
                document.getElementById("description").value.trim();
            const price = Number(document.getElementById("price").value);
            const category = categorySelect.value;
            const imageFile = document.getElementById("foodImage").files[0];

            if (!name || !category || !Number.isFinite(price) || price <= 0) {
                throw new Error("Məlumatları düzgün daxil et.");
            }

            let imageUrl = wasEditing
                ? editingFood.image_url
                : null;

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

            let result;

            if (wasEditing) {
                result = await supabase
                    .from("foods")
                    .update(foodData)
                    .eq("id", editingFood.id);
            } else {
                result = await supabase
                    .from("foods")
                    .insert([foodData]);
            }

            if (result.error) throw result.error;

            resetForm();

            message.textContent = wasEditing
                ? "Yemək uğurla yeniləndi!"
                : "Yeni yemək uğurla əlavə edildi!";

            await loadFoods();

        } catch (error) {
            console.error("Əməliyyat xətası:", error);

            if (uploadedPath) {
                await supabase.storage
                    .from("food-images")
                    .remove([uploadedPath]);
            }

            message.textContent = "Xəta: " + error.message;

        } finally {
            if (submitButton) submitButton.disabled = false;
        }
    });

    // 14. Yeməyi sil
    async function deleteFood(id) {
        const confirmed = confirm("Bu yeməyi silmək istəyirsən?");

        if (!confirmed) return;

        const { error } = await supabase
            .from("foods")
            .delete()
            .eq("id", id);

        if (error) {
            message.textContent = "Silinmə xətası: " + error.message;
            return;
        }

        if (editingFood && editingFood.id === id) {
            resetForm();
        }

        message.textContent = "Yemək silindi!";

        await loadFoods();
    }

    // 15. İlkin məlumatları yüklə
    await loadCategories();
    await loadFoods();
}

// Admin panelini başladırıq
initializeAdmin().catch(error => {
    console.error("Admin başladılma xətası:", error);
    window.location.replace("login.html");
});
