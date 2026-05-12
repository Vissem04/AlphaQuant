let chartMain = null;
let chartVolume = null;
let chartMACD = null;
let chartRSI = null;
let chartADX = null;

window.renderChart = function(data) {
    const isLight = document.body.classList.contains('light-mode');
    const themeMode = isLight ? 'light' : 'dark';

    // Generate colors for volume bars (Red for Up, Blue for Down)
    const volumeData = data.candles.map((candle, i) => {
        const [open, high, low, close] = candle.y;
        const color = close >= open ? '#f23645' : '#2962ff';
        return {
            x: candle.x,
            y: data.volume[i],
            fillColor: color
        };
    });

    const mainOptions = {
        series: [
            { name: '캔들', type: 'candlestick', data: data.candles },
            { name: 'MA20', type: 'line', data: data.dates.map((date, i) => ({ x: date, y: data.ma20[i] })) },
            { name: 'MA60', type: 'line', data: data.dates.map((date, i) => ({ x: date, y: data.ma60[i] })) },
            { name: 'MA120', type: 'line', data: data.dates.map((date, i) => ({ x: date, y: data.ma120[i] })) },
            { name: 'MA200', type: 'line', data: data.dates.map((date, i) => ({ x: date, y: data.ma200[i] })) },
            { name: '볼린저밴드 상단', type: 'line', data: data.dates.map((date, i) => ({ x: date, y: data.bb_upper[i] })) },
            { name: '볼린저밴드 하단', type: 'line', data: data.dates.map((date, i) => ({ x: date, y: data.bb_lower[i] })) }
        ],
        chart: {
            id: 'main-chart',
            group: 'stock-charts',
            height: 800,
            type: 'line',
            background: 'transparent',
            toolbar: { show: true },
            foreColor: '#9ca3af',
            zoom: { enabled: true, type: 'x', autoScaleYaxis: true },
            events: {
                dblclick: function (event, chartContext, config) { chartContext.resetSeries(true, true); }
            }
        },
        theme: { mode: themeMode },
        stroke: {
            width: [1, 2, 2, 2, 2, 1, 1],
            curve: 'smooth',
            dashArray: [0, 0, 0, 0, 0, 4, 4]
        },
        dataLabels: { enabled: false },
        colors: ['#f23645', '#ff9800', '#2196f3', '#9c27b0', '#e040fb', '#90caf9', '#90caf9'],
        annotations: {
            yaxis: [
                { y: data.pivots.PP, borderColor: 'rgba(255, 255, 255, 0.3)', strokeDashArray: 3, label: { text: 'P', position: 'right', style: { color: '#fff', background: '#333' } } },
                { y: data.pivots.R1, borderColor: 'rgba(242, 54, 69, 0.3)', strokeDashArray: 3, label: { text: 'R1', position: 'right', style: { color: '#fff', background: '#f23645' } } },
                { y: data.pivots.R2, borderColor: 'rgba(242, 54, 69, 0.3)', strokeDashArray: 3, label: { text: 'R2', position: 'right', style: { color: '#fff', background: '#f23645' } } },
                { y: data.pivots.S1, borderColor: 'rgba(41, 98, 255, 0.3)', strokeDashArray: 3, label: { text: 'S1', position: 'right', style: { color: '#fff', background: '#2962ff' } } },
                { y: data.pivots.S2, borderColor: 'rgba(41, 98, 255, 0.3)', strokeDashArray: 3, label: { text: 'S2', position: 'right', style: { color: '#fff', background: '#2962ff' } } },
                { y: data.fibonacci["23.6"], borderColor: 'rgba(0, 227, 150, 0.3)', strokeDashArray: 3, label: { text: 'Fib 23.6%', position: 'left', style: { color: '#fff', background: '#00E396' } } },
                { y: data.fibonacci["38.2"], borderColor: 'rgba(254, 176, 25, 0.3)', strokeDashArray: 3, label: { text: 'Fib 38.2%', position: 'left', style: { color: '#fff', background: '#feb019' } } },
                { y: data.fibonacci["50.0"], borderColor: 'rgba(255, 69, 96, 0.3)', strokeDashArray: 3, label: { text: 'Fib 50.0%', position: 'left', style: { color: '#fff', background: '#ff4560' } } },
                { y: data.fibonacci["61.8"], borderColor: 'rgba(119, 93, 208, 0.3)', strokeDashArray: 3, label: { text: 'Fib 61.8%', position: 'left', style: { color: '#fff', background: '#775dd0' } } },
                { y: data.fibonacci["78.6"], borderColor: 'rgba(0, 143, 251, 0.3)', strokeDashArray: 3, label: { text: 'Fib 78.6%', position: 'left', style: { color: '#fff', background: '#008ffb' } } }
            ]
        },
        xaxis: { type: 'category', labels: { show: false } },
        yaxis: { tooltip: { enabled: true }, labels: { formatter: function (val) { return val ? val.toFixed(2) : ''; } } },
        grid: { borderColor: 'rgba(255, 255, 255, 0.05)' },
        plotOptions: { candlestick: { colors: { upward: '#f23645', downward: '#2962ff' } } }
    };

    const macdHistData = data.macd_hist.map((val, i) => {
        return {
            x: data.dates[i],
            y: val,
            fillColor: val >= 0 ? '#00E396' : '#ff4560'
        };
    });

    const macdOptions = {
        series: [
            { name: 'MACD', type: 'line', data: data.dates.map((date, i) => ({ x: date, y: data.macd[i] })) },
            { name: 'Signal', type: 'line', data: data.dates.map((date, i) => ({ x: date, y: data.macd_signal[i] })) },
            { name: 'Hist', type: 'bar', data: macdHistData }
        ],
        chart: { id: 'macd-chart', group: 'stock-charts', height: 250, type: 'line', background: 'transparent', toolbar: { show: false }, foreColor: '#9ca3af' },
        theme: { mode: themeMode },
        stroke: { width: [2, 2, 0], curve: 'smooth' },
        colors: ['#00E396', '#ff4560', '#9ca3af'],
        annotations: {
            yaxis: [
                { y: 0, borderColor: 'rgba(255, 255, 255, 0.2)', strokeDashArray: 0 }
            ]
        },
        xaxis: { type: 'category', labels: { show: false } },
        yaxis: { labels: { formatter: function (val) { return val ? val.toFixed(2) : ''; } } },
        grid: { borderColor: 'rgba(255, 255, 255, 0.05)' },
        dataLabels: { enabled: false },
        plotOptions: {
            bar: {
                columnWidth: '80%',
                distributed: false,
                showColorsInLegend: false
            }
        }
    };

    const rsiOptions = {
        series: [{ name: 'RSI', type: 'line', data: data.dates.map((date, i) => ({ x: date, y: data.rsi_line[i] })) }],
        chart: { id: 'rsi-chart', group: 'stock-charts', height: 250, type: 'line', background: 'transparent', toolbar: { show: false }, foreColor: '#9ca3af' },
        theme: { mode: themeMode },
        stroke: { width: 2, curve: 'smooth' },
        colors: ['#ff9800'],
        annotations: {
            yaxis: [
                { y: 70, borderColor: 'rgba(242, 54, 69, 0.5)', strokeDashArray: 3, label: { text: '70', style: { color: '#fff', background: '#f23645' } } },
                { y: 30, borderColor: 'rgba(0, 227, 150, 0.5)', strokeDashArray: 3, label: { text: '30', style: { color: '#fff', background: '#00E396' } } }
            ]
        },
        xaxis: { type: 'category', labels: { show: false } },
        yaxis: { min: 0, max: 100, labels: { formatter: function (val) { return val ? val.toFixed(0) : ''; } } },
        grid: { borderColor: 'rgba(255, 255, 255, 0.05)' },
        dataLabels: { enabled: false }
    };

    const volumeOptions = {
        series: [
            { name: '거래량', type: 'bar', data: volumeData },
            { name: 'Vol MA20', type: 'line', data: data.dates.map((date, i) => ({ x: date, y: data.vol_ma20[i] })) }
        ],
        chart: { id: 'volume-chart', group: 'stock-charts', height: 150, type: 'line', background: 'transparent', toolbar: { show: false }, foreColor: '#9ca3af' },
        theme: { mode: themeMode },
        stroke: { width: [0, 2], curve: 'smooth' },
        colors: ['#f23645', '#ff9800'],
        plotOptions: { bar: { distributed: false, showColorsInLegend: false } },
        xaxis: { type: 'category', labels: { show: false } },
        yaxis: { labels: { formatter: function (val) { if (val >= 1000000) return (val / 1000000).toFixed(1) + 'M'; if (val >= 1000) return (val / 1000).toFixed(1) + 'K'; return val; } } },
        grid: { borderColor: 'rgba(255, 255, 255, 0.05)' },
        dataLabels: { enabled: false }
    };

    const adxOptions = {
        series: [
            { name: 'ADX', type: 'line', data: data.dates.map((date, i) => ({ x: date, y: data.adx_line[i] })) },
            { name: '+DI', type: 'line', data: data.dates.map((date, i) => ({ x: date, y: data.plus_di[i] })) },
            { name: '-DI', type: 'line', data: data.dates.map((date, i) => ({ x: date, y: data.minus_di[i] })) }
        ],
        chart: { id: 'adx-chart', group: 'stock-charts', height: 250, type: 'line', background: 'transparent', toolbar: { show: false }, foreColor: '#9ca3af' },
        theme: { mode: themeMode },
        stroke: { width: [2, 1, 1], curve: 'smooth' },
        colors: ['#ff9800', '#00E396', '#ff4560'],
        xaxis: {
            type: 'category',
            axisBorder: { show: false },
            axisTicks: { show: false },
            labels: {
                rotate: 0,
                formatter: function (val) {
                    if (!val) return '';
                    const currentMonth = val.substring(0, 7);
                    const firstDay = data.dates.find(d => d.startsWith(currentMonth));
                    if (val === firstDay) return val.substring(5);
                    return '';
                }
            }
        },
        yaxis: { min: 0, max: 100, labels: { formatter: function (val) { return val ? val.toFixed(0) : ''; } } },
        grid: { borderColor: 'rgba(255, 255, 255, 0.05)' },
        dataLabels: { enabled: false }
    };

    if (chartMain) chartMain.destroy();
    if (chartVolume) chartVolume.destroy();
    if (chartMACD) chartMACD.destroy();
    if (chartRSI) chartRSI.destroy();
    if (chartADX) chartADX.destroy();

    chartMain = new ApexCharts(document.querySelector("#main-chart"), mainOptions);
    chartMACD = new ApexCharts(document.querySelector("#macd-chart"), macdOptions);
    chartRSI = new ApexCharts(document.querySelector("#rsi-chart"), rsiOptions);
    chartVolume = new ApexCharts(document.querySelector("#volume-chart"), volumeOptions);
    chartADX = new ApexCharts(document.querySelector("#adx-chart"), adxOptions);

    chartMain.render();
    chartMACD.render();
    chartRSI.render();
    chartVolume.render();
    chartADX.render();

    // 우측에서 좌측으로 드래그 시 줌 리셋 기능 구현
    const mainChartEl = document.querySelector("#main-chart");
    let dragStartX = 0;

    mainChartEl.addEventListener('mousedown', function (e) { dragStartX = e.clientX; });
    mainChartEl.addEventListener('mouseup', function (e) {
        const dragEndX = e.clientX;
        if (dragStartX - dragEndX > 30) { chartMain.resetSeries(true, true); }
    });
}
