import React, { useState } from 'react';
import { Lock, User, ArrowRight, Loader2 } from 'lucide-react';
import api from '../api/axios'; // นำเข้า axios ที่เราเพิ่งสร้าง

export const LoginPage = ({ onLoginSuccess }: any) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await api.post('/auth/login', { username, password });
      
      // เก็บข้อมูลลง LocalStorage
      localStorage.setItem('accessToken', response.data.accessToken);
      localStorage.setItem('refreshToken', response.data.refreshToken);
      localStorage.setItem('user', JSON.stringify(response.data.user));

      console.log('Login Success!', response.data);
      
      //alert('ยินดีต้อนรับ: ' + response.data.user.fullName);
      onLoginSuccess();      
      // TODO: Redirect ไปหน้า Dashboard (เช่น window.location.href = '/dashboard')
      onLoginSuccess();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-smart-bg flex items-center justify-center p-4 font-sans">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-smart-border overflow-hidden">
        {/* Header Section */}
        <div className="bg-smart-green p-10 text-white text-center">
          <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-4 backdrop-blur-md">
            <span className="text-3xl font-black">S</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">SMART REPORT</h1>
          <p className="text-green-100 text-sm opacity-80">ระบบวิเคราะห์ข้อมูลโรงพยาบาล</p>
        </div>

        {/* Form Section */}
        <form onSubmit={handleLogin} className="p-8 space-y-5">
          {error && (
            <div className="bg-red-50 text-red-500 p-3 rounded-xl text-sm border border-red-100 text-center">
              {error}
            </div>
          )}

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Username</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                required
                type="text" 
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-smart-green outline-none transition-all"
                placeholder="ชื่อผู้ใช้งาน"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                required
                type="password" 
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-smart-green outline-none transition-all"
                placeholder="รหัสผ่าน"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <button 
            disabled={loading}
            type="submit"
            className="w-full bg-smart-green hover:bg-smart-green-dark disabled:bg-gray-300 text-white font-bold py-4 rounded-xl shadow-lg flex items-center justify-center gap-2 transition-all active:scale-95 mt-4"
          >
            {loading ? <Loader2 className="animate-spin" size={20} /> : <>เข้าสู่ระบบ <ArrowRight size={18} /></>}
          </button>
        </form>
        
        <div className="pb-8 text-center">
          <p className="text-gray-400 text-[10px]">Internal Use Only • Version 1.0.0</p>
        </div>
      </div>
    </div>
  );
};