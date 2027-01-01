
const translations = {
    ru: {
        home: "Главная",
        catalog: "Каталог",
        about: "О нас",
        heroText: "Одежда, которая говорит за тебя.",
        all: "ВСЁ",
        search: "Поиск товаров...",
        allSizes: "ВСЕ РАЗМЕРЫ",
        sort: "СОРТИРОВАТЬ",
        priceLow: "ЦЕНА: СНАЧАЛА ДЕШЕВЛЕ",
        priceHigh: "ЦЕНА: СНАЧАЛА ДОРОЖЕ",
        noProducts: "ТОВАРЫ НЕ НАЙДЕНЫ.",
        yourBag: "ТВОЯ КОРЗИНА",
        total: "ИТОГО",
        checkout: "ОФОРМИТЬ ЗАКАЗ ↗",
        aboutText: "VASABI — это больше, чем одежда. Это свобода самовыражения, собственный стиль и уверенность быть собой. Мы выбираем вещи для тех, кто не боится выделяться.",
        aboutButton: "НАЙДИ СВОЙ СТИЛЬ ↗"
    },
    ua: {
        home: "Головна",
        catalog: "Каталог",
        about: "Про нас",
        heroText: "Одяг, який говорить за тебе.",
        all: "УСЕ",
        search: "Пошук товарів...",
        allSizes: "УСІ РОЗМІРИ",
        sort: "СОРТУВАТИ",
        priceLow: "ЦІНА: СПОЧАТКУ ДЕШЕВШЕ",
        priceHigh: "ЦІНА: СПОЧАТКУ ДОРОЖЧЕ",
        noProducts: "ТОВАРІВ НЕ ЗНАЙДЕНО.",
        yourBag: "ТВІЙ КОШИК",
        total: "РАЗОМ",
        checkout: "ОФОРМИТИ ЗАМОВЛЕННЯ ↗",
        aboutText: "VASABI — це більше, ніж одяг. Це свобода самовираження, власний стиль і впевненість бути собою. Ми обираємо речі для тих, хто не боїться виділятися.",
        aboutButton: "ЗНАЙДИ СВІЙ СТИЛЬ ↗"
    }
};

let currentLang = localStorage.getItem("vasabi-language") || "ru";

function translatePage() {
    const dictionary = translations[currentLang];

    document.documentElement.lang = currentLang === "ua" ? "uk" : "ru";

    document.querySelectorAll("[data-i18n]").forEach(element => {
        const key = element.dataset.i18n;

        if (dictionary[key] !== undefined) {
            const textNode = [...element.childNodes].find(
                node => node.nodeType === Node.TEXT_NODE
            );

            if (textNode) {
                textNode.textContent = dictionary[key];
            } else {
                element.textContent = dictionary[key];
            }
        }
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach(element => {
        const key = element.dataset.i18nPlaceholder;

        if (dictionary[key] !== undefined) {
            element.placeholder = dictionary[key];
        }
    });

    document.querySelectorAll(".lang-btn").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.lang === currentLang
        );
    });

    document.dispatchEvent(new CustomEvent("languageChanged", {
        detail: { language: currentLang }
    }));
}

function setLanguage(language) {
    if (!translations[language]) return;

    currentLang = language;

    localStorage.setItem("vasabi-language", language);

    translatePage();
}

document.querySelectorAll(".lang-btn").forEach(button => {
    button.addEventListener("click", () => {
        setLanguage(button.dataset.lang);
    });
});

translatePage();

window.setLanguage = setLanguage;
window.getLanguage = () => currentLang;
window.translations = translations;
