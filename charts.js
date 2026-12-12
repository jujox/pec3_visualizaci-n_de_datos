function drawWaffle(selector, percentage) {

    const rows = 10;
    const columns = 10;
    const cellSize = 30;
    const gap = 5;

    const width = columns * cellSize;
    const height = rows * cellSize;

    d3.select(selector).selectAll("*").remove();

    const svg = d3.select(selector)
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("role", "img")
        .attr(
            "aria-label",
            `Porcentaje de reservas canceladas: ${percentage.toFixed(1)}`
        );

    const cells = d3.range(rows * columns);

    // Dibujamos las 100 celdas de fondo.
    svg.selectAll(".waffle-background")
        .data(cells)
        .join("rect")
        .attr("class", "waffle-background")
        .attr("x", d => (d % columns) * cellSize)
        .attr("y", d => Math.floor(d / columns) * cellSize)
        .attr("width", cellSize - gap)
        .attr("height", cellSize - gap)
        .attr("rx", 3)
        .attr("fill", "#CBD5E1");

    // Representamos las reservas canceladas.
    svg.selectAll(".waffle-value")
        .data(cells)
        .join("rect")
        .attr("class", "waffle-value")
        .attr("x", d => (d % columns) * cellSize)
        .attr("y", d => Math.floor(d / columns) * cellSize)
        .attr("width", 0)
        .attr("height", cellSize - gap)
        .attr("rx", 3)
        .attr("fill", "var(--primary)")
        .transition()
        .duration(
            window.matchMedia("(prefers-reduced-motion: reduce)").matches
                ? 0 : 800
        )
        .attr("width", d => {
            const fraction = Math.max(
                0,
                Math.min(1, percentage - d)
            );

            return fraction * (cellSize - gap);
        });
}


function drawComparisonBars(selector, values, maximum, unit) {

    const width = 900;
    const height = 250;

    const margin = {
        top: 20,
        right: 110,
        bottom: 40,
        left: 20
    };

    d3.select(selector).selectAll("*").remove();

    const svg = d3.select(selector)
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("role", "img")
        .attr(
            "aria-label",
            values.map(d =>
                `${d.label}: ${formatDecimal.format(d.rate)} ${unit}`
            ).join(". ")
        );

    const x = d3.scaleLinear()
        .domain([0, maximum])
        .range([margin.left, width - margin.right]);

    const y = d3.scaleBand()
        .domain(values.map(d => d.label))
        .range([margin.top, height - margin.bottom])
        .padding(0.5);

    const duration =
        window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches ? 0 : 800;

    // Etiquetas de las categorías.

    svg.selectAll(".category-label")
        .data(values)
        .join("text")
        .attr("class", "category-label")
        .attr("x", margin.left)
        .attr("y", d => y(d.label) - 12)
        .attr("font-weight", 600)
        .attr("fill", "var(--text)")
        .text(d => d.label);

    // Número de reservas de cada grupo.

    svg.selectAll(".sample-label")
        .data(values)
        .join("text")
        .attr("class", "sample-label")
        .attr("x", width - margin.right)
        .attr("y", d => y(d.label) - 12)
        .attr("text-anchor", "end")
        .attr("font-size", 13)
        .attr("fill", "var(--secondary)")
        .text(d =>
            `${formatInteger.format(d.bookings)} reservas`
        );

    // Barras.

    svg.selectAll(".comparison-bar")
        .data(values)
        .join("rect")
        .attr("class", "comparison-bar")
        .attr("x", x(0))
        .attr("y", d => y(d.label))
        .attr("height", y.bandwidth())
        .attr("width", 0)
        .attr("rx", 4)
        .attr("fill", d => d.repeated
            ? "var(--repeated)"
            : "var(--non-repeated)"
        )
        .transition()
        .duration(duration)
        .attr("width", d => x(d.rate) - x(0));

    // Etiquetas numéricas.

    svg.selectAll(".value-label")
        .data(values)
        .join("text")
        .attr("class", "value-label")
        .attr("x", d => x(d.rate) + 12)
        .attr("y", d => y(d.label) + y.bandwidth() / 2)
        .attr("dominant-baseline", "middle")
        .attr("font-size", 22)
        .attr("font-weight", 700)
        .attr("fill", d => d.repeated
            ? "var(--repeated)"
            : "var(--text)"
        )
        .attr("opacity", 0)
        .text(d => `${formatDecimal.format(d.rate)} ${unit}`)
        .transition()
        .delay(duration / 2)
        .duration(duration / 2)
        .attr("opacity", 1);

    // Eje horizontal.

    svg.append("g")
        .attr(
            "transform",
            `translate(0, ${height - margin.bottom})`
        )
        .call(
            d3.axisBottom(x)
                .ticks(5)
                .tickFormat(d => `${d} ${unit}`)
                .tickSizeOuter(0)
        )
        .attr("color", "var(--secondary)")
        .attr("font-size", 12);
}

function drawGroupedBars(selector, values, maximum, unit) {

    const width = 900;
    const height = 400;

    const margin = {
        top: 40,
        right: 30,
        bottom: 85,
        left: 65
    };

    d3.select(selector).selectAll("*").remove();

    const svg = d3.select(selector)
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("role", "img")
        .attr(
            "aria-label",
            values.map(d =>
                `${d.hotel}, ` +
                `${d.repeated ? "recurrentes" : "no recurrentes"}: ` +
                `${formatDecimal.format(d.rate)} ${unit}`
            ).join(". ")
        );

    const hotels = [...new Set(values.map(d => d.hotel))];

    const categories = [false, true];

    // Escala horizontal para los establecimientos.

    const x0 = d3.scaleBand()
        .domain(hotels)
        .range([margin.left, width - margin.right])
        .padding(0.35);

    // Escala horizontal dentro de cada establecimiento.

    const x1 = d3.scaleBand()
        .domain(categories)
        .range([0, x0.bandwidth()])
        .padding(0.15);

    // Escala vertical.

    const y = d3.scaleLinear()
        .domain([0, maximum])
        .range([height - margin.bottom, margin.top]);

    const duration =
        window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches ? 0 : 800;

    // Líneas horizontales de referencia.

    svg.append("g")
        .attr("transform", `translate(${margin.left}, 0)`)
        .call(
            d3.axisLeft(y)
                .ticks(5)
                .tickSize(
                    -(width - margin.left - margin.right)
                )
                .tickFormat("")
        )
        .call(g => g.select(".domain").remove())
        .call(g => g.selectAll("line")
            .attr("stroke", "var(--border)")
        );

    // Eje vertical.

    svg.append("g")
        .attr("transform", `translate(${margin.left}, 0)`)
        .call(
            d3.axisLeft(y)
                .ticks(5)
                .tickFormat(d => `${d} ${unit}`)
                .tickSizeOuter(0)
        )
        .attr("color", "var(--secondary)")
        .attr("font-size", 13);

    // Eje horizontal.

    svg.append("g")
        .attr(
            "transform",
            `translate(0, ${height - margin.bottom})`
        )
        .call(
            d3.axisBottom(x0)
                .tickSize(0)
                .tickPadding(15)
        )
        .call(g => g.select(".domain").remove())
        .attr("font-size", 16)
        .attr("font-weight", 600);

    // Barras.

    const bars = svg.selectAll(".grouped-bar")
        .data(values)
        .join("rect")
        .attr("class", "grouped-bar")
        .attr("x", d =>
            x0(d.hotel) + x1(d.repeated)
        )
        .attr("y", y(0))
        .attr("width", x1.bandwidth())
        .attr("height", 0)
        .attr("rx", 4)
        .attr("fill", d => d.repeated
            ? "var(--repeated)"
            : "var(--non-repeated)"
        );

    // Tooltip nativo.

    bars.append("title")
        .text(d => [
            d.hotel,
            d.repeated ? "Recurrentes" : "No recurrentes",
            `Reservas: ${formatInteger.format(d.bookings)}`,
            `Cancelación: ${formatDecimal.format(d.rate)} %`
        ].join("\n"));

    // Animación.

    bars.transition()
        .duration(duration)
        .attr("y", d => y(d.rate))
        .attr("height", d => y(0) - y(d.rate));

    // Etiquetas numéricas sobre las barras.

    svg.selectAll(".grouped-value")
        .data(values)
        .join("text")
        .attr("class", "grouped-value")
        .attr("x", d =>
            x0(d.hotel) +
            x1(d.repeated) +
            x1.bandwidth() / 2
        )
        .attr("y", d => y(d.rate) - 12)
        .attr("text-anchor", "middle")
        .attr("font-size", 19)
        .attr("font-weight", 700)
        .attr("fill", d => d.repeated
            ? "var(--repeated)"
            : "var(--text)"
        )
        .attr("opacity", 0)
        .text(d =>
            `${formatDecimal.format(d.rate)} ${unit}`
        )
        .transition()
        .delay(duration / 2)
        .duration(duration / 2)
        .attr("opacity", 1);

    // Diferencias entre grupos dentro de cada hotel.

    const differences = hotels.map(hotel => {

        const repeated = values.find(d =>
            d.hotel === hotel && d.repeated
        );

        const nonRepeated = values.find(d =>
            d.hotel === hotel && !d.repeated
        );

        return {
            hotel: hotel,
            difference: repeated.rate - nonRepeated.rate
        };
    });

    svg.selectAll(".difference-label")
        .data(differences)
        .join("text")
        .attr("class", "difference-label")
        .attr("x", d =>
            x0(d.hotel) + x0.bandwidth() / 2
        )
        .attr("y", height - 20)
        .attr("text-anchor", "middle")
        .attr("font-size", 24)
        .attr("font-weight", 700)
        .attr("fill", "var(--primary)")
        .text(d =>
            `${formatDecimal.format(d.difference)} pp`
        );
}


function drawDumbbell(
    selector,
    values,
    maximum,
    axisLabel,
    decimals = 1
) {

    const width = 900;
    const height = 260;

    const margin = {
        top: 35,
        right: 45,
        bottom: 60,
        left: 100
    };

    const format = new Intl.NumberFormat("es-ES", {
        maximumFractionDigits: decimals
    });

    d3.select(selector).selectAll("*").remove();

    const svg = d3.select(selector)
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("role", "img")
        .attr(
            "aria-label",
            values.map(d =>
                `${d.label}: ` +
                `recurrentes ${format.format(d.repeated)}, ` +
                `no recurrentes ${format.format(d.nonRepeated)}. ` +
                axisLabel
            ).join(". ")
        );

    const x = d3.scaleLinear()
        .domain([0, maximum])
        .range([margin.left, width - margin.right]);

    const y = d3.scaleBand()
        .domain(values.map(d => d.label))
        .range([margin.top, height - margin.bottom])
        .padding(0.5);

    const centerY = d =>
        y(d.label) + y.bandwidth() / 2;

    const duration =
        window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches ? 0 : 700;

    // Líneas verticales de referencia.

    svg.append("g")
        .attr(
            "transform",
            `translate(0, ${height - margin.bottom})`
        )
        .call(
            d3.axisBottom(x)
                .ticks(5)
                .tickSize(
                    -(height - margin.bottom - margin.top)
                )
                .tickFormat("")
        )
        .call(g => g.select(".domain").remove())
        .call(g => g.selectAll("line")
            .attr("stroke", "var(--border)")
        );

    // Etiquetas de las categorías.

    svg.selectAll(".dumbbell-category")
        .data(values)
        .join("text")
        .attr("x", margin.left - 20)
        .attr("y", centerY)
        .attr("text-anchor", "end")
        .attr("dominant-baseline", "middle")
        .attr("font-weight", 600)
        .attr("fill", "var(--text)")
        .text(d => d.label);

    // Líneas que conectan ambos valores.

    svg.selectAll(".dumbbell-line")
        .data(values)
        .join("line")
        .attr("x1", d => x(d.repeated))
        .attr("x2", d => x(d.repeated))
        .attr("y1", centerY)
        .attr("y2", centerY)
        .attr("stroke", "#CBD5E1")
        .attr("stroke-width", 7)
        .attr("stroke-linecap", "round")
        .transition()
        .duration(duration)
        .attr("x2", d => x(d.nonRepeated));

    // Preparamos los puntos de ambos grupos.

    const points = values.flatMap(d => [
        {
            label: d.label,
            value: d.nonRepeated,
            repeated: false
        },
        {
            label: d.label,
            value: d.repeated,
            repeated: true
        }
    ]);

    // Dibujamos los puntos.

    const circles = svg.selectAll(".dumbbell-point")
        .data(points)
        .join("circle")
        .attr("cx", d => x(d.value))
        .attr("cy", centerY)
        .attr("r", 0)
        .attr("fill", d => d.repeated
            ? "var(--repeated)"
            : "var(--non-repeated)"
        );

    circles.append("title")
        .text(d =>
            `${d.label} · ` +
            `${d.repeated ? "Recurrentes" : "No recurrentes"}` +
            `: ${format.format(d.value)}`
        );

    circles.transition()
        .duration(duration)
        .attr("r", 12);

    // Etiquetas numéricas.

    svg.selectAll(".dumbbell-value")
        .data(points)
        .join("text")
        .attr("x", d => x(d.value))
        .attr("y", d => centerY(d) - 23)
        .attr("text-anchor", "middle")
        .attr("font-size", 19)
        .attr("font-weight", 700)
        .attr("fill", d => d.repeated
            ? "var(--repeated)"
            : "var(--text)"
        )
        .attr("opacity", 0)
        .text(d => format.format(d.value))
        .transition()
        .delay(duration / 2)
        .duration(duration / 2)
        .attr("opacity", 1);

    // Eje horizontal.

    svg.append("g")
        .attr(
            "transform",
            `translate(0, ${height - margin.bottom})`
        )
        .call(
            d3.axisBottom(x)
                .ticks(5)
                .tickSizeOuter(0)
                .tickFormat(d => format.format(d))
        )
        .attr("color", "var(--secondary)")
        .attr("font-size", 13);

    // Título del eje.

    svg.append("text")
        .attr("x", (margin.left + width - margin.right) / 2)
        .attr("y", height - 12)
        .attr("text-anchor", "middle")
        .attr("fill", "var(--secondary)")
        .attr("font-size", 14)
        .text(axisLabel);
}

