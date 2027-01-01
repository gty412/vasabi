
const db = window.db;

const params = new URLSearchParams(window.location.search);
const productId = params.get("id");

const page = document.querySelector(".product-page");

async function loadProduct() {
    try {
        if (!db) throw new Error("Supabase не подключён");
        if (!productId) throw new Error("ID товара не указан");

        const { data: product, error } = await db
            .from("products")
            .select("*")
            .eq("id", productId)
            .single();

        if (error) throw error;
        if (!product) throw new Error("Товар не найден");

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

    if (!name || !price || !description ||
        !mainImage || !thumbnails || !sizesContainer) {
        throw new Error("Не найдены элементы product.html");
    }

    name.textContent = product.name;
    price.textContent = `${product.price} ₴`;
    description.textContent = product.description || "";

    // Фотография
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

    // Размеры
    sizesContainer.innerHTML = "";

    const sizes = product.sizes || ["S", "M", "L", "XL"];
    let selectedSize = null;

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

    // Цвета
    let selectedColor = null;

    const colors = Array.isArray(product.colors)
        ? product.colors
        : [];

    let colorsContainer = document.querySelector("#product-colors");

    if (!colorsContainer) {
        colorsContainer = document.createElement("div");
        colorsContainer.id = "product-colors";

        colorsContainer.style.marginTop = "20px";
        sizesContainer.after(colorsContainer);
    }

    colorsContainer.innerHTML = "";

    if (colors.length) {
        const heading = document.createElement("h3");
        heading.textContent = "Цвет";

        const options = document.createElement("div");

        options.style.cssText = `
            display:flex;
            flex-wrap:wrap;
            gap:12px;
            margin-top:12px;
        `;

        const selectedLabel = document.createElement("p");
        selectedLabel.style.marginTop = "10px";
        selectedLabel.textContent = "Выбери цвет";

        colorsContainer.append(heading, options, selectedLabel);

        colors.forEach(color => {
            const button = document.createElement("button");

            button.type = "button";
            button.title = color.name;
            button.setAttribute("aria-label", color.name);

            button.style.cssText = `
                width:34px;
                height:34px;
                border-radius:50%;
                background:${color.hex};
                border:2px solid #777;
                cursor:pointer;
                outline:2px solid transparent;
                outline-offset:3px;
            `;

            button.addEventListener("click", () => {
                selectedColor = {
                    name: color.name,
                    hex: color.hex
                };

                options.querySelectorAll("button").forEach(item => {
                    item.style.outlineColor = "transparent";
                });

                button.style.outlineColor = "#b6f23b";
                selectedLabel.textContent = `Выбран: ${color.name}`;
            });

            options.appendChild(button);
        });
    }

    // Количество
    const quantityElement = document.querySelector("#quantity");
    const minus = document.querySelector("#minus");
    const plus = document.querySelector("#plus");
    const addButton = document.querySelector("#add-product");

    let quantity = 1;

    if (quantityElement) {
        quantityElement.textContent = quantity;
    }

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

    // Добавление в корзину
    if (addButton) {
        addButton.onclick = () => {
            if (!selectedSize) {
                alert("Сначала выбери размер!");
                return;
            }

            if (colors.length && !selectedColor) {
                alert("Сначала выбери цвет!");
                return;
            }

            const cart = JSON.parse(
                localStorage.getItem("vasabi-cart") || "[]"
            );

            const existing = cart.find(item =>
                Number(item.id) === Number(product.id) &&
                item.size === selectedSize &&
                (item.color?.name || "") === (selectedColor?.name || "")
            );

            if (existing) {
                existing.quantity =
                    (Number(existing.quantity) || 0) + quantity;
            } else {
                cart.push({
                    id: Number(product.id),
                    size: selectedSize,
                    color: selectedColor,
                    quantity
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
