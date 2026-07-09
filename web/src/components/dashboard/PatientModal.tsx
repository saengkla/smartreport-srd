import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { X, ArrowLeft, Users, RefreshCw } from 'lucide-react';

interface Patient {
  hn: string;
  fullname: string;
  sex: string;
  age: number;
  icd10: string;
  pttype: string;
  ward?: string;
  regdate?: string;
  dchdate?: string;
  los?: number;
  visit_date?: string;   // NEW: วันที่รับบริการ (opd / visit)
  doctor_name?: string;  // NEW: แพทย์เจ้าของคนไข้ (opd / visit)
}

interface Props {
  type: 'opd' | 'ipd' | 'visit';
  spclty?: string;   // จำเป็นเมื่อ type === 'visit'
  label?: string;    // ชื่อแผนก แสดงเป็นหัวข้อเมื่อ type === 'visit'
  count: number;
  onClose: () => void;
}

export const PatientModal = ({ type, spclty, label, count, onClose }: Props) => {
  const [activeTab, setActiveTab] = useState<'admit' | 'dc'>('admit');
  const [admitList, setAdmitList]   = useState<Patient[]>([]);
  const [dcList, setDcList]         = useState<Patient[]>([]);
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState('');

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        if (type === 'opd') {
          const res = await api.get('/reports/opd-list');
          setAdmitList(res.data);
        } else if (type === 'visit') {
          const res = await api.get('/reports/visit-list', { params: { spclty } });
          setAdmitList(res.data);
        } else {
          const [admitRes, dcRes] = await Promise.all([
            api.get('/reports/ipd-list'),
            api.get('/reports/dc-list'),
          ]);
          setAdmitList(admitRes.data);
          setDcList(dcRes.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [type, spclty]);

  const currentList = type === 'ipd' && activeTab === 'dc' ? dcList : admitList;

  const filtered = currentList.filter(p =>
    p.hn.includes(search) ||
    p.fullname.toLowerCase().includes(search.toLowerCase()) ||
    (p.icd10 || '').includes(search)
  );

  const isIpd        = type === 'ipd';
  const isVisitLike   = type === 'opd' || type === 'visit'; // แสดงคอลัมน์วันที่รับบริการ + แพทย์
  const accentColor  = type === 'ipd' ? 'rose' : 'emerald';
  const title         = type === 'opd' ? 'รายชื่อผู้ป่วยนอกวันนี้ (ทุกแผนก)'
    : type === 'visit' ? `รายชื่อผู้รับบริการวันนี้ — ${label || ''}`
    : 'สถิติผู้ป่วยใน วันนี้';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>

      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col">

        {/* Header */}
        <div className={`flex items-center justify-between p-4 border-b
          bg-${accentColor}-50 rounded-t-2xl`}>
          <div className="flex items-center gap-3">
            <button onClick={onClose}
              className={`flex items-center gap-1.5 text-sm font-medium
                text-${accentColor}-700 bg-white px-3 py-1.5 rounded-lg
                border border-${accentColor}-200 hover:bg-${accentColor}-50 transition-all`}>
              <ArrowLeft size={14} /> ย้อนกลับ
            </button>
            <div className={`flex items-center gap-2 text-${accentColor}-800`}>
              <Users size={17} />
              <h2 className="text-base font-bold">{title}</h2>
            </div>
          </div>
          <button onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>

        {/* Tab — เฉพาะ IPD */}
        {isIpd && (
          <div className="flex border-b border-slate-200 bg-white px-4 pt-3 gap-2">
            <button
              onClick={() => { setActiveTab('admit'); setSearch(''); }}
              className={`flex items-center gap-2 px-4 py-2 rounded-t-lg text-sm font-semibold
                border-b-2 transition-all
                ${activeTab === 'admit'
                  ? 'border-rose-500 text-rose-600 bg-rose-50'
                  : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
              🛏️ Admit อยู่ (Census)
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full
                ${activeTab === 'admit' ? 'bg-rose-500 text-white' : 'bg-slate-200 text-slate-600'}`}>
                {admitList.length}
              </span>
            </button>
            <button
              onClick={() => { setActiveTab('dc'); setSearch(''); }}
              className={`flex items-center gap-2 px-4 py-2 rounded-t-lg text-sm font-semibold
                border-b-2 transition-all
                ${activeTab === 'dc'
                  ? 'border-teal-500 text-teal-600 bg-teal-50'
                  : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
              ✅ Discharge วันนี้ (D/C)
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full
                ${activeTab === 'dc' ? 'bg-teal-500 text-white' : 'bg-slate-200 text-slate-600'}`}>
                {dcList.length}
              </span>
            </button>
          </div>
        )}

        {/* Search */}
        <div className="px-5 py-3 border-b border-slate-100">
          <input type="text"
            placeholder="ค้นหา HN, ชื่อ, ICD10..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full px-4 py-2 text-sm border border-slate-200
              rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-400" />
        </div>

        {/* Table */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-40 gap-3 text-slate-400">
              <RefreshCw size={20} className="animate-spin" />
              <span>กำลังโหลด...</span>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200">
                <tr className="text-slate-500 text-xs uppercase tracking-wider">
                  <th className="px-3 py-3 text-left">#</th>
                  {isVisitLike && <th className="px-3 py-3 text-center">วันที่รับบริการ</th>}
                  <th className="px-3 py-3 text-left">HN</th>
                  <th className="px-3 py-3 text-left">ชื่อ-นามสกุล</th>
                  <th className="px-3 py-3 text-center">เพศ</th>
                  <th className="px-3 py-3 text-center">อายุ</th>
                  <th className="px-3 py-3 text-center">สิทธิ์</th>
                  <th className="px-3 py-3 text-center">มาด้วยโรค</th>
                  {isVisitLike && <th className="px-3 py-3 text-center">แพทย์เจ้าของคนไข้</th>}
                  {isIpd && <th className="px-3 py-3 text-center">Ward</th>}
                  {isIpd && activeTab === 'admit' && <th className="px-3 py-3 text-center">วันที่รับ</th>}
                  {isIpd && activeTab === 'dc' && (
                    <>
                      <th className="px-3 py-3 text-center">วันที่รับ</th>
                      <th className="px-3 py-3 text-center">วัน D/C</th>
                      <th className="px-3 py-3 text-center">LOS</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {filtered.map((p, i) => (
                  <tr key={i} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                    <td className="px-3 py-2.5 text-slate-400 text-xs">{i + 1}</td> 
                    {isVisitLike && (
                      <td className="px-3 py-2.5 text-center text-slate-600 text-xs">{p.visit_date || '-'}</td>
                    )}
                    <td className="px-3 py-2.5 font-mono text-xs text-slate-600">{p.hn}</td>
                    <td className="px-3 py-2.5 font-medium text-slate-800">{p.fullname}</td>
                    <td className="px-3 py-2.5 text-center">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full
                        ${p.sex === '1' || p.sex === 'M' ? 'bg-blue-100 text-blue-700' : 'bg-pink-100 text-pink-700'}`}>
                        {p.sex === '1' || p.sex === 'M' ? 'ชาย' : 'หญิง'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-center text-slate-600">{p.age} ปี</td>
                    <td className="px-3 py-2.5 text-center">
                      <span className="text-xs bg-emerald-50 text-emerald-700
                        font-medium px-2 py-0.5 rounded-full border border-emerald-200">
                        {p.pttype || '-'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span className="font-mono text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                        {p.icd10 || '-'}
                      </span>
                    </td>
                    {isVisitLike && (
                      <td className="px-3 py-2.5 text-center text-slate-600 text-xs">{p.doctor_name || '-'}</td>
                    )}
                    {isIpd && <td className="px-3 py-2.5 text-center text-slate-600 text-xs">{p.ward || '-'}</td>}
                    {isIpd && activeTab === 'admit' && (
                      <td className="px-3 py-2.5 text-center text-slate-600 text-xs">{p.regdate || '-'}</td>
                    )}
                    {isIpd && activeTab === 'dc' && (
                      <>
                        <td className="px-3 py-2.5 text-center text-slate-500 text-xs">{p.regdate || '-'}</td>
                        <td className="px-3 py-2.5 text-center text-teal-600 font-semibold text-xs">{p.dchdate || '-'}</td>
                        <td className="px-3 py-2.5 text-center">
                          <span className="text-xs font-bold bg-teal-50 text-teal-700 px-2 py-0.5 rounded-full">
                            {p.los ?? '-'} วัน
                          </span>
                        </td>
                      </>
                    )} 
                  </tr>
                ))} 
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={12} className="text-center py-12 text-slate-400">
                      ไม่พบข้อมูล
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50 rounded-b-2xl flex justify-between items-center">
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
