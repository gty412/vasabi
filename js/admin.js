
const db = window.db;

const loginSection = document.querySelector("#login-section");
const dashboard = document.querySelector("#dashboard");
const loginForm = document.querySelector("#login-form");
const loginMessage = document.querySelector("#login-message");
const logoutBtn = document.querySelector("#logout-btn");

const productForm = document.querySelector("#product-form");
const productsContainer = document.querySelector("#admin-products");
const formMessage = document.querySelector("#form-message");

const imageInput = document.querySelector("#product-image-file");
const imagePreview = document.querySelector("#image-preview");

let currentImageUrl = "";
let products = [];
let productColors = [];

if (!db) {
    throw new Error("Supabase не подключён!");
}

// Создаём редактор цветов
const colorsEditor = document.createElement("div");
colorsEditor.id = "colors-editor";
colorsEditor.innerHTML = `
    <label style="display:block;margin-top:20px;">Цвета товара</label>

    <div id="colors-list" style="
        display:flex;
        flex-wrap:wrap;
        gap:10px;
        margin:12px 0;
    "></div>

    <div style="
        display:flex;
        flex-wrap:wrap;
        gap:10px;
        align-items:center;
    ">
        <input
            type="text"
            id="new-color-name"
            placeholder="Название цвета"
            style="flex:1;min-width:130px;"
        >

        <input
            type="color"
            id="new-color-hex"
            value="#B6F23B"
            style="width:55px;height:42px;padding:3px;"
        >

        <button type="button" id="add-color-btn">
            ДОБАВИТЬ ЦВЕТ
        </button>
    </div>
`;

document.querySelector("#product-description").after(colorsEditor);

const colorsList = document.querySelector("#colors-list");
const colorNameInput = document.querySelector("#new-color-name");
const colorHexInput = document.querySelector("#new-color-hex");
const addColorButton = document.querySelector("#add-color-btn");

// Отображение цветов в редакторе
function renderColorEditor() {
    colorsList.innerHTML = "";

    if (!productColors.length) {
        colorsList.textContent = "Цвета пока не добавлены.";
        return;
    }

    productColors.forEach((color, index) => {
        const item = document.createElement("div");

        item.style.cssText = `
            display:flex;
            align-items:center;
            gap:8px;
            padding:8px;
            border:1px solid #555;
            border-radius:8px;
        `;

        const circle = document.createElement("span");
        circle.style.cssText = `
            display:inline-block;
            width:22px;
            height:22px;
            border-radius:50%;
            background:${color.hex};
            border:1px solid #888;
        `;

        const name = document.createElement("span");
        name.textContent = color.name;

        const remove = document.createElement("button");
        remove.type = "button";
        remove.textContent = "×";
        remove.style.cssText = `
            padding:2px 8px;
            cursor:pointer;
        `;

        remove.addEventListener("click", () => {
            productColors.splice(index, 1);
            renderColorEditor();
        });

        item.append(circle, name, remove);
        colorsList.appendChild(item);
    });
}

// Добавление цвета
addColorButton.addEventListener("click", () => {
    const name = colorNameInput.value.trim();
    const hex = colorHexInput.value.toUpperCase();

    if (!name) {
        alert("Введи название цвета.");
        return;
    }

    if (productColors.some(color =>
        color.name.toLowerCase() === name.toLowerCase()
    )) {
        alert("Такой цвет уже добавлен.");
        return;
    }

    productColors.push({ name, hex });

    colorNameInput.value = "";
    renderColorEditor();
});

// Предпросмотр фотографии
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

    products = data || [];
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

        const colorInfo = document.createElement("p");
        colorInfo.textContent =
            `Цветов: ${(product.colors || []).length}`;

        const edit = document.createElement("button");
        edit.className = "edit-btn";
        edit.textContent = "ИЗМЕНИТЬ";
        edit.addEventListener("click", () => editProduct(product.id));

        const remove = document.createElement("button");
        remove.className = "delete-btn";
        remove.textContent = "УДАЛИТЬ";
        remove.addEventListener("click", () => deleteProduct(product.id));

        card.append(image, title, price, colorInfo, edit, remove);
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

        if (!allowedTypes.includes(file.type) ||
            file.size > 5 * 1024 * 1024) {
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

            description: document.querySelector("#product-description").value.trim(),

            colors: productColors
        };

        const result = id
            ? await db.from("products")
                .update(product)
                .eq("id", Number(id))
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

// Редактирование товара
function editProduct(id) {
    const product = products.find(
        item => Number(item.id) === Number(id)
    );

    if (!product) return;

    document.querySelector("#product-id").value = product.id;
    document.querySelector("#product-name").value = product.name;
    document.querySelector("#product-price").value = product.price;
    document.querySelector("#product-category").value = product.category;

    document.querySelector("#product-sizes").value =
        (product.sizes || []).join(", ");

    document.querySelector("#product-description").value =
        product.description || "";

    currentImageUrl = product.image || "";

    imagePreview.src = currentImageUrl;
    imagePreview.hidden = !currentImageUrl;

    imageInput.value = "";

    productColors = Array.isArray(product.colors)
        ? product.colors.map(color => ({
            name: color.name,
            hex: color.hex
        }))
        : [];

    renderColorEditor();

    document.querySelector("#form-title").textContent =
        "Редактировать товар";

    document.querySelector("#save-btn").textContent =
        "СОХРАНИТЬ ИЗМЕНЕНИЯ";

    document.querySelector("#cancel-edit").hidden = false;

    window.scrollTo({ top: 0, behavior: "smooth" });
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
    productColors = [];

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

    renderColorEditor();
}

document.querySelector("#cancel-edit")
    .addEventListener("click", resetForm);

renderColorEditor();
checkAdmin();
