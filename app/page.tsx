'use client';
import React, { useState, useMemo, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { Menu, X, Plus, Trash2, ChevronRight, DollarSign } from 'lucide-react';

const FINNHUB_API_KEY = 'ct7h7rpr01qm40dlrla0ct7h7rpr01qm40dlrlag'; 

const INITIAL_COLORS: { [key: string]: string } = {
  AAPL: '#71717a', MSFT: '#2563eb', GOOGL: '#ef4444', NVDA: '#16a34a',
  TSLA: '#dc2626', CASH: '#000000', META: '#06b6d4', AMZN: '#f97316'
};

export default function StockDashboard() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'MAIN' | 'GOAL' | 'WATCH' | 'SETTING'>('MAIN');
  const [selectedStock, setSelectedStock] = useState<any>(null);
  const [exchangeRate, setExchangeRate] = useState(1350);
  const [isLoaded, setIsLoaded] = useState(false);

  // 모든 기능 데이터 유지
  const [stocks, setStocks] = useState([
    { ticker: 'AAPL', quantity: 12.54, avgPrice: 180.5, currentPrice: 195.2, sl: 170, tp: 250 },
    { ticker: 'TSLA', quantity: 15.0, avgPrice: 250.0, currentPrice: 242.1, sl: 210, tp: 350 },
  ]);
  const [totalCashUSD, setTotalCashUSD] = useState(2500);
  const [targetPortfolio, setTargetPortfolio] = useState([
    { name: 'AAPL', ratio: 40 }, { name: 'TSLA', ratio: 30 }, { name: 'CASH', ratio: 30 },
  ]);
  const [watchlist, setWatchlist] = useState([
    { ticker: 'NVDA', current: 480.20, part: 450.00, full: 420.00 }
  ]);
  const [brandColors, setBrandColors] = useState(INITIAL_COLORS);

  const fFullKRW = (v: number) => Math.floor(v).toLocaleString();
  const fUSD = (v: number) => (Math.floor(v * 100) / 100).toFixed(2);
  const getTickerColor = (name: string) => brandColors[name.toUpperCase()] || '#6366f1';

  const updateRealTimeData = async () => {
    try {
      const updatedStocks = await Promise.all(stocks.map(async (s) => {
        const res = await fetch(`https://finnhub.io/api/v1/quote?symbol=${s.ticker}&token=${FINNHUB_API_KEY}`);
        const data = await res.json();
        return data.c ? { ...s, currentPrice: data.c } : s;
      }));
      setStocks(updatedStocks);

      const updatedWatch = await Promise.all(watchlist.map(async (w) => {
        const res = await fetch(`https://finnhub.io/api/v1/quote?symbol=${w.ticker}&token=${FINNHUB_API_KEY}`);
        const data = await res.json();
        return data.c ? { ...w, current: data.c } : w;
      }));
      setWatchlist(updatedWatch);

      const rateRes = await fetch('https://open.er-api.com/v6/latest/USD');
      const rateData = await rateRes.json();
      if (rateData.rates.KRW) setExchangeRate(rateData.rates.KRW);
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    const saved = localStorage.getItem('stockApp_vFinal');
    if (saved) {
      const p = JSON.parse(saved);
      setStocks(p.stocks); setTotalCashUSD(p.cash); setTargetPortfolio(p.goal); setWatchlist(p.watch); setBrandColors(p.colors);
    }
    setIsLoaded(true);
    updateRealTimeData();
    const timer = setInterval(updateRealTimeData, 60000); 
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (isLoaded) localStorage.setItem('stockApp_vFinal', JSON.stringify({ stocks, cash: totalCashUSD, goal: targetPortfolio, watch: watchlist, colors: brandColors }));
  }, [stocks, totalCashUSD, targetPortfolio, watchlist, brandColors, isLoaded]);

  const processedStocks = useMemo(() => {
    const stockItems = stocks.map(s => ({ ...s, totalKRW: s.quantity * s.currentPrice * exchangeRate, isStock: true }));
    const cashItem = { ticker: 'CASH', totalKRW: totalCashUSD * exchangeRate, isStock: false, quantity: totalCashUSD, currentPrice: 0, avgPrice: 0 };
    const all = [...stockItems, cashItem];
    const total = all.reduce((acc, cur) => acc + cur.totalKRW, 0);
    return all.map(s => ({ ...s, ratio: total > 0 ? (s.totalKRW / total) * 100 : 0 }));
  }, [stocks, totalCashUSD, exchangeRate]);

  const totalAssetsKRW = processedStocks.reduce((acc, cur) => acc + cur.totalKRW, 0);

  if (!isLoaded) return null;

  return (
    <div className="max-w-md mx-auto bg-white min-h-screen relative font-sans text-slate-900 overflow-hidden">
      {/* 헤더 */}
      <div className="p-4 flex justify-between items-center mt-2">
        <div>
          <h1 className="font-black text-2xl italic tracking-tighter uppercase">My Assets</h1>
          <p className="text-[10px] font-bold text-slate-400">LIVE ₩{fUSD(exchangeRate)}</p>
        </div>
        <button onClick={() => {setIsSidebarOpen(true); setActiveTab('MAIN');}} className="p-3 bg-slate-100 rounded-2xl"><Menu size={24}/></button>
      </div>

      {/* 메인 카드 (입금 기능 포함) */}
      <div className="px-4 mb-8 text-center">
        <div className="bg-slate-900 text-white p-6 rounded-[35px] shadow-2xl relative">
          <p className="text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-widest text-center">Total Balance</p>
          <h2 className="text-3xl font-black text-center mb-1 italic">₩ {fFullKRW(totalAssetsKRW)}</h2>
          <div className="flex justify-between items-center mt-6 border-t border-white/10 pt-4 px-2">
            <p className="text-slate-400 font-bold text-xs">$ {fUSD(totalAssetsKRW / exchangeRate)}</p>
            <button onClick={() => {
              const val = prompt("입금할 달러($)를 입력하세요");
              if (val) setTotalCashUSD(prev => prev + Number(val));
            }} className="flex items-center gap-1 bg-white text-slate-900 px-4 py-2 rounded-full text-[10px] font-black shadow-lg active:scale-90 transition-all"><Plus size={12}/> 달러 입금</button>
          </div>
        </div>
      </div>

      {/* 주식 목록 */}
      <div className="px-4">
        <div className="grid grid-cols-4 text-[9px] font-black text-slate-400 border-b border-slate-100 pb-2 mb-2 uppercase text-center">
          <div className="text-left">TICKER</div><div>RATIO</div><div>AVG</div><div className="text-right">PRICE</div>
        </div>
        <div className="space-y-1">
          {processedStocks.map((s) => (
            <div key={s.ticker} onClick={() => s.isStock && setSelectedStock(s)} className={`grid grid-cols-4 h-12 items-center italic border-b border-slate-50 transition-all ${s.isStock ? 'active:bg-slate-50 cursor-pointer' : 'opacity-80'}`}>
              <div className="font-black text-[13px] text-left" style={{ color: getTickerColor(s.ticker) }}>{s.ticker}</div>
              <div className="text-center font-bold text-slate-500 text-[10px]">{s.ratio.toFixed(1)}%</div>
              <div className="text-center text-slate-400 text-[10px] font-bold">{s.isStock ? fUSD(s.avgPrice) : '-'}</div>
              <div className={`text-right font-black text-[11px] ${s.isStock ? (s.currentPrice > s.avgPrice ? 'text-red-500' : 'text-blue-500') : 'text-slate-900'}`}>{s.isStock ? fUSD(s.currentPrice) : '-'}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 파이 차트 */}
      <div className="h-44 mt-4">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie 
              data={processedStocks} 
              dataKey="ratio" 
              nameKey="ticker" 
              innerRadius={45} 
              outerRadius={65} 
              paddingAngle={3} 
              label={({ticker, ratio}: any) => `${ticker} ${ratio.toFixed(0)}%`} 
              labelLine={false}
            >
              {processedStocks.map((s, i) => <Cell key={i} fill={getTickerColor(s.ticker)} stroke="none" />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* 사이드바 (설정/관심종목/목표 기능) */}
      {isSidebarOpen && (
        <div className="fixed inset-0 z-[60] flex">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-md" onClick={() => setIsSidebarOpen(false)} />
          <div className="relative w-full bg-white flex flex-col animate-in slide-in-from-right duration-300">
            <div className="p-6 flex justify-between items-center border-b font-black text-xl italic uppercase tracking-tighter">
              {activeTab} <button onClick={() => setIsSidebarOpen(false)} className="p-2 bg-slate-100 rounded-xl"><X size={24}/></button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 bg-slate-50/50">
              {activeTab === 'MAIN' && (
                <div className="space-y-4">
                  <button onClick={() => setActiveTab('GOAL')} className="w-full p-6 bg-white rounded-[25px] shadow-sm font-black flex justify-between items-center active:scale-95 transition-all">GOAL PORTFOLIO <ChevronRight className="text-slate-300"/></button>
                  <button onClick={() => setActiveTab('WATCH')} className="w-full p-6 bg-white rounded-[25px] shadow-sm font-black flex justify-between items-center active:scale-95 transition-all">WATCHLIST <ChevronRight className="text-slate-300"/></button>
                  <button onClick={() => setActiveTab('SETTING')} className="w-full p-6 bg-white rounded-[25px] shadow-sm font-black flex justify-between items-center active:scale-95 transition-all">ASSET SETTING <ChevronRight className="text-slate-300"/></button>
                </div>
              )}
              {activeTab === 'GOAL' && (
                <div className="space-y-4">
                  {targetPortfolio.map((t, i) => (
                    <div key={i} className="flex items-center gap-2 bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
                      <input value={t.name} onChange={e => { const n = [...targetPortfolio]; n[i].name = e.target.value.toUpperCase(); setTargetPortfolio(n); }} className="w-16 font-black outline-none bg-transparent" style={{ color: getTickerColor(t.name) }} />
                      <input type="number" value={t.ratio} onChange={e => { const n = [...targetPortfolio]; n[i].ratio = Number(e.target.value); setTargetPortfolio(n); }} className="flex-1 text-center font-black outline-none bg-slate-100 rounded-xl py-2" />
                      <button onClick={() => setTargetPortfolio(targetPortfolio.filter((_, idx) => idx !== i))}><Trash2 size={18} className="text-slate-200"/></button>
                    </div>
                  ))}
                  <button onClick={() => setTargetPortfolio([...targetPortfolio, { name: 'NEW', ratio: 0 }])} className="w-full py-4 border-2 border-dashed border-slate-200 rounded-[25px] text-slate-300 flex justify-center"><Plus/></button>
                </div>
              )}
              {activeTab === 'WATCH' && (
                <div className="space-y-2">
                  <div className="grid grid-cols-4 text-[10px] font-black text-slate-400 px-4 mb-1 uppercase text-center">
                    <div className="text-left">TICKER</div><div>LIVE</div><div className="text-orange-500">PART</div><div className="text-red-500">FULL</div>
                  </div>
                  {watchlist.map((w, i) => (
                    <div key={i} className="flex items-center gap-2 bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
                      <input value={w.ticker} onChange={e => { const n = [...watchlist]; n[i].ticker = e.target.value.toUpperCase(); setWatchlist(n); }} className="w-14 font-black outline-none" style={{ color: getTickerColor(w.ticker) }} />
                      <div className="flex-1 text-center font-black text-xs text-slate-900">${fUSD(w.current)}</div>
                      <input type="number" value={w.part} onChange={e => { const n = [...watchlist]; n[i].part = Number(e.target.value); setWatchlist(n); }} className="w-14 bg-orange-50 p-2 rounded-xl text-[10px] font-black text-orange-600 outline-none text-center" />
                      <input type="number" value={w.full} onChange={e => { const n = [...watchlist]; n[i].full = Number(e.target.value); setWatchlist(n); }} className="w-14 bg-red-50 p-2 rounded-xl text-[10px] font-black text-red-600 outline-none text-center" />
                      <button onClick={() => setWatchlist(watchlist.filter((_, idx) => idx !== i))}><Trash2 size={16} className="text-slate-200"/></button>
                    </div>
                  ))}
                </div>
              )}
              {activeTab === 'SETTING' && (
                <div className="space-y-2">
                  {stocks.map((s, i) => (
                    <div key={i} className="p-3 bg-white rounded-3xl border border-slate-100 flex items-center gap-1 shadow-sm">
                      <div className="flex items-center gap-1 w-16 shrink-0">
                        <input type="color" value={brandColors[s.ticker] || '#000'} onChange={e => setBrandColors({...brandColors, [s.ticker]: e.target.value})} className="w-4 h-4 rounded-full border-none cursor-pointer" />
                        <input value={s.ticker} onChange={e => { const n = [...stocks]; n[i].ticker = e.target.value.toUpperCase(); setStocks(n); }} className="font-black text-[10px] outline-none w-10 uppercase bg-transparent" />
                      </div>
                      <input type="number" value={s.quantity} onChange={e => { const n = [...stocks]; n[i].quantity = Number(e.target.value); setStocks(n); }} className="w-full bg-slate-50 p-2 rounded-lg font-bold text-[10px] text-center" />
                      <input type="number" value={s.avgPrice} onChange={e => { const n = [...stocks]; n[i].avgPrice = Number(e.target.value); setStocks(n); }} className="w-full bg-slate-50 p-2 rounded-lg font-bold text-[10px] text-center" />
                      <input type="number" value={s.sl} onChange={e => { const n = [...stocks]; n[i].sl = Number(e.target.value); setStocks(n); }} className="w-full bg-red-50 p-2 rounded-xl font-bold text-[10px] text-red-600 text-center" />
                      <input type="number" value={s.tp} onChange={e => { const n = [...stocks]; n[i].tp = Number(e.target.value); setStocks(n); }} className="w-full bg-blue-50 p-2 rounded-xl font-bold text-[10px] text-blue-600 text-center" />
                      <button onClick={() => setStocks(stocks.filter((_, idx) => idx !== i))} className="ml-1 text-slate-200"><Trash2 size={12}/></button>
                    </div>
                  ))}
                  <button onClick={() => setStocks([...stocks, { ticker: 'NEW', quantity: 0, avgPrice: 0, currentPrice: 100, sl: 0, tp: 0 }])} className="w-full py-4 border-2 border-dashed border-slate-200 rounded-[30px] text-slate-300 flex justify-center"><Plus/></button>
                </div>
              )}
            </div>
            <div className="p-6 border-t"><button onClick={() => setActiveTab('MAIN')} className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black shadow-xl">BACK TO MENU</button></div>
          </div>
        </div>
      )}

      {/* 종목별 상세 팝업 (SL/TP 확인) */}
      {selectedStock && (
        <div className="fixed inset-0 z-[100] flex items-end">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setSelectedStock(null)} />
          <div className="relative w-full bg-white rounded-t-[45px] p-10 animate-in slide-in-from-bottom duration-300 shadow-2xl">
            <h3 className="text-3xl font-black mb-8 italic" style={{ color: getTickerColor(selectedStock.ticker) }}>{selectedStock.ticker}</h3>
            <div className="grid grid-cols-2 gap-6 mb-10 text-center">
              <div className="p-6 bg-blue-50 rounded-[30px] border border-blue-100 text-blue-700"><p className="text-[10px] font-black mb-1 uppercase tracking-widest text-blue-400">Target Profit</p><p className="text-2xl font-black">${fUSD(selectedStock.tp)}</p></div>
              <div className="p-6 bg-red-50 rounded-[30px] border border-red-100 text-red-700"><p className="text-[10px] font-black mb-1 uppercase tracking-widest text-red-400">Stop Loss</p><p className="text-2xl font-black">${fUSD(selectedStock.sl)}</p></div>
            </div>
            <button onClick={() => setSelectedStock(null)} className="w-full py-5 bg-slate-900 text-white rounded-[25px] font-black text-lg shadow-2xl active:scale-95 transition-all">OK</button>
          </div>
        </div>
      )}
    </div>
  );
}