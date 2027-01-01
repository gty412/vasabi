
// ========================================
// VASABI.STORE — MAIN.JS
// ========================================

let products = [];

let cart = JSON.parse(
    localStorage.getItem("vasabi-cart") || "[]"
);

let activeCategory = "all";

const container = document.querySelector("#products");
const overlay = document.querySelector("#cart-overlay");

// ========================================
// CART STORAGE
// ========================================

function saveCart() {
    localStorage.setItem(
        "vasabi-cart",
        JSON.stringify(cart)
    );
}

function normalizeCart() {
    cart = cart
        .filter(item => item && item.id != null)
        .map(item => ({
            id: Number(item.id),
            size: item.size || "M",
            quantity: Math.max(1, Number(item.quantity) || 1)
        }));

    saveCart();
}

// ========================================
// LOAD PRODUCTS
// ========================================

async function loadProducts() {
    try {
        if (!window.db) {
            throw new Error("Supabase не подключён");
        }

        const { data, error } = await window.db
            .from("products")
            .select("*")
            .order("id", { ascending: true });

        if (error) throw error;

        products = (data || []).map(product => ({
            ...product,
            id: Number(product.id),
            price: Number(product.price),
            sizes: product.sizes || ["S", "M", "L", "XL"]
        }));

        renderProducts();
        renderCart();

        console.log("Товары загружены:", products);

    } catch (error) {
        console.error("Ошибка загрузки товаров:", error);

        if (container) {
            container.innerHTML = `
                <p>Не удалось загрузить товары.</p>
                <button onclick="loadProducts()">Повторить</button>
            `;
        }
    }
}

// ========================================
// RENDER PRODUCTS
// ========================================

function renderProducts() {
    if (!container) return;

    const search = document.querySelector("#search")
        ?.value.toLowerCase().trim() || "";

    const size = document.querySelector("#size-filter")
        ?.value || "all";

    const sort = document.querySelector("#sort")
        ?.value || "default";

    let filtered = products.filter(product => {
        const categoryMatch =
            activeCategory === "all" ||
            product.category === activeCategory;

        const searchMatch =
            product.name.toLowerCase().includes(search);

        const sizeMatch =
            size === "all" ||
            product.sizes.includes(size);

        return categoryMatch && searchMatch && sizeMatch;
    });

    if (sort === "low") {
        filtered.sort((a, b) => a.price - b.price);
    }

    if (sort === "high") {
        filtered.sort((a, b) => b.price - a.price);
    }

    container.innerHTML = "";

    const countElement = document.querySelector("#products-count");

    if (countElement) {
        countElement.textContent =
            `${filtered.length} PRODUCTS`;
    }

    const noProducts = document.querySelector("#no-products");

    if (noProducts) {
        noProducts.style.display =
            filtered.length === 0 ? "block" : "none";
    }

    filtered.forEach(product => {
        const card = document.createElement("article");

        card.className = "product";

        // ID товара из Supabase
        card.dataset.id = product.id;

        const image = document.createElement("img");

        image.className = "product-image";
        image.src = product.image || "";
        image.alt = product.name;
        image.loading = "lazy";

        const info = document.createElement("div");
        info.className = "product-info";

        const title = document.createElement("h3");
        title.textContent = product.name;

        const price = document.createElement("p");
        price.textContent = `${product.price} ₴`;

        info.append(title, price);

        const sizeLabel = document.createElement("div");
        sizeLabel.className = "size-label";
        sizeLabel.textContent = "SELECT SIZE";

        const sizesContainer = document.createElement("div");
        sizesContainer.className = "size-options";

        product.sizes.forEach(size => {
            const button = document.createElement("button");

            button.type = "button";
            button.className = "size-btn";
            button.dataset.size = size;
            button.textContent = size;

            sizesContainer.appendChild(button);
        });

        const addButton = document.createElement("button");

        addButton.type = "button";
        addButton.className = "shop-btn add-btn";
        addButton.dataset.id = product.id;
        addButton.textContent = "ADD TO BAG +";

        card.append(
            image,
            info,
            sizeLabel,
            sizesContainer,
            addButton
        );

        container.appendChild(card);
    });
}

// ========================================
// OPEN PRODUCT PAGE
// ========================================

function openProduct(id) {
    const product = products.find(
        item => Number(item.id) === Number(id)
    );

    if (!product) {
        alert("Товар не найден!");
        return;
    }

    window.location.href =
        `product.html?id=${encodeURIComponent(product.id)}`;
}

// ========================================
// ADD TO CART
// ========================================

function addToCart(id, size) {
    id = Number(id);

    const product = products.find(
        item => item.id === id
    );

    if (!product) {
        alert("Товар не найден!");
        return;
    }

    const item = cart.find(item =>
        Number(item.id) === id &&
        item.size === size
    );

    if (item) {
        item.quantity++;
    } else {
        cart.push({
            id,
            size,
            quantity: 1
        });
    }

    saveCart();
    renderCart();

    console.log("Корзина:", cart);
}

// ========================================
// CHANGE QUANTITY
// ========================================

function changeQuantity(id, size, amount) {
    const item = cart.find(item =>
        Number(item.id) === Number(id) &&
        item.size === size
    );

    if (!item) return;

    item.quantity += amount;

    if (item.quantity <= 0) {
        removeFromCart(id, size);
        return;
    }

    saveCart();
    renderCart();
}

// ========================================
// REMOVE FROM CART
// ========================================

function removeFromCart(id, size) {
    cart = cart.filter(item =>
        !(
            Number(item.id) === Number(id) &&
            item.size === size
        )
    );

    saveCart();
    renderCart();
}

// ========================================
// RENDER CART
// ========================================

function renderCart() {
    const itemsContainer =
        document.querySelector("#cart-items");

    if (!itemsContainer) return;

    itemsContainer.innerHTML = "";

    let total = 0;
    let count = 0;

    cart.forEach(item => {
        const product = products.find(
            p => p.id === Number(item.id)
        );

        if (!product) return;

        const quantity = Number(item.quantity) || 1;

        total += product.price * quantity;
        count += quantity;

        const element = document.createElement("div");
        element.className = "cart-item";

        const image = document.createElement("img");

        image.src = product.image || "";
        image.alt = product.name;

        const info = document.createElement("div");
        info.className = "cart-item-info";

        const title = document.createElement("h3");
        title.textContent = product.name;

        const price = document.createElement("p");
        price.textContent = `${product.price} ₴`;

        const size = document.createElement("small");
        size.textContent = `SIZE: ${item.size}`;

        const quantityContainer = document.createElement("div");
        quantityContainer.className = "quantity";

        const minus = document.createElement("button");
        minus.type = "button";
        minus.dataset.action = "minus";
        minus.dataset.id = item.id;
        minus.dataset.size = item.size;
        minus.textContent = "−";

        const quantityText = document.createElement("span");
        quantityText.textContent = quantity;

        const plus = document.createElement("button");
        plus.type = "button";
        plus.dataset.action = "plus";
        plus.dataset.id = item.id;
        plus.dataset.size = item.size;
        plus.textContent = "+";

        quantityContainer.append(
            minus,
            quantityText,
            plus
        );

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "remove-btn";
        remove.dataset.action = "remove";
        remove.dataset.id = item.id;
        remove.dataset.size = item.size;
        remove.textContent = "REMOVE";

        info.append(
            title,
            price,
            size,
            quantityContainer,
            remove
        );

        element.append(image, info);

        itemsContainer.appendChild(element);
    });

    if (count === 0) {
        itemsContainer.innerHTML =
            '<p class="empty-cart">YOUR BAG IS EMPTY.</p>';
    }

    const totalElement =
        document.querySelector("#cart-total");

    const countElement =
        document.querySelector("#cart-count");

    if (totalElement) {
        totalElement.textContent = `${total} ₴`;
    }

    if (countElement) {
        countElement.textContent = count;
    }
}

// ========================================
// CATEGORY FILTER
// ========================================

document.querySelector("#categories")
    ?.addEventListener("click", event => {

        const button = event.target.closest(".category-btn");

        if (!button) return;

        activeCategory = button.dataset.category;

        document.querySelectorAll(".category-btn")
            .forEach(item => {
                item.classList.remove("active");
            });

        button.classList.add("active");

        renderProducts();
    });

// ========================================
// SEARCH AND FILTERS
// ========================================

document.querySelector("#search")
    ?.addEventListener("input", renderProducts);

document.querySelector("#size-filter")
    ?.addEventListener("change", renderProducts);

document.querySelector("#sort")
    ?.addEventListener("change", renderProducts);

// ========================================
// PRODUCT CARD EVENTS
// ========================================

container?.addEventListener("click", event => {

    // Выбор размера
    const sizeButton = event.target.closest(".size-btn");

    if (sizeButton) {
        const card = sizeButton.closest(".product");

        card.querySelectorAll(".size-btn")
            .forEach(button => {
                button.classList.remove("selected");
            });

        sizeButton.classList.add("selected");

        return;
    }

    // Добавление в корзину
    const addButton = event.target.closest(".add-btn");

    if (addButton) {
        const card = addButton.closest(".product");

        const selected = card.querySelector(
            ".size-btn.selected"
        );

        if (!selected) {
            alert("Сначала выбери размер!");
            return;
        }

        addToCart(
            addButton.dataset.id,
            selected.dataset.size
        );

        return;
    }

    // Переход на страницу товара
    const card = event.target.closest(".product");

    if (card) {
        openProduct(card.dataset.id);
    }
});

// ========================================
// CART EVENTS
// ========================================

document.querySelector("#cart-items")
    ?.addEventListener("click", event => {

        const button = event.target.closest("button");

        if (!button) return;

        const id = Number(button.dataset.id);
        const size = button.dataset.size;

        if (button.dataset.action === "plus") {
            changeQuantity(id, size, 1);
        }

        if (button.dataset.action === "minus") {
            changeQuantity(id, size, -1);
        }

        if (button.dataset.action === "remove") {
            removeFromCart(id, size);
        }
    });

// ========================================
// OPEN / CLOSE CART
// ========================================

document.querySelector("#open-cart")
    ?.addEventListener("click", () => {
        overlay?.classList.add("active");
    });

document.querySelector("#close-cart")
    ?.addEventListener("click", () => {
        overlay?.classList.remove("active");
    });

overlay?.addEventListener("click", event => {
    if (event.target === overlay) {
        overlay.classList.remove("active");
    }
});

// ========================================
// CHECKOUT
// ========================================

document.querySelector("#checkout-btn")
    ?.addEventListener("click", () => {

        if (cart.length === 0) {
            alert("Your bag is empty!");
            return;
        }

        saveCart();

        window.location.href = "checkout.html";
    });

// ========================================
// INITIALIZATION
// ========================================

normalizeCart();
loadProducts();
