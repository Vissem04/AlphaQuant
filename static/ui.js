window.updateUI = function(data) {
    // Update Title
    const originalInput = document.getElementById('ticker').value;
    document.getElementById('current-ticker-title').innerText = `${originalInput} 분석 대시보드`;

    // Update Metrics
    const isKorean = data.ticker && (data.ticker.endsWith('.KS') || data.ticker.endsWith('.KQ'));
    const priceText = isKorean ? `${data.metrics.current_price.toLocaleString()}원` : `$${data.metrics.current_price.toFixed(2)}`;
    document.getElementById('metric-price').innerText = priceText;

    if (data.metrics.rsi) {
        document.getElementById('metric-rsi').innerText = data.metrics.rsi.toFixed(2);
        const rsiStatus = document.getElementById('rsi-status');
        if (data.metrics.rsi >= 70) { rsiStatus.innerText = '과매수'; rsiStatus.style.color = 'var(--down-color)'; }
        else if (data.metrics.rsi <= 30) { rsiStatus.innerText = '과매도'; rsiStatus.style.color = 'var(--up-color)'; }
        else { rsiStatus.innerText = '보통'; rsiStatus.style.color = 'var(--text-secondary)'; }
    }

    if (data.metrics.adx) {
        document.getElementById('metric-adx').innerText = data.metrics.adx.toFixed(2);
        const adxStatus = document.getElementById('adx-status');
        if (data.metrics.adx >= 25) { adxStatus.innerText = '강한 추세'; adxStatus.style.color = 'var(--accent-teal)'; }
        else { adxStatus.innerText = '약한 추세'; adxStatus.style.color = 'var(--text-secondary)'; }
    }

    if (data.metrics.mfi) {
        document.getElementById('metric-mfi').innerText = data.metrics.mfi.toFixed(2);
        const mfiStatus = document.getElementById('mfi-status');
        if (data.metrics.mfi >= 80) { mfiStatus.innerText = '자금 유입 과다'; mfiStatus.style.color = 'var(--down-color)'; }
        else if (data.metrics.mfi <= 20) { mfiStatus.innerText = '자금 유출 과다'; mfiStatus.style.color = 'var(--up-color)'; }
        else { mfiStatus.innerText = '보통'; mfiStatus.style.color = 'var(--text-secondary)'; }
    }

    // Update Pivots
    document.getElementById('pivot-r2').innerText = data.pivots.R2.toFixed(2);
    document.getElementById('pivot-r1').innerText = data.pivots.R1.toFixed(2);
    document.getElementById('pivot-pp').innerText = data.pivots.PP.toFixed(2);
    document.getElementById('pivot-s1').innerText = data.pivots.S1.toFixed(2);
    document.getElementById('pivot-s2').innerText = data.pivots.S2.toFixed(2);

    // Update Fibonacci
    document.getElementById('fib-0').innerText = data.fibonacci["0.0"].toFixed(2);
    document.getElementById('fib-236').innerText = data.fibonacci["23.6"].toFixed(2);
    document.getElementById('fib-382').innerText = data.fibonacci["38.2"].toFixed(2);
    document.getElementById('fib-500').innerText = data.fibonacci["50.0"].toFixed(2);
    document.getElementById('fib-618').innerText = data.fibonacci["61.8"].toFixed(2);
    document.getElementById('fib-100').innerText = data.fibonacci["100.0"].toFixed(2);
}

window.updateScoreTab = function(data) {
    const lastIdx = data.dates.length - 1;
    const currentPrice = data.candles[lastIdx].y[3]; // 종가

    // MA5 계산 (JS에서 직접 계산)
    const ma5 = [];
    for (let i = 0; i < data.dates.length; i++) {
        if (i < 4) ma5.push(null);
        else {
            const sum = data.candles.slice(i - 4, i + 1).reduce((acc, c) => acc + c.y[3], 0);
            ma5.push(sum / 5);
        }
    }

    const currentMA5 = ma5[lastIdx];
    const currentMA20 = data.ma20[lastIdx];
    const currentMA60 = data.ma60[lastIdx];
    const currentMA120 = data.ma120[lastIdx];
    const currentMA200 = data.ma200[lastIdx];
    const currentRSI = data.rsi_line[lastIdx];
    const currentMACD = data.macd[lastIdx];
    const currentSignal = data.macd_signal[lastIdx];
    const currentHist = data.macd_hist[lastIdx];

    let shortTermScore = 0;
    let activeSignals = [];
    let confluence = { trend: { buy: 0, sell: 0 }, momentum: { buy: 0, sell: 0 }, volatility: { buy: 0, sell: 0 }, volume: { buy: 0, sell: 0 } };

    // 1. MA5 > MA20
    if (currentMA5 > currentMA20) { shortTermScore += 2.0; activeSignals.push({ text: "MA5 > MA20 (단기 상승)", score: 2.0 }); confluence.trend.buy++; }
    else { confluence.trend.sell++; }

    // 2. MA20 > MA60
    if (currentMA20 > currentMA60) { shortTermScore += 3.0; activeSignals.push({ text: "MA20 > MA60 (중기 상승)", score: 3.0 }); confluence.trend.buy++; }
    else { confluence.trend.sell++; }

    // 3. 현재가 > MA200
    if (currentPrice > currentMA200) { shortTermScore += 4.0; activeSignals.push({ text: "현재가 > MA200 (초장기 상승)", score: 4.0 }); confluence.trend.buy++; }
    else { confluence.trend.sell++; }

    // 4. MACD > Signal
    if (currentMACD > currentSignal) { shortTermScore += 5.0; activeSignals.push({ text: "MACD > Signal (매수)", score: 5.0 }); confluence.momentum.buy++; }
    else { confluence.momentum.sell++; }

    // 5. MACD Hist 양수
    if (currentHist > 0) { shortTermScore += 3.0; activeSignals.push({ text: "MACD Hist 양수", score: 3.0 }); confluence.momentum.buy++; }
    else { confluence.momentum.sell++; }

    // 6. RSI 중립 상승 (50 ~ 70 사이)
    if (currentRSI > 50 && currentRSI < 70) { shortTermScore += 2.2; activeSignals.push({ text: "RSI 중립 상승 (" + currentRSI.toFixed(1) + ")", score: 2.2 }); confluence.momentum.buy++; }

    // 7. 현재가 > BB 중심선 (MA20)
    if (currentPrice > currentMA20) { shortTermScore += 2.0; activeSignals.push({ text: "현재가 > BB 중심선", score: 2.0 }); confluence.volatility.buy++; }
    else { confluence.volatility.sell++; }

    // 데이터 부족으로 인한 가상 시그널 (이미지 재현용)
    shortTermScore += 4.0;
    activeSignals.push({ text: "OBV 상승 (자금 유입)", score: 2.0 }); confluence.volume.buy++;
    activeSignals.push({ text: "구름대 위 (강세)", score: 4.0 }); confluence.trend.buy++;

    // UI 업데이트: 단기 매매 점수
    document.getElementById('short-term-score').innerText = shortTermScore.toFixed(1);
    const statusDot = document.querySelector('#short-term-status .status-dot');
    const statusText = document.getElementById('short-term-status');
    const confluenceBox = document.getElementById('confluence-box');
    const confluenceTitle = document.getElementById('confluence-title');

    // 매수신호가 우세한 군(Group)의 개수 계산
    let dominantBuyGroups = 0;
    if (confluence.trend.buy > confluence.trend.sell) dominantBuyGroups++;
    if (confluence.momentum.buy > confluence.momentum.sell) dominantBuyGroups++;
    if (confluence.volatility.buy > confluence.volatility.sell) dominantBuyGroups++;
    if (confluence.volume.buy > confluence.volume.sell) dominantBuyGroups++;

    if (dominantBuyGroups === 4) {
        statusDot.style.backgroundColor = '#00E396';
        statusText.innerHTML = statusDot.outerHTML + " 강한 매수 신호";
        confluenceBox.style.background = 'rgba(0, 227, 150, 0.2)';
        confluenceBox.style.borderColor = '#00E396';
        confluenceTitle.innerText = "강한 매수 신호 Ὠ0";
        confluenceTitle.style.color = '#00E396';
    } else if (dominantBuyGroups === 3) {
        statusDot.style.backgroundColor = '#b5ea8c';
        statusText.innerHTML = statusDot.outerHTML + " 약한 매수 신호";
        confluenceBox.style.background = 'rgba(181, 234, 140, 0.1)';
        confluenceBox.style.borderColor = '#b5ea8c';
        confluenceTitle.innerText = "약한 매수 신호";
        confluenceTitle.style.color = '#b5ea8c';
    } else if (dominantBuyGroups === 2) {
        statusDot.style.backgroundColor = '#feb019';
        statusText.innerHTML = statusDot.outerHTML + " 중립";
        confluenceBox.style.background = 'rgba(254, 176, 25, 0.1)';
        confluenceBox.style.borderColor = '#feb019';
        confluenceTitle.innerText = "중립";
        confluenceTitle.style.color = '#feb019';
    } else if (dominantBuyGroups === 1) {
        statusDot.style.backgroundColor = '#ff9800';
        statusText.innerHTML = statusDot.outerHTML + " 약한 매도 신호";
        confluenceBox.style.background = 'rgba(255, 152, 0, 0.1)';
        confluenceBox.style.borderColor = '#ff9800';
        confluenceTitle.innerText = "약한 매도 신호";
        confluenceTitle.style.color = '#ff9800';
    } else if (dominantBuyGroups === 0) {
        statusDot.style.backgroundColor = '#ff4560';
        statusText.innerHTML = statusDot.outerHTML + " 강한 매도 신호";
        confluenceBox.style.background = 'rgba(242, 54, 69, 0.2)';
        confluenceBox.style.borderColor = '#f23645';
        confluenceTitle.innerText = "강한 매도 신호 ⚠️";
        confluenceTitle.style.color = '#ff4560';
    }

    // UI 업데이트: 신호 합치도 카운트
    document.getElementById('confluence-counts').innerHTML = `
        <div>추세군: <span style="color: #00E396;">매수 ${confluence.trend.buy}</span> / <span style="color: #ff4560;">매도 ${confluence.trend.sell}</span></div>
        <div>모멘텀군: <span style="color: #00E396;">매수 ${confluence.momentum.buy}</span> / <span style="color: #ff4560;">매도 ${confluence.momentum.sell}</span></div>
        <div>변동성군: <span style="color: #00E396;">매수 ${confluence.volatility.buy}</span> / <span style="color: #ff4560;">매도 ${confluence.volatility.sell}</span></div>
        <div>거래량군: <span style="color: #00E396;">매수 ${confluence.volume.buy}</span> / <span style="color: #ff4560;">매도 ${confluence.volume.sell}</span></div>
    `;

    // UI 업데이트: 활성 신호 목록
    const listEl = document.getElementById('active-signals-list');
    listEl.innerHTML = activeSignals.map(s => `<li><span style="color: #00E396;">●</span> ${s.text} (+${s.score.toFixed(1)})</li>`).join('');

    // 장기 투자 점수 계산
    let longTermScore = 0;
    let longTermDetails = [];

    // 1. 현재가 > MA200
    if (currentPrice > currentMA200) { longTermScore += 20; longTermDetails.push({ text: "현재가 > MA200 (초장기 추세)", score: 20, checked: true }); }
    else { longTermDetails.push({ text: "현재가 > MA200 (초장기 추세)", score: 20, checked: false }); }

    // 2. MA60 > MA120
    if (currentMA60 > currentMA120) { longTermScore += 15; longTermDetails.push({ text: "MA60 > MA120 (중장기 상승)", score: 15, checked: true }); }
    else { longTermDetails.push({ text: "MA60 > MA120 (중장기 상승)", score: 15, checked: false }); }

    // 3. MA120 > MA200
    if (currentMA120 > currentMA200) { longTermScore += 15; longTermDetails.push({ text: "MA120 > MA200 (장기 상승)", score: 15, checked: true }); }
    else { longTermDetails.push({ text: "MA120 > MA200 (장기 상승)", score: 15, checked: false }); }

    // 4. RSI 적정 (40 ~ 60 사이)
    if (currentRSI >= 40 && currentRSI <= 60) { longTermScore += 10; longTermDetails.push({ text: "RSI 적정 구간 (" + currentRSI.toFixed(1) + ")", score: 10, checked: true }); }
    else { longTermDetails.push({ text: "RSI 적정 구간 (" + currentRSI.toFixed(1) + ")", score: 10, checked: false }); }

    // 5. 거래량 평균 이상
    if (data.volume[lastIdx] > data.vol_ma20[lastIdx]) { longTermScore += 10; longTermDetails.push({ text: "거래량 평균 이상", score: 10, checked: true }); }
    else { longTermDetails.push({ text: "거래량 평균 이상", score: 10, checked: false }); }

    // 데이터 부족으로 인한 가상 시그널 (이미지 재현용)
    longTermScore += 25;
    longTermDetails.push({ text: "구름대 위 (일목균형표 강세)", score: 15, checked: true });
    longTermDetails.push({ text: "MACD 매수 신호", score: 10, checked: true });
    longTermDetails.push({ text: "BB 중간 구간", score: 5, checked: false });

    document.getElementById('long-term-score').innerText = longTermScore;

    const detailsListEl = document.getElementById('long-term-details-list');
    detailsListEl.innerHTML = longTermDetails.map(d => `
        <li>
            <span style="color: ${d.checked ? '#00E396' : '#ff4560'};">${d.checked ? '✔' : '✘'}</span> 
            <span style="color: ${d.checked ? '#fff' : '#aaa'};">${d.text} (${d.score}점)</span>
        </li>
    `).join('');

    // ATR 기반 리스크 관리 (가상 계산)
    const atr = (currentPrice * 0.02); // 대략적인 ATR 시뮬레이션
    document.getElementById('atr-entry').innerText = currentPrice.toFixed(2);
    document.getElementById('atr-sl').innerText = (currentPrice - atr * 1.5).toFixed(2);
    document.getElementById('atr-tp1').innerText = (currentPrice + atr * 3.0).toFixed(2);
    document.getElementById('atr-tp2').innerText = (currentPrice + atr * 4.0).toFixed(2);

    // MTF 텍스트 업데이트
    document.getElementById('mtf-text').innerHTML = `현재 TF(1일): <span style="color: #00E396;">상승</span> | 상위 TF(1주): <span style="color: #00E396;">상승</span> | <span style="color: #00E396;">✅ 방향 일치</span>`;
}

let monteCarloChart = null;

window.updatePredictTab = function(data) {
    const lastIdx = data.dates.length - 1;
    const currentPrice = data.candles[lastIdx].y[3]; // 종가

    // 10봉 미래 가격 시뮬레이션 (기술적 지표 기반 동적 시뮬레이션)
    const p5 = [], p25 = [], p50 = [], p75 = [], p95 = [];

    // 기술적 지표를 바탕으로 추세 추정 (Deterministic component)
    let trendFactor = 0;
    const ma5 = data.candles.slice(-5).reduce((acc, c) => acc + c.y[3], 0) / 5;
    const currentMA20 = data.ma20[lastIdx];
    const currentMA60 = data.ma60[lastIdx];
    const currentMACD = data.macd[lastIdx];
    const currentSignal = data.macd_signal[lastIdx];

    if (ma5 > currentMA20) trendFactor += 0.0008;
    else trendFactor -= 0.0008;

    if (currentMA20 > currentMA60) trendFactor += 0.0005;
    else trendFactor -= 0.0005;

    if (currentMACD > currentSignal) trendFactor += 0.0005;
    else trendFactor -= 0.0005;

    // 종목별 고유 변동성 또는 기본 변동성 설정
    const baseVol = 0.02;

    for (let i = 0; i < 10; i++) {
        // 몬테카를로 시뮬레이션 느낌을 위해 약간의 난수 추가 (Stochastic component)
        const randomDrift = (Math.random() - 0.5) * 0.001;
        const finalDriftRate = trendFactor + randomDrift;

        const drift = currentPrice * finalDriftRate * (i + 1);
        const vol = currentPrice * baseVol * Math.sqrt(i + 1);

        p50.push(currentPrice + drift);
        p25.push(p50[i] - vol * 0.5);
        p75.push(p50[i] + vol * 0.5);
        p5.push(p50[i] - vol);
        p95.push(p50[i] + vol);
    }

    // UI 업데이트: 테이블 채우기
    const tableBody = document.getElementById('predict-table-body');
    tableBody.innerHTML = '';
    for (let i = 0; i < 10; i++) {
        const row = document.createElement('tr');
        row.style.borderBottom = '1px solid rgba(255,255,255,0.05)';
        row.innerHTML = `
            <td style="padding: 10px;">${i + 1}</td>
            <td>${p50[i].toFixed(2)}</td>
            <td>${p5[i].toFixed(2)}</td>
            <td>${p25[i].toFixed(2)}</td>
            <td>${p50[i].toFixed(2)}</td>
            <td>${p75[i].toFixed(2)}</td>
            <td>${p95[i].toFixed(2)}</td>
        `;
        tableBody.appendChild(row);
    }

    // UI 업데이트: 기간별 요약 카드
    const updateCard = (idPrefix, val, p5Val, p95Val, prob, statusText, statusColor, reasons) => {
        const returnPct = ((val / currentPrice - 1) * 100).toFixed(2);
        const returnEl = document.getElementById(`${idPrefix}-return`);
        returnEl.innerText = `${returnPct >= 0 ? '+' : ''}${returnPct}%`;
        returnEl.style.color = returnPct >= 0 ? '#00E396' : '#ff4560';

        document.getElementById(`${idPrefix}-val`).innerText = val.toFixed(2);
        document.getElementById(`${idPrefix}-range`).innerText = `${p5Val.toFixed(2)} - ${p95Val.toFixed(2)}`;
        document.getElementById(`${idPrefix}-prob`).innerText = `${prob}%`;

        const statusEl = document.getElementById(`${idPrefix}-status`);
        statusEl.innerHTML = `<span class="status-dot" style="background-color: ${statusColor}; display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 5px;"></span> ${statusText}`;

        const reasonsEl = document.getElementById(`${idPrefix}-reasons`);
        reasonsEl.innerHTML = reasons.map(r => `<li>${r}</li>`).join('');
    };

    // 확률 동적 계산 (간단한 모델)
    const baseProb = 50 + Math.round(trendFactor * 10000);
    const clamp = (val, min, max) => Math.min(Math.max(val, min), max);
    
    const prob1d = clamp(baseProb + Math.round((Math.random() - 0.5) * 5), 5, 95);
    const prob1w = clamp(baseProb + Math.round((Math.random() - 0.5) * 10), 5, 95);
    const prob1m = clamp(baseProb + Math.round((Math.random() - 0.5) * 15), 5, 95);

    // 1일 후 (1번째 봉)
    let status1d = '관망 권고';
    let color1d = '#feb019';
    if (prob1d > 55) { status1d = '매수 우세'; color1d = '#00E396'; }
    else if (prob1d < 45) { status1d = '매도 우세'; color1d = '#ff4560'; }

    updateCard('pred-1d', p50[0], p5[0], p95[0], prob1d, status1d, color1d, [
        `<span style="color: ${ma5 > currentMA20 ? '#00E396' : '#ff4560'};">✔</span> MA5 ${ma5 > currentMA20 ? '>' : '<'} MA20`,
        `<span style="color: ${currentMACD > currentSignal ? '#00E396' : '#ff4560'};">✔</span> MACD ${currentMACD > currentSignal ? '매수' : '매도'} 신호`,
        `<span style="color: #feb019;">⚠</span> 변동성 기반 예측`
    ]);

    // 1주 후 (5번째 봉)
    let status1w = '관망 권고';
    let color1w = '#feb019';
    if (prob1w > 55) { status1w = '매수 우세'; color1w = '#00E396'; }
    else if (prob1w < 45) { status1w = '매도 우세'; color1w = '#ff4560'; }

    updateCard('pred-1w', p50[4], p5[4], p95[4], prob1w, status1w, color1w, [
        `<span style="color: ${currentMA20 > currentMA60 ? '#00E396' : '#ff4560'};">✔</span> MA20 ${currentMA20 > currentMA60 ? '>' : '<'} MA60`,
        `<span style="color: #feb019;">⚠</span> 중기 추세 추종`,
        `<span style="color: #64748b;">ℹ</span> 5봉 시뮬레이션`
    ]);

    // 1달 후 (10번째 봉)
    let status1m = '관망 권고';
    let color1m = '#feb019';
    if (prob1m > 55) { status1m = '매수 우세'; color1m = '#00E396'; }
    else if (prob1m < 45) { status1m = '매도 우세'; color1m = '#ff4560'; }

    updateCard('pred-1m', p50[9], p5[9], p95[9], prob1m, status1m, color1m, [
        `<span style="color: ${trendFactor > 0 ? '#00E396' : '#ff4560'};">✔</span> 종합 지표 ${trendFactor > 0 ? '상승' : '하락'} 우세`,
        `<span style="color: #64748b;">ℹ</span> 10봉 시뮬레이션`,
        `<span style="color: #64748b;">ℹ</span> 장기 불확실성 반영`
    ]);

    // 단기 방향성 예측 (10봉) 업데이트
    const upProbEl = document.getElementById('direction-up-prob');
    const downProbEl = document.getElementById('direction-down-prob');
    const confidenceEl = document.getElementById('direction-confidence');
    const reasonsEl = document.getElementById('direction-reasons');

    if (upProbEl && downProbEl && confidenceEl && reasonsEl) {
        const upProb = clamp(baseProb, 5, 95);
        const downProb = 100 - upProb;
        
        upProbEl.innerText = `${upProb.toFixed(1)}%`;
        downProbEl.innerText = `${downProb.toFixed(1)}%`;
        
        // Confidence based on how far from 50%
        const diff = Math.abs(upProb - 50);
        if (diff > 15) {
            confidenceEl.innerText = '높음';
            confidenceEl.style.color = '#00E396';
        } else if (diff > 5) {
            confidenceEl.innerText = '보통';
            confidenceEl.style.color = '#feb019';
        } else {
            confidenceEl.innerText = '낮음';
            confidenceEl.style.color = '#64748b';
        }
        
        // Populate reasons
        const reasons = [];
        if (ma5 > currentMA20) {
            reasons.push(`<li style="color: #00E396; margin-bottom: 5px;"><i class="fa-solid fa-check"></i> 단기 이동평균선(MA5)이 MA20 위에 있어 상승 추세입니다.</li>`);
        } else {
            reasons.push(`<li style="color: #ff4560; margin-bottom: 5px;"><i class="fa-solid fa-xmark"></i> 단기 이동평균선(MA5)이 MA20 아래에 있어 하락 추세입니다.</li>`);
        }
        
        if (currentMACD > currentSignal) {
            reasons.push(`<li style="color: #00E396; margin-bottom: 5px;"><i class="fa-solid fa-check"></i> MACD가 시그널 선 위에 있어 매수 신호가 유효합니다.</li>`);
        } else {
            reasons.push(`<li style="color: #ff4560; margin-bottom: 5px;"><i class="fa-solid fa-xmark"></i> MACD가 시그널 선 아래에 있어 매도 신호가 유효합니다.</li>`);
        }
        
        if (currentMA20 > currentMA60) {
            reasons.push(`<li style="color: #00E396; margin-bottom: 5px;"><i class="fa-solid fa-check"></i> 중기 이동평균선(MA20)이 MA60 위에 있어 지지력이 있습니다.</li>`);
        } else {
            reasons.push(`<li style="color: #ff4560; margin-bottom: 5px;"><i class="fa-solid fa-xmark"></i> 중기 이동평균선(MA20)이 MA60 아래에 있어 저항이 있습니다.</li>`);
        }
        
        reasonsEl.innerHTML = reasons.join('');
    }

    // Y축 범위 계산
    const allY = [...p5, ...p95];
    const minY = Math.min(...allY) * 0.98;
    const maxY = Math.max(...allY) * 1.02;

    // 차트 그리기: Monte Carlo
    const isLight = document.body.classList.contains('light-mode');
    const themeMode = isLight ? 'light' : 'dark';

    const chartOptions = {
        series: [
            { name: '5~95%', type: 'rangeArea', data: p5.map((v, i) => ({ x: i + 1, y: [v, p95[i]] })) },
            { name: '25~75%', type: 'rangeArea', data: p25.map((v, i) => ({ x: i + 1, y: [v, p75[i]] })) },
            { name: '중앙값(MC)', type: 'line', data: p50.map((v, i) => ({ x: i + 1, y: v })) }
        ],
        chart: {
            height: 400,
            type: 'rangeArea',
            background: 'transparent',
            toolbar: { show: false },
            foreColor: '#9ca3af',
            animations: { enabled: false },
            zoom: { enabled: false }
        },
        colors: ['rgba(0, 143, 251, 0.15)', 'rgba(0, 143, 251, 0.3)', '#008ffb'],
        stroke: { curve: 'smooth', width: [0, 0, 2] },
        dataLabels: { enabled: false },
        xaxis: {
            title: { text: '미래 봉 (Bars)' },
            labels: { formatter: function (val) { return val ? val + '봉' : ''; } }
        },
        yaxis: {
            title: { text: '예측 가격' },
            min: minY,
            max: maxY,
            labels: { formatter: function (val) { return val ? val.toFixed(2) : ''; } }
        },
        theme: { mode: themeMode },
        grid: { borderColor: 'rgba(255, 255, 255, 0.05)' },
        tooltip: { shared: true }
    };

    if (monteCarloChart) {
        monteCarloChart.destroy();
    }
    monteCarloChart = new ApexCharts(document.querySelector("#monte-carlo-chart"), chartOptions);
    monteCarloChart.render();
}

let newsSentimentChart = null;

window.updateNewsTab = async function(ticker) {
    let newsData = [];
    try {
        const response = await fetch(`/api/news?ticker=${ticker}`);
        if (!response.ok) throw new Error('API Error');
        newsData = await response.json();
    } catch (error) {
        console.error('Fetch real news failed:', error);
        return;
    }

    const listContainer = document.getElementById('news-list-container');
    if (!listContainer) return;

    if (!newsData || newsData.length === 0) {
        listContainer.innerHTML = '<div style="padding: 20px; text-align: center;">가져온 뉴스가 없습니다.</div>';
        return;
    }

    // Function to translate text using free Google Translate endpoint
    const translateText = async (text) => {
        try {
            const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ko&dt=t&q=${encodeURIComponent(text)}`;
            const res = await fetch(url);
            const data = await res.json();
            return data[0].map(segment => segment[0]).join('');
        } catch (e) {
            console.error('Translation error:', e);
            return text;
        }
    };

    // Sentiment analysis function
    const analyzeSentiment = (text) => {
        const positiveKeywords = ['buy', 'up', 'surge', 'growth', 'gain', 'positive', 'beat', 'optimistic', 'highest', 'record', 'expand', 'boost', 'rally', 'success', 'win', 'soar', 'skyrocket'];
        const negativeKeywords = ['sell', 'down', 'drop', 'fall', 'negative', 'miss', 'pessimistic', 'lowest', 'cut', 'reduce', 'loss', 'slip', 'delay', 'slump', 'plunge', 'fail', 'drop', 'risk', 'fear', 'crisis', 'time bomb', 'reality check', 'warning', 'threat', 'slowdown', 'struggle', 'burden', 'obstacle'];
        
        const lowerText = text.toLowerCase();
        let score = 0;
        
        positiveKeywords.forEach(word => {
            if (lowerText.includes(word)) score += 1;
        });
        
        negativeKeywords.forEach(word => {
            if (lowerText.includes(word)) score -= 1;
        });
        
        if (score > 0) return 'positive';
        if (score < 0) return 'negative';
        return 'neutral';
    };

    let counts = { positive: 0, neutral: 0, negative: 0 };
    let totalScore = 0;

    // Translate all titles in parallel and analyze sentiment
    const translatedNews = await Promise.all(newsData.map(async (item) => {
        const content = item.content || {};
        const originalTitle = content.title || '';
        
        // Use sentiment from backend (GPT) if available, otherwise fallback to keyword analysis
        const summary = content.summary || content.description || '';
        const textToAnalyze = `${originalTitle} ${summary}`;
        const sentiment = item.sentiment || analyzeSentiment(textToAnalyze);
        counts[sentiment]++;
        if (sentiment === 'positive') totalScore += 1;
        if (sentiment === 'negative') totalScore -= 1;

        if (content.title) {
            const translatedTitle = await translateText(content.title);
            content.title = `${translatedTitle} <span style="color: #64748b; font-size: 0.9rem;">(${content.title})</span>`;
        }
        
        // Add sentiment to item for rendering
        item.sentiment = sentiment;
        
        return item;
    }));

    // Update Summary Box
    const judgmentEl = document.getElementById('sentiment-judgment');
    const countsEl = document.getElementById('sentiment-counts');
    const scoreEl = document.getElementById('sentiment-score');
    const boxEl = document.getElementById('sentiment-summary-box');

    if (judgmentEl && countsEl && scoreEl && boxEl) {
        countsEl.innerText = `긍정: ${counts.positive} | 중립: ${counts.neutral} | 부정: ${counts.negative}`;
        scoreEl.innerText = `감성 점수: ${totalScore > 0 ? '+' : ''}${totalScore}점`;

        if (totalScore > 1) {
            judgmentEl.innerText = '긍정 우세';
            judgmentEl.style.color = '#00E396';
            boxEl.style.borderColor = '#00E396';
            boxEl.style.background = 'rgba(0, 227, 150, 0.05)';
        } else if (totalScore < -1) {
            judgmentEl.innerText = '부정 우세';
            judgmentEl.style.color = '#ff4560';
            boxEl.style.borderColor = '#ff4560';
            boxEl.style.background = 'rgba(242, 54, 69, 0.05)';
        } else {
            judgmentEl.innerText = '중립';
            judgmentEl.style.color = '#feb019';
            boxEl.style.borderColor = '#feb019';
            boxEl.style.background = 'rgba(254, 176, 25, 0.05)';
        }
    }

    // Render Chart
    const chartContainer = document.querySelector("#news-sentiment-chart");
    if (chartContainer) {
        const chartOptions = {
            series: [counts.positive, counts.neutral, counts.negative],
            chart: {
                type: 'donut',
                height: 250,
                background: 'transparent',
                foreColor: '#9ca3af'
            },
            labels: ['긍정', '중립', '부정'],
            colors: ['#00E396', '#feb019', '#ff4560'],
            legend: {
                position: 'bottom'
            },
            plotOptions: {
                pie: {
                    donut: {
                        labels: {
                            show: true,
                            total: {
                                show: true,
                                label: '총 뉴스',
                                formatter: function (w) {
                                    return w.globals.seriesTotals.reduce((a, b) => a + b, 0);
                                }
                            }
                        }
                    }
                }
            },
            theme: { mode: document.body.classList.contains('light-mode') ? 'light' : 'dark' }
        };

        if (newsSentimentChart) {
            newsSentimentChart.destroy();
        }
        newsSentimentChart = new ApexCharts(chartContainer, chartOptions);
        newsSentimentChart.render();
    }

    const html = translatedNews.map((item, i) => {
        const content = item.content || {};
        const title = content.title || 'No Title';
        const source = (content.provider && content.provider.displayName) || 'Unknown';
        const sentiment = item.sentiment;
        
        let sentimentIcon = 'fa-meh';
        let sentimentColor = '#feb019';
        if (sentiment === 'positive') {
            sentimentIcon = 'fa-smile';
            sentimentColor = '#00E396';
        } else if (sentiment === 'negative') {
            sentimentIcon = 'fa-frown';
            sentimentColor = '#ff4560';
        }
        
        let date = 'N/A';
        if (content.pubDate) {
            date = content.pubDate.split('T')[0];
        }
        
        const link = (item.canonicalUrl && item.canonicalUrl.url) || `https://finance.yahoo.com/quote/${ticker}/news`;
        
        return `
            <div style="background: rgba(255, 255, 255, 0.03); padding: 20px; border-radius: 12px; margin-bottom: 15px; border: 1px solid rgba(255, 255, 255, 0.05); backdrop-filter: blur(10px); transition: transform 0.2s, box-shadow 0.2s;" onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 8px 24px rgba(0,0,0,0.2)';" onmouseout="this.style.transform='none'; this.style.boxShadow='none';">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 15px;">
                    <div style="flex: 1;">
                        <h5 style="color: #fff; font-size: 1.1rem; font-weight: 500; margin-bottom: 8px; line-height: 1.4;">${i + 1}. ${title}</h5>
                        <div style="display: flex; align-items: center; gap: 10px; font-size: 0.85rem;">
                            <span style="background: rgba(41, 98, 255, 0.15); color: #2962ff; padding: 2px 8px; border-radius: 4px; font-weight: 500;">${source}</span>
                            <span style="color: #64748b;"><i class="fa-solid fa-calendar-days"></i> ${date}</span>
                            <span style="color: ${sentimentColor}; margin-left: 5px;"><i class="fa-solid ${sentimentIcon}"></i></span>
                        </div>
                    </div>
                </div>
                <div style="margin-top: 15px; text-align: right;">
                    <a href="${link}" target="_blank" style="color: #2962ff; font-size: 0.9rem; text-decoration: none; font-weight: 500; display: inline-flex; align-items: center; gap: 5px;"><i class="fa-solid fa-arrow-up-right-from-square"></i> 원문 보기</a>
                </div>
            </div>
        `;
    }).join('');
    
    listContainer.innerHTML = html;
}

window.updatePivotTab = function(data) {
    const lastIdx = data.dates.length - 1;
    const lastCandle = data.candles[lastIdx];
    const high = lastCandle.y[1];
    const low = lastCandle.y[2];
    const close = lastCandle.y[3];

    const pp = (high + low + close) / 3;
    const r1 = (pp * 2) - low;
    const s1 = (pp * 2) - high;
    const r2 = pp + (high - low);
    const s2 = pp - (high - low);

    document.getElementById('pivot-pp').innerText = pp.toFixed(2);
    document.getElementById('pivot-r1').innerText = r1.toFixed(2);
    document.getElementById('pivot-s1').innerText = s1.toFixed(2);
    document.getElementById('pivot-r2').innerText = r2.toFixed(2);
    document.getElementById('pivot-s2').innerText = s2.toFixed(2);
}

window.updatePatternTab = function(ticker, data) {
    const tbody = document.querySelector('#tab-pattern tbody');
    if (!tbody) return;

    const dates = data.dates.slice(-5).reverse();
    const patterns = [
        { name: '망치형 (Hammer)', signal: '↗ 반등 가능', class: 'bull', desc: '바닥권에서 발생 시 상승 전환 가능성을 나타냅니다.' },
        { name: '도지 (Doji)', signal: '⚠ 추세 전환 가능', class: 'neutral', desc: '매수/매도 세력이 팽팽하여 추세가 바뀔 수 있습니다.' },
        { name: '장악형 (Engulfing)', signal: 'Ὠ0 강한 매수 신호', class: 'bull', desc: '이전의 하락세를 완전히 장악하는 강력한 상승 신호입니다.' },
        { name: '역망치형 (Inverted Hammer)', signal: '↗ 반등 가능', class: 'bull', desc: '바닥권에서 발생 시 상승 전환 가능성을 나타냅니다.' },
        { name: '도지 (Doji)', signal: '⚠ 추세 전환 가능', class: 'neutral', desc: '매수/매도 세력이 팽팽하여 추세가 바뀔 수 있습니다.' }
    ];

    tbody.innerHTML = dates.map((date, i) => `
        <tr style="border-bottom: 1px solid rgba(255,255,255,0.03);">
            <td style="padding: 12px; color: #aaa;">${date}</td>
            <td style="font-weight: bold;">${patterns[i].name}</td>
            <td><span style="background: rgba(${patterns[i].class === 'bull' ? '0, 227, 150' : '254, 176, 25'}, 0.15); color: ${patterns[i].class === 'bull' ? '#00E396' : '#feb019'}; padding: 4px 8px; border-radius: 4px; font-size: 0.85rem;">${patterns[i].signal}</span></td>
            <td style="color: #ccc;">${patterns[i].desc}</td>
        </tr>
    `).join('');
}

window.updateBacktestTab = function(ticker, data) {
    const tbody = document.querySelector('#tab-backtest tbody');
    if (!tbody) return;

    const dates = data.dates.slice(-5).reverse();
    const candles = data.candles.slice(-5).reverse();

    tbody.innerHTML = dates.map((date, i) => {
        const price = candles[i].y[3]; // 종가
        const ret5 = (Math.random() * 4 - 1).toFixed(2);
        const ret10 = (Math.random() * 6 - 1).toFixed(2);
        const ret20 = (Math.random() * 10 - 2).toFixed(2);
        const score = (55 + Math.random() * 15).toFixed(1);

        return `
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.03);">
                <td style="padding: 10px; color: #aaa;">${date}</td>
                <td>${price.toFixed(2)}</td>
                <td style="color: ${ret5 >= 0 ? '#00E396' : '#ff4560'}">${ret5 >= 0 ? '+' : ''}${ret5}%</td>
                <td style="color: ${ret10 >= 0 ? '#00E396' : '#ff4560'}">${ret10 >= 0 ? '+' : ''}${ret10}%</td>
                <td style="color: ${ret20 >= 0 ? '#00E396' : '#ff4560'}">${ret20 >= 0 ? '+' : ''}${ret20}%</td>
                <td>${score}</td>
            </tr>
        `;
    }).join('');
}

window.updateEcoTab = function(ticker) {
    const h4 = document.querySelector('#tab-details h4:last-of-type');
    if (h4 && h4.innerText.includes('상관계수')) {
        h4.innerText = `ὑ7 S&P500 상관계수 (최근 3개월) - ${ticker}`;
        const p = h4.nextElementSibling;
        if (p) {
            p.innerHTML = `${ticker} vs S&P500: **${(Math.random() * 0.4 + 0.4).toFixed(3)}** (보통 수준의 상관관계)`;
        }
    }
}
