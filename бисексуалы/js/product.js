
const products = [
    {
        id: 1,
        name: "Oversize T-shirt",
        price: 650,
        description: "Базовая oversize футболка.",
        images: [
            "https://placehold.co/700x900/252720/b6f23b?text=T-SHIRT"
        ],
        sizes: ["S", "M", "L", "XL"]
    },
    {
        id: 2,
        name: "Basic Hoodie",
        price: 1250,
        description: "Удобное худи свободного кроя.",
        images: [
            "https://placehold.co/700x900/252720/b6f23b?text=HOODIE"
        ],
        sizes: ["S", "M", "L", "XL"]
    },
    {
        id: 3,
        name: "Streetwear Pants",
        price: 1100,
        description: "Широкие streetwear штаны.",
        images: [
            "https://placehold.co/700x900/252720/b6f23b?text=PANTS"
        ],
        sizes: ["S", "M", "L", "XL"]
    },
    {
        id: 4,
        name: "Graphic T-shirt",
        price: 750,
        description: "Футболка с графическим принтом.",
        images: [
            "https://placehold.co/700x900/252720/b6f23b?text=GRAPHIC"
        ],
        sizes: ["S", "M", "L"]
    },
    {
        id: 5,
        name: "Zip Hoodie",
        price: 1450,
        description: "Худи на молнии.",
        images: [
            "https://placehold.co/700x900/252720/b6f23b?text=ZIP+HOODIE"
        ],
        sizes: ["M", "L", "XL"]
    },
    {
        id: 6,
        name: "Street Cap",
        price: 450,
        description: "Streetwear кепка.",
        images: [
            "https://placehold.co/700x900/252720/b6f23b?text=CAP"
        ],
        sizes: ["S", "M", "L"]
    }
];

const params = new URLSearchParams(window.location.search);
const productId = Number(params.get("id"));

const product = products.find(item => item.id === productId);

if (!product) {
    document.querySelector(".product-page").textContent =
        "Товар не найден";
} else {
    let selectedSize = null;
    let quantity = 1;

    const mainImage = document.querySelector("#main-image");
    const thumbnails = document.querySelector("#thumbnails");

    document.querySelector("#product-name").textContent = product.name;
    document.querySelector("#product-price").textContent =
        `${product.price} ₴`;

    document.querySelector("#product-description").textContent =
        product.description;

    mainImage.src = product.images[0];

    product.images.forEach((image, index) => {
        const img = document.createElement("img");

        img.src = image;
        img.alt = `${product.name} photo ${index + 1}`;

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

    const sizesContainer = document.querySelector("#product-sizes");

    product.sizes.forEach(size => {
        const button = document.createElement("button");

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

    document.querySelector("#minus").onclick = () => {
        quantity = Math.max(1, quantity - 1);
        quantityElement.textContent = quantity;
    };

    document.querySelector("#plus").onclick = () => {
        quantity++;
        quantityElement.textContent = quantity;
    };

    document.querySelector("#add-product").onclick = () => {
        if (!selectedSize) {
            alert("Сначала выбери размер!");
            return;
        }

        const cart = JSON.parse(
            localStorage.getItem("vasabi-cart") || "[]"
        );

        const existing = cart.find(item =>
            item.id === product.id &&
            item.size === selectedSize
        );

        if (existing) {
            existing.quantity += quantity;
        } else {
            cart.push({
                id: product.id,
                size: selectedSize,
                quantity
            });
        }

        localStorage.setItem("vasabi-cart", JSON.stringify(cart));

        alert("Товар добавлен в корзину!");

        window.location.href = "index.html";
    };
}
