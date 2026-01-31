
import React, { useMemo, useEffect, useState } from 'react';
import { QuizResults } from '../types';
import Button from './Button';
import { db } from '../services/db';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

interface CertificateProps {
  results: QuizResults;
  onBack: () => void;
}

export function Certificate({ results, onBack }: CertificateProps) {
  const [isDownloading, setIsDownloading] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  // Generate a unique serial number for the user
  // Format: FE-[random_part]-[score_part]
  // random_part is 4 digits, score_part is 3 digits
  const certId = useMemo(() => {
    if (results.certId) return results.certId;
    const randomPart = Math.floor(Math.random() * 9000 + 1000); // 4-digit random number
    const scorePart = results.score.toString().padStart(3, '0'); // 3-digit score
    return `FE-${randomPart}-${scorePart}`;
  }, [results.score, results.certId]);

  // Save to DB on mount if it's a new generation (not from verification portal)
  useEffect(() => {
    if (!results.certId) {
      db.saveCertificate(certId, {
        ...results,
        certId: certId
      });
    }
  }, [certId, results]);

  // Generate shareable URL with encoded data
  const shareUrl = useMemo(() => {
    const data = {
      userName: results.userName,
      score: results.score,
      date: results.date,
      passed: results.passed,
      totalQuestions: results.totalQuestions,
      certId: certId
    };
    const encoded = btoa(JSON.stringify(data));
    const baseUrl = window.location.origin + window.location.pathname;
    return `${baseUrl}?v=${encoded}`;
  }, [results, certId]);

  // QR Code generator URL (using free QR server)
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(shareUrl)}&color=6488ff&bgcolor=0a0a14`;

  const handleDownloadPDF = async () => {
    const element = document.getElementById('certificate-print-area');
    if (!element) return;

    setIsDownloading(true);
    try {
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#0a0a14',
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'px',
        format: [1000, 700]
      });
      
      pdf.addImage(imgData, 'PNG', 0, 0, 1000, 700);
      pdf.save(`certificate-${results.userName.replace(/\s+/g, '-')}-${certId}.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('სერტიფიკატის გენერირებისას დაფიქსირდა შეცდომა.');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-10 py-16 px-4 animate-in fade-in zoom-in duration-700 bg-zinc-950 min-h-screen transition-colors duration-500">
      <div 
        id="certificate-print"
        className="certificate-container"
      >
        <div className="certificate-body" id="certificate-print-area">
            <div className="bg-texture"></div>
            
            <div className="corner corner-tl"></div>
            <div className="corner corner-tr"></div>
            <div className="corner corner-bl"></div>
            <div className="corner corner-br"></div>

            <div className="cert-content">
                <div className="logo-section">
                    <div className="logo-icon">
                        <svg viewBox="0 0 24 24">
                            <path d="M12 2L2 7v10l10 5 10-5V7L12 2zm0 2.5L18.5 7 12 9.5 5.5 7 12 4.5zM4 8.5l7 3.5v7.5l-7-3.5v-7.5zm9 11v-7.5l7-3.5v7.5l-7 3.5z"/>
                        </svg>
                    </div>
                    <div className="logo-text">Codezero</div>
                </div>

                <h1 className="cert-main-title">CERTIFICATE</h1>
                <p className="cert-sub-text">OF ACHIEVEMENT</p>

                <div className="recipient-line">
                    This is to certify that <br />
                    <span className="recipient-name">{results.userName}</span> <br />
                    has successfully completed the requirements for the <br />
                    <span className="program-name">Web Development Professional Certification</span><br />
                    awarded by <span className="org-name text-zinc-300">Web Academy Georgia</span>.
                </div>

                <div className="training-section">
                    <div className="training-title">CURRICULUM COMPETENCIES</div>
                    <div className="training-list">
                        HTML5 Semantics • Advanced CSS Flex/Grid • JavaScript ES2024+ Core<br />
                        React State Management • Responsive Design Patterns • API Integration<br />
                        Web Accessibility Standards • Performance Optimization
                    </div>
                </div>

                <div className="recognition-container">
                    <div className="recognition">
                        Verification of technical proficiency and academic excellence in modern web technologies. 
                        Issued upon completion of a comprehensive 100-question rigorous examination.
                    </div>
                    
                    <div className="qr-box">
                        <img src={qrCodeUrl} alt="Verification QR Code" className="qr-code-img" />
                        <div className="qr-details">
                          <p className="qr-label">Scan to Verify Authenticity</p>
                          <p className="qr-info-text">ID: {certId}</p>
                          <p className="qr-info-text">Name: {results.userName}</p>
                        </div>
                    </div>
                </div>

                <div className="cert-footer">
                    <div className="signature-block">
                        <div className="sig-value">{results.date}</div>
                        <div className="sig-label">Date of Issue</div>
                    </div>
                    <div className="signature-block">
                        <div className="sig-value">დავით უგულავა</div>
                        <div className="sig-label">Academic Director</div>
                    </div>
                </div>

                <div className="cert-number-label">Official Certificate No. <span className="font-mono text-[#6488ff]">{certId}</span></div>
            </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 justify-center no-print max-w-2xl">
        <Button 
          onClick={handleDownloadPDF} 
          variant="secondary" 
          className="px-8 flex-1 sm:flex-none"
          disabled={isDownloading}
        >
          {isDownloading ? 'მუშავდება...' : 'PDF ჩამოტვირთვა'}
        </Button>
        <Button onClick={handlePrint} variant="outline" className="px-8 flex-1 sm:flex-none border-white/20 text-white hover:bg-white hover:text-black">
          ბეჭდვა
        </Button>
        <Button onClick={() => {
            navigator.clipboard.writeText(shareUrl);
            alert('ბმული დაკოპირებულია! შეგიძლიათ გააზიაროთ სერტიფიკატი.');
        }} variant="outline" className="px-8 flex-1 sm:flex-none">
          ბმულის კოპირება
        </Button>
        <Button onClick={onBack} variant="ghost" className="px-8 text-zinc-400 flex-1 sm:flex-none">
          მთავარზე დაბრუნება
        </Button>
      </div>

      <style>{`
        .certificate-container {
            width: 1000px;
            max-width: 100%;
            height: 700px;
            padding: 0;
            display: flex;
            justify-content: center;
            align-items: center;
        }

        .certificate-body {
            width: 1000px;
            height: 700px;
            background: linear-gradient(135deg, #0d0d1a 0%, #0a0a14 40%, #0f0d18 70%, #08080f 100%);
            position: relative;
            overflow: hidden;
            border: 1px solid rgba(100, 100, 255, 0.3);
            display: flex;
            flex-direction: column;
            box-shadow: 0 40px 100px rgba(0,0,0,0.5);
        }

        .bg-texture {
            position: absolute;
            top: 0; left: 0; right: 0; bottom: 0;
            background: 
                radial-gradient(ellipse at 0% 0%, rgba(100, 120, 255, 0.08) 0%, transparent 50%),
                radial-gradient(ellipse at 100% 100%, rgba(180, 100, 255, 0.06) 0%, transparent 50%),
                radial-gradient(ellipse at 100% 0%, rgba(80, 100, 200, 0.04) 0%, transparent 40%),
                radial-gradient(ellipse at 0% 100%, rgba(150, 80, 220, 0.04) 0%, transparent 40%);
            pointer-events: none;
        }

        .corner {
            position: absolute;
            width: 80px;
            height: 80px;
            pointer-events: none;
        }

        .corner-tl { top: 15px; left: 15px; border-left: 3px solid rgba(100, 140, 255, 0.5); border-top: 3px solid rgba(100, 140, 255, 0.5); }
        .corner-tr { top: 15px; right: 15px; border-right: 3px solid rgba(100, 140, 255, 0.5); border-top: 3px solid rgba(100, 140, 255, 0.5); }
        .corner-bl { bottom: 15px; left: 15px; border-left: 3px solid rgba(100, 140, 255, 0.5); border-bottom: 3px solid rgba(100, 140, 255, 0.5); }
        .corner-br { bottom: 15px; right: 15px; border-right: 3px solid rgba(100, 140, 255, 0.5); border-bottom: 3px solid rgba(100, 140, 255, 0.5); }

        .cert-content {
            position: relative;
            z-index: 10;
            height: 100%;
            padding: 40px 60px;
            display: flex;
            flex-direction: column;
            align-items: center;
            text-align: center;
        }

        .logo-section { display: flex; align-items: center; gap: 12px; margin-bottom: 15px; }
        .logo-icon { width: 45px; height: 45px; background: linear-gradient(135deg, #6488ff 0%, #a855f7 100%); display: flex; align-items: center; justify-content: center; border-radius: 8px; box-shadow: 0 4px 15px rgba(100, 136, 255, 0.3); }
        .logo-icon svg { width: 28px; height: 28px; fill: #ffffff; }
        .logo-text { font-family: 'Montserrat', sans-serif; font-weight: 800; font-size: 24px; color: #ffffff; letter-spacing: 1px; }

        .cert-main-title {
            font-family: 'Montserrat', sans-serif;
            font-weight: 800;
            font-size: 68px;
            color: #ffffff;
            letter-spacing: 8px;
            text-transform: uppercase;
            margin-bottom: 0px;
            line-height: 1;
        }
        
        .cert-sub-text {
            font-family: 'Montserrat', sans-serif;
            font-weight: 400;
            font-size: 14px;
            color: #6488ff;
            letter-spacing: 12px;
            text-transform: uppercase;
            margin-bottom: 30px;
        }

        .recipient-line { font-family: 'Open Sans', sans-serif; font-size: 18px; color: #d0d2d8; margin-bottom: 30px; line-height: 1.8; }
        .recipient-name { font-family: 'Montserrat', sans-serif; font-weight: 700; color: #6488ff; font-size: 32px; display: inline-block; padding: 10px 0; border-bottom: 1px solid rgba(100, 136, 255, 0.3); margin: 5px 0; }
        .program-name { font-family: 'Montserrat', sans-serif; font-weight: 600; color: #ffffff; }

        .training-section { margin-bottom: 30px; padding: 15px; background: rgba(255,255,255,0.02); border-radius: 4px; width: 100%; max-width: 800px; }
        .training-title { font-family: 'Montserrat', sans-serif; font-weight: 700; font-size: 12px; color: #6488ff; margin-bottom: 10px; letter-spacing: 2px; }
        .training-list { font-family: 'Open Sans', sans-serif; font-size: 13px; color: #a8b0b8; line-height: 1.8; }

        .recognition-container {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 40px;
            width: 100%;
            max-width: 850px;
            margin-bottom: 35px;
            text-align: left;
        }

        .recognition {
            font-family: 'Open Sans', sans-serif;
            font-size: 13px;
            color: #8a8d95;
            line-height: 1.6;
            flex: 1;
            padding-right: 30px;
            border-right: 1px solid rgba(100, 136, 255, 0.1);
        }

        .qr-box {
            display: flex;
            align-items: center;
            gap: 15px;
            background: rgba(255,255,255,0.03);
            padding: 12px;
            border-radius: 8px;
            border: 1px solid rgba(100, 136, 255, 0.15);
        }

        .qr-code-img {
            width: 85px;
            height: 85px;
            border-radius: 4px;
            background: white;
            padding: 2px;
        }

        .qr-details {
            display: flex;
            flex-direction: column;
            gap: 2px;
        }

        .qr-label {
            font-size: 10px;
            text-transform: uppercase;
            letter-spacing: 1px;
            color: #6488ff;
            font-weight: 800;
            margin-bottom: 4px;
        }

        .qr-info-text {
            font-size: 10px;
            color: #d0d2d8;
            font-family: 'Fira GO', sans-serif;
            white-space: nowrap;
        }

        .cert-footer {
            margin-top: auto;
            width: 100%;
            display: flex;
            justify-content: space-around;
            align-items: flex-end;
            max-width: 800px;
        }

        .signature-block { text-align: center; }
        .sig-value { font-family: 'Montserrat', sans-serif; font-size: 18px; color: #ffffff; padding-bottom: 8px; border-bottom: 1px solid rgba(100, 136, 255, 0.4); min-width: 180px; margin-bottom: 8px; }
        .sig-label { font-family: 'Open Sans', sans-serif; font-size: 12px; color: #6a6d75; }

        .cert-number-label { position: absolute; bottom: 15px; left: 50%; transform: translateX(-50%); font-family: 'Open Sans', sans-serif; font-size: 11px; color: #4a4d5a; letter-spacing: 1px; }

        @media print {
            @page { size: landscape; margin: 0; }
            body { background: #000 !important; margin: 0; padding: 0; -webkit-print-color-adjust: exact; }
            .no-print { display: none !important; }
            .certificate-container { 
              width: 1000px; 
              height: 700px; 
              margin: 0; 
              padding: 0;
              position: fixed;
              top: 0;
              left: 0;
            }
            .certificate-body { border: none !important; box-shadow: none !important; }
            .bg-texture { opacity: 0.5; }
        }
      `}</style>
    </div>
  );
}
