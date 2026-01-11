import React, { useEffect, useState } from 'react';
import { 
  Activity, AlertTriangle, CheckCircle, RefreshCw, Wind, 
  ServerOff, WifiOff, Settings, LayoutDashboard, Plus, Trash2, Edit2, Save, X 
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { AnalizaGaz, ApiResponse, Senzor, ApiSenzoriResponse } from './types';

const API_URL = 'http://localhost:3001/api';

// Date Mock pentru Fallback
const MOCK_DATA: AnalizaGaz[] = [
  { _id: { senzor: "S-001", gaz: "NO2" }, tip_gaz: "NO2", senzor_id: "S-001", medie_concentratie: 0.12, medie_pm2_5: 15, nivel_risc: "SCAZUT", ultima_actualizare: new Date().toISOString() },
  { _id: { senzor: "S-003", gaz: "SO2" }, tip_gaz: "SO2", senzor_id: "S-003", medie_concentratie: 0.45, medie_pm2_5: 65, nivel_risc: "CRITIC", ultima_actualizare: new Date().toISOString() },
];

const MOCK_SENSORS: Senzor[] = [
  { _id: 'S-001', locatie: 'Centru (Demo)', tip: 'Industrial', activ: true },
  { _id: 'S-002', locatie: 'Parc (Demo)', tip: 'Urban', activ: true },
];

const App: React.FC = () => {
  // State Global
  const [activeTab, setActiveTab] = useState<'dashboard' | 'admin'>('dashboard');
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // State Dashboard
  const [data, setData] = useState<AnalizaGaz[]>([]);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  // State Admin (CRUD)
  const [senzori, setSenzori] = useState<Senzor[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null); // ID-ul senzorului în editare
  const [formData, setFormData] = useState<Partial<Senzor>>({}); // Datele formularului (Create/Update)
  const [showAddForm, setShowAddForm] = useState(false);

  // --- API CALLS ---

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/analiza-complexa`);
      if (!response.ok) throw new Error("API Error");
      const json: ApiResponse = await response.json();
      setData(json.data);
      setError(null);
      setIsOffline(false);
    } catch (err) {
      console.warn("Offline mode");
      setData(MOCK_DATA); // Fallback
      setIsOffline(true);
      setError("Conexiune eșuată. Mod Demo activat.");
    } finally {
      setLoading(false);
      setLastUpdated(new Date());
    }
  };

  const fetchSenzori = async () => {
    if (isOffline) {
      setSenzori(MOCK_SENSORS);
      return;
    }
    try {
      const res = await fetch(`${API_URL}/senzori`);
      const json: ApiSenzoriResponse = await res.json();
      setSenzori(json.data);
    } catch (e) {
      console.error(e);
      setSenzori(MOCK_SENSORS);
    }
  };

  // CREATE
  const handleCreate = async () => {
    if (!formData._id || !formData.locatie) return alert("Completează ID și Locație!");
    
    // Default values
    const newSensor = { 
        ...formData, 
        activ: formData.activ ?? true, 
        tip: formData.tip || 'Urban' 
    } as Senzor;

    if (!isOffline) {
        try {
            const res = await fetch(`${API_URL}/senzori`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newSensor)
            });
            if (!res.ok) throw new Error("Eroare la creare");
        } catch(e) { alert("Eroare server"); return; }
    }
    
    // Optimistic Update / Refresh
    await fetchSenzori();
    setShowAddForm(false);
    setFormData({});
  };

  // DELETE
  const handleDelete = async (id: string) => {
    if(!window.confirm(`Sigur ștergi senzorul ${id}?`)) return;

    if (!isOffline) {
        await fetch(`${API_URL}/senzori/${id}`, { method: 'DELETE' });
    }
    await fetchSenzori();
  };

  // UPDATE - Start Edit
  const startEdit = (senzor: Senzor) => {
    setEditingId(senzor._id);
    setFormData(senzor);
  };

  // UPDATE - Save
  const handleUpdate = async () => {
    if (!editingId) return;

    if (!isOffline) {
        await fetch(`${API_URL}/senzori/${editingId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });
    }
    setEditingId(null);
    setFormData({});
    await fetchSenzori();
  };

  // --- EFFECTS ---

  useEffect(() => {
    if (activeTab === 'dashboard') {
      fetchDashboardData();
      const interval = setInterval(fetchDashboardData, 5000);
      return () => clearInterval(interval);
    } else {
      fetchSenzori();
    }
  }, [activeTab]);

  // --- HELPERS UI ---

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'CRITIC': return 'bg-red-100 text-red-800 border-red-200';
      case 'MODERAT': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'SCAZUT': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Top Bar */}
        <header className="flex flex-col md:flex-row justify-between items-center gap-4 bg-white p-4 rounded-xl shadow-sm border border-slate-200">
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-lg text-white shadow-lg ${isOffline ? 'bg-orange-500' : 'bg-blue-600'}`}>
              <Wind size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800">Air Quality IoT</h1>
              <p className="text-xs text-slate-500">
                {isOffline ? '⚠ Mod Offline (Demo)' : '🟢 Conectat la MongoDB'}
              </p>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex bg-slate-100 p-1 rounded-lg">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
                activeTab === 'dashboard' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <LayoutDashboard size={18} /> Dashboard
            </button>
            <button
              onClick={() => setActiveTab('admin')}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
                activeTab === 'admin' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Settings size={18} /> Admin Senzori
            </button>
          </div>
        </header>

        {isOffline && (
          <div className="bg-orange-50 border border-orange-200 text-orange-800 px-4 py-2 rounded-lg flex items-center gap-2 text-sm">
            <WifiOff size={16} /> Backend indisponibil. Modificările CRUD nu se vor salva permanent.
          </div>
        )}

        {/* --- DASHBOARD VIEW --- */}
        {activeTab === 'dashboard' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in">
            {/* Chart */}
            <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-bold text-slate-800">Analiză Concentrații</h2>
                <span className="text-xs text-slate-400">Actualizat: {lastUpdated.toLocaleTimeString()}</span>
              </div>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="tip_gaz" />
                    <YAxis />
                    <Tooltip contentStyle={{borderRadius: '8px'}} />
                    <Legend />
                    <Bar name="Concentrație" dataKey="medie_concentratie" fill="#3b82f6">
                      {data.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.nivel_risc === 'CRITIC' ? '#ef4444' : '#3b82f6'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Stats Cards */}
            <div className="space-y-4">
               <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                  <h3 className="text-slate-500 text-xs font-bold uppercase">Senzori Activi</h3>
                  <p className="text-3xl font-bold text-slate-800 mt-2">{new Set(data.map(d => d.senzor_id)).size}</p>
               </div>
               <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                  <h3 className="text-slate-500 text-xs font-bold uppercase">Zone Critice</h3>
                  <p className="text-3xl font-bold text-red-600 mt-2">{data.filter(d => d.nivel_risc === 'CRITIC').length}</p>
               </div>
            </div>

            {/* Table */}
            <div className="lg:col-span-3 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                  <tr>
                    <th className="p-4">Senzor</th>
                    <th className="p-4">Gaz</th>
                    <th className="p-4 text-right">Valoare</th>
                    <th className="p-4 text-right">PM 2.5</th>
                    <th className="p-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="p-4 font-medium">{row.senzor_id}</td>
                      <td className="p-4"><span className="bg-slate-100 px-2 py-1 rounded text-xs font-bold">{row.tip_gaz}</span></td>
                      <td className="p-4 text-right font-mono">{row.medie_concentratie.toFixed(3)}</td>
                      <td className="p-4 text-right font-mono">{row.medie_pm2_5.toFixed(1)}</td>
                      <td className="p-4 text-center">
                        <span className={`px-2 py-1 rounded-full text-xs font-bold border ${getRiskColor(row.nivel_risc)}`}>
                          {row.nivel_risc}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* --- ADMIN CRUD VIEW --- */}
        {activeTab === 'admin' && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
            
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold text-slate-800">Management Senzori (CRUD)</h2>
              <button 
                onClick={() => setShowAddForm(true)}
                className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
              >
                <Plus size={18} /> Adaugă Senzor
              </button>
            </div>

            {/* CREATE FORM */}
            {showAddForm && (
              <div className="bg-white p-6 rounded-xl border border-blue-200 shadow-lg mb-6">
                <h3 className="font-bold mb-4">Senzor Nou</h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <input 
                        placeholder="ID (ex: S-005)" 
                        className="p-2 border rounded"
                        value={formData._id || ''}
                        onChange={e => setFormData({...formData, _id: e.target.value})}
                    />
                    <input 
                        placeholder="Locație" 
                        className="p-2 border rounded"
                        value={formData.locatie || ''}
                        onChange={e => setFormData({...formData, locatie: e.target.value})}
                    />
                    <select 
                        className="p-2 border rounded"
                        value={formData.tip || 'Urban'}
                        onChange={e => setFormData({...formData, tip: e.target.value as any})}
                    >
                        <option value="Urban">Urban</option>
                        <option value="Industrial">Industrial</option>
                        <option value="Rezidential">Rezidential</option>
                    </select>
                    <div className="flex gap-2">
                        <button onClick={handleCreate} className="bg-green-600 text-white px-4 py-2 rounded flex-1">Salvează</button>
                        <button onClick={() => setShowAddForm(false)} className="bg-slate-200 text-slate-700 px-4 py-2 rounded">Anulează</button>
                    </div>
                </div>
              </div>
            )}

            {/* READ / UPDATE / DELETE LIST */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <table className="w-full text-left">
                    <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                        <tr>
                            <th className="p-4">ID Senzor</th>
                            <th className="p-4">Locație</th>
                            <th className="p-4">Tip</th>
                            <th className="p-4 text-center">Activ</th>
                            <th className="p-4 text-right">Acțiuni</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {senzori.map(sensor => (
                            <tr key={sensor._id} className="hover:bg-slate-50">
                                <td className="p-4 font-mono font-bold text-slate-700">{sensor._id}</td>
                                
                                {/* EDIT MODE vs VIEW MODE */}
                                {editingId === sensor._id ? (
                                    <>
                                        <td className="p-4">
                                            <input 
                                                className="border p-1 rounded w-full" 
                                                value={formData.locatie} 
                                                onChange={e => setFormData({...formData, locatie: e.target.value})}
                                            />
                                        </td>
                                        <td className="p-4">
                                            <select 
                                                className="border p-1 rounded"
                                                value={formData.tip}
                                                onChange={e => setFormData({...formData, tip: e.target.value as any})}
                                            >
                                                <option value="Urban">Urban</option>
                                                <option value="Industrial">Industrial</option>
                                                <option value="Rezidential">Rezidential</option>
                                            </select>
                                        </td>
                                        <td className="p-4 text-center">
                                            <input 
                                                type="checkbox" 
                                                checked={formData.activ}
                                                onChange={e => setFormData({...formData, activ: e.target.checked})}
                                            />
                                        </td>
                                        <td className="p-4 flex justify-end gap-2">
                                            <button onClick={handleUpdate} className="text-green-600 hover:bg-green-50 p-2 rounded"><Save size={18} /></button>
                                            <button onClick={() => setEditingId(null)} className="text-slate-400 hover:bg-slate-100 p-2 rounded"><X size={18} /></button>
                                        </td>
                                    </>
                                ) : (
                                    <>
                                        <td className="p-4">{sensor.locatie}</td>
                                        <td className="p-4">
                                            <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded text-xs">{sensor.tip}</span>
                                        </td>
                                        <td className="p-4 text-center">
                                            {sensor.activ 
                                                ? <CheckCircle size={18} className="text-green-500 mx-auto" />
                                                : <Activity size={18} className="text-slate-300 mx-auto" />
                                            }
                                        </td>
                                        <td className="p-4 flex justify-end gap-2">
                                            <button onClick={() => startEdit(sensor)} className="text-blue-600 hover:bg-blue-50 p-2 rounded transition">
                                                <Edit2 size={18} />
                                            </button>
                                            <button onClick={() => handleDelete(sensor._id)} className="text-red-600 hover:bg-red-50 p-2 rounded transition">
                                                <Trash2 size={18} />
                                            </button>
                                        </td>
                                    </>
                                )}
                            </tr>
                        ))}
                    </tbody>
                </table>
                {senzori.length === 0 && (
                    <div className="p-8 text-center text-slate-400">Nu există senzori definiți.</div>
                )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default App;