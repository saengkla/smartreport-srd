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
}

interface Props {
  type: 'opd' | 'ipd';
  count: number;
  onClose: () => void;
}

export const PatientModal = ({ type, count, onClose }: Props) => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const endpoint = type === 'opd' ? '/reports/opd-list' : '/reports/ipd-list';
        const res = await api.get(endpoint);
        setPatients(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [type]);

  const filtered = patients.filter(p =>
    p.hn.includes(search) ||
    p.fullname.toLowerCase().includes(search.toLowerCase()) ||
    (p.icd10 || '').includes(search)
  );

  const title = type === 'opd' ? 'รายชื่อผู้ป่วยนอกวันนี้' : 'รายชื่อผู้ป่วยใน (Census)';
  const accentColor = type === 'opd' ? 'emerald' : 'blue';

  return (
    // Backdrop
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}>
      
      {/* Modal Box */}
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col">
        
        {/* Header */}
        <div className={`flex items-center justify-between p-5 border-b border-slate-100
          bg-${accentColor}-50 rounded-t-2xl`}>
          <div className="flex items-center gap-3">
            <button onClick={onClose}
              className={`flex items-center gap-1.5 text-sm font-medium
                text-${accentColor}-700 hover:text-${accentColor}-900 
                bg-white px-3 py-1.5 rounded-lg border border-${accentColor}-200
                hover:bg-${accentColor}-50 transition-all`}>
              <ArrowLeft size={15} />
              ย้อนกลับ
            </button>
            <div className={`flex items-center gap-2 text-${accentColor}-800`}>
              <Users size={18} />
              <h2 className="text-lg font-bold">{title}</h2>
              <span className={`bg-${accentColor}-600 text-white text-xs 
                font-bold px-2.5 py-0.5 rounded-full`}>
                {patients.length} ราย
              </span>
            </div>
          </div>
          <button onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 
              rounded-lg hover:bg-slate-100 transition-all">
            <X size={20} />
          </button>
        </div>

        {/* Search Bar */}
        <div className="px-5 py-3 border-b border-slate-100">
          <input
            type="text"
            placeholder="ค้นหา HN, ชื่อ, ICD10..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full px-4 py-2 text-sm border border-slate-200 
              rounded-xl focus:outline-none focus:ring-2 
              focus:ring-emerald-400 focus:border-transparent"
          />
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
                  <th className="px-4 py-3 text-left">#</th>
                  <th className="px-4 py-3 text-left">HN</th>
                  <th className="px-4 py-3 text-left">ชื่อ-นามสกุล</th>
                  <th className="px-4 py-3 text-center">เพศ</th>
                  <th className="px-4 py-3 text-center">อายุ</th>
                  <th className="px-4 py-3 text-center">ICD10</th>
                  <th className="px-4 py-3 text-center">สิทธิ์</th>
                  {type === 'ipd' && (
                    <>
                      <th className="px-4 py-3 text-center">Ward</th>
                      <th className="px-4 py-3 text-center">วันที่รับ</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {filtered.map((p, i) => (
                  <tr key={i}
                    className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-slate-400 text-xs">{i + 1}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{p.hn}</td>
                    <td className="px-4 py-3 font-medium text-slate-800">{p.fullname}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full
                        ${p.sex === '1' || p.sex === 'M'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-pink-100 text-pink-700'}`}>
                        {p.sex === '1' || p.sex === 'M' ? 'ชาย' : 'หญิง'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-slate-600">{p.age} ปี</td>
                    <td className="px-4 py-3 text-center">
                      <span className="font-mono text-xs bg-slate-100 
                        text-slate-700 px-2 py-0.5 rounded">
                        {p.icd10 || '-'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="text-xs bg-emerald-50 text-emerald-700 
                        font-medium px-2 py-0.5 rounded-full border border-emerald-200">
                        {p.pttype || '-'}
                      </span>
                    </td>
                    {type === 'ipd' && (
                      <>
                        <td className="px-4 py-3 text-center text-slate-600 text-xs">{p.ward || '-'}</td>
                        <td className="px-4 py-3 text-center text-slate-600 text-xs">{p.regdate || '-'}</td>
                      </>
                    )}
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className="text-center py-12 text-slate-400">
                      ไม่พบข้อมูล
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50 
          rounded-b-2xl flex justify-between items-center">
          <span className="text-xs text-slate-400">
            ข้อมูลปกปิดบางส่วนเพื่อคุ้มครองความเป็นส่วนตัว
          </span>
          <button onClick={onClose}
            className="px-4 py-2 bg-slate-700 text-white text-sm 
              font-medium rounded-xl hover:bg-slate-800 transition-all">
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
};