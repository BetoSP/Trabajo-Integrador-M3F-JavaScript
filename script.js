// =========================================================
// CONFIGURACIÓN
// =========================================================
const API_KEY = "9b17ca93f76183e7ba19263adc0df201";

// =========================================================
// ELEMENTOS DEL DOM
// =========================================================
const form = document.getElementById("weatherForm");
const cityInput = document.getElementById("searchCityInput");

const apiError = document.getElementById("apiError");

const card = document.getElementById("weatherCard");
const placeholder = document.getElementById("weatherPlaceholder");

const cityField = document.getElementById("weatherCity");
const countryField = document.getElementById("weatherCountry");
const iconImg = document.getElementById("weatherIcon");
const tempField = document.getElementById("weatherTemp");
const descField = document.getElementById("weatherDesc");
const humidityField = document.getElementById("weatherHumidity");
const windField = document.getElementById("weatherWind");
const minMaxField = document.getElementById("weatherMinMax");
const updatedField = document.getElementById("weatherUpdated");

const suggestionsList = document.getElementById("suggestionsList");
const forecastContainer = document.getElementById("forecastContainer");

const menuToggle = document.getElementById('menuToggle');
const navMenu = document.getElementById('navMenu');

// Toggle menú hamburguesa
menuToggle.addEventListener('click', () => {
    navMenu.classList.toggle('active');
});

// =========================================================
// PLACEHOLDER
// =========================================================
const togglePlaceholder = show => {
    placeholder.style.display = show ? "block" : "none";
    if (show) {
        card.classList.add("hidden");
        forecastContainer.innerHTML = "";
    }
};
togglePlaceholder(true);

// =========================================================
// DEBOUNCE
// =========================================================
const debounce = (fn, delay) => {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), delay);
    };
};

// =========================================================
// AUTOCOMPLETADO (GEOCODING)
// =========================================================
const fetchCitySuggestions = query => {
    if (!query) {
        suggestionsList.style.display = "none";
        return;
    }

    const url = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(query)}&limit=5&appid=${API_KEY}`;

    fetch(url)
        .then(resp => resp.json())
        .then(data => renderSuggestions(data))
        .catch(err => console.error("Error al obtener sugerencias:", err));
};

const renderSuggestions = cities => {
    suggestionsList.innerHTML = "";

    if (cities.length === 0) {
        suggestionsList.style.display = "none";
        return;
    }

    cities.forEach(loc => {
        const li = document.createElement("li");
        const state = loc.state ? `, ${loc.state}` : "";
        li.textContent = `${loc.name}${state} (${loc.country})`;

        li.addEventListener("click", () => {
            cityInput.value = loc.name;
            suggestionsList.style.display = "none";
            getWeatherByCoords(loc.lat, loc.lon);
        });

        suggestionsList.appendChild(li);
    });

    suggestionsList.style.display = "block";
};

cityInput.addEventListener("input", debounce(() => {
    fetchCitySuggestions(cityInput.value.trim());
}, 400));

// =========================================================
// SUBMIT FORM
// =========================================================
form.addEventListener("submit", e => {
    e.preventDefault();

    const city = cityInput.value.trim();
    apiError.textContent = "";
    suggestionsList.style.display = "none";

    if (!city) {
        apiError.textContent = "Ingresá una ciudad para continuar.";
        return;
    }

    fetchWeather(city);
});

// =========================================================
// BÚSQUEDA POR NOMBRE
// =========================================================
const fetchWeather = city => {
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&lang=es&units=metric`;

    fetch(url)
        .then(resp => {
            if (!resp.ok) {
                apiError.textContent = "Ciudad no encontrada.";
                throw new Error("Ciudad no encontrada");
            }
            return resp.json();
        })
        .then(data => {
            renderWeather(data);
            fetchForecast(data.coord.lat, data.coord.lon);
        })
        .catch(err => console.error(err));
};

// =========================================================
// BÚSQUEDA POR COORDENADAS
// =========================================================
const getWeatherByCoords = (lat, lon) => {
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&lang=es&units=metric`;

    fetch(url)
        .then(resp => {
            if (!resp.ok) {
                apiError.textContent = "No se pudo obtener el clima.";
                throw new Error("Error al obtener clima");
            }
            return resp.json();
        })
        .then(data => {
            renderWeather(data);
            fetchForecast(lat, lon);
        })
        .catch(err => console.error(err));
};

// =========================================================
// RENDER CLIMA ACTUAL
// =========================================================
const renderWeather = data => {
    togglePlaceholder(false);

    cityField.textContent = data.name;
    countryField.textContent = data.sys.country;

    tempField.textContent = `${data.main.temp.toFixed(1)} °C`;
    descField.textContent = data.weather[0].description;

    humidityField.textContent = `${data.main.humidity}%`;
    windField.textContent = `${data.wind.speed} m/s`;

    minMaxField.textContent = `${data.main.temp_min.toFixed(1)}°C / ${data.main.temp_max.toFixed(1)}°C`;

    const now = new Date();
    updatedField.textContent = `Última actualización: ${now.toLocaleTimeString()}`;

    iconImg.src = `https://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png`;
    iconImg.alt = data.weather[0].description;

    card.classList.remove("hidden");
};

// =========================================================
// PRONÓSTICO EXTENDIDO (5 DÍAS)
// =========================================================
const fetchForecast = (lat, lon) => {
    const url = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric&lang=es`;

    fetch(url)
        .then(resp => resp.json())
        .then(data => renderForecast(data.list))
        .catch(err => console.error("Error al obtener pronóstico:", err));
};

const renderForecast = list => {
    forecastContainer.innerHTML = "";

    const middayForecasts = list.filter(item => item.dt_txt.includes("12:00:00"));

    middayForecasts.forEach(item => {
        const div = document.createElement("div");
        div.classList.add("forecast-day");

        const date = new Date(item.dt_txt).toLocaleDateString("es-AR", { weekday: "short", day: "numeric", month: "numeric" });

        div.innerHTML = `
            <div class="forecast-date">${date}</div>
            <img src="https://openweathermap.org/img/wn/${item.weather[0].icon}@2x.png" alt="${item.weather[0].description}">
            <div class="forecast-temp">${item.main.temp.toFixed(1)} °C</div>
            <div class="forecast-desc">${item.weather[0].description}</div>
        `;

        forecastContainer.appendChild(div);
    });
};
// =========================================================
// FORMULARIO CONTACTO - ENVÍO SIMULADO
// =========================================================
const contactForm = document.getElementById("contactForm");
const successMessage = document.getElementById("successMessage");

contactForm.addEventListener("submit", e => {
    e.preventDefault(); // Evita que se recargue la página

    // Tomamos los valores
    const nombre = document.getElementById("nombre").value.trim();
    const email = document.getElementById("email").value.trim();
    const asunto = document.getElementById("asunto").value;
    const mensaje = document.getElementById("mensaje").value.trim();

    // Limpiamos mensajes de error anteriores
    document.getElementById("errorNombre").textContent = "";
    document.getElementById("errorEmail").textContent = "";
    document.getElementById("errorAsunto").textContent = "";
    document.getElementById("errorMensaje").textContent = "";
    successMessage.textContent = "";

    let valid = true;

    if (!nombre) {
        document.getElementById("errorNombre").textContent = "Ingresá tu nombre.";
        valid = false;
    }
    if (!email) {
        document.getElementById("errorEmail").textContent = "Ingresá tu correo.";
        valid = false;
    }
    if (!asunto) {
        document.getElementById("errorAsunto").textContent = "Seleccioná un asunto.";
        valid = false;
    }
    if (!mensaje) {
        document.getElementById("errorMensaje").textContent = "Escribí un mensaje.";
        valid = false;
    }

    if (!valid) return;

    // Simulamos envío
    successMessage.textContent = "¡Mensaje enviado correctamente! Gracias por contactarnos.";

    // Limpiamos campos
    contactForm.reset();
});
