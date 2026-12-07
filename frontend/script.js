/* ==========================================
   ELECTRA 3.0
   SMART ENERGY ANALYTICS PLATFORM
========================================== */

const API_URL = ""; // Same-origin API: works locally and after deployment.
const TARIFF = 8;

let uploadedRecords = [];
let forecastRecords = [];

let dashboardChart = null;
let consumptionChart = null;
let dailyChart = null;
let distributionChart = null;
let monthlyChart = null;
let statisticsChart = null;
let leastSquaresChart = null;
let leastSquaresLastResult = null;

const chartInstances = [];

let currentForecastResult = null;

const pageInformation = {
    dashboard: {
        title: "Energy Dashboard",
        description: "Your electricity overview at a glance."
    },
    analytics: {
        title: "Advanced Analytics",
        description: "Explore electricity consumption patterns."
    },
    statistics: {
        title: "Statistical Intelligence",
        description: "Module 4: descriptive statistical analysis."
    },
    leastSquares: {
        title: "Interactive Least Squares Lab",
        description: "Explore the least-squares method with your own electricity data."
    },
    forecast: {
        title: "Smart Forecasting",
        description: "Explore future electricity demand."
    },
    records: {
        title: "Electricity Records",
        description: "Upload and manage historical electricity data."
    },
    reports: {
        title: "Energy Reports",
        description: "Generate professional energy reports."
    }
};


/* ==========================================
   FORECAST MARKER PLUGIN
========================================== */

const forecastRegionPlugin = {

    id: "forecastRegion",

    beforeDatasetsDraw(chart) {

        const index =
            chart.options.plugins.forecastRegion?.index;

        if (index == null || index <= 0) return;

        const area = chart.chartArea;
        const xScale = chart.scales.x;

        if (!area || !xScale) return;

        const previousX =
            xScale.getPixelForValue(index - 1);

        const currentX =
            xScale.getPixelForValue(index);

        const startX = (previousX + currentX) / 2;

        const ctx = chart.ctx;

        ctx.save();

        ctx.fillStyle = isDarkMode()
            ? "rgba(245,158,11,0.07)"
            : "rgba(245,158,11,0.09)";

        ctx.fillRect(
            startX,
            area.top,
            area.right - startX,
            area.bottom - area.top
        );

        ctx.restore();
    },

    afterDraw(chart) {

        const index =
            chart.options.plugins.forecastRegion?.index;

        if (index == null || index <= 0) return;

        const area = chart.chartArea;
        const xScale = chart.scales.x;

        if (!area || !xScale) return;

        const previousX =
            xScale.getPixelForValue(index - 1);

        const currentX =
            xScale.getPixelForValue(index);

        const markerX = (previousX + currentX) / 2;

        const ctx = chart.ctx;

        ctx.save();

        ctx.beginPath();
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 2;

        ctx.moveTo(markerX, area.top);
        ctx.lineTo(markerX, area.bottom);

        ctx.stroke();

        ctx.setLineDash([]);

        ctx.fillStyle = "#f59e0b";
        ctx.font = "bold 10px Inter, sans-serif";
        ctx.textAlign = "left";

        ctx.fillText(
            "FORECAST START",
            Math.min(markerX + 7, area.right - 105),
            area.top + 15
        );

        ctx.restore();
    }
};

Chart.register(forecastRegionPlugin);


/* ==========================================
   APPLICATION INITIALIZATION
========================================== */

document.addEventListener("DOMContentLoaded", () => {

    initializeTheme();

    initializeNavigation();

    initializeCharts();

    initializeUpload();

    initializeReports();

    initializeForecast();

    initializeUpgradeInterface();

    initializeStatisticsLab();

    initializeLeastSquaresLab();

    checkBackend();

    const initialPage =
        location.hash.replace("#", "");

    showPage(
        pageInformation[initialPage]
            ? initialPage
            : "dashboard"
    );

});


/* ==========================================
   THEME MANAGEMENT
========================================== */

function isDarkMode() {

    return document.documentElement.dataset.theme === "dark";

}


function chartTextColor() {

    return isDarkMode()
        ? "#b6aeca"
        : "#89839f";

}


function chartGridColor() {

    return isDarkMode()
        ? "#302849"
        : "#eee9f8";

}


function initializeTheme() {

    const toggle =
        document.getElementById("themeToggle");

    const icon =
        document.getElementById("themeIcon");

    const text =
        document.getElementById("themeText");

    let theme =
        localStorage.getItem("electra-theme") || "light";

    if (theme !== "dark") {
        theme = "light";
    }

    function applyTheme() {

        document.documentElement.setAttribute(
            "data-theme",
            theme
        );

        if (icon) {
            icon.textContent =
                theme === "dark" ? "☀" : "☾";
        }

        if (text) {
            text.textContent =
                theme === "dark"
                    ? "Light mode"
                    : "Dark mode";
        }

        updateAllChartThemes();
    }

    if (toggle) {

        toggle.addEventListener("click", () => {

            theme =
                theme === "dark" ? "light" : "dark";

            localStorage.setItem(
                "electra-theme",
                theme
            );

            applyTheme();
        });
    }

    applyTheme();
}


/* ==========================================
   NAVIGATION
========================================== */

function initializeNavigation() {

    document.querySelectorAll(".nav-link")
        .forEach(link => {

            link.addEventListener("click", event => {

                event.preventDefault();

                const page = link.dataset.page;

                showPage(page);

                history.replaceState(
                    null,
                    "",
                    `#${page}`
                );
            });
        });

    window.addEventListener("hashchange", () => {

        const page =
            location.hash.replace("#", "");

        if (pageInformation[page]) {
            showPage(page);
        }
    });
}


function showPage(pageName) {

    if (!pageInformation[pageName]) return;

    document.querySelectorAll(".page-section")
        .forEach(section => {
            section.classList.remove("active");
        });

    const selectedPage =
        document.getElementById(`${pageName}Page`);

    if (selectedPage) {
        selectedPage.classList.add("active");
    }

    document.querySelectorAll(".nav-link")
        .forEach(link => {

            link.classList.toggle(
                "active",
                link.dataset.page === pageName
            );
        });

    const title =
        document.getElementById("pageTitle");

    const description =
        document.getElementById("pageDescription");

    if (title) {
        title.textContent =
            pageInformation[pageName].title;
    }

    if (description) {
        description.textContent =
            pageInformation[pageName].description;
    }

    setTimeout(() => {

        chartInstances.forEach(chart => {
            chart.resize();
        });

    }, 150);
}


/* ==========================================
   BACKEND CONNECTION
========================================== */

async function checkBackend() {

    const badge =
        document.querySelector(".system-badge");

    if (!badge) return;

    try {

        const response =
            await fetch(`${API_URL}/health`);

        if (!response.ok) {
            throw new Error("Backend unavailable");
        }

        const result = await response.json();

        if (result.status === "healthy") {

            badge.innerHTML =
                '<span class="online-dot"></span> System online';

        } else {

            badge.textContent =
                "System unavailable";
        }

    } catch (error) {

        console.error(
            "Backend connection:",
            error
        );

        badge.textContent =
            "Backend offline";
    }
}


/* ==========================================
   CHART GRADIENT HELPER
========================================== */

function createGradient(ctx, color1, color2) {

    const gradient =
        ctx.createLinearGradient(0, 0, 0, 350);

    gradient.addColorStop(0, color1);

    gradient.addColorStop(1, color2);

    return gradient;
}


/* ==========================================
   BASE CHART OPTIONS
========================================== */

function baseChartOptions() {

    return {

        responsive: true,

        maintainAspectRatio: false,

        interaction: {
            mode: "index",
            intersect: false
        },

        animation: {
            duration: 850,
            easing: "easeOutQuart"
        },

        plugins: {

            legend: {
                display: false
            },

            tooltip: {

                enabled: true,

                backgroundColor: isDarkMode()
                    ? "#211c39"
                    : "#30234f",

                titleColor: "#ffffff",

                bodyColor: "#ffffff",

                padding: 13,

                cornerRadius: 10,

                displayColors: true
            }
        },

        scales: {

            x: {

                grid: {
                    display: false
                },

                ticks: {

                    color: chartTextColor(),

                    maxRotation: 0,

                    autoSkip: true,

                    maxTicksLimit: 12
                },

                border: {
                    display: false
                }
            },

            y: {

                beginAtZero: true,

                grid: {

                    color: chartGridColor(),

                    drawTicks: false
                },

                ticks: {

                    color: chartTextColor(),

                    padding: 10
                },

                border: {
                    display: false
                }
            }
        }
    };
}
/* ==========================================
   CHART INITIALIZATION
========================================== */

function initializeCharts() {

    initializeDashboardChart();

    initializeConsumptionChart();

    initializeDailyChart();

    initializeDistributionChart();

    initializeMonthlyChart();

}


/* ==========================================
   1. DASHBOARD ENERGY CHART
========================================== */

function initializeDashboardChart() {

    const canvas =
        document.getElementById("dashboardChart");

    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    dashboardChart = new Chart(ctx, {

        type: "line",

        data: {

            labels: [],

            datasets: [{

                label: "Energy consumption",

                data: [],

                borderColor: "#9669f1",

                backgroundColor: createGradient(
                    ctx,
                    "rgba(150,105,241,0.38)",
                    "rgba(150,105,241,0.01)"
                ),

                borderWidth: 3,

                fill: true,

                tension: 0.4,

                pointRadius: 3,

                pointHoverRadius: 8,

                pointBackgroundColor: "#ffffff",

                pointBorderColor: "#9669f1",

                pointBorderWidth: 2

            }]

        },

        options: baseChartOptions()

    });

    chartInstances.push(dashboardChart);

}


/* ==========================================
   2. ACTUAL VS PREDICTED CHART
========================================== */

function initializeConsumptionChart() {

    const canvas =
        document.getElementById("consumptionChart");

    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    consumptionChart = new Chart(ctx, {

        type: "line",

        data: {

            labels: [],

            datasets: [

                {
                    label: "Actual consumption",

                    data: [],

                    borderColor: "#9669f1",

                    backgroundColor: createGradient(
                        ctx,
                        "rgba(150,105,241,0.32)",
                        "rgba(150,105,241,0.01)"
                    ),

                    borderWidth: 3,

                    fill: true,

                    tension: 0.4,

                    pointRadius: 3,

                    pointHoverRadius: 8,

                    pointBackgroundColor: "#ffffff",

                    pointBorderColor: "#9669f1",

                    pointBorderWidth: 2,

                    spanGaps: false

                },

                {
                    label: "Predicted consumption",

                    data: [],

                    borderColor: "#f59e0b",

                    backgroundColor: "rgba(245,158,11,0.12)",

                    borderWidth: 3,

                    borderDash: [8, 5],

                    fill: false,

                    tension: 0.4,

                    pointRadius: 4,

                    pointHoverRadius: 9,

                    pointBackgroundColor: "#f59e0b",

                    pointBorderColor: "#ffffff",

                    pointBorderWidth: 2,

                    spanGaps: false

                }

            ]

        },

        options: {

            ...baseChartOptions(),

            plugins: {

                ...baseChartOptions().plugins,

                forecastRegion: {
                    index: null
                },

                legend: {

                    display: true,

                    position: "top",

                    labels: {

                        color: chartTextColor(),

                        usePointStyle: true,

                        padding: 20,

                        font: {
                            family: "Inter",
                            size: 12
                        }

                    }

                },

                tooltip: {

                    ...baseChartOptions().plugins.tooltip,

                    callbacks: {

                        title(items) {

                            return items.length
                                ? `Date: ${items[0].label}`
                                : "";

                        },

                        label(context) {

                            const value = context.parsed.y;

                            if (value == null) return "";

                            return `${context.dataset.label}: ${value.toFixed(2)} kWh`;

                        }

                    }

                }

            },

            scales: {

                ...baseChartOptions().scales,

                x: {

                    ...baseChartOptions().scales.x,

                    title: {

                        display: true,

                        text: "Date",

                        color: chartTextColor()

                    }

                },

                y: {

                    ...baseChartOptions().scales.y,

                    title: {

                        display: true,

                        text: "Consumption (kWh)",

                        color: chartTextColor()

                    }

                }

            }

        }

    });

    chartInstances.push(consumptionChart);

}


/* ==========================================
   3. DAILY CONSUMPTION BAR CHART
========================================== */

function initializeDailyChart() {

    const canvas =
        document.getElementById("dailyChart");

    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    dailyChart = new Chart(ctx, {

        type: "bar",

        data: {

            labels: [],

            datasets: [{

                label: "Daily consumption",

                data: [],

                backgroundColor: createGradient(
                    ctx,
                    "#a77bf3",
                    "rgba(167,123,243,0.25)"
                ),

                hoverBackgroundColor: "#7955e9",

                borderRadius: 8,

                borderSkipped: false,

                maxBarThickness: 26

            }]

        },

        options: {

            ...baseChartOptions(),

            plugins: {

                ...baseChartOptions().plugins,

                legend: {
                    display: false
                }

            }

        }

    });

    chartInstances.push(dailyChart);

}


/* ==========================================
   4. CONSUMPTION DISTRIBUTION DOUGHNUT
========================================== */

function initializeDistributionChart() {

    const canvas =
        document.getElementById("distributionChart");

    if (!canvas) return;

    distributionChart = new Chart(
        canvas.getContext("2d"),
        {

            type: "doughnut",

            data: {

                labels: [],

                datasets: [{

                    data: [],

                    backgroundColor: [
                        "#8f69ed",
                        "#6387f2",
                        "#34b99b",
                        "#f1aa62"
                    ],

                    borderWidth: 0,

                    hoverOffset: 12,

                    spacing: 5

                }]

            },

            options: {

                responsive: true,

                maintainAspectRatio: false,

                cutout: "72%",

                plugins: {

                    legend: {

                        position: "bottom",

                        labels: {

                            color: chartTextColor(),

                            padding: 18,

                            usePointStyle: true,

                            pointStyle: "circle"

                        }

                    },

                    tooltip: {

                        backgroundColor: isDarkMode()
                            ? "#211c39"
                            : "#30234f",

                        titleColor: "#ffffff",

                        bodyColor: "#ffffff",

                        padding: 12,

                        cornerRadius: 10,

                        callbacks: {

                            label(context) {

                                const value = Number(context.raw || 0);

                                const total =
                                    context.dataset.data.reduce(
                                        (sum, item) =>
                                            sum + Number(item || 0),
                                        0
                                    );

                                const percentage = total
                                    ? (value / total * 100).toFixed(1)
                                    : 0;

                                return `${context.label}: ${value.toFixed(2)} kWh (${percentage}%)`;

                            }

                        }

                    }

                },

                animation: {

                    animateRotate: true,

                    duration: 1000

                }

            }

        }
    );

    chartInstances.push(distributionChart);

}


/* ==========================================
   5. OPTIONAL MONTHLY COMPARISON CHART
========================================== */

function initializeMonthlyChart() {

    const canvas =
        document.getElementById("monthlyChart");

    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    monthlyChart = new Chart(ctx, {

        type: "bar",

        data: {

            labels: [],

            datasets: [

                {

                    label: "Actual consumption",

                    data: [],

                    backgroundColor: "#9669f1",

                    borderRadius: 7

                },

                {

                    label: "Predicted consumption",

                    data: [],

                    backgroundColor: "#f59e0b",

                    borderRadius: 7

                }

            ]

        },

        options: {

            ...baseChartOptions(),

            plugins: {

                ...baseChartOptions().plugins,

                legend: {

                    display: true,

                    position: "top",

                    labels: {
                        color: chartTextColor(),
                        usePointStyle: true
                    }

                }

            },

            scales: {

                ...baseChartOptions().scales,

                x: {
                    ...baseChartOptions().scales.x,
                    stacked: false
                }

            }

        }

    });

    chartInstances.push(monthlyChart);

}
/* ==========================================
   CHART THEME UPDATES
========================================== */

function updateAllChartThemes() {

    chartInstances.forEach(chart => {

        if (chart.config.type === "doughnut") {

            chart.options.plugins.legend.labels.color =
                chartTextColor();

        } else {

            const text = chartTextColor();
            const grid = chartGridColor();

            if (chart.options.scales.x) {

                chart.options.scales.x.ticks.color = text;

                if (chart.options.scales.x.title) {
                    chart.options.scales.x.title.color = text;
                }

            }

            if (chart.options.scales.y) {

                chart.options.scales.y.ticks.color = text;
                chart.options.scales.y.grid.color = grid;

                if (chart.options.scales.y.title) {
                    chart.options.scales.y.title.color = text;
                }

            }

            if (chart.options.plugins.legend.labels) {
                chart.options.plugins.legend.labels.color = text;
            }

        }

        chart.options.plugins.tooltip.backgroundColor =
            isDarkMode() ? "#211c39" : "#30234f";

        chart.update("none");

    });

}


/* ==========================================
   UPDATE ALL CHARTS
========================================== */

function updateAllCharts() {

    if (!uploadedRecords.length) return;

    updateDashboardChart();

    updateAnalyticsChart();

    updateDailyChart();

    updateDistributionChart();

    updateMonthlyChart();

}


/* ==========================================
   DASHBOARD CHART UPDATE
========================================== */

function updateDashboardChart() {

    if (!dashboardChart) return;

    dashboardChart.data.labels =
        uploadedRecords.map(record => record.date);

    dashboardChart.data.datasets[0].data =
        uploadedRecords.map(record =>
            Number(record.consumption)
        );

    dashboardChart.update();

}


/* ==========================================
   ACTUAL VS PREDICTED ANALYTICS
========================================== */

function updateAnalyticsChart() {

    if (!consumptionChart) return;

    const actual = new Map();
    const future = new Map();

    uploadedRecords.forEach(record => {

        actual.set(
            record.date,
            Number(record.consumption)
        );

    });

    forecastRecords.forEach(record => {

        future.set(
            record.date,
            Number(record.predicted_consumption)
        );

    });

    const dates = [...new Set([
        ...actual.keys(),
        ...future.keys()
    ])].sort();

    const firstForecastIndex =
        dates.findIndex(date => future.has(date));

    consumptionChart.data.labels = dates;

    // Actual readings
    consumptionChart.data.datasets[0].data =
        dates.map(date =>
            actual.has(date) ? actual.get(date) : null
        );

    // Predicted readings connected to last actual reading
    consumptionChart.data.datasets[1].data =
        dates.map((date, index) => {

            if (
                firstForecastIndex > 0 &&
                index === firstForecastIndex - 1
            ) {

                return actual.has(date)
                    ? actual.get(date)
                    : null;

            }

            return future.has(date)
                ? future.get(date)
                : null;

        });

    consumptionChart.options.plugins.forecastRegion.index =
        firstForecastIndex > 0
            ? firstForecastIndex
            : null;

    consumptionChart.update();

}


/* ==========================================
   DAILY CHART UPDATE
========================================== */

function updateDailyChart() {

    if (!dailyChart) return;

    dailyChart.data.labels =
        uploadedRecords.map(record => record.date);

    dailyChart.data.datasets[0].data =
        uploadedRecords.map(record =>
            Number(record.consumption)
        );

    dailyChart.update();

}


/* ==========================================
   WEEKLY CONSUMPTION DISTRIBUTION
========================================== */

function updateDistributionChart() {

    if (!distributionChart) return;

    const weeklyTotals = new Map();

    uploadedRecords.forEach(record => {

        const date = new Date(`${record.date}T00:00:00`);

        if (Number.isNaN(date.getTime())) return;

        const startOfYear =
            new Date(date.getFullYear(), 0, 1);

        const weekNumber = Math.floor(
            (
                date.getTime() -
                startOfYear.getTime() +
                startOfYear.getTimezoneOffset() * 60000
            ) / 604800000
        ) + 1;

        const key =
            `${date.getFullYear()} - Week ${weekNumber}`;

        weeklyTotals.set(
            key,
            (weeklyTotals.get(key) || 0) +
            Number(record.consumption)
        );

    });

    distributionChart.data.labels =
        [...weeklyTotals.keys()];

    distributionChart.data.datasets[0].data =
        [...weeklyTotals.values()];

    distributionChart.update();

}


/* ==========================================
   MONTHLY COMPARISON CHART UPDATE
========================================== */

function updateMonthlyChart() {

    if (!monthlyChart) return;

    const actualTotals = new Map();
    const predictedTotals = new Map();

    uploadedRecords.forEach(record => {

        const month = String(record.date).slice(0, 7);

        actualTotals.set(
            month,
            (actualTotals.get(month) || 0) +
            Number(record.consumption)
        );

    });

    forecastRecords.forEach(record => {

        const month = String(record.date).slice(0, 7);

        predictedTotals.set(
            month,
            (predictedTotals.get(month) || 0) +
            Number(record.predicted_consumption)
        );

    });

    const months = [...new Set([
        ...actualTotals.keys(),
        ...predictedTotals.keys()
    ])].sort();

    monthlyChart.data.labels = months;

    monthlyChart.data.datasets[0].data =
        months.map(month =>
            actualTotals.get(month) ?? null
        );

    monthlyChart.data.datasets[1].data =
        months.map(month =>
            predictedTotals.get(month) ?? null
        );

    monthlyChart.update();

}


/* ==========================================
   FORECAST ANALYSIS CALCULATIONS
========================================== */

function calculateForecastAnalysis() {

    const actualValues = uploadedRecords.map(record =>
        Number(record.consumption)
    ).filter(Number.isFinite);

    const predictedValues = forecastRecords.map(record =>
        Number(record.predicted_consumption)
    ).filter(Number.isFinite);

    const actualTotal = actualValues.reduce(
        (sum, value) => sum + value,
        0
    );

    const predictedTotal = predictedValues.reduce(
        (sum, value) => sum + value,
        0
    );

    const actualAverage = actualValues.length
        ? actualTotal / actualValues.length
        : 0;

    const predictedAverage = predictedValues.length
        ? predictedTotal / predictedValues.length
        : 0;

    const difference = predictedAverage - actualAverage;

    const percentageChange = actualAverage
        ? (difference / actualAverage) * 100
        : 0;

    return {

        actualTotal,

        predictedTotal,

        actualAverage,

        predictedAverage,

        difference,

        percentageChange,

        forecastDays: predictedValues.length

    };

}


/* ==========================================
   FORECAST SUMMARY CARDS
========================================== */

function updateForecastSummaryCards() {

    const area =
        document.getElementById("forecastSummaryCards");

    if (!area) return;

    if (!uploadedRecords.length || !forecastRecords.length) {

        area.innerHTML = `
            <p>Generate a forecast to see your comparison.</p>
        `;

        return;

    }

    const analysis = calculateForecastAnalysis();

    const changeColor =
        analysis.difference > 0 ? "#f59e0b" : "#10b981";

    const changeText =
        analysis.difference > 0
            ? "Increase"
            : analysis.difference < 0
                ? "Decrease"
                : "No change";

    area.innerHTML = `

        <div class="forecast-summary">

            <div class="card">
                <p>Historical average</p>
                <h2>${analysis.actualAverage.toFixed(2)} kWh</h2>
            </div>

            <div class="card">
                <p>Predicted average</p>
                <h2>${analysis.predictedAverage.toFixed(2)} kWh</h2>
            </div>

            <div class="card">
                <p>Predicted total</p>
                <h2>${analysis.predictedTotal.toFixed(2)} kWh</h2>
            </div>

            <div class="card">
                <p>Average change</p>
                <h2 style="color:${changeColor}">
                    ${Math.abs(analysis.percentageChange).toFixed(2)}%
                </h2>
                <small>${changeText}</small>
            </div>

        </div>

    `;

}


/* ==========================================
   DASHBOARD METRICS
========================================== */

function updateDashboard(result) {

    const total =
        Number(result.total_consumption || 0);

    const average =
        Number(result.average_consumption || 0);

    const peak =
        Number(result.peak_consumption || 0);

    const bill = total * TARIFF;

    document.getElementById("totalUsage").textContent =
        `${total.toFixed(2)} kWh`;

    document.getElementById("averageUsage").textContent =
        `${average.toFixed(2)} kWh`;

    document.getElementById("peakUsage").textContent =
        `${peak.toFixed(2)} kWh`;

    document.getElementById("estimatedBill").textContent =
        `₹ ${bill.toFixed(2)}`;

    updateReportSummary(
        result.total_records,
        total,
        average,
        bill
    );

}


/* ==========================================
   UPDATE FORECAST AFTER GENERATION
========================================== */

function refreshForecastVisuals() {

    updateAllCharts();

    updateForecastSummaryCards();

    generateEnergyRecommendations();

}
/* ==========================================
   SMART ENERGY RECOMMENDATION ENGINE
========================================== */

function generateEnergyRecommendations() {

    const area = document.getElementById(
        "recommendationsContainer"
    );

    if (!area) return;

    if (!uploadedRecords.length) {

        area.innerHTML = `
            <p>
                Upload your electricity dataset to receive
                smart energy-saving recommendations.
            </p>
        `;

        return;
    }

    const values = uploadedRecords
        .map(record => Number(record.consumption))
        .filter(Number.isFinite);

    if (!values.length) return;

    const total = values.reduce(
        (sum, value) => sum + value, 0
    );

    const average = total / values.length;

    const peak = Math.max(...values);

    const threshold = average * 1.2;

    const highUsageDays = values.filter(
        value => value > threshold
    ).length;

    const recommendations = [];

    // Recommendation 1: High consumption
    if (highUsageDays > 0) {

        recommendations.push({

            icon: "⚡",

            title: "Reduce high-consumption days",

            description:
                `${highUsageDays} days had consumption more than 20% above your average. Review appliance usage on these days.`,

            category: "Consumption"

        });

    } else {

        recommendations.push({

            icon: "🌱",

            title: "Consistent energy usage",

            description:
                "Your recorded daily consumption is relatively consistent. Continue monitoring your usage.",

            category: "Efficiency"

        });

    }

    // Recommendation 2: Peak consumption
    if (peak > average * 1.5) {

        recommendations.push({

            icon: "📊",

            title: "Investigate peak consumption",

            description:
                `Your highest recorded usage was ${peak.toFixed(2)} kWh, considerably above your average of ${average.toFixed(2)} kWh.`,

            category: "Peak usage"

        });

    }

    // Recommendation 3: Forecast trend
    if (forecastRecords.length) {

        const analysis = calculateForecastAnalysis();

        if (analysis.percentageChange > 5) {

            recommendations.push({

                icon: "📈",

                title: "Upcoming usage increase",

                description:
                    `Your predicted average consumption is ${analysis.percentageChange.toFixed(1)}% higher than your historical average. Consider reviewing unnecessary electricity usage.`,

                category: "Forecast"

            });

        } else if (analysis.percentageChange < -5) {

            recommendations.push({

                icon: "🌿",

                title: "Positive consumption trend",

                description:
                    `Your predicted average consumption is ${Math.abs(analysis.percentageChange).toFixed(1)}% lower than your historical average.`,

                category: "Forecast"

            });

        } else {

            recommendations.push({

                icon: "✅",

                title: "Stable predicted consumption",

                description:
                    "Your predicted average usage is close to your historical average.",

                category: "Forecast"

            });

        }

    } else {

        recommendations.push({

            icon: "🔮",

            title: "Generate an electricity forecast",

            description:
                "Generate a 7-day or 30-day forecast to explore your expected electricity demand.",

            category: "Forecast"

        });

    }

    // Recommendation 4: Cost awareness
    const estimatedBill = total * TARIFF;

    recommendations.push({

        icon: "💰",

        title: "Monitor estimated electricity cost",

        description:
            `Your estimated energy cost for the uploaded dataset is ₹${estimatedBill.toFixed(2)}, using the assumed tariff of ₹${TARIFF} per kWh.`,

        category: "Cost"

    });

    area.innerHTML = `

        <div class="recommendation-list">

            ${recommendations.map(item => `

                <div class="recommendation-card">

                    <div class="recommendation-icon">
                        ${item.icon}
                    </div>

                    <div class="recommendation-content">

                        <h3>${item.title}</h3>

                        <p>${item.description}</p>

                        <span class="recommendation-category">
                            ${item.category}
                        </span>

                    </div>

                </div>

            `).join("")}

        </div>

    `;

}


/* ==========================================
   CSV UPLOAD
========================================== */

function initializeUpload() {

    const button =
        document.getElementById("uploadButton");

    const fileInput =
        document.getElementById("csvFile");

    const status =
        document.getElementById("uploadStatus");

    if (!button || !fileInput || !status) return;

    button.addEventListener("click", async () => {

        const file = fileInput.files[0];

        if (!file) {

            status.textContent =
                "Please select a CSV file first.";

            return;

        }

        if (!file.name.toLowerCase().endsWith(".csv")) {

            status.textContent =
                "Please select a valid CSV file.";

            return;

        }

        const formData = new FormData();

        formData.append("file", file);

        button.disabled = true;

        button.textContent = "Uploading...";

        status.textContent =
            "Processing your electricity dataset...";

        try {

            const response = await fetch(
                `${API_URL}/upload`,
                {
                    method: "POST",
                    body: formData
                }
            );

            // Read the response safely so an empty/non-JSON server
            // response produces a useful diagnostic instead of a JSON parse crash.
            const responseText = await response.text();
            let result = {};

            if (responseText.trim()) {
                try {
                    result = JSON.parse(responseText);
                } catch (parseError) {
                    throw new Error(
                        `Upload endpoint returned non-JSON data (HTTP ${response.status}). ` +
                        `Open ELECTRA from http://127.0.0.1:8001, not VS Code Live Server.`
                    );
                }
            }

            if (!response.ok) {
                throw new Error(
                    result.detail || `Upload failed (HTTP ${response.status}).`
                );
            }

            if (!result || !Array.isArray(result.records)) {
                throw new Error(
                    "The upload response did not contain electricity records. " +
                    "Make sure you opened ELECTRA from http://127.0.0.1:8001."
                );
            }

            uploadedRecords = result.records || [];

            forecastRecords = [];

            currentForecastResult = null;

            updateDashboard(result);

            displayRecords(uploadedRecords);

            prepareForecastControls();

            updateAllCharts();

            loadModule4Statistics();

            updateForecastSummaryCards();

            generateEnergyRecommendations();

            status.textContent =
                `Successfully uploaded ${result.total_records} records!`;

            const reportStatus =
                document.getElementById("reportStatus");

            if (reportStatus) {

                reportStatus.textContent =
                    "Dataset uploaded successfully. Reports are ready.";

            }

        } catch (error) {

            console.error("Upload error:", error);

            status.textContent =
                `Error: ${error.message}`;

        } finally {

            button.disabled = false;

            button.textContent = "Upload dataset";

        }

    });

}


/* ==========================================
   ELECTRICITY RECORDS TABLE
========================================== */

function displayRecords(records) {

    const body =
        document.getElementById("recordsTableBody");

    if (!body) return;

    const count =
        document.getElementById("recordsCount");

    if (count) {
        count.textContent = `${records.length} records`;
    }

    body.innerHTML = "";

    if (!records.length) {

        body.innerHTML = `
            <tr>
                <td colspan="3" class="empty-cell">
                    No records available.
                </td>
            </tr>
        `;

        return;

    }

    records.forEach((record, index) => {

        const row = document.createElement("tr");

        const serial = document.createElement("td");

        const date = document.createElement("td");

        const consumption = document.createElement("td");

        serial.textContent = index + 1;

        date.textContent = record.date;

        consumption.textContent =
            `${Number(record.consumption).toFixed(2)} kWh`;

        row.append(serial, date, consumption);

        body.appendChild(row);

    });

}


/* ==========================================
   FORECAST INITIALIZATION
========================================== */

function initializeForecast() {

    prepareForecastControls();

}


function prepareForecastControls() {

    const area =
        document.querySelector(".forecast-placeholder");

    if (!area) return;

    if (!uploadedRecords.length) {

        area.innerHTML = `
            <div class="forecast-icon">⚡</div>

            <h3>Forecasting engine</h3>

            <p>
                Upload your electricity dataset to generate
                future consumption predictions.
            </p>
        `;

        return;

    }

    area.innerHTML = `

        <div class="forecast-icon">⚡</div>

        <h3>Forecasting engine ready</h3>

        <p>
            Your dataset is ready. Select your prediction period.
        </p>

        <div class="report-actions">

            <button id="dailyForecastButton"
                    class="primary-button">
                7-day forecast
            </button>

            <button id="monthlyForecastButton"
                    class="secondary-button">
                30-day forecast
            </button>

        </div>

        <p id="forecastStatus" class="status-message">
            Choose a forecast period.
        </p>

    `;

    const resultsArea = document.querySelector(".forecast-results-area");
    if (resultsArea && !resultsArea.id) {
        resultsArea.id = "forecastOutput";
    }

    document.getElementById("dailyForecastButton")
        .addEventListener("click", () => runForecast("daily"));

    document.getElementById("monthlyForecastButton")
        .addEventListener("click", () => runForecast("monthly"));

}


/* ==========================================
   RUN DAILY / MONTHLY FORECAST
   Handles the API response used by both endpoints.
========================================== */

async function runForecast(type) {

    const status = document.getElementById("forecastStatus");
    const output = document.getElementById("forecastOutput")
        || document.querySelector(".forecast-results-area");
    const dailyButton = document.getElementById("dailyForecastButton");
    const monthlyButton = document.getElementById("monthlyForecastButton");

    if (!status || !output) {
        console.error("Forecast page elements are missing.");
        return;
    }

    if (type !== "daily" && type !== "monthly") {
        status.textContent = "Invalid forecast type.";
        return;
    }

    if (dailyButton) dailyButton.disabled = true;
    if (monthlyButton) monthlyButton.disabled = true;

    status.textContent = `Generating ${type} forecast...`;
    output.innerHTML = "";

    try {
        const response = await fetch(`${API_URL}/forecast/${type}`, {
            method: "GET",
            headers: { "Accept": "application/json" }
        });

        let result;
        try {
            result = await response.json();
        } catch (parseError) {
            throw new Error("The server returned an invalid response. Please restart the backend.");
        }

        console.log(`${type} forecast API response:`, result);

        if (!response.ok) {
            throw new Error(result.detail || `${type} forecast failed.`);
        }

        // Both endpoints return the forecast days in daily_predictions.
        // The monthly endpoint additionally returns monthly_totals.
        let predictions = [];
        const possibleKeys = [
            "daily_predictions", "monthly_predictions", "predictions",
            "forecast", "forecasts", "records", "data"
        ];

        for (const key of possibleKeys) {
            if (Array.isArray(result[key]) && result[key].length) {
                predictions = result[key];
                break;
            }
        }

        if (!predictions.length) {
            console.error("Unexpected forecast response:", result);
            throw new Error(`The ${type} forecast endpoint returned no prediction records.`);
        }

        // Normalise the data for the existing charts, reports and result table.
        const normalisedResult = {
            ...result,
            daily_predictions: predictions
        };

        forecastRecords = predictions;
        currentForecastResult = normalisedResult;

        if (typeof refreshForecastVisuals === "function") {
            refreshForecastVisuals();
        }

        if (typeof displayForecast !== "function") {
            throw new Error("The forecast display function is missing.");
        }

        displayForecast(normalisedResult, type);
        status.textContent = `${type === "daily" ? "7-day" : "30-day"} forecast generated successfully!`;

        const reportStatus = document.getElementById("reportStatus");
        if (reportStatus) {
            reportStatus.textContent = "Forecast is ready for reporting.";
        }

    } catch (error) {
        console.error("Forecast error:", error);
        status.textContent = `Error: ${error.message}`;
        output.innerHTML = `
            <div class="forecast-error">
                <h3>Forecast could not be displayed</h3>
                <p>${error.message}</p>
                <p>Please check that the dataset is uploaded and the backend is running.</p>
            </div>
        `;
    } finally {
        if (dailyButton) dailyButton.disabled = false;
        if (monthlyButton) monthlyButton.disabled = false;
    }
}


/* ==========================================
   FORECAST RESULTS TABLE
========================================== */

function displayForecast(result, type) {

    const output =
        document.getElementById("forecastOutput")
        || document.querySelector(".forecast-results-area");

    if (!output) return;

    const predictions =
        result.daily_predictions || [];

    const total = Number(
        result.total_predicted_consumption || 0
    );

    const evaluation =
        result.evaluation || {};

    const rows = predictions.map((record, index) => `

        <tr>

            <td>${index + 1}</td>

            <td>${record.date}</td>

            <td>
                ${Number(record.predicted_consumption).toFixed(2)} kWh
            </td>

        </tr>

    `).join("");

    let monthlyHTML = "";

    if (type === "monthly" && result.monthly_totals) {

        const monthlyRows =
            Object.entries(result.monthly_totals)
                .map(([month, value]) => `

                    <tr>

                        <td>${month}</td>

                        <td>
                            ${Number(value).toFixed(2)} kWh
                        </td>

                    </tr>

                `).join("");

        monthlyHTML = `

            <h3>Monthly consumption summary</h3>

            <div class="table-container">

                <table>

                    <thead>

                        <tr>
                            <th>MONTH</th>
                            <th>PREDICTED CONSUMPTION</th>
                        </tr>

                    </thead>

                    <tbody>
                        ${monthlyRows}
                    </tbody>

                </table>

            </div>

        `;

    }

    output.innerHTML = `

        <div class="forecast-results">

            <div class="forecast-summary">

                <div class="card">
                    <p>Forecast period</p>
                    <h2>${result.forecast_days} days</h2>
                </div>

                <div class="card">
                    <p>Predicted usage</p>
                    <h2>${total.toFixed(2)} kWh</h2>
                </div>

                <div class="card">
                    <p>Prediction model</p>
                    <h2>${result.model || "Least Squares Linear Regression"}</h2>
                </div>

            </div>

            <h3>Daily predictions</h3>

            <div class="table-container">

                <table>

                    <thead>

                        <tr>
                            <th>SL. NO.</th>
                            <th>DATE</th>
                            <th>PREDICTED USAGE</th>
                        </tr>

                    </thead>

                    <tbody>
                        ${rows}
                    </tbody>

                </table>

            </div>

            ${monthlyHTML}

            <h3>Model evaluation</h3>

            <p>
                Mean Absolute Error:
                ${evaluation.MAE ?? "--"}
            </p>

            <p>
                Root Mean Squared Error:
                ${evaluation.RMSE ?? "--"}
            </p>

        </div>

    `;

}
/* ==========================================
   FORECAST SUMMARY CARDS
========================================== */

function updateForecastSummaryCards() {

    const area = document.getElementById(
        "forecastSummaryCards"
    );

    if (!area) return;

    if (!uploadedRecords.length || !forecastRecords.length) {

        area.innerHTML = `
            <p>Generate a forecast to see your comparison.</p>
        `;

        return;
    }

    const analysis = calculateForecastAnalysis();

    const changeColor =
        analysis.difference > 0 ? "#f59e0b" : "#10b981";

    const changeText =
        analysis.difference > 0
            ? "Increase"
            : analysis.difference < 0
                ? "Decrease"
                : "No change";

    area.innerHTML = `

        <div class="forecast-summary">

            <div class="card">
                <p>Historical average</p>
                <h2>${analysis.actualAverage.toFixed(2)} kWh</h2>
            </div>

            <div class="card">
                <p>Predicted average</p>
                <h2>${analysis.predictedAverage.toFixed(2)} kWh</h2>
            </div>

            <div class="card">
                <p>Predicted total</p>
                <h2>${analysis.predictedTotal.toFixed(2)} kWh</h2>
            </div>

            <div class="card">
                <p>Average change</p>

                <h2 style="color:${changeColor}">
                    ${Math.abs(analysis.percentageChange).toFixed(2)}%
                </h2>

                <small>${changeText}</small>
            </div>

        </div>

    `;
}


/* ==========================================
   REPORT SUMMARY
========================================== */

function updateReportSummary(count, total, average, bill) {

    const records =
        document.getElementById("reportRecords");

    const consumption =
        document.getElementById("reportConsumption");

    const averageElement =
        document.getElementById("reportAverage");

    const billElement =
        document.getElementById("reportBill");

    if (records) {
        records.textContent =
            count ?? uploadedRecords.length;
    }

    if (consumption) {
        consumption.textContent =
            `${Number(total).toFixed(2)} kWh`;
    }

    if (averageElement) {
        averageElement.textContent =
            `${Number(average).toFixed(2)} kWh`;
    }

    if (billElement) {
        billElement.textContent =
            `₹ ${Number(bill).toFixed(2)}`;
    }
}


/* ==========================================
   PROFESSIONAL PDF REPORT
========================================== */

function generatePDFReport() {

    if (!uploadedRecords.length) {

        alert("Please upload an electricity dataset first.");

        return;
    }

    const total = uploadedRecords.reduce(
        (sum, record) =>
            sum + Number(record.consumption),
        0
    );

    const average =
        total / uploadedRecords.length;

    const peak = Math.max(
        ...uploadedRecords.map(record =>
            Number(record.consumption)
        )
    );

    const bill = total * TARIFF;

    const analysis = forecastRecords.length
        ? calculateForecastAnalysis()
        : null;

    const forecastRows = forecastRecords.length
        ? forecastRecords.map(record => `
            <tr>
                <td>${record.date}</td>
                <td>${Number(record.predicted_consumption).toFixed(2)} kWh</td>
            </tr>
        `).join("")
        : `<tr><td colspan="2">No forecast generated yet.</td></tr>`;

    const recommendationRows = uploadedRecords.length
        ? "Energy recommendations are based on recorded consumption patterns."
        : "No recommendations available.";

    const reportWindow = window.open("", "_blank");

    if (!reportWindow) {

        alert("Please allow pop-ups to generate your PDF report.");

        return;
    }

    reportWindow.document.write(`

        <!DOCTYPE html>
        <html>
        <head>

            <title>ELECTRA Energy Report</title>

            <style>

                body {
                    font-family: Arial, sans-serif;
                    padding: 35px;
                    color: #24213a;
                }

                h1 {
                    color: #7955d9;
                    margin-bottom: 5px;
                }

                h2 {
                    color: #7955d9;
                    margin-top: 30px;
                }

                .subtitle {
                    color: #777;
                    margin-bottom: 30px;
                }

                .metrics {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 15px;
                }

                .metric {
                    padding: 18px;
                    background: #f4efff;
                    border-radius: 12px;
                }

                .metric h3 {
                    margin: 0;
                    font-size: 13px;
                    color: #777;
                }

                .metric p {
                    font-size: 22px;
                    font-weight: bold;
                    color: #7955d9;
                }

                table {
                    width: 100%;
                    border-collapse: collapse;
                    margin-top: 15px;
                }

                th, td {
                    padding: 10px;
                    border-bottom: 1px solid #ddd;
                    text-align: left;
                }

                th {
                    background: #7955d9;
                    color: white;
                }

                .footer {
                    margin-top: 40px;
                    color: #777;
                    font-size: 12px;
                }

                @media print {
                    body {
                        padding: 10px;
                    }
                }

            </style>

        </head>

        <body>

            <h1>ELECTRA</h1>

            <p class="subtitle">
                Smart Energy Analytics Platform — Energy Report
            </p>

            <p>
                Report generated:
                ${new Date().toLocaleString()}
            </p>

            <h2>Energy Overview</h2>

            <div class="metrics">

                <div class="metric">
                    <h3>Total consumption</h3>
                    <p>${total.toFixed(2)} kWh</p>
                </div>

                <div class="metric">
                    <h3>Average daily consumption</h3>
                    <p>${average.toFixed(2)} kWh</p>
                </div>

                <div class="metric">
                    <h3>Peak consumption</h3>
                    <p>${peak.toFixed(2)} kWh</p>
                </div>

                <div class="metric">
                    <h3>Estimated electricity cost</h3>
                    <p>₹ ${bill.toFixed(2)}</p>
                </div>

            </div>

            <h2>Forecast Summary</h2>

            ${
                analysis
                    ? `
                        <p>Predicted total: ${analysis.predictedTotal.toFixed(2)} kWh</p>
                        <p>Predicted average: ${analysis.predictedAverage.toFixed(2)} kWh</p>
                        <p>Historical average: ${analysis.actualAverage.toFixed(2)} kWh</p>
                        <p>Average change: ${analysis.percentageChange.toFixed(2)}%</p>
                    `
                    : "<p>No forecast has been generated.</p>"
            }

            <h2>Daily Forecast Records</h2>

            <table>

                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Predicted consumption</th>
                    </tr>
                </thead>

                <tbody>
                    ${forecastRows}
                </tbody>

            </table>

            <h2>Energy Recommendations</h2>

            <p>${recommendationRows}</p>

            <div class="footer">
                ELECTRA — Intelligent Energy Management
            </div>

            <script>
                window.onload = function() {
                    window.print();
                };
            <\/script>

        </body>
        </html>

    `);

    reportWindow.document.close();
}


/* ==========================================
   CSV EXPORT
========================================== */

function downloadCSV(rows, filename) {

    const csv = rows.map(row => {

        return row.map(value => {

            const safeValue = String(value ?? "")
                .replace(/"/g, '""');

            return `"${safeValue}"`;

        }).join(",");

    }).join("\n");

    const blob = new Blob(
        ["\uFEFF" + csv],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = filename;

    document.body.appendChild(link);

    link.click();

    link.remove();

    URL.revokeObjectURL(url);
}


/* ==========================================
   REPORT BUTTONS
========================================== */

function initializeReports() {

    const recordsButton =
        document.getElementById("downloadRecordsButton");

    const forecastButton =
        document.getElementById("downloadForecastButton");

    if (recordsButton) {

        recordsButton.addEventListener("click", () => {

            if (!uploadedRecords.length) {

                document.getElementById("reportStatus").textContent =
                    "Upload a dataset before downloading records.";

                return;
            }

            const rows = [

                ["Date", "Consumption (kWh)"],

                ...uploadedRecords.map(record => [
                    record.date,
                    record.consumption
                ])

            ];

            downloadCSV(rows, "electra_records.csv");

        });
    }

    if (forecastButton) {

        forecastButton.addEventListener("click", () => {

            if (!forecastRecords.length) {

                document.getElementById("reportStatus").textContent =
                    "Generate a forecast before downloading.";

                return;
            }

            const rows = [

                ["Date", "Predicted Consumption (kWh)"],

                ...forecastRecords.map(record => [
                    record.date,
                    record.predicted_consumption
                ])

            ];

            downloadCSV(rows, "electra_forecast.csv");

        });
    }

    const pdfButton =
        document.getElementById("downloadPDFButton");

    if (pdfButton) {

        pdfButton.addEventListener(
            "click",
            generatePDFReport
        );

    }
}


/* ==========================================
   UPGRADE INTERFACE CONNECTIONS
========================================== */

function initializeUpgradeInterface() {

    const pdfButton =
        document.getElementById("downloadPDFButton");

    if (pdfButton) {
        pdfButton.textContent = "Download PDF report";
    }

    updateForecastSummaryCards();

    generateEnergyRecommendations();

}


/* ==========================================
   FINAL FORECAST VISUAL REFRESH
========================================== */

function refreshForecastVisuals() {

    updateAllCharts();

    updateForecastSummaryCards();

    generateEnergyRecommendations();

}


/* ==========================================
   APPLICATION READY
========================================== */

console.log(
    "ELECTRA 3.0 — Smart Energy Analytics initialized."
);

/* ==========================================
   MODULE 4 - STATISTICAL INTELLIGENCE
========================================== */

function initializeStatisticsLab() {
    const canvas = document.getElementById("statisticsChart");
    if (canvas && !statisticsChart) {
        statisticsChart = new Chart(canvas.getContext("2d"), {
            type: "line",
            data: {
                labels: [],
                datasets: [
                    {
                        label: "Actual consumption",
                        data: [],
                        borderColor: "#8f69ed",
                        backgroundColor: "rgba(143,105,237,0.10)",
                        pointRadius: 3,
                        borderWidth: 2,
                        tension: 0.15
                    },
                    {
                        label: "Linear least-squares fit",
                        data: [],
                        borderColor: "#f59e0b",
                        borderDash: [7, 5],
                        pointRadius: 0,
                        borderWidth: 2,
                        fill: false
                    }
                ]
            },
            options: {
                ...baseChartOptions(),
                plugins: {
                    ...baseChartOptions().plugins,
                    legend: { display: true, labels: { color: chartTextColor() } }
                },
                scales: {
                    ...baseChartOptions().scales,
                    x: {
                        ...baseChartOptions().scales.x,
                        title: { display: true, text: "Observation date", color: chartTextColor() }
                    },
                    y: {
                        ...baseChartOptions().scales.y,
                        title: { display: true, text: "Consumption (kWh)", color: chartTextColor() }
                    }
                }
            }
        });
        chartInstances.push(statisticsChart);
    }

    const button = document.getElementById("runStatisticsBtn");
    if (button) {
        button.addEventListener("click", loadModule4Statistics);
    }
}

async function loadModule4Statistics() {
    const status = document.getElementById("statisticsStatus");
    const button = document.getElementById("runStatisticsBtn");

    if (status) status.textContent = "Calculating Module 4 statistical analysis...";
    if (button) button.disabled = true;

    try {
        const response = await fetch(`${API_URL}/statistics/module4`);
        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || "Statistical analysis could not be completed.");
        }

        renderModule4Statistics(result);
        if (status) status.textContent =
            `Analysis completed using ${result.observation_count} valid observations.`;
    } catch (error) {
        if (status) status.textContent = error.message;
    } finally {
        if (button) button.disabled = false;
    }
}

function formatStat(value, digits = 4) {
    return value === null || value === undefined || !Number.isFinite(Number(value))
        ? "Not available"
        : Number(value).toFixed(digits);
}

function renderModule4Statistics(data) {
    const stats = data.descriptive_statistics;
    const corr = data.correlation;
    const regression = data.regression;
    const models = data.curve_fitting.models;

    const setText = (id, value) => {
        const element = document.getElementById(id);
        if (element) element.textContent = value;
    };

    setText("statMean", `${formatStat(stats.mean_consumption, 2)} kWh`);
    setText("statStd", `${formatStat(stats.sample_standard_deviation, 3)} kWh`);
    setText("statPearson", formatStat(corr.pearson_r, 4));
    setText("statBestModel", data.curve_fitting.best_fit_model_by_r_squared);

    setText("statMedian", formatStat(stats.median_consumption, 3));
    setText("statVariance", formatStat(stats.sample_variance, 4));
    setText("statRange", `${formatStat(stats.range, 3)} kWh`);
    setText("statSpearman", formatStat(corr.spearman_rho, 4));

    setText("regressionYX", regression.y_on_x.equation);
    setText("regressionXY", regression.x_on_y.equation || "Not defined for constant data");
    setText("regressionAngle", regression.angle_between_regression_lines_degrees === null
        ? "Not available"
        : `${formatStat(regression.angle_between_regression_lines_degrees, 3)}°`);
    setText("correlationMeaning", corr.interpretation);

    const modelBody = document.getElementById("curveFitRows");
    if (modelBody) {
        modelBody.innerHTML = models.map(model => `
            <tr>
                <td>${model.name}</td>
                <td><code>${model.equation}</code></td>
                <td>${formatStat(model.r_squared, 4)}</td>
                <td>${formatStat(model.mae, 3)}</td>
                <td>${formatStat(model.rmse, 3)}</td>
            </tr>
        `).join("");
    }

    if (statisticsChart) {
        statisticsChart.data.labels = data.chart.dates;
        statisticsChart.data.datasets[0].data = data.chart.actual;
        statisticsChart.data.datasets[1].data = data.chart.linear_fitted;
        statisticsChart.update();
    }
}


/* ==========================================
   INTERACTIVE LEAST SQUARES LAB
========================================== */

function initializeLeastSquaresLab() {
    const canvas = document.getElementById("leastSquaresChart");
    if (canvas && !leastSquaresChart) {
        leastSquaresChart = new Chart(canvas.getContext("2d"), {
            type: "scatter",
            data: { datasets: [
                { label: "Observed data", data: [], backgroundColor: "#8f69ed", pointRadius: 5 },
                { label: "Least-squares line", data: [], type: "line", borderColor: "#f59e0b", borderDash: [7, 5], pointRadius: 0, borderWidth: 2, fill: false, showLine: true }
            ] },
            options: { ...baseChartOptions(), parsing: false, plugins: { ...baseChartOptions().plugins, legend: { display: true, labels: { color: chartTextColor() } } },
                scales: { x: { type: "linear", title: { display: true, text: "X", color: chartTextColor() }, ticks: { color: chartTextColor() }, grid: { color: chartGridColor() } },
                    y: { title: { display: true, text: "Consumption / Y", color: chartTextColor() }, ticks: { color: chartTextColor() }, grid: { color: chartGridColor() } } } }
        });
        chartInstances.push(leastSquaresChart);
    }
    document.getElementById("addLeastSquaresRowBtn")?.addEventListener("click", () => addLeastSquaresInputRow());
    document.getElementById("sampleLeastSquaresBtn")?.addEventListener("click", loadLeastSquaresSample);
    document.getElementById("calculateLeastSquaresBtn")?.addEventListener("click", calculateLeastSquaresFromInputs);
    document.getElementById("loadLeastSquaresDataBtn")?.addEventListener("click", loadUploadedLeastSquaresData);
    loadLeastSquaresSample();
}

function addLeastSquaresInputRow(x = "", y = "") {
    const body = document.getElementById("leastSquaresInputRows");
    if (!body) return;
    const row = document.createElement("tr");
    row.innerHTML = `<td class="ls-point-number">${body.children.length + 1}</td><td><input class="ls-x-input" type="number" step="any" value="${x}" aria-label="X value"></td><td><input class="ls-y-input" type="number" step="any" value="${y}" aria-label="Y value"></td><td><button type="button" class="ls-remove-row" aria-label="Remove point">×</button></td>`;
    row.querySelector(".ls-remove-row").addEventListener("click", () => { row.remove(); renumberLeastSquaresRows(); });
    body.appendChild(row);
}

function renumberLeastSquaresRows() {
    document.querySelectorAll("#leastSquaresInputRows tr").forEach((row, i) => row.querySelector(".ls-point-number").textContent = i + 1);
}

function loadLeastSquaresSample() {
    const body = document.getElementById("leastSquaresInputRows");
    if (!body) return;
    body.innerHTML = "";
    [[1,12],[2,14],[3,13],[4,16],[5,17]].forEach(point => addLeastSquaresInputRow(...point));
    document.getElementById("leastSquaresPredictX").value = 6;
    setLeastSquaresStatus("Sample values loaded. Click Calculate best-fit line.", false);
}

async function loadUploadedLeastSquaresData() {
    const status = document.getElementById("leastSquaresStatus");
    setLeastSquaresStatus("Loading uploaded electricity readings...", false);
    try {
        const response = await fetch(`${API_URL}/statistics/least-squares/uploaded`);
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail || "Could not load uploaded data.");
        const body = document.getElementById("leastSquaresInputRows");
        body.innerHTML = "";
        data.points.forEach(point => addLeastSquaresInputRow(point.x, Number(point.y.toFixed(4))));
        document.getElementById("leastSquaresPredictX").value = data.points.length + 1;
        setLeastSquaresStatus(`Loaded ${data.points.length} uploaded daily readings. Click Calculate to analyse them.`, false);
    } catch (error) { setLeastSquaresStatus(error.message, true); }
}

async function calculateLeastSquaresFromInputs() {
    const button = document.getElementById("calculateLeastSquaresBtn");
    const points = [...document.querySelectorAll("#leastSquaresInputRows tr")].map(row => ({
        x: row.querySelector(".ls-x-input").value, y: row.querySelector(".ls-y-input").value
    }));
    const predictX = document.getElementById("leastSquaresPredictX").value;
    if (points.some(point => point.x === "" || point.y === "")) { setLeastSquaresStatus("Please fill in both X and Y for every row.", true); return; }
    button.disabled = true; button.textContent = "Calculating...";
    try {
        const response = await fetch(`${API_URL}/statistics/least-squares`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ points, predict_x: predictX === "" ? null : predictX }) });
        const result = await response.json();
        if (!response.ok) throw new Error(result.detail || "Calculation failed.");
        leastSquaresLastResult = result; renderLeastSquaresResult(result);
        setLeastSquaresStatus(`Successfully calculated the best-fit line using ${result.n} data points.`, false);
    } catch (error) { setLeastSquaresStatus(error.message, true); }
    finally { button.disabled = false; button.textContent = "Calculate best-fit line →"; }
}

function setLeastSquaresStatus(message, isError) {
    const el = document.getElementById("leastSquaresStatus");
    if (el) { el.textContent = message; el.classList.toggle("error", Boolean(isError)); }
}

function renderLeastSquaresResult(result) {
    const fmt = value => Number(value).toFixed(4);
    const put = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
    put("leastSquaresEquation", result.equation); put("leastSquaresSlope", fmt(result.slope)); put("leastSquaresIntercept", fmt(result.intercept));
    put("leastSquaresR2", fmt(result.metrics.r_squared)); put("leastSquaresSSE", fmt(result.metrics.sse)); put("leastSquaresMAE", fmt(result.metrics.mae)); put("leastSquaresRMSE", fmt(result.metrics.rmse));
    put("leastSquaresPrediction", result.prediction ? `Estimated Y at X = ${fmt(result.prediction.x)}: ${fmt(result.prediction.y)} kWh` : "Enter a prediction X value to estimate Y.");
    const tbody = document.getElementById("leastSquaresResultRows");
    tbody.innerHTML = result.rows.map(row => `<tr><td>${row.row}</td><td>${fmt(row.x)}</td><td>${fmt(row.y)}</td><td>${fmt(row.x_squared)}</td><td>${fmt(row.xy)}</td><td>${fmt(row.fitted_y)}</td><td>${fmt(row.residual)}</td><td>${fmt(row.residual_squared)}</td></tr>`).join("");
    if (leastSquaresChart) {
        const minX = Math.min(...result.chart.x), maxX = Math.max(...result.chart.x);
        leastSquaresChart.data.datasets[0].data = result.chart.x.map((x, i) => ({ x, y: result.chart.actual[i] }));
        leastSquaresChart.data.datasets[1].data = [{ x: minX, y: result.intercept + result.slope * minX }, { x: maxX, y: result.intercept + result.slope * maxX }];
        leastSquaresChart.update();
    }
}
