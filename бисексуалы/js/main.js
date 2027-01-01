
let products = [];

let cart = JSON.parse(
    localStorage.getItem("vasabi-cart") || "[]"
);

cart.forEach(item => {
    if (!item.size) item.size = "M";
});

let activeCategory = "all";

const container = document.querySelector("#products");
const overlay = document.querySelector("#cart-overlay");

// SAVE CART

function saveCart() {
    localStorage.setItem("vasabi-cart", JSON.stringify(cart));
}

// LOAD PRODUCTS FROM SUPABASE

async function loadProducts() {
    try {
        const { data, error } = await db
            .from("products")
            .select("*")
            .order("id", { ascending: true });

        if (error) throw error;

        products = data.map(product => ({
            ...product,
            id: Number(product.id),
            sizes: product.sizes || ["S", "M", "L", "XL"]
        }));

        renderProducts();
        renderCart();

        console.log("Товары загружены из Supabase:", products);

    } catch (error) {
        console.error("Ошибка загрузки товаров:", error);

        container.innerHTML = `
            <p>Не удалось загрузить товары. Попробуй обновить страницу.</p>
        `;
    }
}

// CATALOG

function renderProducts() {
    const search = document.querySelector("#search")
        .value.toLowerCase().trim();

    const size = document.querySelector("#size-filter").value;
    const sort = document.querySelector("#sort").value;

    let filtered = products.filter(product => {
        const categoryMatch =
            activeCategory === "all" ||
            product.category === activeCategory;

        const searchMatch =
            product.name.toLowerCase().includes(search);

        const sizeMatch =
            size === "all" || product.sizes.includes(size);

        return categoryMatch && searchMatch && sizeMatch;
    });

    if (sort === "low") {
        filtered.sort((a, b) => a.price - b.price);
    }

    if (sort === "high") {
        filtered.sort((a, b) => b.price - a.price);
    }

    container.innerHTML = "";

    document.querySelector("#products-count").textContent =
        `${filtered.length} PRODUCTS`;

    document.querySelector("#no-products").style.display =
        filtered.length === 0 ? "block" : "none";

    filtered.forEach(product => {
        const card = document.createElement("article");
        card.className = "product";

        card.innerHTML = `
            <img class="product-image"
                src="${product.image}"
                alt="${product.name}">

            <div class="product-info">
                <h3>${product.name}</h3>
                <p>${product.price} ₴</p>
            </div>

            <div class="size-label">SELECT SIZE</div>

            <div class="size-options">
                ${product.sizes.map(size => `
                    <button class="size-btn"
                        data-size="${size}">
                        ${size}
                    </button>
                `).join("")}
            </div>

            <button class="shop-btn add-btn"
                data-id="${product.id}">
                ADD TO BAG +
            </button>
        `;

        container.appendChild(card);
    });
}

// CATEGORY FILTER

document.querySelector("#categories")
    .addEventListener("click", event => {
        const button = event.target.closest(".category-btn");

        if (!button) return;

        activeCategory = button.dataset.category;

        document.querySelectorAll(".category-btn")
            .forEach(item => item.classList.remove("active"));

        button.classList.add("active");

        renderProducts();
    });

// SEARCH AND FILTERS

document.querySelector("#search")
    .addEventListener("input", renderProducts);

document.querySelector("#size-filter")
    .addEventListener("change", renderProducts);

document.querySelector("#sort")
    .addEventListener("change", renderProducts);

// CART

function addToCart(id, size) {
    const item = cart.find(product =>
        product.id === id && product.size === size
    );

    if (item) {
        item.quantity++;
    } else {
        cart.push({ id, size, quantity: 1 });
    }

    saveCart();
    renderCart();
}

function changeQuantity(id, size, amount) {
    const item = cart.find(product =>
        product.id === id && product.size === size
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

function removeFromCart(id, size) {
    cart = cart.filter(product =>
        !(product.id === id && product.size === size)
    );

    saveCart();
    renderCart();
}

function renderCart() {
    const itemsContainer = document.querySelector("#cart-items");

    itemsContainer.innerHTML = "";

    let total = 0;
    let count = 0;

    cart.forEach(item => {
        const product = products.find(p => p.id === item.id);

        if (!product) return;

        total += product.price * item.quantity;
        count += item.quantity;

        const element = document.createElement("div");
        element.className = "cart-item";

        element.innerHTML = `
            <img src="${product.image}" alt="${product.name}">

            <div class="cart-item-info">
                <h3>${product.name}</h3>
                <p>${product.price} ₴</p>
                <small>SIZE: ${item.size}</small>

                <div class="quantity">
                    <button data-action="minus"
                        data-id="${item.id}"
                        data-size="${item.size}">−</button>

                    <span>${item.quantity}</span>

                    <button data-action="plus"
                        data-id="${item.id}"
                        data-size="${item.size}">+</button>
                </div>

                <button class="remove-btn"
                    data-action="remove"
                    data-id="${item.id}"
                    data-size="${item.size}">
                    REMOVE
                </button>
            </div>
        `;

        itemsContainer.appendChild(element);
    });

    if (cart.length === 0) {
        itemsContainer.innerHTML =
            '<p class="empty-cart">YOUR BAG IS EMPTY.</p>';
    }

    document.querySelector("#cart-total").textContent =
        `${total} ₴`;

    document.querySelector("#cart-count").textContent = count;
}

// PRODUCT BUTTONS

container.addEventListener("click", event => {
    const sizeButton = event.target.closest(".size-btn");

    if (sizeButton) {
        const card = sizeButton.closest(".product");

        card.querySelectorAll(".size-btn").forEach(button => {
            button.classList.remove("selected");
        });

        sizeButton.classList.add("selected");
        return;
    }

    const addButton = event.target.closest(".add-btn");

    if (addButton) {
        const card = addButton.closest(".product");
        const selected = card.querySelector(".size-btn.selected");

        if (!selected) {
            alert("Сначала выбери размер!");
            return;
        }

        addToCart(
            Number(addButton.dataset.id),
            selected.dataset.size
        );

        return;
    }

    const card = event.target.closest(".product");

    if (card) {
        const product = products.find(p =>
            p.name === card.querySelector("h3").textContent
        );

        if (product) {
            window.location.href = `product.html?id=${product.id}`;
        }
    }
});

// CART EVENTS

document.querySelector("#cart-items")
    .addEventListener("click", event => {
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

// CART OVERLAY

document.querySelector("#open-cart").onclick = () => {
    overlay.classList.add("active");
};

document.querySelector("#close-cart").onclick = () => {
    overlay.classList.remove("active");
};

overlay.addEventListener("click", event => {
    if (event.target === overlay) {
        overlay.classList.remove("active");
    }
});

// CHECKOUT

document.querySelector("#checkout-btn").onclick = () => {
    if (cart.length === 0) {
        alert("Your bag is empty!");
        return;
    }

    window.location.href = "checkout.html";
};

// INITIALIZATION

loadProducts();
