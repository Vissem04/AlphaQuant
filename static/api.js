window.searchTicker = async function(query) {
    const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
    if (!response.ok) throw new Error('종목 검색에 실패했습니다. (API 오류)');
    return await response.json();
}

window.analyzeTicker = async function(ticker, timeframe, limit) {
    const response = await fetch(`/api/analyze?ticker=${ticker}&timeframe=${timeframe}&limit=${limit}`);
    if (!response.ok) throw new Error('데이터를 가져오는데 실패했습니다.');
    return await response.json();
}

window.fetchNews = async function(ticker) {
    const response = await fetch(`/api/news?ticker=${ticker}`);
    if (!response.ok) throw new Error('뉴스를 가져오는데 실패했습니다.');
    return await response.json();
}
