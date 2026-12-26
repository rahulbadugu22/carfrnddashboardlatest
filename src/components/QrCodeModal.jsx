import React, { useEffect, useMemo, useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import { Download, ExternalLink, FileDown, Layers, Printer, QrCode, X } from 'lucide-react';
import { api } from '../api';
import StickerCardPreview from './StickerCardPreview';

export default function QrCodeModal({ stickerId, stickerIds = null, orderContext = null, onClose }) {
  const seriesIds = useMemo(() => {
    const raw = Array.isArray(stickerIds) && stickerIds.length > 0 ? stickerIds : stickerId ? [stickerId] : [];
    return Array.from(new Set(raw.map((id) => String(id || '').trim()).filter(Boolean)));
  }, [stickerId, stickerIds]);

  const [selectedId, setSelectedId] = useState(stickerId || seriesIds[0] || '');
  const [qrMap, setQrMap] = useState({});
  const [loading, setLoading] = useState(false);
  const [busyAction, setBusyAction] = useState('');
  const [error, setError] = useState('');
  const [readyDownload, setReadyDownload] = useState(null);
  const stickerRef = useRef(null);
  const batchCardRefs = useRef({});

  const triggerBlobDownload = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    setReadyDownload((prev) => {
      if (prev?.url) {
        try { URL.revokeObjectURL(prev.url); } catch {}
      }
      return { url, filename };
    });
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const seriesKey = seriesIds.join('|');

  useEffect(() => {
    if (!seriesIds.length) {
      setSelectedId('');
      setQrMap({});
      return;
    }
    setSelectedId(stickerId && seriesIds.includes(stickerId) ? stickerId : seriesIds[0]);
    let cancelled = false;
    setError('');
    setLoading(true);
    Promise.all(
      seriesIds.map((id) =>
        api.getQrImage(id).then((res) => [id, res])
      )
    )
      .then((entries) => {
        if (cancelled) return;
        const nextMap = {};
        for (const [id, data] of entries) {
          nextMap[id] = data;
        }
        setQrMap(nextMap);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load sticker preview');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [seriesKey, stickerId]);

  if (!seriesIds.length) return null;

  const activeId = selectedId || seriesIds[0];
  const qrData = qrMap[activeId] || null;
  const isMultiSeries = seriesIds.length > 1;
  const allLoaded = seriesIds.every((id) => Boolean(qrMap[id]));
  const filePrefix = (orderContext?.orderId || seriesIds[0] || 'stickers').replace(/[^a-zA-Z0-9_-]/g, '-');

  const handleDownloadStickerPng = async () => {
    if (!stickerRef.current) return;
    setBusyAction('single-png');
    try {
      const canvas = await html2canvas(stickerRef.current, { scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false });
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (blob) triggerBlobDownload(blob, `carfrnd-sticker-${activeId}.png`);
    } finally {
      setBusyAction('');
    }
  };

  const handleDownloadQrOnly = () => {
    if (!qrData?.data_url) return;
    const link = document.createElement('a');
    link.href = qrData.data_url;
    link.download = `carfrnd-qr-${activeId}.png`;
    link.click();
  };

  const handlePrintSingle = async () => {
    if (!stickerRef.current) return;
    setBusyAction('single-print');
    try {
      const canvas = await html2canvas(stickerRef.current, { scale: 3, useCORS: true, backgroundColor: '#ffffff' });
      const imgData = canvas.toDataURL('image/png');
      const win = window.open('', '_blank', 'width=520,height=700');
      if (!win) return;
      win.document.write(`
        <html>
          <head><title>CarFrnd Sticker ${activeId}</title></head>
          <body style="margin:0;padding:28px;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#fff;">
            <img src="${imgData}" style="width:460px;height:auto;" />
          </body>
        </html>
      `);
      win.document.close();
      setTimeout(() => win.print(), 250);
    } finally {
      setBusyAction('');
    }
  };

  const captureSeriesCanvases = async (scale = 2, backgroundColor = '#ffffff') => {
    const captured = [];
    for (const id of seriesIds) {
      const el = batchCardRefs.current[id];
      if (!el) continue;
      const targetEl = el.firstElementChild || el;
      const canvas = await html2canvas(targetEl, {
        scale,
        useCORS: true,
        backgroundColor,
        logging: false,
      });
      if (canvas && canvas.width > 0 && canvas.height > 0) {
        captured.push({ id, item: qrMap[id], canvas });
      }
    }
    return captured;
  };

  const handleDownloadAllPdf = async () => {
    if (!allLoaded) return;
    setBusyAction('all-pdf');
    setError('');
    try {
      const captured = await captureSeriesCanvases(2, '#ffffff');
      if (!captured.length) return;
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });
      const pageWidth = 210;
      const pageHeight = 297;
      const cols = 2;
      const rows = 4;
      const stickersPerPage = cols * rows;
      const cellWidth = 94;
      const cellHeight = 67;
      const gapX = 6;
      const gapY = 4;
      const marginX = (pageWidth - (cols * cellWidth + (cols - 1) * gapX)) / 2;
      const marginY = (pageHeight - (rows * cellHeight + (rows - 1) * gapY)) / 2;

      for (let i = 0; i < captured.length; i += 1) {
        const itemIndexOnPage = i % stickersPerPage;
        if (itemIndexOnPage === 0 && i > 0) {
          pdf.addPage();
        }
        const col = itemIndexOnPage % cols;
        const row = Math.floor(itemIndexOnPage / cols);
        const cellX = marginX + col * (cellWidth + gapX);
        const cellY = marginY + row * (cellHeight + gapY);

        const { canvas } = captured[i];
        const imgData = canvas.toDataURL('image/png');
        const fitScale = Math.min(cellWidth / canvas.width, cellHeight / canvas.height);
        const drawW = canvas.width * fitScale;
        const drawH = canvas.height * fitScale;
        const drawX = cellX + (cellWidth - drawW) / 2;
        const drawY = cellY + (cellHeight - drawH) / 2;

        pdf.setDrawColor(215, 222, 232);
        pdf.setLineWidth(0.2);
        pdf.setLineDashPattern([1.2, 1.2], 0);
        pdf.rect(cellX, cellY, cellWidth, cellHeight);
        pdf.setLineDashPattern([], 0);

        pdf.addImage(imgData, 'PNG', drawX, drawY, drawW, drawH, undefined, 'FAST');
      }

      const pdfBlob = pdf.output('blob');
      triggerBlobDownload(pdfBlob, `carfrnd-${filePrefix}-${seriesIds.length}-stickers.pdf`);
    } catch (err) {
      setError(err.message || 'Failed to export all stickers PDF');
    } finally {
      setBusyAction('');
    }
  };

  const handleDownloadAllZip = async () => {
    if (!allLoaded) return;
    setBusyAction('all-zip');
    setError('');
    try {
      const zip = new JSZip();
      const captured = await captureSeriesCanvases(2, '#ffffff');
      for (const { id, canvas } of captured) {
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
        if (blob) {
          zip.file(`${id}.png`, blob);
        }
      }
      const csvRows = [
        'tag_id,serial_number,order_id,vehicle_reg_number,sector_name,qr_url',
        ...captured.map(({ id, item }) =>
          `"${id}","${item?.serial_number || id}","${orderContext?.orderId || ''}","${item?.vehicle_reg_number || orderContext?.vehicleNo || ''}","${item?.sector_name || ''}","${item?.qr_url || ''}"`
        ),
      ].join('\n');
      zip.file('manifest.csv', csvRows);
      const out = await zip.generateAsync({ type: 'blob' });
      triggerBlobDownload(out, `carfrnd-${filePrefix}-${seriesIds.length}-stickers.zip`);
    } catch (err) {
      setError(err.message || 'Failed to package PNG ZIP');
    } finally {
      setBusyAction('');
    }
  };

  const handlePrintAll = async () => {
    if (!allLoaded) return;
    setBusyAction('all-print');
    setError('');
    try {
      const captured = await captureSeriesCanvases(3, '#ffffff');
      if (!captured.length) return;
      const win = window.open('', '_blank', 'width=880,height=780');
      if (!win) return;
      const imgsHtml = captured
        .map(
          ({ id, canvas }) => `
            <div style="break-inside:avoid;padding:10px;border:1px dashed #CBD5E1;border-radius:10px;text-align:center;">
              <img src="${canvas.toDataURL('image/png')}" style="width:340px;height:auto;display:block;margin:0 auto;" />
              <div style="font-family:monospace;font-size:12px;font-weight:700;color:#0F172A;margin-top:6px;">${id}</div>
            </div>
          `
        )
        .join('');
      win.document.write(`
        <html>
          <head><title>CarFrnd Order ${orderContext?.orderId || ''} Stickers (${seriesIds.length})</title></head>
          <body style="margin:0;padding:24px;background:#fff;">
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(350px,1fr));gap:16px;justify-items:center;">
              ${imgsHtml}
            </div>
          </body>
        </html>
      `);
      win.document.close();
      setTimeout(() => win.print(), 300);
    } catch (err) {
      setError(err.message || 'Failed to prepare multi-sticker print sheet');
    } finally {
      setBusyAction('');
    }
  };

  const activeIdx = Math.max(0, seriesIds.indexOf(activeId));

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        style={{ maxWidth: 620, width: '95vw', maxHeight: '92vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="card-header">
          <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <QrCode size={18} color="#FF2B85" />
            <span>
              {isMultiSeries
                ? `Series (${seriesIds.length} Stickers) • ${activeId}`
                : `Sticker ${activeId}`}
            </span>
            {qrData?.sector_name && <span className="badge badge-info">{qrData.sector_name}</span>}
          </h3>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        {(orderContext?.orderId || orderContext?.vehicleNo || isMultiSeries) && (
          <div
            style={{
              background: '#F8FAFC',
              border: '1px solid #E2E8F0',
              borderRadius: 12,
              padding: '10px 12px',
              marginBottom: 14,
            }}
          >
            {(orderContext?.orderId || orderContext?.vehicleNo) && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                  fontSize: 12,
                  color: '#334155',
                  marginBottom: isMultiSeries ? 8 : 0,
                }}
              >
                <span>
                  {orderContext?.orderId && (
                    <>
                      Order <strong className="mono">{orderContext.orderId}</strong>
                    </>
                  )}
                  {orderContext?.customerName && ` • ${orderContext.customerName}`}
                </span>
                {orderContext?.vehicleNo && (
                  <span
                    className="mono"
                    style={{
                      background: '#EFF6FF',
                      color: '#1D4ED8',
                      border: '1px solid #BFDBFE',
                      padding: '2px 8px',
                      borderRadius: 6,
                      fontWeight: 700,
                      fontSize: 11.5,
                    }}
                  >
                    {orderContext.vehicleNo}
                  </span>
                )}
              </div>
            )}

            {isMultiSeries && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: '#64748B', marginRight: 2 }}>
                  Sticker {activeIdx + 1} of {seriesIds.length}:
                </span>
                {seriesIds.map((id) => {
                  const selected = id === activeId;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSelectedId(id)}
                      className="mono"
                      style={{
                        border: selected ? '1.5px solid #FF2B85' : '1px solid #CBD5E1',
                        background: selected ? '#FFF0F6' : '#FFFFFF',
                        color: selected ? '#BE185D' : '#334155',
                        borderRadius: 8,
                        padding: '4px 10px',
                        fontSize: 11.5,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {id}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {error && <div className="alert alert-error">{error}</div>}
        {loading && !qrData && (
          <div style={{ textAlign: 'center', padding: '28px 0', color: '#64748B', fontSize: 13 }}>
            Loading {isMultiSeries ? `all ${seriesIds.length} stickers in series` : 'sticker'}...
          </div>
        )}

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

            {isMultiSeries && (
              <div
                style={{
                  display: 'flex',
                  gap: 8,
                  justifyContent: 'center',
                  marginTop: 14,
                  flexWrap: 'wrap',
                  padding: '10px 12px',
                  background: '#FFF1F7',
                  border: '1px solid #FBCFE8',
                  borderRadius: 12,
                }}
              >
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={!allLoaded || Boolean(busyAction)}
                  onClick={handleDownloadAllPdf}
                >
                  <FileDown size={14} />{' '}
                  {busyAction === 'all-pdf'
                    ? 'Building All-Stickers PDF...'
                    : `Download All ${seriesIds.length} Stickers (PDF)`}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={!allLoaded || Boolean(busyAction)}
                  onClick={handleDownloadAllZip}
                >
                  <Layers size={14} />{' '}
                  {busyAction === 'all-zip'
                    ? 'Packaging ZIP...'
                    : `Download All PNGs (${seriesIds.length})`}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={!allLoaded || Boolean(busyAction)}
                  onClick={handlePrintAll}
                >
                  <Printer size={14} />{' '}
                  {busyAction === 'all-print' ? 'Preparing...' : `Print All (${seriesIds.length})`}
                </button>
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 12, flexWrap: 'wrap' }}>
              <button
                type="button"
                className={isMultiSeries ? 'btn btn-secondary btn-sm' : 'btn btn-primary btn-sm'}
                disabled={Boolean(busyAction)}
                onClick={handleDownloadStickerPng}
              >
                <Download size={14} /> {isMultiSeries ? `Download ${activeId} PNG` : 'Download Sticker'}
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleDownloadQrOnly}>
                <Download size={14} /> QR Only
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={Boolean(busyAction)}
                onClick={handlePrintSingle}
              >
                <Printer size={14} /> {isMultiSeries ? `Print ${activeId}` : 'Print'}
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

            {readyDownload && (
              <div
                style={{
                  marginTop: 12,
                  padding: '8px 12px',
                  background: '#ECFDF5',
                  border: '1px solid #A7F3D0',
                  borderRadius: 10,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  flexWrap: 'wrap',
                  fontSize: 12,
                  color: '#065F46',
                }}
              >
                <span className="mono" style={{ fontWeight: 700 }}>{readyDownload.filename}</span>
                <a
                  href={readyDownload.url}
                  download={readyDownload.filename}
                  className="btn btn-primary btn-sm"
                  style={{ textDecoration: 'none' }}
                >
                  <Download size={13} /> Tap to Save File
                </a>
              </div>
            )}
          </div>
        )}

        {/* Hidden full series render tree at (0,0) inside 0x0 hidden box for reliable mobile & desktop capture */}
        {isMultiSeries && (
          <div
            aria-hidden="true"
            style={{
              position: 'fixed',
              left: 0,
              top: 0,
              width: 0,
              height: 0,
              overflow: 'hidden',
              pointerEvents: 'none',
              zIndex: -1,
            }}
          >
            <div style={{ width: 540 }}>
              {seriesIds.map((id) => {
                const item = qrMap[id];
                if (!item) return null;
                return (
                  <div
                    key={id}
                    ref={(el) => {
                      if (el) batchCardRefs.current[id] = el;
                      else delete batchCardRefs.current[id];
                    }}
                    style={{ display: 'inline-block' }}
                  >
                    <StickerCardPreview
                      stickerId={item.sticker_id}
                      serialNumber={item.serial_number}
                      sectorName={item.sector_name || 'Smart Tag'}
                      sectorCode={item.sector_code || ''}
                      locationName={item.location_name || ''}
                      qrDataUrl={item.data_url}
                      design={item.design_json}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
