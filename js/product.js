
const db = window.db;

const params = new URLSearchParams(window.location.search);
const productId = params.get("id");

const page = document.querySelector(".product-page");

async function loadProduct() {
    try {
        if (!db) {
            throw new Error("Supabase не подключён");
        }

        if (!productId) {
            throw new Error("ID товара не указан");
        }

        const { data: product, error } = await db
            .from("products")
            .select("*")
            .eq("id", productId)
            .single();

        if (error) throw error;

        if (!product) {
            throw new Error("Товар не найден");
        }

        renderProduct(product);

    } catch (error) {
        console.error("Ошибка загрузки товара:", error);

        if (page) {
            page.innerHTML = `
                <h2>Товар не найден</h2>
                <p>${error.message}</p>
                <a href="index.html">Вернуться в магазин</a>
            `;
        }
    }
}

function renderProduct(product) {
    const name = document.querySelector("#product-name");
    const price = document.querySelector("#product-price");
    const description = document.querySelector("#product-description");
    const mainImage = document.querySelector("#main-image");
    const thumbnails = document.querySelector("#thumbnails");
    const sizesContainer = document.querySelector("#product-sizes");

    if (!name || !price || !description || !mainImage ||
        !thumbnails || !sizesContainer) {
        throw new Error("Не найдены элементы product.html");
    }

    name.textContent = product.name;
    price.textContent = `${product.price} ₴`;
    description.textContent = product.description || "";

    const images = product.image ? [product.image] : [];

    if (images.length) {
        mainImage.src = images[0];
        mainImage.alt = product.name;
    } else {
        mainImage.removeAttribute("src");
    }

    thumbnails.innerHTML = "";

    images.forEach((image, index) => {
        const img = document.createElement("img");

        img.src = image;
        img.alt = `${product.name} ${index + 1}`;

        if (index === 0) img.classList.add("active");

        img.addEventListener("click", () => {
            mainImage.src = image;

            thumbnails.querySelectorAll("img").forEach(item => {
                item.classList.remove("active");
            });

            img.classList.add("active");
        });

        thumbnails.appendChild(img);
    });

    sizesContainer.innerHTML = "";

    const sizes = product.sizes || ["S", "M", "L", "XL"];

    let selectedSize = null;
    let quantity = 1;

    sizes.forEach(size => {
        const button = document.createElement("button");

        button.type = "button";
        button.textContent = size;

        button.addEventListener("click", () => {
            selectedSize = size;

            sizesContainer.querySelectorAll("button").forEach(item => {
                item.classList.remove("selected");
            });

            button.classList.add("selected");
        });

        sizesContainer.appendChild(button);
    });

    const quantityElement = document.querySelector("#quantity");
    const minus = document.querySelector("#minus");
    const plus = document.querySelector("#plus");
    const addButton = document.querySelector("#add-product");

    if (minus) {
        minus.onclick = () => {
            quantity = Math.max(1, quantity - 1);

            if (quantityElement) {
                quantityElement.textContent = quantity;
            }
        };
    }

    if (plus) {
        plus.onclick = () => {
            quantity++;

            if (quantityElement) {
                quantityElement.textContent = quantity;
            }
        };
    }

    if (addButton) {
        addButton.onclick = () => {
            if (!selectedSize) {
                alert("Сначала выбери размер!");
                return;
            }

            const cart = JSON.parse(
                localStorage.getItem("vasabi-cart") || "[]"
            );

            const existing = cart.find(item =>
                Number(item.id) === Number(product.id) &&
                item.size === selectedSize
            );

            if (existing) {
                existing.quantity += quantity;
            } else {
                cart.push({
                    id: Number(product.id),
                    size: selectedSize,
                    quantity: quantity
                });
            }

            localStorage.setItem(
                "vasabi-cart",
                JSON.stringify(cart)
            );

            alert("Товар добавлен в корзину!");

            window.location.href = "index.html";
        };
    }
}

loadProduct();
