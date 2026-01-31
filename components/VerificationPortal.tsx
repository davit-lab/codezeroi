
import React, { useState, useEffect, useRef } from 'react';
import Button from './Button';
import { db } from '../services/db';
import { QuizResults } from '../types';
import { Html5Qrcode } from 'html5-qrcode';

interface VerificationPortalProps {
  onVerify: (results: QuizResults) => void;
  onBack: () => void;
}

export const VerificationPortal: React.FC<VerificationPortalProps> = ({ onVerify, onBack }) => {
  const [certId, setCertId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);

  const handleSearch = (idToSearch?: string) => {
    const targetId = (idToSearch || certId).trim();
    if (!targetId) return;
    
    setLoading(true);
    setError('');

    db.getCertificate(targetId, (data) => {
      setLoading(false);
      if (data) {
        onVerify(data);
      } else {
        setError('სერტიფიკატი მოცემული ID-ით ვერ მოიძებნა. გთხოვთ გადაამოწმოთ სისწორე.');
      }
    });
  };

  const startScanner = async () => {
    setIsScanning(true);
    setError('');
    
    setTimeout(async () => {
      try {
        const scanner = new Html5Qrcode("reader");
        scannerRef.current = scanner;
        
        await scanner.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: { width: 250, height: 250 },
          },
          (decodedText) => {
            // Check if it's our app URL
            if (decodedText.includes('v=')) {
              try {
                const url = new URL(decodedText);
                const v = url.searchParams.get('v');
                if (v) {
                  const decoded = JSON.parse(atob(v));
                  stopScanner();
                  onVerify(decoded);
                  return;
                }
              } catch (e) {
                console.error("Failed to parse QR URL", e);
              }
            }
            
            // Otherwise treat as raw ID
            stopScanner();
            handleSearch(decodedText);
          },
          (errorMessage) => {
            // Silently skip scan errors (no QR in frame)
          }
        );
      } catch (err) {
        setError('კამერასთან დაკავშირება ვერ მოხერხდა. გთხოვთ შეამოწმოთ ნებართვები.');
        setIsScanning(false);
      }
    }, 100);
  };

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current = null;
      } catch (e) {
        console.error("Scanner stop error", e);
      }
    }
    setIsScanning(false);
  };

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(console.error);
      }
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 transition-colors duration-500">
      <div className="max-w-2xl w-full space-y-12 text-center">
        <div className="space-y-4">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 border border-[#c5a059] rotate-45 flex items-center justify-center">
              <div className="-rotate-45 font-bold text-[#c5a059] serif-heading italic text-2xl">V</div>
            </div>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold serif-heading text-zinc-900 dark:text-zinc-100 tracking-tight">
            სერტიფიკატის ვერიფიკაცია
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400 italic max-w-md mx-auto">
            შეიყვანეთ სერტიფიკატის ნომერი ან გამოიყენეთ QR სკანერი
          </p>
        </div>

        <div className="academic-border bg-white dark:bg-zinc-900 p-10 md:p-16 shadow-2xl shadow-[#c5a059]/5 dark:shadow-black/50 space-y-8 transition-colors duration-500">
          {isScanning ? (
            <div className="space-y-6">
              <div id="reader" className="w-full overflow-hidden rounded-lg border-2 border-[#c5a059]/20"></div>
              <Button onClick={stopScanner} variant="outline" className="w-full">სკანირების შეწყვეტა</Button>
            </div>
          ) : (
            <>
              <div className="space-y-4">
                <label className="block text-[10px] font-black uppercase tracking-[0.4em] text-zinc-400 dark:text-zinc-500 text-left">
                  Certificate Serial Number
                </label>
                <div className="relative">
                  <input 
                    type="text" 
                    placeholder="მაგ: FE-1234-100"
                    value={certId}
                    onChange={(e) => setCertId(e.target.value.toUpperCase())}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border-b-2 border-zinc-100 dark:border-zinc-700 py-5 px-4 text-2xl font-mono text-center outline-none focus:border-[#c5a059] transition-all placeholder:text-zinc-200 dark:placeholder:text-zinc-700 dark:text-zinc-100"
                  />
                </div>
                {error && <p className="text-rose-500 text-xs italic animate-pulse">{error}</p>}
              </div>

              <div className="flex flex-col gap-4">
                <Button 
                  onClick={() => handleSearch()} 
                  variant="secondary" 
                  className="w-full py-5"
                  disabled={loading}
                >
                  {loading ? 'მიმდინარეობს ძებნა...' : 'მონაცემების გადამოწმება'}
                </Button>
                
                <div className="flex items-center gap-4 py-2">
                  <div className="flex-1 h-px bg-zinc-100 dark:bg-zinc-800"></div>
                  <span className="text-[9px] font-bold text-zinc-300 dark:text-zinc-600 uppercase tracking-widest">ან</span>
                  <div className="flex-1 h-px bg-zinc-100 dark:bg-zinc-800"></div>
                </div>

                <Button onClick={startScanner} variant="outline" className="w-full py-5 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 flex items-center justify-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                  </svg>
                  QR სკანირება
                </Button>

                <Button onClick={onBack} variant="ghost" className="w-full py-2">
                  დაბრუნება
                </Button>
              </div>
            </>
          )}
        </div>

        <div className="pt-10 flex items-center justify-center gap-10 opacity-30 grayscale dark:opacity-20">
            <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">P2P Verified</div>
            <div className="w-1 h-1 bg-zinc-300 dark:bg-zinc-700 rounded-full"></div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">SSL Secure</div>
            <div className="w-1 h-1 bg-zinc-300 dark:bg-zinc-700 rounded-full"></div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Academic Standard</div>
        </div>
      </div>
    </div>
  );
};
