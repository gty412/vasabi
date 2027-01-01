
const loginSection = document.querySelector("#login-section");
const dashboard = document.querySelector("#dashboard");
const loginForm = document.querySelector("#login-form");
const loginMessage = document.querySelector("#login-message");
const logoutBtn = document.querySelector("#logout-btn");

const productForm = document.querySelector("#product-form");
const productsContainer = document.querySelector("#admin-products");
const formMessage = document.querySelector("#form-message");

let currentImageUrl = "";
let products = [];

const imageInput = document.querySelector("#product-image-file");
const imagePreview = document.querySelector("#image-preview");

imageInput.addEventListener("change", () => {
    const file = imageInput.files[0];

    if (!file) return;

    imagePreview.src = URL.createObjectURL(file);
    imagePreview.hidden = false;
});

// Проверка администратора

async function checkAdmin() {
    const { data: { session }, error } =
        await db.auth.getSession();

    if (error || !session) {
        showLogin();
        return;
    }

    const { data, error: adminError } =
        await db.rpc("is_admin");

    if (adminError || data !== true) {
        await db.auth.signOut();
        showLogin();
        loginMessage.textContent =
            "У этого аккаунта нет прав администратора.";
        return;
    }

    showDashboard();
}

// Переключение экранов

function showLogin() {
    loginSection.hidden = false;
    dashboard.hidden = true;
    logoutBtn.hidden = true;
}

function showDashboard() {
    loginSection.hidden = true;
    dashboard.hidden = false;
    logoutBtn.hidden = false;

    loadProducts();
}

// Авторизация

loginForm.addEventListener("submit", async event => {
    event.preventDefault();

    loginMessage.textContent = "Выполняется вход...";

    const email = document.querySelector("#email").value;
    const password = document.querySelector("#password").value;

    const { error } = await db.auth.signInWithPassword({
        email,
        password
    });

    if (error) {
        loginMessage.textContent = error.message;
        return;
    }

    await checkAdmin();
});

// Выход

logoutBtn.addEventListener("click", async () => {
    await db.auth.signOut();
    showLogin();
});

// Загрузка товаров

async function loadProducts() {
    productsContainer.innerHTML = "Загрузка...";

    const { data, error } = await db
        .from("products")
        .select("*")
        .order("id", { ascending: true });

    if (error) {
        productsContainer.textContent = error.message;
        return;
    }

    products = data;
    renderProducts();
}

// Отображение товаров

function renderProducts() {
    document.querySelector("#product-count").textContent =
        `${products.length} PRODUCTS`;

    productsContainer.innerHTML = "";

    products.forEach(product => {
        const card = document.createElement("article");
        card.className = "admin-product";

        const image = document.createElement("img");
        image.src = product.image || "";
        image.alt = product.name;

        const title = document.createElement("h3");
        title.textContent = product.name;

        const price = document.createElement("p");
        price.textContent = `${product.price} ₴`;

        const edit = document.createElement("button");
        edit.className = "edit-btn";
        edit.textContent = "ИЗМЕНИТЬ";
        edit.addEventListener("click", () => editProduct(product.id));

        const remove = document.createElement("button");
        remove.className = "delete-btn";
        remove.textContent = "УДАЛИТЬ";
        remove.addEventListener("click", () => deleteProduct(product.id));

        card.append(image, title, price, edit, remove);
        productsContainer.appendChild(card);
    });
}

// Сохранение товара


productForm.addEventListener("submit", async event => {
    event.preventDefault();

    const id = document.querySelector("#product-id").value;
    const file = imageInput.files[0];

    const name = document.querySelector("#product-name").value.trim();
    const price = Number(document.querySelector("#product-price").value);

    if (!name || !Number.isFinite(price) || price < 1) {
        formMessage.textContent = "Проверь название и цену.";
        return;
    }

    if (!id && !file) {
        formMessage.textContent = "Выбери фотографию товара.";
        return;
    }

    if (file) {
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type) || file.size > 5 * 1024 * 1024) {
            formMessage.textContent =
                "Выбери JPG, PNG или WEBP размером до 5 МБ.";
            return;
        }
    }

    const saveButton = document.querySelector("#save-btn");
    saveButton.disabled = true;
    formMessage.textContent = "Сохранение...";

    try {
        let imageUrl = currentImageUrl;

        if (file) {
            const extension = file.name.split(".").pop().toLowerCase();
            const filePath = `${crypto.randomUUID()}.${extension}`;

            const { error: uploadError } = await db.storage
                .from("products")
                .upload(filePath, file, {
                    upsert: false,
                    contentType: file.type
                });

            if (uploadError) throw uploadError;

            const { data } = db.storage
                .from("products")
                .getPublicUrl(filePath);

            imageUrl = data.publicUrl;
        }

        const product = {
            name,
            price,
            category: document.querySelector("#product-category").value,
            image: imageUrl,
            sizes: document.querySelector("#product-sizes").value
                .split(",")
                .map(size => size.trim().toUpperCase())
                .filter(Boolean),
            description: document.querySelector("#product-description").value.trim()
        };

        const result = id
            ? await db.from("products").update(product).eq("id", Number(id))
            : await db.from("products").insert(product);

        if (result.error) throw result.error;

        formMessage.textContent = "Товар успешно сохранён!";

        resetForm();
        await loadProducts();

    } catch (error) {
        console.error(error);
        formMessage.textContent = error.message;
    } finally {
        saveButton.disabled = false;
    }
});


// Редактирование

function editProduct(id) {
    const product = products.find(item => item.id === id);

    if (!product) return;

    document.querySelector("#product-id").value = product.id;
    document.querySelector("#product-name").value = product.name;
    document.querySelector("#product-price").value = product.price;
    document.querySelector("#product-category").value = product.category;
    document.querySelector("#product-image").value = product.image || "";
    document.querySelector("#product-sizes").value =
        (product.sizes || []).join(", ");
    document.querySelector("#product-description").value =
        product.description || "";

    document.querySelector("#form-title").textContent =
        "Редактировать товар";

    document.querySelector("#save-btn").textContent =
        "СОХРАНИТЬ ИЗМЕНЕНИЯ";

    document.querySelector("#cancel-edit").hidden = false;

    window.scrollTo({ top: 0, behavior: "smooth" });
    currentImageUrl = product.image || "";

    imagePreview.src = currentImageUrl;
    imagePreview.hidden = !currentImageUrl;
    
    imageInput.value = "";
}

// Удаление

async function deleteProduct(id) {
    if (!confirm("Точно удалить этот товар?")) return;

    const { error } = await db
        .from("products")
        .delete()
        .eq("id", id);

    if (error) {
        alert(error.message);
        return;
    }

    await loadProducts();
}

// Сброс формы

function resetForm() {
    currentImageUrl = "";
    imageInput.value = "";
    imagePreview.src = "";
    imagePreview.hidden = true;
    productForm.reset();

    document.querySelector("#product-id").value = "";
    document.querySelector("#form-title").textContent =
        "Добавить товар";

    document.querySelector("#save-btn").textContent =
        "СОХРАНИТЬ ТОВАР";

    document.querySelector("#cancel-edit").hidden = true;
}

document.querySelector("#cancel-edit").addEventListener("click", resetForm);

// Запуск

checkAdmin();
