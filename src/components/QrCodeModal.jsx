import React, { useEffect, useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import { Download, ExternalLink, Printer, QrCode, X } from 'lucide-react';
import { api } from '../api';
import StickerCardPreview from './StickerCardPreview';

export default function QrCodeModal({ stickerId, onClose }) {
  const [qrData, setQrData] = useState(null);
  const [error, setError] = useState('');
  const stickerRef = useRef(null);

  useEffect(() => {
    if (!stickerId) return;
    let cancelled = false;
    setError('');
    setQrData(null);
    api
      .getQrImage(stickerId)
      .then((res) => {
        if (!cancelled) setQrData(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [stickerId]);

  if (!stickerId) return null;

  const handleDownloadStickerPng = async () => {
    if (!stickerRef.current) return;
    const canvas = await html2canvas(stickerRef.current, { scale: 3, useCORS: true, backgroundColor: null });
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `carfrnd-sticker-${stickerId}.png`;
    link.click();
  };

  const handleDownloadQrOnly = () => {
    if (!qrData?.data_url) return;
    const link = document.createElement('a');
    link.href = qrData.data_url;
    link.download = `carfrnd-qr-${stickerId}.png`;
    link.click();
  };

  const handlePrint = async () => {
    if (!stickerRef.current) return;
    const canvas = await html2canvas(stickerRef.current, { scale: 3, useCORS: true, backgroundColor: '#ffffff' });
    const imgData = canvas.toDataURL('image/png');
    const win = window.open('', '_blank', 'width=480,height=680');
    if (!win) return;
    win.document.write(`
      <html>
        <head><title>CarFrnd Sticker ${stickerId}</title></head>
        <body style="margin:0;padding:28px;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#fff;">
          <img src="${imgData}" style="width:460px;height:auto;" />
        </body>
      </html>
    `);
    win.document.close();
    setTimeout(() => win.print(), 250);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
        <div className="card-header">
          <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <QrCode size={18} color="#FF2B85" />
            <span>Sticker {stickerId}</span>
            {qrData?.sector_name && (
              <span className="badge badge-info">{qrData.sector_name}</span>
            )}
          </h3>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {qrData && (
          <div style={{ textAlign: 'center' }}>
            <div ref={stickerRef} style={{ display: 'inline-block' }}>
              <StickerCardPreview
                stickerId={qrData.sticker_id}
                serialNumber={qrData.serial_number}
                sectorName={qrData.sector_name || 'Smart Tag'}
                sectorCode={qrData.sector_code || ''}
                locationName={qrData.location_name || ''}
                qrDataUrl={qrData.data_url}
                design={qrData.design_json}
              />
            </div>

            <div style={{ marginTop: 12, fontSize: 12, color: '#475569' }}>
              Scan URL:{' '}
              <span className="mono" style={{ wordBreak: 'break-all', fontWeight: 600 }}>
                {qrData.qr_url}
              </span>
            </div>

            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 16, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleDownloadStickerPng}>
                <Download size={14} /> Download Sticker
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleDownloadQrOnly}>
                <Download size={14} /> QR Only
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handlePrint}>
                <Printer size={14} /> Print
              </button>
              <a
                href={qrData.qr_url}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary btn-sm"
                style={{ textDecoration: 'none' }}
              >
                <ExternalLink size={14} /> Open Scan Page
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
