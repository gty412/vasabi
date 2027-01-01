
const db = window.db;

let cart = JSON.parse(
    localStorage.getItem("vasabi-cart") || "[]"
);

let products = [];

const form = document.querySelector("#checkout-form");
const itemsContainer = document.querySelector("#checkout-items");
const totalElement = document.querySelector("#checkout-total");

if (!db) {
    alert("Supabase не подключён!");
    throw new Error("Supabase connection error");
}

if (!form || !itemsContainer || !totalElement) {
    throw new Error("Не найдены элементы checkout.html");
}

// Загрузка товаров
async function loadCheckout() {
    try {
        if (!cart.length) {
            itemsContainer.innerHTML = "<p>Корзина пуста.</p>";
            totalElement.textContent = "0 ₴";
            return;
        }

        const { data, error } = await db
            .from("products")
            .select("*");

        if (error) throw error;

        products = data || [];

        renderCheckout();

    } catch (error) {
        console.error("Ошибка загрузки товаров:", error);
        itemsContainer.innerHTML =
            "<p>Не удалось загрузить товары.</p>";
    }
}

// Отображение товаров
function renderCheckout() {
    itemsContainer.innerHTML = "";

    let total = 0;

    cart.forEach(item => {
        const product = products.find(
            p => Number(p.id) === Number(item.id)
        );

        if (!product) return;

        const quantity = Number(item.quantity) || 1;
        const price = Number(product.price);

        total += price * quantity;

        const element = document.createElement("div");
        element.className = "checkout-item";

        const image = document.createElement("img");
        image.src = product.image || "";
        image.alt = product.name;
        image.width = 90;

        const info = document.createElement("div");

        const title = document.createElement("h3");
        title.textContent = product.name;

        const size = document.createElement("p");
        size.textContent = `Размер: ${item.size || "M"}`;

        const color = document.createElement("p");
        color.textContent = item.color?.name
            ? `Цвет: ${item.color.name}`
            : "Цвет: не выбран";

        const count = document.createElement("p");
        count.textContent = `Количество: ${quantity}`;

        const cost = document.createElement("p");
        cost.textContent = `${price} ₴ × ${quantity}`;

        info.append(title, size, color, count, cost);
        element.append(image, info);

        itemsContainer.appendChild(element);
    });

    totalElement.textContent = `${total} ₴`;
}

// Оформление заказа
form.addEventListener("submit", async event => {
    event.preventDefault();

    if (!cart.length) {
        alert("Корзина пуста!");
        return;
    }

    const button = form.querySelector(
        'button[type="submit"]'
    );

    if (button) {
        button.disabled = true;
        button.textContent = "ОФОРМЛЯЕМ...";
    }

    try {
        const name = document.querySelector("#name").value.trim();
        const phone = document.querySelector("#phone").value.trim();
        const city = document.querySelector("#city").value.trim();
        const delivery = document.querySelector("#delivery").value;
        const branch = document.querySelector("#branch").value.trim();

        const paymentInput = form.querySelector(
            'input[name="payment"]:checked'
        );

        if (!paymentInput) {
            throw new Error("Выбери способ оплаты.");
        }

        if (!name || !phone || !city || !delivery || !branch) {
            throw new Error("Заполни все поля заказа.");
        }

        const orderItems = [];
        let total = 0;

        for (const item of cart) {
            const product = products.find(
                p => Number(p.id) === Number(item.id)
            );

            if (!product) continue;

            const quantity = Number(item.quantity) || 1;
            const price = Number(product.price);

            orderItems.push({
                product_id: product.id,
                name: product.name,
                price,
                size: item.size || "M",

                color: item.color
                    ? {
                        name: item.color.name,
                        hex: item.color.hex
                    }
                    : null,

                quantity
            });

            total += price * quantity;
        }

        if (!orderItems.length || total <= 0) {
            throw new Error("Не удалось определить товары заказа.");
        }

        const order = {
            customer_name: name,
            phone,
            city,
            delivery,
            branch,
            payment: paymentInput.value,
            items: orderItems,
            total,
            status: "new"
        };

        console.log("Отправляем заказ:", order);

        // Сохраняем заказ
        const { error } = await db
            .from("orders")
            .insert(order);

        if (error) throw error;

        console.log("Заказ сохранён!");

        localStorage.removeItem("vasabi-cart");
        cart = [];

        // Telegram
        try {
            const { data, error: tgError } =
                await db.functions.invoke("telegram-order", {
                    body: order
                });

            if (tgError) {
                console.error("Ошибка Telegram:", tgError);

                alert(
                    "Заказ сохранён, но уведомление в Telegram не отправилось."
                );
            } else {
                console.log("Telegram:", data);

                alert("Заказ успешно оформлен!");
            }

        } catch (telegramError) {
            console.error(telegramError);

            alert(
                "Заказ сохранён, но Telegram временно недоступен."
            );
        }

        window.location.href = "index.html";

    } catch (error) {
        console.error("Ошибка оформления заказа:", error);

        alert("Не удалось оформить заказ: " + error.message);

        if (button) {
            button.disabled = false;
            button.textContent = "ОФОРМИТЬ ЗАКАЗ";
        }
    }
});

loadCheckout();
