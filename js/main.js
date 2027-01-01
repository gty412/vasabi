
let products = [];

let cart = JSON.parse(
    localStorage.getItem("vasabi-cart") || "[]"
);

let activeCategory = "all";

const container = document.querySelector("#products");
const overlay = document.querySelector("#cart-overlay");

const uiTranslations = {
    ru: {
        all: "ВСЁ",
        "t-shirts": "ФУТБОЛКИ",
        hoodies: "ХУДИ",
        pants: "ШТАНЫ",
        accessories: "АКСЕССУАРЫ",
        selectSize: "ВЫБЕРИ РАЗМЕР",
        selectColor: "ВЫБЕРИ ЦВЕТ",
        addToBag: "В КОРЗИНУ +",
        size: "РАЗМЕР",
        color: "ЦВЕТ",
        remove: "УДАЛИТЬ",
        emptyCart: "ТВОЯ КОРЗИНА ПУСТА.",
        emptyAlert: "Твоя корзина пуста!",
        chooseSize: "Сначала выбери размер!",
        chooseColor: "Сначала выбери цвет!",
        notFound: "Товар не найден!",
        loadError: "Не удалось загрузить товары.",
        retry: "Повторить",
        products: "ТОВАРОВ",
        product: "ТОВАР",
        productsFew: "ТОВАРА"
    },
    ua: {
        all: "УСЕ",
        "t-shirts": "ФУТБОЛКИ",
        hoodies: "ХУДІ",
        pants: "ШТАНИ",
        accessories: "АКСЕСУАРИ",
        selectSize: "ОБЕРИ РОЗМІР",
        selectColor: "ОБЕРИ КОЛІР",
        addToBag: "ДО КОШИКА +",
        size: "РОЗМІР",
        color: "КОЛІР",
        remove: "ВИДАЛИТИ",
        emptyCart: "ТВІЙ КОШИК ПОРОЖНІЙ.",
        emptyAlert: "Твій кошик порожній!",
        chooseSize: "Спочатку обери розмір!",
        chooseColor: "Спочатку обери колір!",
        notFound: "Товар не знайдено!",
        loadError: "Не вдалося завантажити товари.",
        retry: "Повторити",
        products: "ТОВАРІВ",
        product: "ТОВАР",
        productsFew: "ТОВАРИ"
    }
};

function getLang() {
    return window.getLanguage?.() ||
        localStorage.getItem("vasabi-language") ||
        "ru";
}

function t(key) {
    return uiTranslations[getLang()]?.[key] ||
        uiTranslations.ru[key] ||
        key;
}

function getProductCountText(count) {
    if (getLang() === "ua") {
        if (count === 1) return `${count} ТОВАР`;
        if (count >= 2 && count <= 4) return `${count} ТОВАРИ`;
        return `${count} ТОВАРІВ`;
    }

    if (count === 1) return `${count} ТОВАР`;
    if (count >= 2 && count <= 4) return `${count} ТОВАРА`;

    return `${count} ТОВАРОВ`;
}

function saveCart() {
    localStorage.setItem("vasabi-cart", JSON.stringify(cart));
}

function normalizeCart() {
    cart = cart
        .filter(item => item && item.id != null)
        .map(item => ({
            id: Number(item.id),
            size: item.size || "M",
            color: item.color || null,
            quantity: Math.max(1, Number(item.quantity) || 1)
        }));

    saveCart();
}

function sameColor(a, b) {
    return (a?.name || "") === (b?.name || "");
}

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
            sizes: product.sizes || ["S", "M", "L", "XL"],
            colors: Array.isArray(product.colors) ? product.colors : []
        }));

        renderProducts();
        renderCart();

    } catch (error) {
        console.error("Ошибка загрузки товаров:", error);

        if (container) {
            container.innerHTML = `
                <p>${t("loadError")}</p>
                <button onclick="loadProducts()">${t("retry")}</button>
            `;
        }
    }
}

function updateCategoryTranslations() {
    document.querySelectorAll(".category-btn").forEach(button => {
        const category = button.dataset.category;
        button.textContent = t(category);
    });
}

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
        countElement.textContent = getProductCountText(filtered.length);
    }

    const noProducts = document.querySelector("#no-products");

    if (noProducts) {
        noProducts.style.display =
            filtered.length === 0 ? "block" : "none";
    }

    filtered.forEach(product => {
        const card = document.createElement("article");
        card.className = "product";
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
        sizeLabel.textContent = t("selectSize");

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

        const colorsContainer = document.createElement("div");
        colorsContainer.className = "card-colors";

        if (product.colors.length) {
            const colorLabel = document.createElement("div");
            colorLabel.className = "size-label";
            colorLabel.textContent = t("selectColor");

            const colorsOptions = document.createElement("div");
            colorsOptions.className = "color-options";

            product.colors.forEach(color => {
                const button = document.createElement("button");

                button.type = "button";
                button.className = "color-btn";
                button.dataset.colorName = color.name;
                button.dataset.colorHex = color.hex;
                button.title = color.name;
                button.setAttribute("aria-label", color.name);
                button.style.backgroundColor = color.hex;

                colorsOptions.appendChild(button);
            });

            colorsContainer.append(colorLabel, colorsOptions);
        }

        const addButton = document.createElement("button");

        addButton.type = "button";
        addButton.className = "shop-btn add-btn";
        addButton.dataset.id = product.id;
        addButton.textContent = t("addToBag");

        card.append(
            image,
            info,
            sizeLabel,
            sizesContainer,
            colorsContainer,
            addButton
        );

        container.appendChild(card);
    });

    updateCategoryTranslations();
}

function openProduct(id) {
    const product = products.find(
        item => Number(item.id) === Number(id)
    );

    if (!product) {
        alert(t("notFound"));
        return;
    }

    window.location.href =
        `product.html?id=${encodeURIComponent(product.id)}`;
}

function addToCart(id, size, color = null) {
    id = Number(id);

    const product = products.find(item => item.id === id);

    if (!product) {
        alert(t("notFound"));
        return;
    }

    const existing = cart.find(item =>
        Number(item.id) === id &&
        item.size === size &&
        sameColor(item.color, color)
    );

    if (existing) {
        existing.quantity++;
    } else {
        cart.push({
            id,
            size,
            color,
            quantity: 1
        });
    }

    saveCart();
    renderCart();
}

function changeQuantity(id, size, colorName, amount) {
    const item = cart.find(item =>
        Number(item.id) === Number(id) &&
        item.size === size &&
        (item.color?.name || "") === (colorName || "")
    );

    if (!item) return;

    item.quantity += amount;

    if (item.quantity <= 0) {
        removeFromCart(id, size, colorName);
        return;
    }

    saveCart();
    renderCart();
}

function removeFromCart(id, size, colorName) {
    cart = cart.filter(item =>
        !(
            Number(item.id) === Number(id) &&
            item.size === size &&
            (item.color?.name || "") === (colorName || "")
        )
    );

    saveCart();
    renderCart();
}

function renderCart() {
    const itemsContainer = document.querySelector("#cart-items");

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
        size.textContent = `${t("size")}: ${item.size}`;

        const color = document.createElement("small");
        color.textContent = item.color?.name
            ? `${t("color")}: ${item.color.name}`
            : `${t("color")}: —`;

        if (item.color?.hex) {
            const colorCircle = document.createElement("span");

            colorCircle.style.cssText = `
                display:inline-block;
                width:12px;
                height:12px;
                border-radius:50%;
                background:${item.color.hex};
                border:1px solid #888;
                margin-left:6px;
                vertical-align:middle;
            `;

            color.appendChild(colorCircle);
        }

        const quantityContainer = document.createElement("div");
        quantityContainer.className = "quantity";

        const minus = document.createElement("button");
        minus.type = "button";
        minus.dataset.action = "minus";
        minus.dataset.id = item.id;
        minus.dataset.size = item.size;
        minus.dataset.colorName = item.color?.name || "";
        minus.textContent = "−";

        const quantityText = document.createElement("span");
        quantityText.textContent = quantity;

        const plus = document.createElement("button");
        plus.type = "button";
        plus.dataset.action = "plus";
        plus.dataset.id = item.id;
        plus.dataset.size = item.size;
        plus.dataset.colorName = item.color?.name || "";
        plus.textContent = "+";

        quantityContainer.append(minus, quantityText, plus);

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "remove-btn";
        remove.dataset.action = "remove";
        remove.dataset.id = item.id;
        remove.dataset.size = item.size;
        remove.dataset.colorName = item.color?.name || "";
        remove.textContent = t("remove");

        info.append(
            title,
            price,
            size,
            color,
            quantityContainer,
            remove
        );

        element.append(image, info);
        itemsContainer.appendChild(element);
    });

    if (count === 0) {
        itemsContainer.innerHTML =
            `<p class="empty-cart">${t("emptyCart")}</p>`;
    }

    const totalElement = document.querySelector("#cart-total");
    const countElement = document.querySelector("#cart-count");

    if (totalElement) {
        totalElement.textContent = `${total} ₴`;
    }

    if (countElement) {
        countElement.textContent = count;
    }
}

document.querySelector("#categories")
    ?.addEventListener("click", event => {
        const button = event.target.closest(".category-btn");

        if (!button) return;

        activeCategory = button.dataset.category;

        document.querySelectorAll(".category-btn")
            .forEach(item => item.classList.remove("active"));

        button.classList.add("active");

        renderProducts();
    });

document.querySelector("#search")
    ?.addEventListener("input", renderProducts);

document.querySelector("#size-filter")
    ?.addEventListener("change", renderProducts);

document.querySelector("#sort")
    ?.addEventListener("change", renderProducts);

container?.addEventListener("click", event => {
    const sizeButton = event.target.closest(".size-btn");

    if (sizeButton) {
        const card = sizeButton.closest(".product");

        card.querySelectorAll(".size-btn")
            .forEach(button => button.classList.remove("selected"));

        sizeButton.classList.add("selected");

        return;
    }

    const colorButton = event.target.closest(".color-btn");

    if (colorButton) {
        const card = colorButton.closest(".product");

        card.querySelectorAll(".color-btn")
            .forEach(button => button.classList.remove("selected"));

        colorButton.classList.add("selected");

        return;
    }

    const addButton = event.target.closest(".add-btn");

    if (addButton) {
        const card = addButton.closest(".product");

        const selectedSize = card.querySelector(".size-btn.selected");
        const selectedColor = card.querySelector(".color-btn.selected");

        if (!selectedSize) {
            alert(t("chooseSize"));
            return;
        }

        const product = products.find(
            item => item.id === Number(addButton.dataset.id)
        );

        if (product?.colors?.length && !selectedColor) {
            alert(t("chooseColor"));
            return;
        }

        const color = selectedColor
            ? {
                name: selectedColor.dataset.colorName,
                hex: selectedColor.dataset.colorHex
            }
            : null;

        addToCart(
            addButton.dataset.id,
            selectedSize.dataset.size,
            color
        );

        return;
    }

    const card = event.target.closest(".product");

    if (card) {
        openProduct(card.dataset.id);
    }
});

document.querySelector("#cart-items")
    ?.addEventListener("click", event => {
        const button = event.target.closest("button");

        if (!button) return;

        const id = Number(button.dataset.id);
        const size = button.dataset.size;
        const colorName = button.dataset.colorName || "";

        if (button.dataset.action === "plus") {
            changeQuantity(id, size, colorName, 1);
        }

        if (button.dataset.action === "minus") {
            changeQuantity(id, size, colorName, -1);
        }

        if (button.dataset.action === "remove") {
            removeFromCart(id, size, colorName);
        }
    });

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

document.querySelector("#checkout-btn")
    ?.addEventListener("click", () => {
        if (cart.length === 0) {
            alert(t("emptyAlert"));
            return;
        }

        saveCart();
        window.location.href = "checkout.html";
    });

document.addEventListener("languageChanged", () => {
    renderProducts();
    renderCart();
});

normalizeCart();
loadProducts();
