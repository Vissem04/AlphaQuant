from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
import yfinance as yf
import pandas as pd
import numpy as np
import os
import requests
import FinanceDataReader as fdr

app = FastAPI()

# Create static directory if not exists
os.makedirs("static", exist_ok=True)

# Mount static files
app.mount("/static", StaticFiles(directory="static"), name="static")

@app.get("/")
async def read_index():
    return FileResponse("static/index.html")

def calculate_rsi(df, period=14):
    delta = df['Close'].diff()
    gain = (delta.where(delta > 0, 0)).rolling(window=period).mean()
    loss = (-delta.where(delta < 0, 0)).rolling(window=period).mean()
    rs = gain / loss
    rsi = 100 - (100 / (1 + rs))
    return rsi

def calculate_mfi(df, period=14):
    typical_price = (df['High'] + df['Low'] + df['Close']) / 3
    money_flow = typical_price * df['Volume']
    diff = typical_price.diff()
    pos_flow = money_flow.where(diff > 0, 0)
    neg_flow = money_flow.where(diff < 0, 0)
    pos_mf = pos_flow.rolling(window=period).sum()
    neg_mf = neg_flow.rolling(window=period).sum()
    mfi = 100 - (100 / (1 + (pos_mf / neg_mf)))
    return mfi

def calculate_adx(df, period=14):
    plus_dm = df['High'].diff()
    minus_dm = df['Low'].diff()
    plus_dm[plus_dm < 0] = 0
    minus_dm[minus_dm > 0] = 0
    minus_dm = -minus_dm
    
    tr1 = df['High'] - df['Low']
    tr2 = abs(df['High'] - df['Close'].shift(1))
    tr3 = abs(df['Low'] - df['Close'].shift(1))
    tr = pd.concat([tr1, tr2, tr3], axis=1).max(axis=1)
    
    atr = tr.rolling(window=period).mean()
    plus_di = 100 * (plus_dm.rolling(window=period).mean() / atr)
    minus_di = 100 * (minus_dm.rolling(window=period).mean() / atr)
    
    dx = 100 * abs(plus_di - minus_di) / (plus_di + minus_di)
    adx = dx.rolling(window=period).mean()
    return adx, plus_di, minus_di

@app.get("/api/analyze")
async def analyze(ticker: str = "AAPL", timeframe: str = "1d", limit: int = 100):
    try:
        # Map timeframe to yfinance period/interval
        interval = "1d"
        if timeframe == "1wk":
            interval = "1wk"
        elif timeframe == "1mo":
            interval = "1mo"
            
        # Fetch data
        # Fetch more data than limit to calculate indicators properly
        fetch_limit = limit + 250
        stock = yf.Ticker(ticker)
        df = stock.history(period="max", interval=interval)
        
        # Drop rows with NaN in OHLC (yfinance sometimes returns today's row with NaN if market is closed or updating)
        df = df.dropna(subset=['Open', 'High', 'Low', 'Close'])
        
        if df.empty:
            raise HTTPException(status_code=404, detail="No data found for ticker")
            
        df = df.tail(fetch_limit)
        
        # Calculate indicators
        df['RSI'] = calculate_rsi(df)
        df['MFI'] = calculate_mfi(df)
        df['ADX'], df['Plus_DI'], df['Minus_DI'] = calculate_adx(df)
        
        # MACD
        ema_fast = df['Close'].ewm(span=12, adjust=False).mean()
        ema_slow = df['Close'].ewm(span=26, adjust=False).mean()
        df['MACD'] = ema_fast - ema_slow
        df['MACD_Signal'] = df['MACD'].ewm(span=9, adjust=False).mean()
        df['MACD_Hist'] = df['MACD'] - df['MACD_Signal']
        
        # Vol MA20
        df['Vol_MA20'] = df['Volume'].rolling(window=20).mean()
        
        # Moving Averages
        df['MA20'] = df['Close'].rolling(window=20).mean()
        df['MA60'] = df['Close'].rolling(window=60).mean()
        df['MA120'] = df['Close'].rolling(window=120).mean()
        df['MA200'] = df['Close'].rolling(window=200).mean()
        
        # Bollinger Bands
        df['BB_Mid'] = df['Close'].rolling(window=20).mean()
        df['BB_Std'] = df['Close'].rolling(window=20).std()
        df['BB_Upper'] = df['BB_Mid'] + (df['BB_Std'] * 2)
        df['BB_Lower'] = df['BB_Mid'] - (df['BB_Std'] * 2)
        
        # Get only the requested limit
        df = df.tail(limit)
        
        # Pivot Points (using the last available full period, here we just use the last row for demo or calculated based on last row)
        last_row = df.iloc[-1]
        pp = (last_row['High'] + last_row['Low'] + last_row['Close']) / 3
        r1 = 2 * pp - last_row['Low']
        s1 = 2 * pp - last_row['High']
        r2 = pp + (last_row['High'] - last_row['Low'])
        s2 = pp - (last_row['High'] - last_row['Low'])
        
        # Fibonacci (based on high/low in the visible range)
        max_price = df['High'].max()
        min_price = df['Low'].min()
        diff = max_price - min_price
        fib_levels = {
            "0.0": max_price,
            "23.6": max_price - 0.236 * diff,
            "38.2": max_price - 0.382 * diff,
            "50.0": max_price - 0.5 * diff,
            "61.8": max_price - 0.618 * diff,
            "78.6": max_price - 0.786 * diff,
            "100.0": min_price
        }
        
        # Prepare data for frontend
        dates = df.index.strftime('%Y-%m-%d').tolist()
        chart_data = []
        for index, row in df.iterrows():
            chart_data.append({
                "x": index.strftime('%Y-%m-%d'),
                "y": [row['Open'], row['High'], row['Low'], row['Close']]
            })
            
        response_data = {
            "ticker": ticker,
            "dates": dates,
            "candles": chart_data,
            "volume": df['Volume'].replace({np.nan: None}).tolist(),
            "ma20": df['MA20'].replace({np.nan: None}).tolist(),
            "ma60": df['MA60'].replace({np.nan: None}).tolist(),
            "ma120": df['MA120'].replace({np.nan: None}).tolist(),
            "ma200": df['MA200'].replace({np.nan: None}).tolist(),
            "bb_upper": df['BB_Upper'].replace({np.nan: None}).tolist(),
            "bb_lower": df['BB_Lower'].replace({np.nan: None}).tolist(),
            "rsi_line": df['RSI'].replace({np.nan: None}).tolist(),
            "macd": df['MACD'].replace({np.nan: None}).tolist(),
            "macd_signal": df['MACD_Signal'].replace({np.nan: None}).tolist(),
            "macd_hist": df['MACD_Hist'].replace({np.nan: None}).tolist(),
            "vol_ma20": df['Vol_MA20'].replace({np.nan: None}).tolist(),
            "plus_di": df['Plus_DI'].replace({np.nan: None}).tolist(),
            "minus_di": df['Minus_DI'].replace({np.nan: None}).tolist(),
            "adx_line": df['ADX'].replace({np.nan: None}).tolist(),
            "metrics": {
                "current_price": float(last_row['Close']),
                "rsi": float(last_row['RSI']) if not np.isnan(last_row['RSI']) else None,
                "adx": float(last_row['ADX']) if not np.isnan(last_row['ADX']) else None,
                "mfi": float(last_row['MFI']) if not np.isnan(last_row['MFI']) else None,
            },
            "pivots": {
                "PP": float(pp),
                "R1": float(r1),
                "S1": float(s1),
                "R2": float(r2),
                "S2": float(s2)
            },
            "fibonacci": fib_levels
        }
        
        return response_data
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/news")
async def get_ticker_news(ticker: str):
    try:
        stock = yf.Ticker(ticker)
        news = stock.news[:10]
        
        # Try to analyze sentiment with GPT if API key is available
        api_key = os.environ.get("OPENAI_API_KEY")
        if not api_key and os.path.exists(".env"):
            with open(".env") as f:
                for line in f:
                    if line.startswith("OPENAI_API_KEY="):
                        api_key = line.strip().split("=", 1)[1].strip()
                        break
        
        if api_key:
            try:
                # Prepare prompt
                prompt = f"Analyze the sentiment of the following news items for stock {ticker}.\n"
                prompt += "Determine if each is 'positive', 'neutral', or 'negative' based on title and summary.\n"
                prompt += "Return ONLY a JSON object with a 'results' key containing a list of objects with 'id' and 'sentiment'.\n\n"
                
                for item in news:
                    content = item.get('content', {})
                    title = content.get('title', '')
                    summary = content.get('summary', '') or content.get('description', '')
                    prompt += f"ID: {item['id']}\nTitle: {title}\nSummary: {summary}\n\n"
                
                # Call OpenAI
                url = "https://api.openai.com/v1/chat/completions"
                headers = {
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {api_key}"
                }
                payload = {
                    "model": "gpt-4o-mini",
                    "messages": [
                        {"role": "system", "content": "You are a financial analyst expert in sentiment analysis. Return JSON only."},
                        {"role": "user", "content": prompt}
                    ],
                    "response_format": {"type": "json_object"}
                }
                
                response = requests.post(url, headers=headers, json=payload, timeout=10)
                if response.status_code == 200:
                    gpt_result = response.json()
                    import json
                    content_str = gpt_result['choices'][0]['message']['content']
                    parsed_result = json.loads(content_str)
                    
                    # Create a map of ID -> sentiment
                    sentiment_map = {item['id']: item['sentiment'] for item in parsed_result.get('results', [])}
                    
                    # Merge with news
                    for item in news:
                        if item['id'] in sentiment_map:
                            item['sentiment'] = sentiment_map[item['id']]
            except Exception as gpt_err:
                print(f"GPT Sentiment Analysis failed: {gpt_err}")
                # Fallback to returning news without sentiment (frontend will handle it)
                pass
                
        return news
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/search")
def search_ticker(q: str):
    try:
        # 한국 주식 검색 (FinanceDataReader 활용)
        df = fdr.StockListing('KRX')
        matches = df[df['Name'].str.contains(q, case=False, na=False)]
        
        if not matches.empty:
            results = []
            for _, row in matches.iterrows():
                code = row['Code']
                market = row['Market']
                
                suffix = ""
                if market == 'KOSPI':
                    suffix = ".KS"
                elif market == 'KOSDAQ':
                    suffix = ".KQ"
                
                symbol = f"{code}{suffix}"
                results.append({
                    "symbol": symbol,
                    "shortname": row['Name'],
                    "longname": row['Name'],
                    "exchange": market
                })
            return results
            
        # 한국 주식이 아니거나 검색 결과가 없으면 야후 파이낸스 검색 (미국 주식 등)
        url = "https://query2.finance.yahoo.com/v1/finance/search"
        params = {"q": q}
        headers = {"User-Agent": "Mozilla/5.0"}
        response = requests.get(url, params=params, headers=headers)
        data = response.json()
        return data.get("quotes", [])
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
