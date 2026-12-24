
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

    // Gürcü dili üçün əlavə sahələr mövcud formaya avtomatik əlavə olunur.
    function addKaField(reference, id, labelText, tagName = "input") {
        let field = document.getElementById(id);
        if (field) return field;

        const label = document.createElement("label");
        label.htmlFor = id;
        label.textContent = labelText;

        field = document.createElement(tagName);
        field.id = id;
        field.placeholder = labelText;
        if (tagName === "input") field.type = "text";
        if (reference.className) field.className = reference.className;

        reference.insertAdjacentElement("afterend", label);
        label.insertAdjacentElement("afterend", field);
        return field;
    }

    const categoryNameKaInput = addKaField(
        categoryNameInput, "categoryNameKa", "Kateqoriya adı (Gürcücə)"
    );
    const nameInput = document.getElementById("name");
    const descriptionInput = document.getElementById("description");
    const nameKaInput = addKaField(
        nameInput, "nameKa", "Yeməyin adı (Gürcücə)"
    );
    const descriptionKaInput = addKaField(
        descriptionInput, "descriptionKa", "Təsvir (Gürcücə)", "textarea"
    );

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

    // 4. Kateqoriyaları yüklə və göstər
    async function loadCategories(selectedValue = "") {
        const { data, error } = await supabase
            .from("categories")
            .select("*")
            .order("name", { ascending: true });

        if (error) {
            console.error("Kateqoriya yükləmə xətası:", error);
            message.textContent =
                "Kateqoriyalar yüklənmədi: " + error.message;
            return;
        }

        categorySelect.innerHTML = "";

        const defaultOption = document.createElement("option");
        defaultOption.value = "";
        defaultOption.textContent = "Kateqoriya seç";
        categorySelect.appendChild(defaultOption);

        (data || []).forEach(category => {
            const option = document.createElement("option");
            option.value = category.name;
            option.textContent = category.name + (category.name_ka ? " / " + category.name_ka : "");
            categorySelect.appendChild(option);
        });

        categorySelect.value = selectedValue;

        categoryList.innerHTML = "";

        if (!data || data.length === 0) {
            categoryList.textContent = "Hələ kateqoriya yoxdur.";
            return;
        }

        data.forEach(category => {
            const item = document.createElement("div");
            item.className = "category-admin-item";

            const name = document.createElement("span");
            name.className = "category-admin-name";
            name.textContent = category.name + (category.name_ka ? " / " + category.name_ka : "");

            const actions = document.createElement("div");
            actions.className = "category-admin-actions";

            actions.style.display = "flex";
            actions.style.alignItems = "center";
            actions.style.gap = "8px";
            actions.style.flexShrink = "0";

            // Kateqoriyanı redaktə et
            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.textContent = "Redaktə et";
            editButton.className = "admin-edit-btn";
            editButton.style.margin = "0";

            editButton.addEventListener("click", () => {
                editCategory(category);
            });

            // Kateqoriyanı sil
            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.textContent = "Sil";
            deleteButton.className = "admin-delete-btn";
            deleteButton.style.margin = "0";

            deleteButton.addEventListener("click", () => {
                deleteCategory(category);
            });

            actions.append(editButton, deleteButton);
            item.append(name, actions);
            categoryList.appendChild(item);
        });
    }

    // 5. Yeni kateqoriya əlavə et
    categoryForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const name = categoryNameInput.value.trim();
        const nameKa = categoryNameKaInput.value.trim();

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
                .insert([{ name, name_az: name, name_ka: nameKa || null }]);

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

    // 6. Kateqoriyanın adını dəyiş
    async function editCategory(category) {
        const newName = prompt(
            `"${category.name}" üçün yeni ad daxil et:`,
            category.name
        );

        if (newName === null) return;

        const trimmedName = newName.trim();
        const newNameKa = prompt(
            `"${category.name}" kateqoriyasının gürcücə adını daxil et:`,
            category.name_ka || ""
        );
        if (newNameKa === null) return;
        const trimmedNameKa = newNameKa.trim();

        if (!trimmedName) {
            message.textContent = "Kateqoriya adı boş ola bilməz.";
            return;
        }

        if (trimmedName === category.name) return;

        const confirmed = confirm(
            `"${category.name}" kateqoriyasının adı "${trimmedName}" olsun?\n\nBu kateqoriyadakı yeməklərin kateqoriya adı da yenilənəcək.`
        );

        if (!confirmed) return;

        message.textContent = "Kateqoriya yenilənir...";

        try {
            // Eyni adlı kateqoriyanı yoxla
            const { data: existing, error: checkError } = await supabase
                .from("categories")
                .select("id")
                .eq("name", trimmedName)
                .neq("id", category.id);

            if (checkError) throw checkError;

            if (existing && existing.length > 0) {
                throw new Error("Bu adda kateqoriya artıq mövcuddur.");
            }

            // Kateqoriyanın adını dəyiş və yenilənmiş sətri geri al
            const { data: updatedCategory, error: categoryError } =
                await supabase
                    .from("categories")
                    .update({
                        name: trimmedName,
                        name_az: trimmedName,
                        name_ka: trimmedNameKa || null
                    })
                    .eq("id", category.id)
                    .select("id, name")
                    .maybeSingle();

            if (categoryError) throw categoryError;

            // Heç bir sətir yenilənməyibsə, səbəbi göstər
            if (!updatedCategory) {
                throw new Error(
                    "Kateqoriya dəyişmədi. Supabase UPDATE icazəsini və kateqoriyanın ID-sini yoxlamaq lazımdır."
                );
            }

            // Həmin kateqoriyaya aid yeməkləri yenilə
            const { error: foodError } = await supabase
                .from("foods")
                .update({ category: trimmedName })
                .eq("category", category.name);

            if (foodError) {
                // Yeməklər yenilənməsə, kateqoriyanın əvvəlki adını qaytar
                const { error: rollbackError } = await supabase
                    .from("categories")
                    .update({ name: category.name })
                    .eq("id", category.id);

                if (rollbackError) {
                    console.error(
                        "Kateqoriyanı geri qaytarma xətası:",
                        rollbackError
                    );
                }

                throw foodError;
            }

            await loadCategories();
            await loadFoods();

            message.textContent =
                "Kateqoriya adı uğurla dəyişdirildi!";

        } catch (error) {
            console.error("Kateqoriya redaktə xətası:", error);
            message.textContent = "Xəta: " + error.message;
        }
    }

    // 7. Kateqoriyanı yeməkləri silmədən sil
    async function deleteCategory(category) {
        const confirmed = confirm(
            `"${category.name}" kateqoriyası silinsin?\n\nİçindəki yeməklər silinməyəcək. Onlar kateqoriyasız qalacaq.`
        );

        if (!confirmed) return;

        message.textContent = "Kateqoriya silinir...";

        try {
            const { error: foodError } = await supabase
                .from("foods")
                .update({ category: "" })
                .eq("category", category.name);

            if (foodError) throw foodError;

            const { error: categoryError } = await supabase
                .from("categories")
                .delete()
                .eq("id", category.id);

            if (categoryError) throw categoryError;

            await loadCategories();
            await loadFoods();

            message.textContent =
                "Kateqoriya silindi. Yeməklər qorunub saxlanıldı.";

        } catch (error) {
            console.error("Kateqoriya silmə xətası:", error);
            message.textContent = "Xəta: " + error.message;
        }
    }

    // 8. Redaktədən imtina düyməsi
    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.textContent = "Redaktədən imtina et";
    cancelButton.style.display = "none";

    cancelButton.addEventListener("click", cancelEdit);

    if (submitButton) {
        submitButton.insertAdjacentElement("afterend", cancelButton);
    }

    // 9. Formu sıfırla
    function resetForm() {
        editingFood = null;
        foodForm.reset();

        if (submitButton) {
            submitButton.textContent = "Yeməyi əlavə et";
        }

        cancelButton.style.display = "none";
    }

    // 10. Şəkil yükləmə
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

    // 11. Yeməkləri göstər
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
            name.textContent = food.name + (food.name_ka ? " / " + food.name_ka : "");

            const description = document.createElement("p");
            description.textContent = (food.description || "") +
                (food.description_ka ? " / " + food.description_ka : "");

            const price = document.createElement("p");
            price.textContent = food.price + " GEL";

            const category = document.createElement("p");
            category.textContent = food.category || "Kateqoriyasız";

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

    // 12. Yeməyi redaktə et
    async function editFood(food) {
        editingFood = food;

        await loadCategories(food.category || "");

        document.getElementById("name").value = food.name_az || food.name || "";
        nameKaInput.value = food.name_ka || "";
        document.getElementById("description").value =
            food.description_az || food.description || "";
        descriptionKaInput.value = food.description_ka || "";
        document.getElementById("price").value = food.price;
        document.getElementById("category").value = food.category || "";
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

    // 13. Redaktədən imtina
    function cancelEdit() {
        resetForm();
        message.textContent = "Redaktə ləğv edildi.";
    }

    // 14. Yemək əlavə et və ya yenilə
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
            const nameKa = nameKaInput.value.trim();

            const description =
                document.getElementById("description").value.trim();
            const descriptionKa = descriptionKaInput.value.trim();

            const price = Number(
                document.getElementById("price").value
            );

            const category = categorySelect.value;
            const imageFile =
                document.getElementById("foodImage").files[0];

            if (
                !name ||
                !category ||
                !Number.isFinite(price) ||
                price <= 0
            ) {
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
                name_az: name,
                name_ka: nameKa || null,
                description,
                description_az: description,
                description_ka: descriptionKa || null,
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

    // 15. Yeməyi sil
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
            message.textContent =
                "Silinmə xətası: " + error.message;
            return;
        }

        if (editingFood && editingFood.id === id) {
            resetForm();
        }

        message.textContent = "Yemək silindi!";

        await loadFoods();
    }

    // 16. İlkin məlumatları yüklə
    await loadCategories();
    await loadFoods();
}

// Admin panelini başladırıq
initializeAdmin().catch(error => {
    console.error("Admin başladılma xətası:", error);
    window.location.replace("login.html");
});
