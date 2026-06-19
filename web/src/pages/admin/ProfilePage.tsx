import React, { useState, useRef } from 'react';
import api from '../../api/axios';
import { Camera, Check, KeyRound, UserCircle, Save } from 'lucide-react';

export const ProfilePage = () => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const [avatar, setAvatar] = useState<string>(localStorage.getItem('avatar') || '');
  const [pendingAvatar, setPendingAvatar] = useState<string>(''); // รูปที่รอบันทึก
  const [avatarMsg, setAvatarMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [pwForm, setPwForm] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' });
  const [pwMsg, setPwMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // เลือกรูปแล้วรอบันทึก
  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setAvatarMsg({ type: 'error', text: 'รูปต้องมีขนาดไม่เกิน 2MB' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPendingAvatar(reader.result as string);
      setAvatarMsg(null);
    };
    reader.readAsDataURL(file);
  };

  // บันทึกรูปจริง
  const handleSaveAvatar = () => {
    if (!pendingAvatar) return;
    setAvatar(pendingAvatar);
    localStorage.setItem('avatar', pendingAvatar);
    setPendingAvatar('');
    setAvatarMsg({ type: 'success', text: 'บันทึกรูปโปรไฟล์สำเร็จ' });
    setTimeout(() => setAvatarMsg(null), 3000);
  };

  const handleCancelAvatar = () => {
    setPendingAvatar('');
    setAvatarMsg(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleRemoveAvatar = () => {
    setAvatar('');
    setPendingAvatar('');
    localStorage.removeItem('avatar');
    setAvatarMsg({ type: 'success', text: 'ลบรูปโปรไฟล์แล้ว' });
    setTimeout(() => setAvatarMsg(null), 3000);
  };

  const handleChangePassword = async () => {
    setPwMsg(null);
    if (!pwForm.oldPassword || !pwForm.newPassword || !pwForm.confirmPassword) {
      setPwMsg({ type: 'error', text: 'กรุณากรอกข้อมูลให้ครบ' }); return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwMsg({ type: 'error', text: 'รหัสผ่านใหม่ไม่ตรงกัน' }); return;
    }
    if (pwForm.newPassword.length < 6) {
      setPwMsg({ type: 'error', text: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร' }); return;
    }
    setLoading(true);
    try {
      await api.put(`/users/${user.id}/password`, {
        oldPassword: pwForm.oldPassword,
        newPassword: pwForm.newPassword
      });
      setPwMsg({ type: 'success', text: 'เปลี่ยนรหัสผ่านสำเร็จ' });
      setPwForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
    } catch (e: any) {
      setPwMsg({ type: 'error', text: e?.response?.data?.message || 'เปลี่ยนรหัสผ่านไม่สำเร็จ' });
    } finally { setLoading(false); }
  };

  const displayName = user.fullName || user.name || user.username || 'ผู้ใช้งาน';
  const displayAvatar = pendingAvatar || avatar; // แสดง preview ถ้ายังไม่บันทึก

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">โปรไฟล์ของฉัน</h2>
        <p className="text-slate-500 text-sm mt-1">จัดการข้อมูลส่วนตัวและรหัสผ่าน</p>
      </div>

      {/* Avatar Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <h3 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
          <UserCircle size={18} /> รูปโปรไฟล์
        </h3>

        <div className="flex items-start gap-6">
          {/* รูป */}
          <div className="relative shrink-0">
            {displayAvatar ? (
              <img src={displayAvatar} alt="avatar"
                className={`w-24 h-24 rounded-full object-cover border-4 shadow
                  ${pendingAvatar ? 'border-amber-300' : 'border-teal-100'}`} />
            ) : (
              <div className="w-24 h-24 rounded-full bg-teal-100 flex items-center justify-center border-4 border-teal-200">
                <UserCircle size={48} className="text-teal-500" />
              </div>
            )}
            {/* ป้าย preview */}
            {pendingAvatar && (
              <span className="absolute -top-2 left-1/2 -translate-x-1/2 text-[10px] bg-amber-400
                text-white px-2 py-0.5 rounded-full font-bold whitespace-nowrap">
                ยังไม่บันทึก
              </span>
            )}
            <button onClick={() => fileRef.current?.click()}
              className="absolute bottom-0 right-0 p-1.5 bg-teal-600 text-white rounded-full hover:bg-teal-700 shadow">
              <Camera size={13} />
            </button>
            <input ref={fileRef} type="file" accept="image/*"
              className="hidden" onChange={handleAvatarChange} />
          </div>

          {/* ข้อมูล + ปุ่ม */}
          <div className="flex-1 space-y-2">
            <p className="font-bold text-slate-800 text-lg">{displayName}</p>
            <p className="text-sm text-slate-500">@{user.username}</p>
            <span className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full
              ${user.role === 'ADMIN' ? 'bg-rose-100 text-rose-700' :
                user.role === 'SUPERVISOR' ? 'bg-amber-100 text-amber-700' :
                'bg-teal-100 text-teal-700'}`}>
              {user.role}
            </span>

            {/* ปุ่มบันทึก/ยกเลิก — แสดงเมื่อเลือกรูปแล้ว */}
            {pendingAvatar && (
              <div className="flex gap-2 mt-2">
                <button onClick={handleSaveAvatar}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-600 text-white
                    text-xs font-medium rounded-lg hover:bg-teal-700">
                  <Save size={13} /> บันทึกรูป
                </button>
                <button onClick={handleCancelAvatar}
                  className="px-3 py-1.5 border border-slate-200 text-slate-600
                    text-xs font-medium rounded-lg hover:bg-slate-50">
                  ยกเลิก
                </button>
              </div>
            )}

            {/* ลบรูป */}
            {avatar && !pendingAvatar && (
              <button onClick={handleRemoveAvatar}
                className="text-xs text-rose-500 hover:underline block mt-1">
                ลบรูปโปรไฟล์
              </button>
            )}

            {/* Message */}
            {avatarMsg && (
              <div className={`text-xs font-medium px-3 py-1.5 rounded-lg mt-1
                ${avatarMsg.type === 'success'
                  ? 'bg-teal-50 text-teal-700 border border-teal-200'
                  : 'bg-rose-50 text-rose-700 border border-rose-200'}`}>
                {avatarMsg.type === 'success' ? '✓ ' : '✗ '}{avatarMsg.text}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Change Password Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <h3 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
          <KeyRound size={18} /> เปลี่ยนรหัสผ่าน
        </h3>
        <div className="space-y-4">
          {[
            { label: 'รหัสผ่านปัจจุบัน', key: 'oldPassword' },
            { label: 'รหัสผ่านใหม่', key: 'newPassword' },
            { label: 'ยืนยันรหัสผ่านใหม่', key: 'confirmPassword' },
          ].map(({ label, key }) => (
            <div key={key}>
              <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
              <input type="password" value={(pwForm as any)[key]}
                onChange={e => { setPwMsg(null); setPwForm({ ...pwForm, [key]: e.target.value }); }}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm
                  focus:outline-none focus:ring-2 focus:ring-teal-400" />
            </div>
          ))}

          {pwMsg && (
            <div className={`p-3 rounded-xl text-sm font-medium
              ${pwMsg.type === 'success'
                ? 'bg-teal-50 text-teal-700 border border-teal-200'
                : 'bg-rose-50 text-rose-700 border border-rose-200'}`}>
              {pwMsg.type === 'success' ? '✓ ' : '✗ '}{pwMsg.text}
            </div>
          )}

          <button onClick={handleChangePassword} disabled={loading}
            className="flex items-center gap-2 px-5 py-2.5 bg-teal-600 text-white
              rounded-xl font-medium text-sm hover:bg-teal-700 disabled:opacity-50 transition-colors">
            <Check size={15} />
            {loading ? 'กำลังบันทึก...' : 'เปลี่ยนรหัสผ่าน'}
          </button>
        </div>
      </div>
    </div>
  );
};
