import React, { useState } from 'react';
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";

const Login: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false); // Yükleniyor efekti eklendi
  const auth = getAuth();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);
    try { 
        await signInWithEmailAndPassword(auth, email, password); 
        // Başarılı olursa App.tsx otomatik yönlendirir
    } 
    catch {
        setError("Hatalı e-posta veya şifre!"); 
        setIsLoading(false);
    }
  };

  return (
    <div className="w-screen h-screen bg-dark-900 md:bg-dark-950 flex items-center justify-center font-sans overflow-hidden">
      <div className="w-full h-full md:h-auto md:max-w-sm bg-dark-900 p-8 md:rounded-[2.5rem] shadow-none md:shadow-2xl border-0 md:border border-primary-900/30 flex flex-col justify-center">
        <div className="flex flex-col items-center mb-10">
          <img src="/logo.png" alt="Logo" className="h-24 w-24 object-contain drop-shadow-[0_0_15px_rgba(212,175,55,0.4)] mb-4" />
          <h1 className="text-3xl font-extrabold text-primary-400">İrfaniye Giriş</h1>
          <p className="text-xs text-primary-300/50 mt-1 uppercase tracking-widest">Yönetici Paneli</p>
        </div>
        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="text-xs font-bold text-gray-500 ml-4 mb-1 block uppercase">E-Posta</label>
            <input 
                type="email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                className="w-full p-4 bg-dark-950 rounded-2xl border border-dark-800 text-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-all" 
                placeholder="admin@irfaniye.com" 
                required 
            />
          </div>
          <div>
            <label className="text-xs font-bold text-gray-500 ml-4 mb-1 block uppercase">Şifre</label>
            <input 
                type="password" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                className="w-full p-4 bg-dark-950 rounded-2xl border border-dark-800 text-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-all" 
                placeholder="••••••••" 
                required 
            />
          </div>
          {error && <p className="text-rose-500 text-sm text-center font-bold bg-rose-500/10 py-2 rounded-xl animate-pulse">{error}</p>}
          
          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full bg-primary-500 text-dark-950 py-4 rounded-2xl font-bold shadow-lg shadow-primary-500/20 hover:bg-primary-400 transition-transform active:scale-95 mt-4 text-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isLoading ? <i className="fa-solid fa-circle-notch fa-spin"></i> : 'GİRİŞ YAP'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;