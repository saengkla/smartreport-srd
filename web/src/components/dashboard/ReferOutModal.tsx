import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { X, ArrowLeft, RefreshCw, Send } from 'lucide-react';

interface ReferItem {
  hn: string;
  fullname: string;
  refer_date: string;
  refer_number: string;
  doctor_name: string;
  pdx: string;
  refer_point: string;
  department: string;
  accept_point: string;
  refer_hospcode: string;
  hosp_name: string;
  referout_type_id: number;
}

interface Props {
  onClose: () => void;
}

const TABS = [
  { key: 'ALL',  label: 'ทั้งหมด',   icon: '📋' },
  { key: 'OPD',  label: 'OPD',        icon: '🏥' },
  { key: 'ER',   label: 'ER',         icon: '🚨' },
  { key: 'IPD',  label: 'IPD',        icon: '🛏️' },
  { key: 'LR',   label: 'LR',         icon: '🤱' },
  { key: 'DENT', label: 'ทันตกรรม',  icon: '🦷' },
];

const pointBadge = (point: string) => {
  const map: Record<string, string> = {
    OPD: 'bg-emerald-100 text-emerald-700',
    ER:  'bg-rose-100 text-rose-700',
    IPD: 'bg-blue-100 text-blue-700',
    LR:  'bg-purple-100 text-purple-700',
    DENT:'bg-amber-100 text-amber-700',
  };
  return map[point] || 'bg-slate-100 text-slate-600';
};

export const ReferOutModal = ({ onClose }: Props) => {
  const [data, setData]       = useState<ReferItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('ALL');
  const [search, setSearch]   = useState('');

  useEffect(() => {
    api.get('/reports/referout-list')
      .then(r => setData(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = data
  .filter(r => activeTab === 'ALL' || r.department === activeTab)  
  .filter(r =>
    r.hn.includes(search) ||
    r.fullname.toLowerCase().includes(search.toLowerCase()) ||
    (r.refer_number || '').includes(search) ||
    (r.hosp_name || '').toLowerCase().includes(search.toLowerCase())
  );

  // นับแต่ละ Tab
  const countTab = (key: string) => key === 'ALL'
  ? data.length
  : data.filter(r => r.department === key).length;  

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col">
 
        <div className="flex items-center justify-between p-4 border-b bg-teal-50 rounded-t-2xl">
          <div className="flex items-center gap-3">
            <button onClick={onClose}
              className="flex items-center gap-1 text-sm text-teal-700 bg-white
                px-3 py-1.5 rounded-lg border border-teal-200 hover:bg-teal-50">
              <ArrowLeft size={14} /> ย้อนกลับ
            </button>
            <div className="flex items-center gap-2 text-teal-800">
              <Send size={17} />
              <h2 className="text-base font-bold">Refer Out Summary — วันนี้</h2>
              <span className="bg-teal-600 text-white text-xs font-bold px-2.5 py-0.5 rounded-full">
                {data.length} ราย
              </span>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400">
            <X size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 bg-white px-4 pt-2 gap-1 overflow-x-auto">
          {TABS.map(tab => (
            <button key={tab.key}
              onClick={() => { setActiveTab(tab.key); setSearch(''); }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-t-lg text-xs font-semibold
                border-b-2 transition-all whitespace-nowrap
                ${activeTab === tab.key
                  ? 'border-teal-500 text-teal-600 bg-teal-50'
                  : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
              {tab.icon} {tab.label}
              <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full
                ${activeTab === tab.key ? 'bg-teal-500 text-white' : 'bg-slate-200 text-slate-600'}`}>
                {countTab(tab.key)}
              </span>
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="px-5 py-3 border-b border-slate-100">
          <input type="text"
            placeholder="ค้นหา HN, ชื่อ, เลข Refer, โรงพยาบาลปลายทาง..."
            value={search} onChange={e => setSearch(e.target.value)}
            className="w-full px-4 py-2 text-sm border border-slate-200
              rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-400" />
        </div>

        {/* Table */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex justify-center items-center h-40 gap-2 text-slate-400">
              <RefreshCw size={18} className="animate-spin" /> กำลังโหลด...
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200">
                <tr className="text-slate-500 text-xs uppercase tracking-wider">
                  <th className="px-3 py-3 text-left">#</th>
                  <th className="px-3 py-3 text-left">HN</th>
                  <th className="px-3 py-3 text-left">ชื่อ-นามสกุล</th>
                  <th className="px-3 py-3 text-center">วันที่ Refer</th>
                  <th className="px-3 py-3 text-center">เลข Refer</th>
                  <th className="px-3 py-3 text-left">แพทย์</th>
                  <th className="px-3 py-3 text-center">PDx</th>
                  <th className="px-3 py-3 text-center">จาก</th>
                  <th className="px-3 py-3 text-center">ถึง</th>
                  <th className="px-3 py-3 text-left">โรงพยาบาลปลายทาง</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r, i) => (
                  <tr key={i} className="border-b border-slate-50 hover:bg-slate-50">
                    <td className="px-3 py-2.5 text-slate-400 text-xs">{i + 1}</td>
                    <td className="px-3 py-2.5 font-mono text-xs text-slate-600">{r.hn}</td>
                    <td className="px-3 py-2.5 font-medium text-slate-800">{r.fullname}</td>
                    <td className="px-3 py-2.5 text-center text-slate-500 text-xs">{r.refer_date}</td>
                    <td className="px-3 py-2.5 text-center">
                      <span className="font-mono text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                        {r.refer_number || '-'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-600">{r.doctor_name || '-'}</td>
                    <td className="px-3 py-2.5 text-center">
                      <span className="font-mono text-xs bg-rose-50 text-rose-700 px-2 py-0.5 rounded">
                        {r.pdx || '-'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${pointBadge(r.refer_point)}`}>
                        {r.refer_point || '-'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${pointBadge(r.accept_point)}`}>
                        {r.accept_point || '-'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-600">
                      {r.hosp_name || r.refer_hospcode || '-'}
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={10} className="text-center py-12 text-slate-400">
                      ไม่พบข้อมูล
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t bg-slate-50 rounded-b-2xl flex justify-between items-center">
          <span className="text-xs text-slate-400">ข้อมูลปกปิดบางส่วนเพื่อคุ้มครองความเป็นส่วนตัว</span>
          <button onClick={onClose}
            className="px-4 py-2 bg-slate-700 text-white text-sm font-medium rounded-xl hover:bg-slate-800">
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
};