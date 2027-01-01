
const cart = JSON.parse(
    localStorage.getItem("vasabi-cart") || "[]"
);

const itemsContainer = document.querySelector("#checkout-items");
const totalElement = document.querySelector("#checkout-total");
const form = document.querySelector("#order-form");
const submitButton = form.querySelector('[type="submit"]');

var products = [];
let total = 0;
let orderItems = [];

// Загружаем товары из Supabase

async function loadCheckout() {
    if (cart.length === 0) {
        alert("Корзина пуста!");
        window.location.href = "index.html";
        return;
    }

    itemsContainer.textContent = "Загрузка товаров...";

    const { data, error } = await db
        .from("products")
        .select("id, name, price, image");

    if (error) {
        console.error(error);
        itemsContainer.textContent =
            "Не удалось загрузить товары. Обнови страницу.";
        submitButton.disabled = true;
        return;
    }

    products = data;

    renderOrder();
}

// Формируем список заказа

function renderOrder() {
    itemsContainer.innerHTML = "";
    total = 0;
    orderItems = [];

    cart.forEach(item => {
        const product = products.find(
            p => Number(p.id) === Number(item.id)
        );

        if (!product) return;

        const quantity = Math.max(1, Number(item.quantity) || 1);
        const price = Number(product.price);
        const sum = price * quantity;

        total += sum;

        orderItems.push({
            product_id: product.id,
            name: product.name,
            price,
            size: item.size || "M",
            quantity
        });

        const element = document.createElement("div");
        element.className = "summary-item";

        const info = document.createElement("span");
        info.textContent =
            `${product.name} / ${item.size || "M"} × ${quantity}`;

        const priceElement = document.createElement("strong");
        priceElement.textContent = `${sum} ₴`;

        element.append(info, priceElement);
        itemsContainer.appendChild(element);
    });

    if (orderItems.length === 0) {
        itemsContainer.textContent =
            "Товары из корзины больше недоступны.";

        submitButton.disabled = true;
        return;
    }

    totalElement.textContent = `${total} ₴`;
}

// Отправляем заказ в Supabase

form.addEventListener("submit", async event => {
    event.preventDefault();

    if (orderItems.length === 0 || total <= 0) {
        alert("Нет товаров для оформления заказа.");
        return;
    }

    const formData = new FormData(form);

    const order = {
        customer_name: formData.get("name").trim(),
        phone: formData.get("phone").trim(),
        city: formData.get("city").trim(),
        delivery: formData.get("delivery"),
        branch: formData.get("branch").trim(),
        payment: formData.get("payment"),
        items: orderItems,
        total: total,
        status: "new"
    };

    submitButton.disabled = true;
    submitButton.textContent = "SENDING...";

    try {
        const { data, error } = await db
            .from("orders")
            .insert(order)
            .select("id")
            .single();

        if (error) throw error;

        localStorage.removeItem("vasabi-cart");

        alert(
            `Заказ №${data.id} успешно оформлен! Спасибо за покупку.`
        );

        window.location.href = "index.html";

    } catch (error) {
        console.error("Ошибка оформления заказа:", error);

        alert(
            "Не удалось оформить заказ. Попробуй ещё раз."
        );

        submitButton.disabled = false;
        submitButton.textContent = "PLACE ORDER ↗";
    }
});

// Запуск

loadCheckout();
