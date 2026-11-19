(function () {
    "use strict";

    var X_VALUES = [1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
    var EPSILON = 1e-10;
    var MAX_TERMS = 500;

    var canvas = document.getElementById("series-chart");
    var tableBody = document.querySelector("[data-series-body]");
    var status = document.querySelector("[data-chart-status]");
    var rebuildButton = document.querySelector("[data-chart-rebuild]");
    var downloadButton = document.querySelector("[data-chart-download]");
    var csvButton = document.querySelector("[data-chart-csv]");

    var chart = null;
    var series = [];

    if (!canvas) {
        return;
    }

    function setStatus(message) {
        if (status) {
            status.textContent = message;
        }
    }

    function mathValue(x) {
        return Math.log((x + 1) / (x - 1));
    }

    function partialSum(x) {
        var sum = 0;
        var terms = 0;
        for (var n = 0; n < MAX_TERMS; n += 1) {
            var power = 2 * n + 1;
            var term = 1 / (power * Math.pow(x, power));
            sum += term;
            terms = n + 1;
            if (Math.abs(term) < EPSILON) {
                break;
            }
        }
        return { value: 2 * sum, terms: terms };
    }

    function computeSeries() {
        series = X_VALUES.map(function (x) {
            var partial = partialSum(x);
            return {
                x: x,
                value: partial.value,
                terms: partial.terms,
                math: mathValue(x)
            };
        });
    }

    function renderTable() {
        if (!tableBody) {
            return;
        }
        tableBody.innerHTML = "";
        series.forEach(function (row) {
            var tr = document.createElement("tr");

            function cell(text) {
                var td = document.createElement("td");
                td.textContent = text;
                tr.appendChild(td);
            }

            cell(String(row.x));
            cell(row.value.toFixed(10));
            cell(String(row.terms));
            cell(row.math.toFixed(10));
            tableBody.appendChild(tr);
        });
    }

    function ensureAnnotationPlugin() {
        if (!window.Chart) {
            return;
        }
        try {
            if (
                window["chartjs-plugin-annotation"] &&
                !window.Chart.registry.plugins.get("annotation")
            ) {
                window.Chart.register(window["chartjs-plugin-annotation"]);
            }
        } catch (error) {}
    }

    function chartOptions() {
        var isDark = document.documentElement.dataset.theme === "dark";
        var textColor = isDark ? "#d5e5e8" : "#51656d";
        var gridColor = isDark ? "rgba(160, 195, 202, .18)" : "rgba(120, 150, 155, .18)";
        var maxValue = Math.max.apply(
            null,
            series.map(function (row) {
                return row.value;
            })
        );
        var labelX = series[Math.floor(series.length / 2)];

        var options = {
            responsive: true,
            maintainAspectRatio: false,
            color: textColor,
            interaction: { mode: "index", intersect: false },
            plugins: {
                legend: {
                    display: true,
                    position: "top",
                    labels: { usePointStyle: true, boxWidth: 10, color: textColor }
                },
                title: {
                    display: true,
                    color: textColor,
                    text: [
                        "ln((x + 1) / (x - 1)) = 2 · Σ 1 / ((2n + 1) · x^(2n + 1))",
                        "частичная сумма ряда и значение Math.log, |x| > 1"
                    ],
                    font: { size: 15, weight: "600" },
                    padding: { bottom: 14 }
                },
                tooltip: {
                    callbacks: {
                        label: function (context) {
                            return context.dataset.label + ": " +
                                Number(context.parsed.y).toFixed(10);
                        }
                    }
                }
            },
            scales: {
                x: {
                    title: { display: true, text: "x (|x| > 1)", color: textColor },
                    ticks: { color: textColor },
                    grid: { color: gridColor }
                },
                y: {
                    title: { display: true, text: "F(x)", color: textColor },
                    ticks: { color: textColor },
                    beginAtZero: false,
                    grid: { color: gridColor }
                }
            }
        };

        if (window.Chart && window.Chart.registry.plugins.get("annotation")) {
            options.plugins.annotation = {
                annotations: {
                    formula: {
                        type: "label",
                        xValue: String(labelX.x),
                        yValue: maxValue,
                        yAdjust: 6,
                        backgroundColor: "rgba(23, 107, 135, .92)",
                        color: "#ffffff",
                        borderColor: "rgba(255, 255, 255, .45)",
                        borderWidth: 1,
                        borderRadius: 8,
                        padding: 8,
                        font: { size: 11, weight: "600" },
                        content: ["Ряд Тейлора", "точность ε = 1e-10"]
                    }
                }
            };
        }

        return options;
    }

    function buildChart(animate) {
        if (!window.Chart) {
            setStatus("Chart.js не загрузился, таблица значений всё равно доступна.");
            return;
        }
        ensureAnnotationPlugin();

        if (chart) {
            chart.destroy();
        }

        var isDark = document.documentElement.dataset.theme === "dark";
        var seriesColor = isDark ? "#6fd3f2" : "#176b87";
        var seriesFill = isDark ? "rgba(111, 211, 242, .16)" : "rgba(23, 107, 135, .16)";
        var mathColor = isDark ? "#ffb45c" : "#d8892f";

        chart = new window.Chart(canvas, {
            type: "line",
            data: {
                labels: series.map(function (row) {
                    return String(row.x);
                }),
                datasets: [
                    {
                        label: "F(x) — частичная сумма ряда",
                        data: series.map(function (row) {
                            return row.value;
                        }),
                        borderColor: seriesColor,
                        backgroundColor: seriesFill,
                        pointBackgroundColor: seriesColor,
                        pointRadius: 4,
                        pointHoverRadius: 6,
                        borderWidth: 2.5,
                        fill: true,
                        tension: 0.25
                    },
                    {
                        label: "Math.log((x+1)/(x-1))",
                        data: series.map(function (row) {
                            return row.math;
                        }),
                        borderColor: mathColor,
                        backgroundColor: "transparent",
                        pointBackgroundColor: mathColor,
                        pointStyle: "rectRot",
                        pointRadius: 5,
                        pointHoverRadius: 7,
                        borderWidth: 2,
                        borderDash: [7, 5],
                        fill: false,
                        tension: 0.25
                    }
                ]
            },
            options: chartOptions(),
            plugins: []
        });

        if (animate) {
            chart.update();
        }

        window.realtySeriesChart = chart;
    }

    function rebuild(animate) {
        computeSeries();
        renderTable();
        buildChart(animate);
        var hardest = series[0];
        setStatus(
            "Рассчитано точек: " + series.length +
            ". Для x = " + hardest.x + " просуммировано членов: " + hardest.terms +
            " (ε = 1e-10)."
        );
    }

    function downloadPng() {
        if (!chart) {
            setStatus("График ещё не построен.");
            return;
        }
        var link = document.createElement("a");
        link.download = "series-chart.png";
        link.href = chart.toBase64Image("image/png", 1);
        document.body.appendChild(link);
        link.click();
        link.remove();
        setStatus("График сохранён в PNG.");
    }

    function downloadCsv() {
        var rows = [["x", "F(x)", "n", "Math F(x)"]];
        series.forEach(function (row) {
            rows.push([
                row.x,
                row.value.toFixed(12),
                row.terms,
                row.math.toFixed(12)
            ]);
        });

        var csv = "\uFEFF" + rows
            .map(function (row) {
                return row
                    .map(function (cell) {
                        return '"' + String(cell).replace(/"/g, '""') + '"';
                    })
                    .join(";");
            })
            .join("\r\n");

        var blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var link = document.createElement("a");
        link.download = "series.csv";
        link.href = url;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(function () {
            URL.revokeObjectURL(url);
        }, 1000);
        setStatus("Таблица сохранена в CSV.");
    }

    if (rebuildButton) {
        rebuildButton.addEventListener("click", function () {
            rebuild(true);
        });
    }
    if (downloadButton) {
        downloadButton.addEventListener("click", downloadPng);
    }
    if (csvButton) {
        csvButton.addEventListener("click", downloadCsv);
    }

    document.addEventListener("realty:themechange", function () {
        if (series.length > 0) {
            buildChart(false);
        }
    });

    document.addEventListener("DOMContentLoaded", function () {
        rebuild(false);
    });
})();
