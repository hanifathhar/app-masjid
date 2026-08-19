"use client";
import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Loader2, TrendingUp, TrendingDown, Wallet, ArrowRightLeft, Monitor } from "lucide-react";
import { toast } from "sonner";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from "recharts";

type TrendData = {
  nama: string;
  penerimaan: number;
  pengeluaran: number;
};

type DashboardData = {
  penerimaanBulanIni: number;
  pengeluaranBulanIni: number;
  totalKas: number;
  surplusDefisitBulanIni: number;
  trend: TrendData[];
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/dashboard");
        if (res.ok) {
          const json = await res.json();
          // The API returns the last 6 months in descending order (newest first).
          // For the chart, we usually want it ascending (oldest to newest).
          const trendAsc = [...json.data.trend].reverse();
          setData({ ...json.data, trend: trendAsc });
        } else {
          toast.error("Gagal memuat data dashboard.");
        }
      } catch (error) {
        toast.error("Terjadi kesalahan jaringan.");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  const formatRupiah = (value: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value);
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-4 rounded-xl shadow-xl border border-gray-100">
          <p className="font-bold mb-2 text-gray-800">{label}</p>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center gap-2 text-sm">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }}></div>
              <span className="text-gray-600 capitalize">{entry.name}:</span>
              <span className="font-mono font-bold text-gray-900">{formatRupiah(entry.value)}</span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-full min-h-[500px]">
        <Loader2 className="w-10 h-10 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="p-6 md:p-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 tracking-tight">Ikhtisar Keuangan</h1>
          <p className="text-gray-500 mt-1">Ringkasan kondisi keuangan masjid dan tren transaksi 6 bulan terakhir.</p>
        </div>
        <Link 
          href="/display" 
          target="_blank"
          className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-medium transition-colors shadow-sm w-fit"
        >
          <Monitor size={20} />
          <span>Buka Display</span>
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Total Kas */}
        <div className="bg-gradient-to-br from-emerald-600 to-emerald-800 rounded-2xl p-6 text-white shadow-lg shadow-emerald-900/20 transform transition-all duration-300 hover:scale-[1.02] hover:-translate-y-1 cursor-default relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-20 group-hover:opacity-40 transition-opacity duration-300 transform group-hover:rotate-12">
            <Wallet size={80} />
          </div>
          <div className="relative z-10">
            <p className="text-emerald-100 text-sm font-medium mb-1">Total Saldo Kas</p>
            <h3 className="text-3xl font-bold font-mono tracking-tight drop-shadow-md">
              {formatRupiah(data.totalKas)}
            </h3>
          </div>
        </div>

        {/* Penerimaan */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 transform transition-all duration-300 hover:shadow-md cursor-default flex items-center justify-between">
          <div>
            <p className="text-gray-500 text-sm font-medium mb-1">Penerimaan Bulan Ini</p>
            <h3 className="text-2xl font-bold font-mono text-gray-900">
              {formatRupiah(data.penerimaanBulanIni)}
            </h3>
          </div>
          <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
            <TrendingUp size={24} />
          </div>
        </div>

        {/* Pengeluaran */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 transform transition-all duration-300 hover:shadow-md cursor-default flex items-center justify-between">
          <div>
            <p className="text-gray-500 text-sm font-medium mb-1">Pengeluaran Bulan Ini</p>
            <h3 className="text-2xl font-bold font-mono text-gray-900">
              {formatRupiah(data.pengeluaranBulanIni)}
            </h3>
          </div>
          <div className="w-12 h-12 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600">
            <TrendingDown size={24} />
          </div>
        </div>

        {/* Surplus / Defisit */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 transform transition-all duration-300 hover:shadow-md cursor-default flex items-center justify-between">
          <div>
            <p className="text-gray-500 text-sm font-medium mb-1">Surplus/Defisit Bulan Ini</p>
            <h3 className={`text-2xl font-bold font-mono ${data.surplusDefisitBulanIni >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
              {formatRupiah(data.surplusDefisitBulanIni)}
            </h3>
          </div>
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${data.surplusDefisitBulanIni >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
            <ArrowRightLeft size={24} />
          </div>
        </div>

      </div>

      {/* Charts Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-800">Tren Pemasukan vs Pengeluaran</h2>
          <p className="text-sm text-gray-500">Statistik transaksi dalam 6 bulan terakhir</p>
        </div>
        
        <div className="w-full h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data.trend}
              margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
              <XAxis 
                dataKey="nama" 
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#6b7280', fontSize: 13 }}
                dy={10}
              />
              <YAxis 
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#6b7280', fontSize: 13 }}
                tickFormatter={(value) => `Rp${(value / 1000000).toFixed(1)}Jt`}
                dx={-10}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f9fafb' }} />
              <Legend 
                iconType="circle" 
                wrapperStyle={{ paddingTop: '20px' }} 
              />
              <Bar 
                dataKey="penerimaan" 
                name="Penerimaan" 
                fill="#10b981" 
                radius={[4, 4, 0, 0]} 
                barSize={32} 
              />
              <Bar 
                dataKey="pengeluaran" 
                name="Pengeluaran" 
                fill="#f43f5e" 
                radius={[4, 4, 0, 0]} 
                barSize={32} 
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      
    </div>
  );
}
