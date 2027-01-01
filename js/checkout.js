
const db = window.db;

// Корзина
let cart = JSON.parse(
    localStorage.getItem("vasabi-cart") || "[]"
);

let products = [];

// Элементы страницы
const form = document.querySelector("#checkout-form");
const itemsContainer = document.querySelector("#checkout-items");
const totalElement = document.querySelector("#checkout-total");

// Проверка подключения
if (!db) {
    alert("Supabase не подключён!");
    throw new Error("Supabase connection error");
}

if (!form || !itemsContainer || !totalElement) {
    throw new Error("Не найдены элементы checkout.html");
}

// Получение товаров из Supabase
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

        element.innerHTML = `
            <img
                src="${product.image || ""}"
                alt="${product.name}"
                width="90"
            >

            <div>
                <h3>${product.name}</h3>
                <p>Размер: ${item.size || "M"}</p>
                <p>Количество: ${quantity}</p>
                <p>${price} ₴ × ${quantity}</p>
            </div>
        `;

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
        // Получаем данные покупателя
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

        // Формируем товары заказа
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
                price: price,
                size: item.size || "M",
                quantity: quantity
            });

            total += price * quantity;
        }

        if (!orderItems.length || total <= 0) {
            throw new Error("Не удалось определить товары заказа.");
        }

        // Создаём заказ
        const order = {
            customer_name: name,
            phone: phone,
            city: city,
            delivery: delivery,
            branch: branch,
            payment: paymentInput.value,
            items: orderItems,
            total: total,
            status: "new"
        };

        console.log("Отправляем заказ:", order);

        // Сохраняем заказ в Supabase
        const { error } = await db
            .from("orders")
            .insert(order);

        if (error) throw error;

        console.log("Заказ сохранён в Supabase!");

        // Очищаем корзину после сохранения
        localStorage.removeItem("vasabi-cart");
        cart = [];

        // Отправляем уведомление в Telegram
        try {
            console.log("Отправляем заказ в Telegram...");

            const { data: tgData, error: tgError } =
                await db.functions.invoke("telegram-order", {
                    body: order
                });

            if (tgError) {
                console.error("Ошибка Telegram:", tgError);
                alert(
                    "Заказ сохранён, но уведомление в Telegram не отправилось. Проверь логи Supabase."
                );
            } else {
                console.log("Ответ Telegram:", tgData);
                alert(
                    "Заказ успешно оформлен! Уведомление отправлено в Telegram ❤️"
                );
            }

        } catch (telegramError) {
            console.error("Ошибка отправки в Telegram:", telegramError);

            alert(
                "Заказ сохранён, но Telegram временно недоступен."
            );
        }

        // Переходим на главную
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

// Запуск
loadCheckout();
