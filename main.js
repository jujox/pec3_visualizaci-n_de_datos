const TOTAL_SCENES = 7;

let currentScene = 0;
let data = {};

// Formato numérico español.
const formatInteger = new Intl.NumberFormat("es-ES");

const formatDecimal = new Intl.NumberFormat("es-ES", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
});

// Inicialización de la aplicación.
async function init() {

    try {
        const summary = await d3.csv(
            "data/summary.csv",
            d3.autoType
        );

        data.recurrence = await d3.csv(
            "data/recurrence.csv",
            d3.autoType
        );

        data.recurrenceByHotel = await d3.csv(
            "data/recurrence_by_hotel.csv",
            d3.autoType
        );

        data.recurrenceProfile = await d3.csv(
            "data/recurrence_profile.csv",
            d3.autoType
        );
        
        data.recurrenceProfileHotel = await d3.csv(
            "data/recurrence_profile_hotel.csv",
            d3.autoType
        );


        data.summary = summary[0];

        if (!data.summary ||
            !Number.isFinite(data.summary.tasa_cancelacion)) {
            throw new Error("Los datos de summary.csv no son válidos.");
        }

        renderScene();

    } catch (error) {
        console.error(error);

        document.getElementById("scene").textContent =
            "No se han podido cargar los datos.";
    }
}

function renderScene() {

    const scene = document.getElementById("scene");

    scene.innerHTML = "";

    switch (currentScene) {
        case 0:
            renderIntroduction();
            break;

        case 1:
            renderRecurrence();
            break;

        case 2:
            renderRecurrenceByHotel();
            break;

        case 3:
            renderStayDuration();
            break;

        case 4:
            renderADR();
            break;

        case 5:
            renderStayValue();
            break;

        case 6:
            renderConclusion();
            break;

        default:
            scene.innerHTML = `
                <h1>Escena ${currentScene + 1}</h1>
                <p class="subtitle">
                    Pantalla pendiente de implementar.
                </p>
            `;
    }

    updateNavigation();
}

function renderIntroduction() {

    const summary = data.summary;

    document.getElementById("scene").innerHTML = `
        <h1>El desafío de las cancelaciones hoteleras</h1>

        <p class="subtitle">
            ${formatInteger.format(summary.reservas)} reservas
            · 2 hoteles · Portugal · 2015–2017
        </p>

        <div class="scene-grid">

            <div class="metric">
                <div class="big-number">
                    ${formatDecimal.format(summary.tasa_cancelacion)} %
                </div>

                <div class="metric-label">
                    de las reservas fueron canceladas
                </div>

                <p class="subtitle">
                    Más de una de cada tres reservas.
                </p>
            </div>

            <div class="chart-container">
                <div id="waffle-chart"></div>

                <div class="legend">
                    <div class="legend-item">
                        <span class="legend-color"
                              style="background:var(--primary)">
                        </span>
                        Canceladas
                    </div>

                    <div class="legend-item">
                        <span class="legend-color"
                              style="background:#CBD5E1">
                        </span>
                        No canceladas
                    </div>
                </div>
            </div>

        </div>

        <div class="takeaway">
            ¿Qué características de los clientes están
            asociadas con una menor probabilidad de cancelación?
        </div>
    `;

    drawWaffle(
        "#waffle-chart",
        summary.tasa_cancelacion
    );
}

function updateNavigation() {

    document.getElementById("page-counter").textContent =
        `${String(currentScene + 1).padStart(2, "0")} / 07`;

    document.getElementById("prev").disabled =
        currentScene === 0;

    document.getElementById("next").disabled = false;
    
    document.getElementById("next").textContent =
        currentScene === TOTAL_SCENES - 1
            ? "Volver al inicio ↻"
            : "Siguiente →";


    d3.select("#progress")
        .selectAll("span")
        .data(d3.range(TOTAL_SCENES))
        .join("span")
        .attr("class", d =>
            d === currentScene
                ? "progress-dot active"
                : "progress-dot"
        );
}

function navigate(direction) {

    if (
        direction === 1 &&
        currentScene === TOTAL_SCENES - 1
    ) {
        currentScene = 0;
        renderScene();
        return;
    }

    const nextScene = currentScene + direction;

    if (nextScene >= 0 && nextScene < TOTAL_SCENES) {
        currentScene = nextScene;
        renderScene();
    }
}

function renderRecurrence() {

    const scene = document.getElementById("scene");

    scene.innerHTML = `
        <h1>La ventaja de volver</h1>

        <p class="subtitle">
            ¿Existe alguna diferencia entre los clientes
            recurrentes y los no recurrentes?
        </p>

        <div class="comparison-container">

            <h3>Tasa de cancelación según recurrencia</h3>

            <div id="recurrence-chart"></div>

        </div>

        <div class="comparison-highlight">

            <div class="big-number" id="difference-value">
            </div>

            <p class="subtitle" id="difference-label"></p>

            <div class="metric-switch">
                <button id="absolute" class="selected">
                    Absoluta
                </button>
                <button id="relative">
                    Relativa
                </button>
            </div>

        </div>

        <div class="takeaway">
            Los clientes recurrentes presentan una tasa
            de cancelación inferior a la mitad.
            ¿Se mantiene este patrón en ambos hoteles?
        </div>
    `;

    const groups = data.recurrence.map(d => ({
        label: d.is_repeated_guest === 1
            ? "Recurrentes"
            : "No recurrentes",
        repeated: d.is_repeated_guest === 1,
        bookings: d.reservas,
        rate: d.tasa_cancelacion
    }));

    drawComparisonBars(
        "#recurrence-chart",
        groups,
        100,
        "%"
    );

    const repeated = groups.find(d => d.repeated);
    const nonRepeated = groups.find(d => !d.repeated);

    const absolute =
        repeated.rate - nonRepeated.rate;

    const relative =
        (repeated.rate / nonRepeated.rate - 1) * 100;

    function updateDifference(mode) {

        const isAbsolute = mode === "absolute";

        document.getElementById("difference-value")
            .textContent = isAbsolute
                ? `${formatDecimal.format(absolute)} pp`
                : `${formatDecimal.format(relative)} %`;

        document.getElementById("difference-label")
            .textContent = isAbsolute
                ? "Diferencia en puntos porcentuales"
                : "Diferencia relativa en la tasa de cancelación";

        document.getElementById("absolute")
            .classList.toggle("selected", isAbsolute);

        document.getElementById("relative")
            .classList.toggle("selected", !isAbsolute);
    }

    document.getElementById("absolute")
        .addEventListener("click", () =>
            updateDifference("absolute")
        );

    document.getElementById("relative")
        .addEventListener("click", () =>
            updateDifference("relative")
        );

    updateDifference("absolute");
}

function renderRecurrenceByHotel() {

    const scene = document.getElementById("scene");

    scene.innerHTML = `
        <h1>Dos hoteles, un mismo patrón</h1>

        <p class="subtitle">
            ¿Se mantiene la menor tasa de cancelación
            de los clientes recurrentes en ambos
            establecimientos?
        </p>

        <div class="comparison-container">

            <div class="legend">
                <div class="legend-item">
                    <span class="legend-color"
                          style="background:var(--non-repeated)">
                    </span>
                    No recurrentes
                </div>

                <div class="legend-item">
                    <span class="legend-color"
                          style="background:var(--repeated)">
                    </span>
                    Recurrentes
                </div>
            </div>

            <div id="hotel-comparison-chart"></div>

        </div>

        <div class="insight-box" id="hotel-insight"></div>

        <div class="takeaway">
            Los clientes recurrentes cancelan menos,
            pero ¿cómo son sus estancias?
        </div>
    `;

    const groups = data.recurrenceByHotel.map(d => ({
        hotel: d.hotel,
        repeated: d.is_repeated_guest === 1,
        bookings: d.reservas,
        rate: d.tasa_cancelacion
    }));

    drawGroupedBars(
        "#hotel-comparison-chart",
        groups,
        50,
        "%"
    );

    const resort = groups.find(d =>
        d.hotel === "Resort Hotel" && d.repeated
    );

    document.getElementById("hotel-insight").innerHTML = `
        La diferencia es especialmente pronunciada
        en el <strong>Resort Hotel</strong>, donde solo
        se cancela el
        <strong>${formatDecimal.format(resort.rate)} %</strong>
        de las reservas de clientes recurrentes.
    `;
}


function renderStayDuration() {

    const scene = document.getElementById("scene");

    scene.innerHTML = `
        <h1>Pero ¿cuánto tiempo se quedan?</h1>

        <p class="subtitle">
            Los clientes recurrentes cancelan menos,
            pero eso no significa que permanezcan
            más tiempo en el hotel.
        </p>

        <div class="hotel-filter metric-switch">
            <button data-hotel="all" class="selected">
                Todos
            </button>
            <button data-hotel="City Hotel">
                City Hotel
            </button>
            <button data-hotel="Resort Hotel">
                Resort Hotel
            </button>
        </div>

        <div class="comparison-container">

            <div class="legend">
                <div class="legend-item">
                    <span class="legend-dot"
                          style="background:var(--non-repeated)">
                    </span>
                    No recurrentes
                </div>

                <div class="legend-item">
                    <span class="legend-dot"
                          style="background:var(--repeated)">
                    </span>
                    Recurrentes
                </div>
            </div>

            <div id="duration-chart"></div>

        </div>

        <div class="comparison-highlight">
            <div class="big-number"
                 id="duration-difference"></div>

            <p class="subtitle">
                Menor duración media de las estancias
            </p>
        </div>

        <div class="insight-box" id="duration-insight">
        </div>

        <p class="data-note">
            Datos correspondientes exclusivamente
            a reservas no canceladas.
        </p>

        <div class="takeaway">
            Se quedan menos tiempo.
            Pero ¿cuánto pagan por noche?
        </div>
    `;

    function updateChart(hotel) {

        const rows = hotel === "all"
            ? data.recurrenceProfile
            : data.recurrenceProfileHotel.filter(
                d => d.hotel === hotel
            );

        const repeated = rows.find(
            d => d.is_repeated_guest === 1
        );

        const nonRepeated = rows.find(
            d => d.is_repeated_guest === 0
        );

        const values = [
            {
                label: "Media",
                repeated: repeated.duracion_media,
                nonRepeated: nonRepeated.duracion_media
            },
            {
                label: "Mediana",
                repeated: repeated.duracion_mediana,
                nonRepeated: nonRepeated.duracion_mediana
            }
        ];

        drawDumbbell(
            "#duration-chart",
            values,
            5,
            "Número de noches",
            2
        );

        const difference =
            (repeated.duracion_media /
             nonRepeated.duracion_media - 1) * 100;

        document.getElementById("duration-difference")
            .textContent =
                `${formatDecimal.format(difference)} %`;

        document.getElementById("duration-insight")
            .innerHTML = `
                La mediana de las estancias de los
                clientes recurrentes es de
                <strong>
                    ${repeated.duracion_mediana}
                    ${repeated.duracion_mediana === 1
                        ? "noche" : "noches"}
                </strong>,
                frente a las
                <strong>
                    ${nonRepeated.duracion_mediana} noches
                </strong>
                de los clientes no recurrentes.
            `;

        document.querySelectorAll(".hotel-filter button")
            .forEach(button => {

                const selected =
                    button.dataset.hotel === hotel;

                button.classList.toggle(
                    "selected",
                    selected
                );

                button.setAttribute(
                    "aria-pressed",
                    selected
                );
            });
    }

    document.querySelectorAll(".hotel-filter button")
        .forEach(button => {
            button.addEventListener("click", () => {
                updateChart(button.dataset.hotel);
            });
        });

    updateChart("all");
}


function renderADR() {

    const scene = document.getElementById("scene");

    scene.innerHTML = `
        <h1>¿Y cuánto pagan?</h1>

        <p class="subtitle">
            Los clientes recurrentes realizan estancias
            más cortas. Analicemos ahora si también
            existen diferencias en las tarifas diarias.
        </p>

        <div class="hotel-filter metric-switch">
            <button data-hotel="all" class="selected">
                Todos
            </button>
            <button data-hotel="City Hotel">
                City Hotel
            </button>
            <button data-hotel="Resort Hotel">
                Resort Hotel
            </button>
        </div>

        <div class="comparison-container">

            <div class="legend">
                <div class="legend-item">
                    <span class="legend-dot"
                          style="background:var(--non-repeated)">
                    </span>
                    No recurrentes
                </div>

                <div class="legend-item">
                    <span class="legend-dot"
                          style="background:var(--repeated)">
                    </span>
                    Recurrentes
                </div>
            </div>

            <div id="adr-chart"></div>

        </div>

        <div class="comparison-highlight">

            <div class="big-number"
                 id="adr-difference"></div>

            <p class="subtitle">
                Menor tarifa diaria en clientes recurrentes
            </p>

        </div>

        <div class="insight-box" id="adr-insight"></div>

        <p class="data-note">
            Datos correspondientes exclusivamente
            a reservas no canceladas.
            ADR: tarifa media diaria del alojamiento.
        </p>

        <div class="takeaway">
            Estancias más cortas y tarifas inferiores.
            ¿Cómo se traduce esto en el importe por estancia?
        </div>
    `;

    function updateChart(hotel) {

        const rows = hotel === "all"
            ? data.recurrenceProfile
            : data.recurrenceProfileHotel.filter(
                d => d.hotel === hotel
            );

        const repeated = rows.find(
            d => d.is_repeated_guest === 1
        );

        const nonRepeated = rows.find(
            d => d.is_repeated_guest === 0
        );

        const values = [
            {
                label: "Media",
                repeated: repeated.adr_medio,
                nonRepeated: nonRepeated.adr_medio
            },
            {
                label: "Mediana",
                repeated: repeated.adr_mediano,
                nonRepeated: nonRepeated.adr_mediano
            }
        ];

        drawDumbbell(
            "#adr-chart",
            values,
            120,
            "Tarifa media diaria (€)",
            1
        );

        const difference =
            (repeated.adr_medio /
             nonRepeated.adr_medio - 1) * 100;

        document.getElementById("adr-difference")
            .textContent =
                `${formatDecimal.format(difference)} %`;

        document.getElementById("adr-insight")
            .innerHTML = `
                La diferencia relativa en el ADR medio
                es muy similar en ambos establecimientos:
                aproximadamente un <strong>26 %</strong>
                inferior en clientes recurrentes.
            `;

        document.querySelectorAll(".hotel-filter button")
            .forEach(button => {

                const selected =
                    button.dataset.hotel === hotel;

                button.classList.toggle(
                    "selected",
                    selected
                );

                button.setAttribute(
                    "aria-pressed",
                    selected
                );
            });
    }

    document.querySelectorAll(".hotel-filter button")
        .forEach(button => {
            button.addEventListener("click", () => {
                updateChart(button.dataset.hotel);
            });
        });

    updateChart("all");
}


function renderStayValue() {

    const scene = document.getElementById("scene");

    let selectedHotel = "all";
    let selectedMetric = "mean";

    scene.innerHTML = `
        <h1>La otra cara de la fidelización</h1>

        <p class="subtitle">
            Estancias más cortas y tarifas inferiores
            se traducen en un menor importe estimado
            por estancia.
        </p>

        <div class="hotel-filter metric-switch">
            <button data-hotel="all" class="selected">
                Todos
            </button>
            <button data-hotel="City Hotel">
                City Hotel
            </button>
            <button data-hotel="Resort Hotel">
                Resort Hotel
            </button>
        </div>

        <div class="comparison-container">

            <h3 id="value-chart-title">
                Importe medio estimado por estancia
            </h3>

            <div id="stay-value-chart"></div>

        </div>

        <div class="value-metric-filter metric-switch">
            <button data-metric="mean" class="selected">
                Media
            </button>
            <button data-metric="median">
                Mediana
            </button>
        </div>

        <div class="dual-highlight">

            <div class="comparison-highlight">
                <div class="big-number"
                     id="value-relative"></div>

                <p class="subtitle">
                    Diferencia relativa
                </p>
            </div>

            <div class="comparison-highlight">
                <div class="big-number"
                     id="value-absolute"></div>

                <p class="subtitle">
                    Diferencia absoluta
                </p>
            </div>

        </div>

        <div class="insight-box" id="value-insight"></div>

        <p class="data-note">
            Datos correspondientes exclusivamente
            a reservas no canceladas.
            Importe estimado = ADR × número de noches.
            No equivale al beneficio económico.
        </p>

        <div class="takeaway">
            ¿Significa esto que los clientes recurrentes
            son menos valiosos para el negocio?
        </div>
    `;

    function updateChart() {

        const rows = selectedHotel === "all"
            ? data.recurrenceProfile
            : data.recurrenceProfileHotel.filter(
                d => d.hotel === selectedHotel
            );

        const repeated = rows.find(
            d => d.is_repeated_guest === 1
        );

        const nonRepeated = rows.find(
            d => d.is_repeated_guest === 0
        );

        const field = selectedMetric === "mean"
            ? "importe_medio"
            : "importe_mediano";

        const values = [
            {
                label: "No recurrentes",
                repeated: false,
                bookings: nonRepeated.reservas,
                rate: nonRepeated[field]
            },
            {
                label: "Recurrentes",
                repeated: true,
                bookings: repeated.reservas,
                rate: repeated[field]
            }
        ];

        drawComparisonBars(
            "#stay-value-chart",
            values,
            450,
            "€"
        );

        const absolute =
            repeated[field] - nonRepeated[field];

        const relative =
            (repeated[field] /
             nonRepeated[field] - 1) * 100;

        document.getElementById("value-relative")
            .textContent =
                `${formatDecimal.format(relative)} %`;

        document.getElementById("value-absolute")
            .textContent =
                `${formatDecimal.format(absolute)} €`;

        document.getElementById("value-chart-title")
            .textContent = selectedMetric === "mean"
                ? "Importe medio estimado por estancia"
                : "Importe mediano estimado por estancia";

        updateInsight();
        updateFilters();
    }

    function updateInsight() {

        const insight = document.getElementById(
            "value-insight"
        );

        if (selectedMetric === "mean") {

            insight.innerHTML = `
                Los clientes recurrentes presentan un
                importe medio estimado por estancia
                aproximadamente un <strong>53 % inferior</strong>
                dentro de cada establecimiento.
            `;

        } else {

            insight.innerHTML = `
                La mediana también es inferior entre
                los clientes recurrentes en ambos
                establecimientos. La diferencia no se
                limita, por tanto, a la media.
            `;
        }
    }

    function updateFilters() {

        document.querySelectorAll(".hotel-filter button")
            .forEach(button => {

                const selected =
                    button.dataset.hotel === selectedHotel;

                button.classList.toggle(
                    "selected",
                    selected
                );

                button.setAttribute(
                    "aria-pressed",
                    selected
                );
            });

        document.querySelectorAll(
            ".value-metric-filter button"
        ).forEach(button => {

            const selected =
                button.dataset.metric === selectedMetric;

            button.classList.toggle(
                "selected",
                selected
            );

            button.setAttribute(
                "aria-pressed",
                selected
            );
        });
    }

    document.querySelectorAll(".hotel-filter button")
        .forEach(button => {

            button.addEventListener("click", () => {

                selectedHotel = button.dataset.hotel;

                updateChart();
            });
        });

    document.querySelectorAll(".value-metric-filter button")
        .forEach(button => {

            button.addEventListener("click", () => {

                selectedMetric = button.dataset.metric;

                updateChart();
            });
        });

    updateChart();
}


function renderConclusion() {

    const scene = document.getElementById("scene");

    // Datos sobre cancelaciones.

    const repeatedCancellation = data.recurrence.find(
        d => d.is_repeated_guest === 1
    );

    const nonRepeatedCancellation = data.recurrence.find(
        d => d.is_repeated_guest === 0
    );

    // Datos sobre reservas no canceladas.

    const repeated = data.recurrenceProfile.find(
        d => d.is_repeated_guest === 1
    );

    const nonRepeated = data.recurrenceProfile.find(
        d => d.is_repeated_guest === 0
    );

    // Función auxiliar para las diferencias relativas.

    const relativeDifference = (a, b) =>
        (a / b - 1) * 100;

    const cancellationDifference = relativeDifference(
        repeatedCancellation.tasa_cancelacion,
        nonRepeatedCancellation.tasa_cancelacion
    );

    const durationDifference = relativeDifference(
        repeated.duracion_media,
        nonRepeated.duracion_media
    );

    const adrDifference = relativeDifference(
        repeated.adr_medio,
        nonRepeated.adr_medio
    );

    const valueDifference = relativeDifference(
        repeated.importe_medio,
        nonRepeated.importe_medio
    );

    const percentage = value =>
        `${formatDecimal.format(value)} %`;

    scene.innerHTML = `
        <h1>El valor de un cliente que vuelve</h1>

        <p class="subtitle">
            La fidelización presenta distintas dimensiones
            que debemos considerar conjuntamente.
        </p>

        <div class="conclusion-dashboard">

            <section class="summary-panel">

                <h3>Estabilidad operativa</h3>

                <div class="summary-metric">

                    <div class="summary-number featured">
                        ${percentage(cancellationDifference)}
                    </div>

                    <div class="summary-label">
                        Menor tasa relativa de cancelación
                    </div>

                    <p class="subtitle">
                        ${percentage(
                            nonRepeatedCancellation.tasa_cancelacion
                        )}
                        frente a
                        ${percentage(
                            repeatedCancellation.tasa_cancelacion
                        )}
                    </p>

                </div>

            </section>

            <section class="summary-panel">

                <h3>Características económicas de la estancia</h3>

                <div class="economic-metrics">

                    <div class="summary-metric">
                        <div class="summary-number">
                            ${percentage(durationDifference)}
                        </div>
                        <div class="summary-label">
                            Duración media
                        </div>
                    </div>

                    <div class="summary-metric">
                        <div class="summary-number">
                            ${percentage(adrDifference)}
                        </div>
                        <div class="summary-label">
                            ADR medio
                        </div>
                    </div>

                    <div class="summary-metric">
                        <div class="summary-number">
                            ${percentage(valueDifference)}
                        </div>
                        <div class="summary-label">
                            Importe medio estimado
                        </div>
                    </div>

                </div>

                <p class="data-note">
                    Indicadores calculados sobre reservas
                    no canceladas.
                </p>

            </section>

        </div>

        <p class="data-note">
            Diferencias relativas respecto a los clientes
            no recurrentes.
        </p>

        <section class="conclusion-message">

            <h2>Más allá del importe por reserva</h2>

            <p>
                Los clientes recurrentes presentan una menor
                tasa de cancelación, aunque sus estancias
                son más cortas y de menor importe.
                Su valor para el negocio debe evaluarse
                desde una perspectiva más amplia.
            </p>

        </section>

        <section class="future-analysis">

            <h3>¿Qué necesitaríamos conocer?</h3>

            <div class="future-grid">

                <div class="future-item">
                    <span class="future-index">01</span>
                    <strong>Frecuencia de reserva</strong>
                    <p>
                        Número de estancias de cada cliente
                        a lo largo del tiempo.
                    </p>
                </div>

                <div class="future-item">
                    <span class="future-index">02</span>
                    <strong>Costes de captación</strong>
                    <p>
                        Recursos necesarios para captar
                        y fidelizar clientes.
                    </p>
                </div>

                <div class="future-item">
                    <span class="future-index">03</span>
                    <strong>Gastos adicionales</strong>
                    <p>
                        Consumo de otros servicios
                        durante las estancias.
                    </p>
                </div>

                <div class="future-item">
                    <span class="future-index">04</span>
                    <strong>Rentabilidad a largo plazo</strong>
                    <p>
                        Ingresos y costes asociados
                        a cada cliente.
                    </p>
                </div>

            </div>

        </section>

        <p class="data-note">
            El análisis identifica asociaciones descriptivas,
            no relaciones causales.
        </p>

        <p class="source-note">
            Fuente: Antonio, N., Almeida, A. y Nunes, L. (2019).
            <a href="https://doi.org/10.1016/j.dib.2018.11.126"
               target="_blank"
               rel="noopener noreferrer">
                Hotel booking demand datasets.
            </a>
            Data in Brief, 22, 41–49.
            <br>
            ${formatInteger.format(data.summary.reservas)}
            reservas analizadas tras su depuración.
        </p>
    `;
}

document.getElementById("prev")
    .addEventListener("click", () => navigate(-1));

document.getElementById("next")
    .addEventListener("click", () => navigate(1));

document.addEventListener("keydown", event => {

    if (event.key === "ArrowRight") navigate(1);
    if (event.key === "ArrowLeft") navigate(-1);

});

init();

