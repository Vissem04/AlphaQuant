let lastAnalysisData = null;

// Range Input Sync
const limitInput = document.getElementById('limit');
    const limitVal = document.getElementById('limit-val');
    
    if (limitInput && limitVal) {
        limitInput.addEventListener('input', function (e) {
            limitVal.innerText = e.target.value;
        });
    }

    // Analyze Button Event
    const analyzeBtn = document.getElementById('analyze-btn');
    if (analyzeBtn) {
        analyzeBtn.addEventListener('click', performAnalysis);
    }

    // Input Enter Key Event
    const tickerInput = document.getElementById('ticker');
    if (tickerInput) {
        tickerInput.addEventListener('keypress', function (e) {
            if (e.key === 'Enter') {
                performAnalysis();
            }
        });
    }

    // Tab Navigation
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
        btn.addEventListener('click', function () {
            const tabId = this.getAttribute('data-tab');
            
            // Remove active class from all buttons and panes
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(p => p.classList.remove('active'));
            
            // Add active class to clicked button and target pane
            this.classList.add('active');
            const targetPane = document.getElementById(tabId);
            if (targetPane) targetPane.classList.add('active');
        });
    });

    // Theme Toggle Event
    const themeToggle = document.querySelector('.theme-toggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            document.body.classList.toggle('light-mode');
            const icon = themeToggle.querySelector('i');
            
            if (document.body.classList.contains('light-mode')) {
                icon.classList.remove('fa-moon');
                icon.classList.add('fa-sun');
            } else {
                icon.classList.remove('fa-sun');
                icon.classList.add('fa-moon');
            }
            
            // Re-render charts with the new theme
            if (lastAnalysisData) {
                renderChart(lastAnalysisData);
                // Also update predict tab to redraw Monte Carlo chart with new theme
                updatePredictTab(lastAnalysisData);
                // Also update news tab to redraw sentiment chart with new theme
                const ticker = document.getElementById('ticker').value || 'AAPL';
                updateNewsTab(ticker);
            }
        });
    }

    // Initial Analysis
    performAnalysis();

async function performAnalysis() {
    const rawInput = document.getElementById('ticker').value.trim();
    const timeframe = document.getElementById('timeframe').value;
    const limit = document.getElementById('limit').value;

    if (!rawInput) {
        alert('종목명을 입력하세요.');
        return;
    }

    const analyzeBtn = document.getElementById('analyze-btn');
    analyzeBtn.disabled = true;
    analyzeBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> 분석 중...';

    try {
        // 1. 먼저 검색 API를 호출하여 티커를 가져옴
        const searchResult = await searchTicker(rawInput);
        let ticker = rawInput;
        
        if (searchResult && searchResult.length > 0) {
            ticker = searchResult[0].symbol;
        }

        console.log(`Input: ${rawInput} -> Resolved Ticker: ${ticker}`);

        // 2. 변환된 티커로 데이터 분석 요청
        const data = await analyzeTicker(ticker, timeframe, limit);
        
        // Save data for theme toggling
        lastAnalysisData = data;

        // UI Updates
        updateUI(data);
        renderChart(data);
        updateScoreTab(data);
        updatePredictTab(data);
        updatePivotTab(data);
        updatePatternTab(ticker, data);
        updateBacktestTab(ticker, data);
        updateEcoTab(ticker);
        updateNewsTab(ticker);

    } catch (error) {
        alert(error.message);
        console.error(error);
    } finally {
        analyzeBtn.disabled = false;
        analyzeBtn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> 분석 실행';
    }
}
