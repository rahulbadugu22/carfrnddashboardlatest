import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import QRCode from 'qrcode';
import {
  Building2,
  Check,
  Download,
  Edit2,
  FileSpreadsheet,
  Layers,
  Palette,
  Plus,
  QrCode,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Tag,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { api } from '../api';
import QrCodeModal from '../components/QrCodeModal';
import StickerCardPreview, {
  DEFAULT_QR_DESIGN,
  DESIGN_COLOR_FIELDS,
  DESIGN_PRESETS,
  LAYOUT_TEMPLATES,
} from '../components/StickerCardPreview';

function slugToCode(name) {
  const words = String(name || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, '')
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return words.map((w) => w[0]).join('').slice(0, 6);
  }
  return (words[0] || 'SEC').slice(0, 4);
}

export default function QrStickersPage() {
  const [stickers, setStickers] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Filters & pagination for inventory table
  const [statusFilter, setStatusFilter] = useState('');
  const [sectorFilter, setSectorFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalStickers, setTotalStickers] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Unified Sector-based Generator state
  const [selectedSectorId, setSelectedSectorId] = useState('');
  const [locationName, setLocationName] = useState('');
  const [apartmentId, setApartmentId] = useState('');
  const [quantity, setQuantity] = useState(10);
  const [generating, setGenerating] = useState(false);
  const [generatedBatch, setGeneratedBatch] = useState([]);
  const [exporting, setExporting] = useState('');
  const [exportProgress, setExportProgress] = useState('');
  const [exportError, setExportError] = useState('');
  const [readyDownload, setReadyDownload] = useState(null);

  // Dynamic Sticker Design Studio state
  const [design, setDesign] = useState(DEFAULT_QR_DESIGN);
  const [designTab, setDesignTab] = useState('copy'); // 'copy' | 'colors'
  const [activeColorKey, setActiveColorKey] = useState('headerBgColor');
  const [savingDesign, setSavingDesign] = useState(false);
  const [previewQrUrl, setPreviewQrUrl] = useState('');

  // Sector Add/Edit Modal
  const [sectorModalOpen, setSectorModalOpen] = useState(false);
  const [editingSector, setEditingSector] = useState(null);
  const [sectorForm, setSectorForm] = useState({
    name: '',
    code: '',
    description: '',
    accent_color: '#1E3A8A',
    default_tagline: '',
    sticker_price: 450,
    mrp: 799,
    b2b_price: 25,
    gst_rate: 0,
    gst_enabled: false,
    gst_inclusive: true,
    delivery_fee: 0,
    bulk_discount_qty: 0,
    bulk_discount_percent: 0,
    fields_json: [],
  });
  const [savingSector, setSavingSector] = useState(false);

  // Preview modal & Reassign modal
  const [activeQr, setActiveQr] = useState(null);
  const [reassignSticker, setReassignSticker] = useState(null);
  const [reassignReset, setReassignReset] = useState(true);
  const [reassignForm, setReassignForm] = useState({
    full_name: '',
    phone: '',
    emergency_contact: '',
    apartment_id: '',
    block: '',
    flat_number: '',
    vehicle_reg_number: '',
    vehicle_make: '',
    vehicle_model: '',
  });

  const batchCardsRef = useRef(null);
  const exportCardsRef = useRef(null);
  const batchSectionRef = useRef(null);

  // Batch History & Bulk Regeneration state
  const [batches, setBatches] = useState([]);
  const [batchSearch, setBatchSearch] = useState('');
  const [batchActionId, setBatchActionId] = useState('');
  const [regenTargetBatch, setRegenTargetBatch] = useState(null);
  const [regenMode, setRegenMode] = useState('same_series'); // 'same_series' | 'new_batch'
  const [regenCount, setRegenCount] = useState(10);
  const [regenUseCurrentDesign, setRegenUseCurrentDesign] = useState(true);

  const selectedSector = useMemo(
    () => sectors.find((s) => String(s.id) === String(selectedSectorId)) || sectors[0] || null,
    [sectors, selectedSectorId],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [qrData, sectorData, aptData, designData, batchData] = await Promise.all([
        api.getQrStickers({ status: statusFilter, sector_id: sectorFilter, search, page, limit: 100 }),
        api.getSectors(),
        api.getApartments(),
        api.getQrDesign(),
        api.getQrBatches({ sector_id: sectorFilter, search: batchSearch, limit: 50 }).catch(() => ({ batches: [] })),
      ]);
      const sectorList = sectorData.sectors || [];
      setStickers(qrData.stickers || []);
      setTotalStickers(Number(qrData.total ?? (qrData.stickers || []).length));
      setTotalPages(Number(qrData.totalPages || 1));
      setSectors(sectorList);
      setApartments(aptData.apartments || []);
      setBatches(batchData.batches || []);
      if (designData?.design) {
        setDesign({ ...DEFAULT_QR_DESIGN, ...designData.design });
      }
      setSelectedSectorId((prev) => {
        if (prev && sectorList.some((s) => String(s.id) === String(prev))) return prev;
        return sectorList[0] ? String(sectorList[0].id) : '';
      });
    } catch (err) {
      setError(err.message || 'Failed to load QR studio data');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, sectorFilter, search, page, batchSearch]);

  useEffect(() => {
    const t = setTimeout(loadData, 180);
    return () => clearTimeout(t);
  }, [loadData]);

  // Live preview QR regeneration on sector or QR color change
  const sampleTagId = useMemo(() => {
    const code = selectedSector?.code || 'APT';
    const nextNum = Number(selectedSector?.total_stickers || 0) + 1;
    return `CF-${code}-${String(nextNum).padStart(6, '0')}`;
  }, [selectedSector]);
  const sampleSerialNumber = sampleTagId;

  useEffect(() => {
    let cancelled = false;
    const publicBase = (import.meta.env.VITE_PUBLIC_WEBSITE_URL || 'http://localhost:5175').replace(/\/$/, '');
    const targetUrl = `${publicBase}/qr/${sampleTagId}`;
    QRCode.toDataURL(targetUrl, {
      width: 360,
      margin: 1,
      errorCorrectionLevel: 'H',
      color: {
        dark: design.qrCodeColor || '#0F172A',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (!cancelled) setPreviewQrUrl(url);
      })
      .catch(() => { });
    return () => {
      cancelled = true;
    };
  }, [sampleTagId, design.qrCodeColor]);

  const handleSaveDesign = async () => {
    setSavingDesign(true);
    setError('');
    setNotice('');
    try {
      const res = await api.saveQrDesign(design);
      if (res?.design) {
        setDesign({ ...DEFAULT_QR_DESIGN, ...res.design });
      }
      setNotice('Dynamic sticker design saved as the default template.');
    } catch (err) {
      setError(err.message || 'Failed to save design');
    } finally {
      setSavingDesign(false);
    }
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!selectedSector) {
      setError('Please create or select a sector first.');
      return;
    }
    setGenerating(true);
    setError('');
    setNotice('');
    try {
      const aptObj = apartments.find((a) => String(a.id) === String(apartmentId));
      const resolvedLocation = locationName.trim() || aptObj?.name || '';
      const res = await api.generateQrs({
        sector_id: Number(selectedSector.id),
        count: Number(quantity) || 1,
        location_name: resolvedLocation,
        apartment_id: apartmentId ? Number(apartmentId) : undefined,
        design_config: design,
      });
      const created = res.stickers || [];
      setGeneratedBatch(created);
      setNotice(
        `Generated ${created.length} QR tag${created.length === 1 ? '' : 's'} under ${selectedSector.name} (${created[0]?.sticker_id || ''} - ${created[created.length - 1]?.sticker_id || ''}).`,
      );
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to generate QR stickers');
    } finally {
      setGenerating(false);
    }
  };

  const mapFieldsForEditor = (arr) =>
    (Array.isArray(arr) ? arr : []).map((f, idx) => ({
      key: f.key || `field_${idx + 1}`,
      label: f.label || '',
      type: f.type || 'text',
      placeholder: f.placeholder || '',
      optionsText: Array.isArray(f.options) ? f.options.join(', ') : String(f.options || ''),
      required: Boolean(f.required),
    }));

  const mapFieldsForApi = (arr) =>
    (Array.isArray(arr) ? arr : [])
      .filter((f) => String(f.label || '').trim())
      .map((f, idx) => ({
        key:
          String(f.key || f.label)
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '_')
            .replace(/^_+|_+$/g, '') || `field_${idx + 1}`,
        label: String(f.label).trim(),
        type: f.type || 'text',
        placeholder: String(f.placeholder || '').trim(),
        options:
          f.type === 'select'
            ? String(f.optionsText || '')
              .split(',')
              .map((o) => o.trim())
              .filter(Boolean)
            : [],
        required: Boolean(f.required),
      }));

  const openAddSectorModal = () => {
    setEditingSector(null);
    setSectorForm({
      name: '',
      code: '',
      description: '',
      accent_color: '#1E3A8A',
      default_tagline: '',
      sticker_price: 0,
      mrp: 0,
      b2b_price: 25,
      gst_rate: 0,
      gst_enabled: false,
      gst_inclusive: true,
      delivery_fee: 0,
      bulk_discount_qty: 0,
      bulk_discount_percent: 0,
      fields_json: [
        { key: 'site_name', label: 'Site / Location Name', type: 'text', placeholder: 'Enter branch or facility name', optionsText: '', required: true },
        { key: 'zone_bay', label: 'Parking Zone / Floor', type: 'select', placeholder: 'Select Zone', optionsText: 'Ground Level, Basement 1, Basement 2, Open Lot', required: false },
      ],
    });
    setSectorModalOpen(true);
  };

  const openEditSectorModal = (sector) => {
    setEditingSector(sector);
    setSectorForm({
      name: sector.name || '',
      code: sector.code || '',
      description: sector.description || '',
      accent_color: sector.accent_color || '#1E3A8A',
      default_tagline: sector.default_tagline || '',
      sticker_price: Number(sector.sticker_price ?? 0),
      mrp: Number(sector.mrp ?? 0),
      b2b_price: Number(sector.b2b_price ?? 25),
      gst_rate: Number(sector.gst_rate ?? 0),
      gst_enabled: Boolean(sector.gst_enabled),
      gst_inclusive: sector.gst_inclusive !== false,
      delivery_fee: Number(sector.delivery_fee ?? 0),
      bulk_discount_qty: Number(sector.bulk_discount_qty ?? 0),
      bulk_discount_percent: Number(sector.bulk_discount_percent ?? 0),
      fields_json: mapFieldsForEditor(sector.fields_json),
    });
    setSectorModalOpen(true);
  };

  const addSectorFieldRow = () => {
    setSectorForm((prev) => ({
      ...prev,
      fields_json: [
        ...(prev.fields_json || []),
        { key: '', label: '', type: 'text', placeholder: '', optionsText: '', required: false },
      ],
    }));
  };

  const updateSectorFieldRow = (index, patch) => {
    setSectorForm((prev) => {
      const next = [...(prev.fields_json || [])];
      next[index] = { ...next[index], ...patch };
      return { ...prev, fields_json: next };
    });
  };

  const removeSectorFieldRow = (index) => {
    setSectorForm((prev) => ({
      ...prev,
      fields_json: (prev.fields_json || []).filter((_, i) => i !== index),
    }));
  };

  const moveSectorFieldRow = (index, dir) => {
    setSectorForm((prev) => {
      const next = [...(prev.fields_json || [])];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, fields_json: next };
    });
  };

  const handleSaveSector = async (e) => {
    e.preventDefault();
    setSavingSector(true);
    setError('');
    setNotice('');
    const preparedFields = mapFieldsForApi(sectorForm.fields_json);
    const pricingPayload = {
      sticker_price: Number(sectorForm.sticker_price) || 0,
      mrp: Number(sectorForm.mrp) || 0,
      b2b_price: Number(sectorForm.b2b_price) || 0,
      gst_rate: Number(sectorForm.gst_rate ?? 0),
      gst_enabled: Boolean(sectorForm.gst_enabled),
      gst_inclusive: Boolean(sectorForm.gst_inclusive),
      delivery_fee: Number(sectorForm.delivery_fee || 0),
      bulk_discount_qty: Number.parseInt(String(sectorForm.bulk_discount_qty || 0), 10) || 0,
      bulk_discount_percent: Number(sectorForm.bulk_discount_percent || 0),
    };
    try {
      if (editingSector) {
        await api.updateSector(editingSector.id, {
          name: sectorForm.name,
          description: sectorForm.description,
          accent_color: sectorForm.accent_color,
          default_tagline: sectorForm.default_tagline,
          ...pricingPayload,
          fields_json: preparedFields,
        });
        setNotice(`Updated sector "${sectorForm.name}" (₹${pricingPayload.sticker_price}/tag, ${preparedFields.length} field(s)).`);
      } else {
        const res = await api.createSector({
          ...sectorForm,
          ...pricingPayload,
          fields_json: preparedFields,
        });
        if (res?.sector?.id) {
          setSelectedSectorId(String(res.sector.id));
        }
        setNotice(`Added new sector "${res?.sector?.name || sectorForm.name}" (${res?.sector?.code || sectorForm.code}) with ${preparedFields.length} form field(s).`);
      }
      setSectorModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to save sector');
    } finally {
      setSavingSector(false);
    }
  };

  const handleDeleteSector = async (sector) => {
    if (!window.confirm(`Delete sector "${sector.name}" (${sector.code})? Only sectors with 0 stickers can be deleted.`)) {
      return;
    }
    setError('');
    setNotice('');
    try {
      await api.deleteSector(sector.id);
      setNotice(`Deleted sector "${sector.name}".`);
      if (String(selectedSectorId) === String(sector.id)) {
        setSelectedSectorId('');
      }
      await loadData();
    } catch (err) {
      setError(err.message || 'Cannot delete sector');
    }
  };

  const handleToggleStatus = async (sticker) => {
    setError('');
    setNotice('');
    try {
      if (sticker.status === 'active') {
        await api.deactivateQr(sticker.sticker_id);
        setNotice(`Deactivated QR sticker ${sticker.sticker_id}.`);
      } else {
        await api.activateQr(sticker.sticker_id);
        setNotice(`Re-activated QR sticker ${sticker.sticker_id}.`);
      }
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const openReassign = (sticker) => {
    setReassignSticker(sticker);
    setReassignReset(true);
    setReassignForm({
      full_name: sticker.customer_name || sticker.full_name || '',
      phone: sticker.customer_phone || sticker.phone || '',
      emergency_contact: sticker.emergency_contact || '',
      apartment_id: sticker.apartment_id || apartments[0]?.id || '',
      block: sticker.block || '',
      flat_number: sticker.flat_number || '',
      vehicle_reg_number: sticker.vehicle_reg_number || '',
      vehicle_make: sticker.vehicle_make || '',
      vehicle_model: sticker.vehicle_model || '',
    });
  };

  const handleReassignSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.reassignQr(
        reassignSticker.sticker_id,
        reassignReset ? { reset: true } : { reset: false, ...reassignForm },
      );
      setReassignSticker(null);
      setNotice(`Updated owner assignment for ${reassignSticker.sticker_id}.`);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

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

  const waitForContainerImages = async (rootEl) => {
    if (!rootEl) return;
    const imgs = Array.from(rootEl.querySelectorAll('img'));
    await Promise.all(
      imgs.map((img) => {
        if (img.complete && img.naturalWidth > 0) return Promise.resolve();
        return new Promise((resolve) => {
          const timer = setTimeout(resolve, 1500);
          const done = () => {
            clearTimeout(timer);
            resolve();
          };
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
        });
      })
    );
  };

  // Export helpers for the generated batch
  const handleDownloadBatchCsv = () => {
    if (!generatedBatch.length) return;
    setExportError('');
    const headers = ['tag_id', 'serial_number', 'sector_name', 'sector_code', 'location_name', 'status', 'qr_url'];
    const rows = generatedBatch.map((s) => [
      s.sticker_id,
      s.serial_number || '',
      s.sector_name || '',
      s.sector_code || '',
      s.location_name || '',
      s.status || 'pending',
      s.qr_url || `${window.location.origin}/scan/${s.sticker_id}`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    triggerBlobDownload(blob, `carfrnd-${(generatedBatch[0]?.sector_code || 'QR').toLowerCase()}-batch.csv`);
  };

  const handleDownloadBatchPdf = async (paperFormat = 'a4') => {
    const containerEl = exportCardsRef.current || batchCardsRef.current;
    if (!generatedBatch.length || !containerEl) return;
    const isA3 = paperFormat === 'a3';
    setExporting(isA3 ? 'pdf-a3' : 'pdf-a4');
    setExportError('');
    setExportProgress(`0/${generatedBatch.length}`);
    try {
      await waitForContainerImages(containerEl);
      const cards = Array.from(containerEl.querySelectorAll('[data-batch-card="true"]'));
      if (!cards.length) {
        throw new Error('Sticker cards are still rendering. Please try again.');
      }
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: isA3 ? 'a3' : 'a4',
      });
      const pageWidth = isA3 ? 297 : 210;
      const pageHeight = isA3 ? 420 : 297;
      const cols = isA3 ? 3 : 2;
      const rows = isA3 ? 5 : 4; // 15/page (3 per row x 5) on A3, 8/page (2 per row x 4) on A4
      const stickersPerPage = cols * rows;
      const cellWidth = isA3 ? 90 : 94;
      const cellHeight = isA3 ? 66 : 67;
      const gapX = 6;
      const gapY = isA3 ? 6 : 4;
      const marginX = (pageWidth - (cols * cellWidth + (cols - 1) * gapX)) / 2;
      const marginY = (pageHeight - (rows * cellHeight + (rows - 1) * gapY)) / 2;

      for (let i = 0; i < cards.length; i += 1) {
        setExportProgress(`${i + 1}/${cards.length}`);
        const itemIndexOnPage = i % stickersPerPage;
        if (itemIndexOnPage === 0 && i > 0) {
          pdf.addPage();
        }
        const col = itemIndexOnPage % cols;
        const row = Math.floor(itemIndexOnPage / cols);
        const cellX = marginX + col * (cellWidth + gapX);
        const cellY = marginY + row * (cellHeight + gapY);

        const targetEl = cards[i].firstElementChild || cards[i];
        const canvas = await html2canvas(targetEl, {
          scale: 2,
          useCORS: true,
          backgroundColor: '#ffffff',
          logging: false,
        });
        if (!canvas || canvas.width === 0 || canvas.height === 0) {
          throw new Error(`Sticker #${i + 1} could not be rendered.`);
        }
        const imgData = canvas.toDataURL('image/png');
        const fitScale = Math.min(cellWidth / canvas.width, cellHeight / canvas.height);
        const drawW = canvas.width * fitScale;
        const drawH = canvas.height * fitScale;
        const drawX = cellX + (cellWidth - drawW) / 2;
        const drawY = cellY + (cellHeight - drawH) / 2;

        // Subtle dashed cut guides aligned evenly to sheet grid
        pdf.setDrawColor(215, 222, 232);
        pdf.setLineWidth(0.2);
        pdf.setLineDashPattern([1.2, 1.2], 0);
        pdf.rect(cellX, cellY, cellWidth, cellHeight);
        pdf.setLineDashPattern([], 0);

        pdf.addImage(imgData, 'PNG', drawX, drawY, drawW, drawH, undefined, 'FAST');
      }
      const filename = `carfrnd-${(generatedBatch[0]?.sector_code || 'QR').toLowerCase()}-${paperFormat}-sheet.pdf`;
      const pdfBlob = pdf.output('blob');
      triggerBlobDownload(pdfBlob, filename);
    } catch (err) {
      const msg = err?.message || 'Failed to export PDF';
      setExportError(msg);
      setError(msg);
    } finally {
      setExporting('');
      setExportProgress('');
    }
  };

  const handleDownloadBatchZip = async () => {
    const containerEl = exportCardsRef.current || batchCardsRef.current;
    if (!generatedBatch.length || !containerEl) return;
    setExporting('zip');
    setExportError('');
    setExportProgress(`0/${generatedBatch.length}`);
    try {
      await waitForContainerImages(containerEl);
      const zip = new JSZip();
      const cards = Array.from(containerEl.querySelectorAll('[data-batch-card="true"]'));
      if (!cards.length) {
        throw new Error('Sticker cards are still rendering. Please try again.');
      }
      for (let i = 0; i < cards.length; i += 1) {
        setExportProgress(`${i + 1}/${cards.length}`);
        const item = generatedBatch[i];
        const targetEl = cards[i].firstElementChild || cards[i];
        const canvas = await html2canvas(targetEl, { scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false });
        if (!canvas || canvas.width === 0 || canvas.height === 0) {
          throw new Error(`Sticker #${i + 1} could not be rendered.`);
        }
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
        if (blob) {
          zip.file(`${item.sticker_id}_${item.serial_number || 'sticker'}.png`, blob);
        }
      }
      const csvRows = [
        'tag_id,serial_number,sector_name,sector_code,location_name,qr_url',
        ...generatedBatch.map((s) => `"${s.sticker_id}","${s.serial_number || ''}","${s.sector_name || ''}","${s.sector_code || ''}","${s.location_name || ''}","${s.qr_url || ''}"`),
      ].join('\n');
      zip.file('manifest.csv', csvRows);
      const out = await zip.generateAsync({ type: 'blob' });
      triggerBlobDownload(out, `carfrnd-${(generatedBatch[0]?.sector_code || 'QR').toLowerCase()}-pack.zip`);
    } catch (err) {
      const msg = err?.message || 'Failed to export ZIP';
      setExportError(msg);
      setError(msg);
    } finally {
      setExporting('');
      setExportProgress('');
    }
  };

  // Support deep link ?sector_id=...
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sid = params.get('sector_id');
    if (sid) {
      setSectorFilter(sid);
      setSelectedSectorId(sid);
    }
  }, []);

  const totals = useMemo(() => {
    const totalAll = sectors.reduce((acc, s) => acc + Number(s.total_stickers || 0), 0);
    const activeAll = sectors.reduce((acc, s) => acc + Number(s.active_stickers || 0), 0);
    const pendingAll = sectors.reduce((acc, s) => acc + Number(s.pending_stickers || 0), 0);
    return {
      total: totalAll || stickers.length,
      active: activeAll,
      pending: pendingAll,
      filtered: stickers.length,
      sectorsCount: sectors.length,
    };
  }, [stickers, sectors]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Header */}
      <div className="card-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 25, fontWeight: 800 }}>QR Code &amp; Sector Studio</h1>
          <p style={{ margin: '4px 0 0', color: '#64748B', fontSize: 14 }}>
            Unified sector-based QR generator with automatic Tag IDs, Serial Numbers, and live sticker design.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={loadData}>
            <RefreshCw size={15} /> Refresh
          </button>
          <button type="button" className="btn btn-primary" onClick={openAddSectorModal}>
            <Plus size={15} /> Add Sector
          </button>
        </div>
      </div>

      {/* KPI Strip (4 side-by-side cards using .kpi-grid / .kpi-card) */}
      <div className="kpi-grid" style={{ marginBottom: 0 }}>
        <div className="kpi-card">
          <div className="kpi-icon-row">
            <div className="kpi-label">Active Sectors</div>
            <div className="kpi-icon" style={{ background: '#EFF6FF', color: '#2563EB' }}>
              <Layers size={18} />
            </div>
          </div>
          <div className="kpi-value">{totals.sectorsCount}</div>
          <div style={{ fontSize: 12.5, color: '#64748B' }}>Deployment categories</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-row">
            <div className="kpi-label">Total Stickers</div>
            <div className="kpi-icon" style={{ background: '#FFF0F6', color: '#FF2B85' }}>
              <Tag size={18} />
            </div>
          </div>
          <div className="kpi-value">{totals.total}</div>
          <div style={{ fontSize: 12.5, color: '#64748B' }}>
            {totals.filtered !== totals.total ? `${totals.filtered} matching filter` : 'Across all sectors'}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-row">
            <div className="kpi-label">Active / Linked Tags</div>
            <div className="kpi-icon" style={{ background: '#ECFDF5', color: '#10B981' }}>
              <QrCode size={18} />
            </div>
          </div>
          <div className="kpi-value" style={{ color: '#059669' }}>{totals.active}</div>
          <div style={{ fontSize: 12.5, color: '#64748B' }}>OTP verified &amp; linked to vehicle</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-row">
            <div className="kpi-label">Generated / Unassigned</div>
            <div className="kpi-icon" style={{ background: '#FFFBEB', color: '#D97706' }}>
              <Sparkles size={18} />
            </div>
          </div>
          <div className="kpi-value" style={{ color: '#D97706' }}>{totals.pending}</div>
          <div style={{ fontSize: 12.5, color: '#64748B' }}>Inactive stock (awaits customer activation)</div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {notice && (
        <div className="alert alert-success" style={{ alignItems: 'center', fontWeight: 600 }}>
          <Check size={16} />
          <span>{notice}</span>
        </div>
      )}

      {/* Sector Directory Cards */}
      <div className="card">
        <div className="card-header" style={{ marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Layers size={18} color="#2563EB" />
            <div>
              <h2 className="card-title">Sectors</h2>
              <p style={{ margin: 0, fontSize: 12.5, color: '#64748B' }}>
                Select a sector below to generate QR tags with its prefix code, or add a new deployment sector.
              </p>
            </div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={openAddSectorModal}>
            <Plus size={14} /> New Sector
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 12,
          }}
        >
          {sectors.map((sec) => {
            const isSelected = String(sec.id) === String(selectedSector?.id);
            return (
              <div
                key={sec.id}
                onClick={() => setSelectedSectorId(String(sec.id))}
                style={{
                  cursor: 'pointer',
                  padding: 14,
                  borderRadius: 14,
                  border: isSelected ? '2px solid #2563EB' : '1px solid #E2E8F0',
                  background: isSelected ? '#EFF6FF' : '#FFFFFF',
                  transition: 'all 0.15s ease',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        background: sec.accent_color || '#1E3A8A',
                        flexShrink: 0,
                      }}
                    />
                    <span style={{ fontWeight: 700, fontSize: 14.5, color: '#0F172A' }}>{sec.name}</span>
                  </div>
                  <span
                    className="mono"
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: 999,
                      background: isSelected ? '#DBEAFE' : '#F1F5F9',
                      color: isSelected ? '#1D4ED8' : '#334155',
                    }}
                  >
                    {sec.code}
                  </span>
                </div>

                <div style={{ fontSize: 12, color: '#64748B', minHeight: 32 }}>
                  {sec.description || `Prefix CF-${sec.code}-XXXXXX`}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: 6,
                      background: '#EFF6FF',
                      color: '#1D4ED8',
                      border: '1px solid #BFDBFE',
                    }}
                  >
                    {Array.isArray(sec.fields_json) ? sec.fields_json.length : 0} Form Field{Array.isArray(sec.fields_json) && sec.fields_json.length === 1 ? '' : 's'}
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: 6,
                      background: '#ECFDF5',
                      color: '#065F46',
                      border: '1px solid #A7F3D0',
                    }}
                  >
                    {Number(sec.sticker_price || 0) > 0
                      ? `₹${Number(sec.sticker_price)} / tag`
                      : `B2B ₹${Number(sec.b2b_price ?? 25)} / tag`}
                    {Number(sec.bulk_discount_qty || 0) > 0 && Number(sec.bulk_discount_percent || 0) > 0
                      ? ` • ${sec.bulk_discount_percent}% off ${sec.bulk_discount_qty}+`
                      : ''}
                  </span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingTop: 8,
                    borderTop: '1px solid rgba(148,163,184,0.2)',
                    fontSize: 11.5,
                  }}
                >
                  <span style={{ color: '#475569', fontWeight: 600 }}>
                    Total: <strong>{sec.total_stickers || 0}</strong> ({sec.active_stickers || 0} active • {sec.pending_stickers || 0} unassigned
                    {Number(sec.deactivated_stickers || 0) > 0 ? ` • ${sec.deactivated_stickers} blocked` : ''})
                  </span>
                  <div style={{ display: 'flex', gap: 4 }} onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      title="Edit sector & customer form fields"
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '4px 8px', fontSize: 11.5 }}
                      onClick={() => openEditSectorModal(sec)}
                    >
                      <Edit2 size={12} /> Fields
                    </button>
                    {Number(sec.total_stickers || 0) === 0 && (
                      <button
                        type="button"
                        title="Delete empty sector"
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '4px 7px', color: '#DC2626' }}
                        onClick={() => handleDeleteSector(sec)}
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Unified Sector QR Generator Card */}
      <form onSubmit={handleGenerate} className="card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <QrCode size={18} color="#2563EB" />
            <div>
              <h2 className="card-title">Generate QR Tags by Sector</h2>
              <p style={{ margin: 0, fontSize: 12.5, color: '#64748B' }}>
                Single generator by sector — automatically assigns sequential Tag IDs, Serial Numbers &amp; embeds your active sticker design.
              </p>
            </div>
          </div>
          <button type="submit" className="btn btn-primary" disabled={generating || !selectedSector}>
            <Sparkles size={15} />
            {generating
              ? 'Generating...'
              : `Generate ${quantity} ${selectedSector?.code || ''} QR Tag${Number(quantity) === 1 ? '' : 's'}`}
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: 14,
            marginTop: 8,
          }}
        >
          <div className="field">
            <label>Selected Sector *</label>
            <select
              className="select"
              value={selectedSector?.id || ''}
              onChange={(e) => setSelectedSectorId(e.target.value)}
              required
            >
              {sectors.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>Quantity (1 - 500 tags) *</label>
            <input
              type="number"
              min={1}
              max={500}
              className="input mono"
              value={quantity}
              onChange={(e) => setQuantity(Math.min(500, Math.max(1, Number(e.target.value) || 1)))}
              required
            />
          </div>

          <div className="field">
            <label>Location / Site / Outlet Name (Optional)</label>
            <input
              className="input"
              placeholder={
                selectedSector?.code === 'PTB'
                  ? 'e.g. IndianOil Highway Bunk'
                  : selectedSector?.code === 'SMK'
                    ? 'e.g. Reliance Smart Indiranagar'
                    : 'e.g. Prestige Lakeside Gate 2'
              }
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
            />
          </div>

          <div className="field">
            <label>Linked Apartment (Optional)</label>
            <select
              className="select"
              value={apartmentId}
              onChange={(e) => setApartmentId(e.target.value)}
            >
              <option value="">None / General Sector Stock</option>
              {apartments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.city || 'India'})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div
          style={{
            marginTop: 14,
            padding: '10px 14px',
            borderRadius: 10,
            background: '#F8FAFC',
            border: '1px solid #E2E8F0',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 20,
            fontSize: 12.5,
            color: '#334155',
          }}
        >
          <span>
            Next Serial / Tag ID: <strong className="mono">{sampleTagId}</strong>
          </span>
          <span>
            Active Sector: <strong>{selectedSector?.name || '—'}</strong> ({selectedSector?.code || '—'})
          </span>
          <span>
            Sector Price: <strong>₹{Number(selectedSector?.sticker_price ?? 450)} / tag</strong> (MRP ₹{Number(selectedSector?.mrp ?? 799)} • B2B ₹{Number(selectedSector?.b2b_price ?? 25)})
          </span>
          <span>
            Batch Value ({quantity} tags):{' '}
            <strong>₹{(Number(selectedSector?.sticker_price ?? 450) * (Number(quantity) || 1)).toLocaleString('en-IN')}</strong>
          </span>
        </div>
      </form>

      {/* Exact 1:1 Physical Sticker Preview (Left) + Complete Dynamic Editor (Right) */}
      <div className="qr-studio-split">
        {/* Left: Exact Physical Sticker Preview + Presets */}
        <div
          className="card"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            background: 'linear-gradient(180deg, #F8FAFC 0%, #FFFFFF 100%)',
          }}
        >
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div>
              <h2 className="card-title">Live Physical Sticker Preview (1:1 Scale)</h2>
              <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#64748B' }}>
                Updates live as you edit any text, header toggle, promo offer, or section color.
              </p>
            </div>
            <span className="badge badge-blue">{selectedSector?.name || 'Sector'}</span>
          </div>

          <div
            style={{
              padding: '18px 12px',
              background: '#F1F5F9',
              borderRadius: 14,
              border: '1px dashed #CBD5E1',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <StickerCardPreview
              stickerId={sampleTagId}
              serialNumber={sampleSerialNumber}
              sectorName={selectedSector?.name}
              sectorCode={selectedSector?.code}
              locationName={locationName}
              qrDataUrl={previewQrUrl}
              design={design}
            />
          </div>

          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 8 }}>
              Sticker Design Model ({LAYOUT_TEMPLATES.length} Templates)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: 8 }}>
              {LAYOUT_TEMPLATES.map((tpl) => {
                const isSelected = (design.layoutVariant || 'classic_horizontal') === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setDesign((prev) => ({ ...prev, layoutVariant: tpl.id }))}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                      padding: '10px 12px',
                      borderRadius: 10,
                      border: isSelected ? '2px solid #FF2B85' : '1px solid #E2E8F0',
                      background: isSelected ? '#FFF0F6' : '#FFFFFF',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, width: '100%' }}>
                      <span style={{ fontSize: 12.5, fontWeight: 800, color: '#0F172A' }}>{tpl.name}</span>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          padding: '1px 6px',
                          borderRadius: 999,
                          background: isSelected ? '#FF2B85' : '#F1F5F9',
                          color: isSelected ? '#FFFFFF' : '#475569',
                        }}
                      >
                        {tpl.badge}
                      </span>
                    </div>
                    <span style={{ fontSize: 11, color: '#64748B', lineHeight: 1.3 }}>{tpl.subtitle}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 8 }}>
              Quick Color Presets
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
              {DESIGN_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => setDesign((prev) => ({ ...prev, ...preset.values }))}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 10px',
                    borderRadius: 10,
                    border:
                      design.headerBgColor === preset.values.headerBgColor &&
                        design.stickerBorderColor === preset.values.stickerBorderColor
                        ? `2px solid ${preset.swatch}`
                        : '1px solid #E2E8F0',
                    background: '#FFFFFF',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <span
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: 5,
                      background: preset.swatch,
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#0F172A' }}>{preset.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Complete Dynamic Sticker Editor */}
        <div className="card">
          <div className="card-header" style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Palette size={18} color="#0B3C95" />
              <h2 className="card-title">Complete Dynamic Editor</h2>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                onClick={() => setDesignTab('copy')}
                className={designTab === 'copy' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
              >
                Text &amp; Layout
              </button>
              <button
                type="button"
                onClick={() => setDesignTab('colors')}
                className={designTab === 'colors' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
              >
                All 18 Colors
              </button>
            </div>
          </div>

          {designTab === 'copy' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
                  gap: 10,
                  padding: '11px 13px',
                  borderRadius: 10,
                  background: '#EFF6FF',
                  border: '1px solid #BFDBFE',
                }}
              >
                <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, fontWeight: 700, cursor: 'pointer', color: '#0B3C95' }}>
                  <input
                    type="checkbox"
                    checked={design.showHeader !== false}
                    onChange={(e) => setDesign({ ...design, showHeader: e.target.checked })}
                  />
                  Show Header Bar
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, fontWeight: 700, cursor: 'pointer', color: '#0B3C95' }}>
                  <input
                    type="checkbox"
                    checked={design.showHeaderSubtitle !== false}
                    onChange={(e) => setDesign({ ...design, showHeaderSubtitle: e.target.checked })}
                  />
                  Show Sector Line
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, fontWeight: 700, cursor: 'pointer', color: '#0B3C95' }}>
                  <input
                    type="checkbox"
                    checked={design.showSectorBadge !== false}
                    onChange={(e) => setDesign({ ...design, showSectorBadge: e.target.checked })}
                  />
                  Show Badge ({design.sectorBadgeText || selectedSector?.code || 'APT'})
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, fontWeight: 700, cursor: 'pointer', color: '#0B3C95' }}>
                  <input
                    type="checkbox"
                    checked={design.showBrandBar !== false}
                    onChange={(e) => setDesign({ ...design, showBrandBar: e.target.checked })}
                  />
                  Show Logo &amp; Tag Label
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, fontWeight: 700, cursor: 'pointer', color: '#0B3C95' }}>
                  <input
                    type="checkbox"
                    checked={design.showTagId !== false}
                    onChange={(e) => setDesign({ ...design, showTagId: e.target.checked })}
                  />
                  Show Tag ID Text
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, fontWeight: 700, cursor: 'pointer', color: '#0B3C95' }}>
                  <input
                    type="checkbox"
                    checked={design.showPromo !== false}
                    onChange={(e) => setDesign({ ...design, showPromo: e.target.checked })}
                  />
                  Show Offer Strip
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, fontWeight: 700, cursor: 'pointer', color: '#0B3C95' }}>
                  <input
                    type="checkbox"
                    checked={design.showFooter !== false}
                    onChange={(e) => setDesign({ ...design, showFooter: e.target.checked })}
                  />
                  Show Footer Note
                </label>
              </div>

              <div className="form-grid">
                <div className="field">
                  <label>Header Title (When Location Empty)</label>
                  <input
                    className="input"
                    value={design.locationLabel || ''}
                    onChange={(e) => setDesign({ ...design, locationLabel: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Sector / Subtitle Text (Leave blank or uncheck above)</label>
                  <input
                    className="input"
                    placeholder={`Defaults to SECTOR: ${(selectedSector?.name || 'APARTMENTS').toUpperCase()}`}
                    value={design.headerSubtitleText || ''}
                    onChange={(e) => setDesign({ ...design, headerSubtitleText: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Corner Badge Text (Replaces {selectedSector?.code || 'APT'})</label>
                  <input
                    className="input mono"
                    placeholder={selectedSector?.code || 'APT'}
                    value={design.sectorBadgeText || ''}
                    onChange={(e) => setDesign({ ...design, sectorBadgeText: e.target.value.toUpperCase() })}
                  />
                </div>
                <div className="field">
                  <label>Header Right (Phone / Support)</label>
                  <input
                    className="input"
                    value={design.contactPhone || ''}
                    onChange={(e) => setDesign({ ...design, contactPhone: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Smart Tag Label</label>
                  <input
                    className="input"
                    value={design.smartTagLabel || ''}
                    onChange={(e) => setDesign({ ...design, smartTagLabel: e.target.value })}
                  />
                </div>
                <div className="field field-full">
                  <label>Assist Section Heading</label>
                  <input
                    className="input"
                    value={design.assistHeading || ''}
                    onChange={(e) => setDesign({ ...design, assistHeading: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Bullet Point 1</label>
                  <input
                    className="input"
                    value={design.bullet1 || ''}
                    onChange={(e) => setDesign({ ...design, bullet1: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Bullet Point 2</label>
                  <input
                    className="input"
                    value={design.bullet2 || ''}
                    onChange={(e) => setDesign({ ...design, bullet2: e.target.value })}
                  />
                </div>
                <div className="field field-full">
                  <label>CTA Button Text</label>
                  <input
                    className="input"
                    value={design.ctaText || ''}
                    onChange={(e) => setDesign({ ...design, ctaText: e.target.value })}
                  />
                </div>
                <div className="field field-full">
                  <label>Special Offer / Promo Text</label>
                  <input
                    className="input"
                    value={design.promoOfferText || ''}
                    onChange={(e) => setDesign({ ...design, promoOfferText: e.target.value })}
                  />
                </div>
                <div className="field field-full">
                  <label>Footer Protocol Note</label>
                  <input
                    className="input"
                    value={design.footerProtocolText || ''}
                    onChange={(e) => setDesign({ ...design, footerProtocolText: e.target.value })}
                  />
                </div>
              </div>
            </div>
          )}

          {designTab === 'colors' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="field">
                <label>Select Sticker Section to Color</label>
                <select
                  className="select"
                  value={activeColorKey}
                  onChange={(e) => setActiveColorKey(e.target.value)}
                >
                  {DESIGN_COLOR_FIELDS.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                }}
              >
                <input
                  type="color"
                  value={design[activeColorKey] || '#0B3C95'}
                  onChange={(e) => setDesign({ ...design, [activeColorKey]: e.target.value })}
                  style={{
                    width: 56,
                    height: 44,
                    border: '1px solid #CBD5E1',
                    borderRadius: 10,
                    cursor: 'pointer',
                    padding: 2,
                    background: '#FFFFFF',
                  }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 4 }}>
                    HEX Color Code
                  </div>
                  <input
                    className="input mono"
                    maxLength={7}
                    value={(design[activeColorKey] || '#0B3C95').toUpperCase()}
                    onChange={(e) => {
                      let v = e.target.value.toUpperCase();
                      if (!v.startsWith('#')) v = `#${v.replace(/#/g, '')}`;
                      setDesign({ ...design, [activeColorKey]: v });
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {['#0B3C95', '#FF2B85', '#0F172A', '#059669', '#D97706', '#DC2626', '#FFFFFF', '#F0F7FF'].map(
                  (hex) => (
                    <button
                      key={hex}
                      type="button"
                      title={hex}
                      onClick={() => setDesign({ ...design, [activeColorKey]: hex })}
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 8,
                        background: hex,
                        border:
                          (design[activeColorKey] || '').toUpperCase() === hex
                            ? '2.5px solid #0F172A'
                            : '1px solid #CBD5E1',
                        cursor: 'pointer',
                      }}
                    />
                  ),
                )}
              </div>

              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 8 }}>
                  Click Any Section Swatch Below to Edit
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                    gap: 6,
                    maxHeight: 220,
                    overflowY: 'auto',
                  }}
                >
                  {DESIGN_COLOR_FIELDS.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setActiveColorKey(item.key)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '6px 8px',
                        borderRadius: 8,
                        border: activeColorKey === item.key ? '1.5px solid #0B3C95' : '1px solid #E2E8F0',
                        background: activeColorKey === item.key ? '#EFF6FF' : '#FFFFFF',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <span
                        style={{
                          width: 16,
                          height: 16,
                          borderRadius: 4,
                          background: design[item.key] || '#000000',
                          border: '1px solid rgba(15,23,42,0.18)',
                          flexShrink: 0,
                        }}
                      />
                      <span style={{ fontSize: 11.5, fontWeight: 600, color: '#1E293B', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 10,
              marginTop: 16,
              paddingTop: 14,
              borderTop: '1px solid #E2E8F0',
              flexWrap: 'wrap',
            }}
          >
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setDesign(DEFAULT_QR_DESIGN)}
            >
              Reset Classic Blue
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleSaveDesign}
              disabled={savingDesign}
            >
              <Save size={14} /> {savingDesign ? 'Saving...' : 'Save Design Template'}
            </button>
          </div>
        </div>
      </div>

      {/* Newly Generated / Loaded Batch Output + Printable Exports */}
      {generatedBatch.length > 0 && (
        <div ref={batchSectionRef} className="card" style={{ border: '1px solid #BFDBFE', background: '#F8FAFF' }}>
          <div className="card-header" style={{ flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h2 className="card-title" style={{ color: '#1E3A8A' }}>
                Generated Batch Ready ({generatedBatch.length} Tag{generatedBatch.length === 1 ? '' : 's'})
              </h2>
              <p style={{ margin: 0, fontSize: 12.5, color: '#475569' }}>
                Sector: <strong>{generatedBatch[0]?.sector_name}</strong> ({generatedBatch[0]?.sector_code})
                {generatedBatch[0]?.location_name ? ` • Location: ${generatedBatch[0].location_name}` : ''}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleDownloadBatchCsv}
                disabled={Boolean(exporting)}
              >
                <FileSpreadsheet size={14} /> Export CSV
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleDownloadBatchZip}
                disabled={Boolean(exporting)}
              >
                <Download size={14} /> {exporting === 'zip' ? `Packaging ZIP ${exportProgress}...` : 'Download PNG ZIP'}
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => handleDownloadBatchPdf('a4')}
                disabled={Boolean(exporting)}
              >
                <Download size={14} /> {exporting === 'pdf-a4' ? `Building A4 ${exportProgress}...` : 'Download A4 Sheet PDF (8/page)'}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => handleDownloadBatchPdf('a3')}
                disabled={Boolean(exporting)}
              >
                <Layers size={14} /> {exporting === 'pdf-a3' ? `Building A3 ${exportProgress}...` : 'Download A3 Sheet PDF (15/page • 3/row)'}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setGeneratedBatch([]);
                  setReadyDownload(null);
                  setExportError('');
                }}
              >
                <X size={14} />
              </button>
            </div>
          </div>

          {exportError && (
            <div className="alert alert-error" style={{ marginTop: 10, marginBottom: 4 }}>
              {exportError}
            </div>
          )}

          {readyDownload && (
            <div
              style={{
                marginTop: 10,
                padding: '9px 14px',
                background: '#ECFDF5',
                border: '1px solid #A7F3D0',
                borderRadius: 10,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                flexWrap: 'wrap',
                fontSize: 12.5,
                color: '#065F46',
              }}
            >
              <span>
                File prepared: <strong className="mono">{readyDownload.filename}</strong>
              </span>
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

          <div
            ref={batchCardsRef}
            style={{
              marginTop: 14,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
              gap: 16,
              maxHeight: 540,
              overflowY: 'auto',
              padding: 4,
            }}
          >
            {generatedBatch.map((item) => (
              <div key={item.sticker_id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <div data-batch-card="true">
                  <StickerCardPreview
                    compact
                    stickerId={item.sticker_id}
                    serialNumber={item.serial_number}
                    sectorName={item.sector_name}
                    sectorCode={item.sector_code}
                    locationName={item.location_name}
                    qrDataUrl={item.data_url}
                    design={item.design_json || design}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setActiveQr(item.sticker_id)}
                >
                  Open Full Card
                </button>
              </div>
            ))}
          </div>

          {/* Off-screen unclipped full-resolution cards at (0,0) inside 0x0 hidden box for reliable mobile & desktop capture */}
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
            <div ref={exportCardsRef} style={{ width: 540 }}>
              {generatedBatch.map((item) => (
                <div key={`export-${item.sticker_id}`} data-batch-card="true" style={{ display: 'inline-block' }}>
                  <StickerCardPreview
                    stickerId={item.sticker_id}
                    serialNumber={item.serial_number}
                    sectorName={item.sector_name}
                    sectorCode={item.sector_code}
                    locationName={item.location_name}
                    qrDataUrl={item.data_url}
                    design={item.design_json || design}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Generated QR Batch History & Bulk Regenerate */}
      <div className="card">
        <div className="card-header" style={{ marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Layers size={18} color="#2563EB" />
            <div>
              <h2 className="card-title">Generated QR Batches History ({batches.length})</h2>
              <p style={{ margin: 0, fontSize: 12.5, color: '#64748B' }}>
                Inspect any past batch, re-open it for A4/A3 PDF or PNG ZIP printing, update its sticker design, or bulk-regenerate fresh tags.
              </p>
            </div>
          </div>
          <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 360, width: '100%' }}>
            <Search
              size={15}
              style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}
            />
            <input
              className="input"
              style={{ paddingLeft: 32, paddingTop: 7, paddingBottom: 7, fontSize: 12.5 }}
              placeholder="Search batch code, serial, sector, location..."
              value={batchSearch}
              onChange={(e) => setBatchSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="table-wrap" style={{ border: 'none' }}>
          <table>
            <thead>
              <tr>
                <th>Batch Code &amp; Date</th>
                <th>Sector &amp; Location</th>
                <th>Serial Range &amp; Qty</th>
                <th>Design Model</th>
                <th>Tag Status</th>
                <th>Actions (Reprint / Regenerate)</th>
              </tr>
            </thead>
            <tbody>
              {batches.map((b) => {
                const tplName =
                  LAYOUT_TEMPLATES.find((t) => t.id === b.design_json?.layoutVariant)?.name || 'Classic Split Card';
                const busy = batchActionId === `load-${b.id}` || batchActionId === `design-${b.id}`;
                return (
                  <tr key={b.id}>
                    <td>
                      <div className="mono" style={{ fontWeight: 800, fontSize: 12.5, color: '#0F172A' }}>
                        {b.batch_code}
                      </div>
                      <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>
                        {b.created_at ? new Date(b.created_at).toLocaleString('en-IN') : ''}
                        {b.source === 'website_order' && (
                          <span
                            style={{
                              marginLeft: 6,
                              padding: '1px 6px',
                              borderRadius: 999,
                              background: '#FFF0F6',
                              color: '#BE185D',
                              fontWeight: 700,
                              fontSize: 10.5,
                            }}
                          >
                            Website Order
                          </span>
                        )}
                        {b.source === 'regenerate' && (
                          <span
                            style={{
                              marginLeft: 6,
                              padding: '1px 6px',
                              borderRadius: 999,
                              background: '#EFF6FF',
                              color: '#1D4ED8',
                              fontWeight: 700,
                              fontSize: 10.5,
                            }}
                          >
                            Regenerated
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>
                        {b.sector_name || 'Apartments'}{' '}
                        {b.sector_code && (
                          <span className="mono" style={{ fontSize: 11, color: '#475569' }}>
                            ({b.sector_code})
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: '#64748B' }}>
                        {b.apartment_name || b.location_name || 'General Sector Stock'}
                      </div>
                    </td>
                    <td>
                      <div className="mono" style={{ fontSize: 12, fontWeight: 700, color: '#0B3C95' }}>
                        {b.start_serial} → {b.end_serial}
                      </div>
                      <div style={{ fontSize: 11.5, color: '#475569', marginTop: 2 }}>
                        <strong>{b.quantity}</strong> tag{Number(b.quantity) === 1 ? '' : 's'} • By {b.downloaded_by || 'Admin'}
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-blue" style={{ fontSize: 11 }}>
                        {tplName}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', fontSize: 11.5 }}>
                        <span style={{ color: '#059669', fontWeight: 700 }}>{b.active_count || 0} Active</span>
                        <span>•</span>
                        <span style={{ color: '#D97706', fontWeight: 700 }}>{b.pending_count || 0} Unassigned (Inactive)</span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={busy}
                          onClick={async () => {
                            setBatchActionId(`load-${b.id}`);
                            setError('');
                            try {
                              const res = await api.getQrBatchStickers(b.id);
                              const loaded = res.stickers || [];
                              setGeneratedBatch(loaded);
                              setNotice(`Loaded batch ${b.batch_code} (${loaded.length} stickers) for A4/A3 PDF or ZIP export.`);
                              setTimeout(() => batchSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
                            } catch (err) {
                              setError(err.message || 'Failed to load batch');
                            } finally {
                              setBatchActionId('');
                            }
                          }}
                        >
                          <Download size={13} /> {batchActionId === `load-${b.id}` ? 'Loading...' : 'Open & Print PDF'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={busy}
                          title="Re-apply current Studio design to this batch"
                          onClick={async () => {
                            setBatchActionId(`design-${b.id}`);
                            setError('');
                            try {
                              const res = await api.regenerateQrBatch(b.id, {
                                mode: 'update_design',
                                design_config: design,
                              });
                              const updatedStickers = res.stickers || [];
                              setGeneratedBatch(updatedStickers);
                              setNotice(`Applied current sticker design to batch ${b.batch_code} (${updatedStickers.length} tags) — ready to print.`);
                              await loadData();
                              setTimeout(() => batchSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
                            } catch (err) {
                              setError(err.message || 'Failed to update batch design');
                            } finally {
                              setBatchActionId('');
                            }
                          }}
                        >
                          <Palette size={13} /> {batchActionId === `design-${b.id}` ? 'Applying...' : 'Apply Design'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={busy}
                          onClick={() => {
                            setRegenTargetBatch(b);
                            setRegenMode('same_series');
                            setRegenCount(Number(b.quantity || 10));
                            setRegenUseCurrentDesign(false);
                          }}
                        >
                          <RefreshCw size={13} /> Regenerate Bulk
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && batches.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: '#64748B', padding: 24 }}>
                    No generation batches recorded yet. Generate any QR batch above to track history &amp; reprint/regenerate anytime.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inventory Filters & Complete Stickers Table */}
      <div className="card">
        <div className="card-header" style={{ marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Tag size={18} color="#0F172A" />
            <div>
              <h2 className="card-title">QR Sticker Inventory</h2>
              <p style={{ margin: 0, fontSize: 12.5, color: '#64748B' }}>
                All generated tags with sequential Serial Numbers, sectors, vehicle bindings, and live status controls.
              </p>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginBottom: 14 }}>
          <div style={{ position: 'relative', flex: '1 1 260px' }}>
            <Search
              size={16}
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}
            />
            <input
              className="input"
              style={{ paddingLeft: 36 }}
              placeholder="Search Tag ID, Serial Number, sector, location, vehicle, owner..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <select
            className="select"
            style={{ flex: '0 0 210px' }}
            value={sectorFilter}
            onChange={(e) => {
              setSectorFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Sectors</option>
            {sectors.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
          <select
            className="select"
            style={{ flex: '0 0 180px' }}
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            <option value="active">Active / Linked</option>
            <option value="pending_registration">Generated / Unassigned (Inactive)</option>
            <option value="deactivated">Blocked / Disabled</option>
          </select>
        </div>

        <div className="table-wrap" style={{ border: 'none' }}>
          <table>
            <thead>
              <tr>
                <th>Tag / Serial ID</th>
                <th>Sector &amp; Location</th>
                <th>Owner &amp; Flat</th>
                <th>Vehicle</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {stickers.map((s) => (
                <tr key={s.sticker_id}>
                  <td>
                    <div className="mono" style={{ fontWeight: 700, color: '#0F172A' }}>
                      {s.sticker_id}
                    </div>
                    {s.serial_number && s.serial_number !== s.sticker_id && (
                      <div className="mono" style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>
                        {s.serial_number}
                      </div>
                    )}
                    {s.batch_code && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearch(s.batch_code);
                          setPage(1);
                        }}
                        title={`Filter series ${s.batch_code}`}
                        className="mono"
                        style={{
                          marginTop: 4,
                          border: '1px solid #E2E8F0',
                          background: s.batch_source === 'website_order' ? '#FFF0F6' : '#F8FAFC',
                          color: s.batch_source === 'website_order' ? '#BE185D' : '#334155',
                          borderRadius: 6,
                          padding: '1px 6px',
                          fontSize: 10.5,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Series: {s.batch_code}
                      </button>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Building2 size={13} color="#2563EB" />
                      <span style={{ fontWeight: 600, fontSize: 13 }}>{s.sector_name || 'Apartments'}</span>
                      {s.sector_code && (
                        <span
                          className="mono"
                          style={{
                            fontSize: 10.5,
                            fontWeight: 700,
                            padding: '1px 6px',
                            borderRadius: 999,
                            background: '#F1F5F9',
                            color: '#475569',
                          }}
                        >
                          {s.sector_code}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
                      {s.location_name || s.apartment_name || 'General Sector Stock'}
                    </div>
                    {s.sector_data_json && Object.keys(s.sector_data_json).length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                        {Object.entries(s.sector_data_json)
                          .filter(([k, v]) => v && k !== 'apartment_id')
                          .map(([k, v]) => (
                            <span
                              key={k}
                              style={{
                                fontSize: 10.5,
                                padding: '1px 6px',
                                borderRadius: 5,
                                background: '#F8FAFC',
                                border: '1px solid #E2E8F0',
                                color: '#334155',
                              }}
                            >
                              {k.replace(/_/g, ' ')}: <strong>{String(v)}</strong>
                            </span>
                          ))}
                      </div>
                    )}
                  </td>
                  <td>
                    {(s.customer_name || s.full_name) ? (
                      <>
                        <div style={{ fontWeight: 600 }}>{s.customer_name || s.full_name}</div>
                        <div style={{ fontSize: 12, color: '#64748B' }}>
                          {[s.apartment_name, s.block && `Blk ${s.block}`, s.flat_number].filter(Boolean).join(' • ') ||
                            s.customer_phone ||
                            s.phone}
                        </div>
                      </>
                    ) : (
                      <div>
                        <span style={{ color: '#94A3B8' }}>Unassigned stock</span>
                        {s.batch_source === 'website_order' && s.batch_code && (
                          <div style={{ fontSize: 11, color: '#BE185D', fontWeight: 600, marginTop: 2 }}>
                            Order {s.batch_code} • Awaiting activation
                          </div>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="mono">
                    {s.vehicle_reg_number ? (
                      <>
                        <div>{s.vehicle_reg_number}</div>
                        <div style={{ fontSize: 11.5, color: '#64748B', fontFamily: 'inherit' }}>
                          {s.vehicle_make} {s.vehicle_model}
                        </div>
                      </>
                    ) : (
                      <span style={{ color: '#94A3B8' }}>—</span>
                    )}
                  </td>
                  <td>
                    <span
                      className={`badge ${
                        s.status === 'active'
                          ? 'badge-success'
                          : s.status === 'deactivated'
                            ? 'badge-danger'
                            : 'badge-warning'
                      }`}
                    >
                      {s.status === 'active' ? 'Active / Linked' : s.status === 'deactivated' ? 'Blocked / Disabled' : 'Generated / Unassigned'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setActiveQr(s.sticker_id)}
                      >
                        <QrCode size={14} /> Design Card
                      </button>
                      {(s.status === 'active' || s.status === 'deactivated') && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleToggleStatus(s)}
                        >
                          {s.status === 'active' ? 'Turn Off' : 'Turn On'}
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openReassign(s)}
                      >
                        <UserCheck size={14} /> Owner
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && stickers.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: '#64748B', padding: 28 }}>
                    No QR stickers match this filter yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {totalStickers > 0 && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
              paddingTop: 12,
              marginTop: 8,
              borderTop: '1px solid #E2E8F0',
              fontSize: 12.5,
              color: '#475569',
            }}
          >
            <span>
              Showing <strong>{stickers.length}</strong> of <strong>{totalStickers}</strong> stickers (Page {page} of {totalPages})
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Single Designed Sticker Preview Modal */}
      <QrCodeModal stickerId={activeQr} onClose={() => setActiveQr(null)} />

      {/* Add / Edit Sector & Dynamic Customer Form Fields Modal */}
      {sectorModalOpen && (
        <div className="modal-backdrop" onClick={() => setSectorModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 820 }}>
            <div className="card-header">
              <div>
                <h3 className="card-title">
                  {editingSector ? `Configure Sector & Form Fields: ${editingSector.name}` : 'Add New QR Sector & Customer Form Fields'}
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#64748B' }}>
                  Customers scanning tags in this sector will automatically see &amp; fill these exact fields during activation.
                </p>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSectorModalOpen(false)}>
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleSaveSector} style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 10 }}>
              <div className="form-grid">
                <div className="field">
                  <label>Sector Name *</label>
                  <input
                    className="input"
                    placeholder="e.g. Hospitals, Petrol Bunks, Apartments"
                    value={sectorForm.name}
                    onChange={(e) => {
                      const name = e.target.value;
                      setSectorForm((prev) => ({
                        ...prev,
                        name,
                        code: editingSector ? prev.code : slugToCode(name),
                      }));
                    }}
                    required
                  />
                </div>

                <div className="field">
                  <label>Sector Code (Prefix for Tag ID) *</label>
                  <input
                    className="input mono"
                    placeholder="e.g. HSP"
                    maxLength={6}
                    disabled={Boolean(editingSector)}
                    value={sectorForm.code}
                    onChange={(e) =>
                      setSectorForm({
                        ...sectorForm,
                        code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''),
                      })
                    }
                    required
                  />
                  <span style={{ fontSize: 11.5, color: '#64748B' }}>
                    Tags generated will use <code>CF-{sectorForm.code || 'SEC'}-000001</code>
                  </span>
                </div>

                <div className="field">
                  <label>Accent Color</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="color"
                      value={sectorForm.accent_color || '#1E3A8A'}
                      onChange={(e) => setSectorForm({ ...sectorForm, accent_color: e.target.value })}
                      style={{ width: 42, height: 34, border: '1px solid #CBD5E1', borderRadius: 8, padding: 2 }}
                    />
                    <input
                      className="input mono"
                      value={sectorForm.accent_color}
                      onChange={(e) => setSectorForm({ ...sectorForm, accent_color: e.target.value })}
                    />
                  </div>
                </div>

                <div className="field">
                  <label>Description</label>
                  <input
                    className="input"
                    placeholder="Where tags in this sector are used"
                    value={sectorForm.description}
                    onChange={(e) => setSectorForm({ ...sectorForm, description: e.target.value })}
                  />
                </div>
              </div>

              {/* Dynamic Sector Pricing & GST Configuration */}
              <div
                style={{
                  padding: 14,
                  borderRadius: 12,
                  background: '#ECFDF5',
                  border: '1px solid #A7F3D0',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 14, color: '#065F46' }}>
                      Dynamic Sector Pricing, GST &amp; Bulk Discounts
                    </div>
                    <div style={{ fontSize: 12, color: '#047857' }}>
                      {String(sectorForm.code || '').toUpperCase() === 'WEB'
                        ? <>Website checkout &amp; Razorpay orders automatically use these rates for <strong>{sectorForm.name || 'Website Orders'}</strong>.</>
                        : <>Pricing is optional for <strong>{sectorForm.name || 'this sector'}</strong> (leave Customer Price blank or 0 if not sold online).</>}
                    </div>
                  </div>
                  <div
                    style={{
                      padding: '6px 10px',
                      borderRadius: 8,
                      background: '#FFFFFF',
                      border: '1px solid #A7F3D0',
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#065F46',
                    }}
                  >
                    {Number(sectorForm.sticker_price || 0) > 0
                      ? (() => {
                          const p = Number(sectorForm.sticker_price || 0);
                          const gst = sectorForm.gst_enabled && !sectorForm.gst_inclusive ? (p * Number(sectorForm.gst_rate || 0)) / 100 : 0;
                          const del = Number(sectorForm.delivery_fee || 0);
                          return `1 Tag Payable: ₹${(p + gst + del).toFixed(2).replace(/\.00$/, '')}`;
                        })()
                      : `B2B Rate: ₹${Number(sectorForm.b2b_price ?? 25)}`}
                  </div>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                    gap: 10,
                  }}
                >
                  <div className="field">
                    <label>Customer Price (₹ / Tag) <span style={{ fontWeight: 500, color: '#64748B' }}>(Optional)</span></label>
                    <input
                      type="number"
                      min={0}
                      step="1"
                      placeholder="0 = B2B / Offline only"
                      className="input mono"
                      value={sectorForm.sticker_price}
                      onChange={(e) => setSectorForm({ ...sectorForm, sticker_price: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>Strike MRP (₹)</label>
                    <input
                      type="number"
                      min={0}
                      step="1"
                      className="input mono"
                      value={sectorForm.mrp}
                      onChange={(e) => setSectorForm({ ...sectorForm, mrp: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>B2B / Partner Rate (₹)</label>
                    <input
                      type="number"
                      min={0}
                      step="1"
                      className="input mono"
                      value={sectorForm.b2b_price}
                      onChange={(e) => setSectorForm({ ...sectorForm, b2b_price: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>GST Rate (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step="0.5"
                      className="input mono"
                      disabled={!sectorForm.gst_enabled}
                      value={sectorForm.gst_rate}
                      onChange={(e) => setSectorForm({ ...sectorForm, gst_rate: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>Delivery Fee (₹ / Order)</label>
                    <input
                      type="number"
                      min={0}
                      step="1"
                      className="input mono"
                      value={sectorForm.delivery_fee}
                      onChange={(e) => setSectorForm({ ...sectorForm, delivery_fee: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>Tax Pricing Mode</label>
                    <select
                      className="select"
                      value={!sectorForm.gst_enabled ? 'no_gst' : sectorForm.gst_inclusive ? 'inclusive' : 'exclusive'}
                      onChange={(e) => {
                        const v = e.target.value;
                        setSectorForm({
                          ...sectorForm,
                          gst_enabled: v !== 'no_gst',
                          gst_inclusive: v === 'inclusive',
                        });
                      }}
                    >
                      <option value="inclusive">Inclusive of GST</option>
                      <option value="exclusive">Exclusive (+GST added)</option>
                      <option value="no_gst">No GST (0% Tax)</option>
                    </select>
                  </div>
                  <div className="field">
                    <label>Bulk Discount Min Qty</label>
                    <input
                      type="number"
                      min={0}
                      className="input mono"
                      placeholder="0 = off"
                      value={sectorForm.bulk_discount_qty}
                      onChange={(e) => setSectorForm({ ...sectorForm, bulk_discount_qty: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>Bulk Discount (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={90}
                      step="1"
                      className="input mono"
                      placeholder="0"
                      value={sectorForm.bulk_discount_percent}
                      onChange={(e) => setSectorForm({ ...sectorForm, bulk_discount_percent: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* Dynamic Customer Form Fields Builder */}
              <div
                style={{
                  padding: 14,
                  borderRadius: 12,
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 14, color: '#0F172A' }}>
                      Customer Scan / Activation Form Fields ({(sectorForm.fields_json || []).length})
                    </div>
                    <div style={{ fontSize: 12, color: '#64748B' }}>
                      Add text inputs, dropdown selections (comma-separated options), phone/number inputs, or Apartment Picker.
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() =>
                        setSectorForm((prev) => ({
                          ...prev,
                          fields_json: [
                            { key: 'apartment_id', label: 'Apartment / Community', type: 'apartment_picker', placeholder: 'Select Apartment', optionsText: '', required: true },
                            { key: 'block', label: 'Block / Tower', type: 'text', placeholder: 'e.g. A, B, Tower 1', optionsText: '', required: true },
                            { key: 'flat_number', label: 'Flat Number', type: 'text', placeholder: 'e.g. 402', optionsText: '', required: true },
                            { key: 'resident_type', label: 'Resident Type', type: 'select', placeholder: 'Select Resident Type', optionsText: 'Owner, Tenant, Family Member, Guest / Visitor', required: true },
                            { key: 'parking_slot', label: 'Parking Slot / Bay No', type: 'text', placeholder: 'e.g. B1-402 / Slot 12', optionsText: '', required: false },
                            { key: 'emergency_name', label: 'Emergency Contact Name', type: 'text_only', placeholder: 'Letters only (e.g. Family or neighbor name)', optionsText: '', required: false },
                            { key: 'emergency_contact', label: 'Emergency Contact Phone', type: 'tel', placeholder: '10-digit emergency number', optionsText: '', required: true },
                          ],
                        }))
                      }
                    >
                      Load Apartment Template
                    </button>
                    <button type="button" className="btn btn-primary btn-sm" onClick={addSectorFieldRow}>
                      <Plus size={14} /> Add Field
                    </button>
                  </div>
                </div>

                {(sectorForm.fields_json || []).length === 0 && (
                  <div style={{ fontSize: 12.5, color: '#64748B', padding: '12px 0', textAlign: 'center' }}>
                    No sector-specific fields added. Customers will only fill standard Vehicle &amp; Owner OTP details unless you add fields above.
                  </div>
                )}

                {(sectorForm.fields_json || []).map((field, idx) => (
                  <div
                    key={idx}
                    style={{
                      background: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: 10,
                      padding: 12,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                    }}
                  >
                    <div className="sector-field-row">
                      <div className="field">
                        <label>Field Label *</label>
                        <input
                          className="input"
                          placeholder="e.g. Pump Brand / Flat Number"
                          value={field.label}
                          onChange={(e) => {
                            const lbl = e.target.value;
                            updateSectorFieldRow(idx, {
                              label: lbl,
                              key: lbl.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, ''),
                            });
                          }}
                          required
                        />
                      </div>

                      <div className="field">
                        <label>Input Type</label>
                        <select
                          className="select"
                          value={field.type}
                          onChange={(e) => updateSectorFieldRow(idx, { type: e.target.value })}
                        >
                          <option value="text_only">Text Only (Letters Only — No Numbers)</option>
                          <option value="number">Numbers Only (Digits Only — No Text)</option>
                          <option value="text">Text &amp; Numbers (Alphanumeric)</option>
                          <option value="tel">Phone Number (10 Digits)</option>
                          <option value="email">Email Address</option>
                          <option value="select">Dropdown Selection</option>
                          <option value="textarea">Multi-line Text</option>
                          <option value="apartment_picker">Apartment Picker (Live DB)</option>
                        </select>
                      </div>

                      <div className="field">
                        <label>Placeholder</label>
                        <input
                          className="input"
                          placeholder="Hint text..."
                          value={field.placeholder}
                          onChange={(e) => updateSectorFieldRow(idx, { placeholder: e.target.value })}
                        />
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, paddingBottom: 4 }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 700, cursor: 'pointer', marginRight: 4 }}>
                          <input
                            type="checkbox"
                            checked={Boolean(field.required)}
                            onChange={(e) => updateSectorFieldRow(idx, { required: e.target.checked })}
                          />
                          Req
                        </label>
                        <button
                          type="button"
                          title="Move Up"
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '4px 7px' }}
                          onClick={() => moveSectorFieldRow(idx, -1)}
                          disabled={idx === 0}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          title="Move Down"
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '4px 7px' }}
                          onClick={() => moveSectorFieldRow(idx, 1)}
                          disabled={idx === (sectorForm.fields_json || []).length - 1}
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          title="Remove Field"
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '4px 7px', color: '#DC2626' }}
                          onClick={() => removeSectorFieldRow(idx)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    {field.type === 'select' && (
                      <div className="field">
                        <label>Dropdown Options (comma-separated) *</label>
                        <input
                          className="input"
                          placeholder="e.g. Ground Level, Basement 1, Basement 2, EV Charging Bay"
                          value={field.optionsText || ''}
                          onChange={(e) => updateSectorFieldRow(idx, { optionsText: e.target.value })}
                          required
                        />
                        {field.optionsText && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                            {field.optionsText
                              .split(',')
                              .map((o) => o.trim())
                              .filter(Boolean)
                              .map((opt, oIdx) => (
                                <span key={oIdx} className="badge badge-blue" style={{ fontSize: 11 }}>
                                  {opt}
                                </span>
                              ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setSectorModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingSector}>
                  {savingSector ? 'Saving...' : editingSector ? 'Save Sector & Fields' : 'Create Sector & Fields'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reassign Owner Modal */}
      {reassignSticker && (
        <div className="modal-backdrop" onClick={() => setReassignSticker(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <h3 className="card-title">Move Sticker #{reassignSticker.sticker_id} to New Owner</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setReassignSticker(null)}>
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleReassignSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={reassignReset}
                  onChange={(e) => setReassignReset(e.target.checked)}
                />
                Clear old details so a new customer can scan &amp; register this sticker themselves
              </label>

              {!reassignReset && (
                <div className="form-grid">
                  <div className="field">
                    <label>Owner Name</label>
                    <input
                      className="input"
                      value={reassignForm.full_name}
                      onChange={(e) => setReassignForm({ ...reassignForm, full_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Mobile Number</label>
                    <input
                      className="input mono"
                      value={reassignForm.phone}
                      onChange={(e) => setReassignForm({ ...reassignForm, phone: e.target.value })}
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Emergency Contact</label>
                    <input
                      className="input mono"
                      value={reassignForm.emergency_contact}
                      onChange={(e) => setReassignForm({ ...reassignForm, emergency_contact: e.target.value })}
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Apartment</label>
                    <select
                      className="select"
                      value={reassignForm.apartment_id}
                      onChange={(e) => setReassignForm({ ...reassignForm, apartment_id: e.target.value })}
                    >
                      <option value="">None</option>
                      {apartments.map((a) => (
                        <option key={a.id} value={a.id}>{a.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label>Block</label>
                    <input
                      className="input"
                      value={reassignForm.block}
                      onChange={(e) => setReassignForm({ ...reassignForm, block: e.target.value })}
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Flat Number</label>
                    <input
                      className="input"
                      value={reassignForm.flat_number}
                      onChange={(e) => setReassignForm({ ...reassignForm, flat_number: e.target.value })}
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Vehicle Number</label>
                    <input
                      className="input mono"
                      value={reassignForm.vehicle_reg_number}
                      onChange={(e) => setReassignForm({ ...reassignForm, vehicle_reg_number: e.target.value.toUpperCase() })}
                      required
                    />
                  </div>
                  <div className="field">
                    <label>Vehicle Make</label>
                    <input
                      className="input"
                      value={reassignForm.vehicle_make}
                      onChange={(e) => setReassignForm({ ...reassignForm, vehicle_make: e.target.value })}
                      required
                    />
                  </div>
                  <div className="field field-full">
                    <label>Vehicle Model</label>
                    <input
                      className="input"
                      value={reassignForm.vehicle_model}
                      onChange={(e) => setReassignForm({ ...reassignForm, vehicle_model: e.target.value })}
                      required
                    />
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setReassignSticker(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Regenerate Batch Modal */}
      {regenTargetBatch && (
        <div className="modal-backdrop" onClick={() => setRegenTargetBatch(null)}>
          <div className="modal-card" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <div>
                <h3 className="card-title">Regenerate Bulk QR Batch</h3>
                <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#64748B' }}>
                  Source: <strong className="mono">{regenTargetBatch.batch_code}</strong> • {regenTargetBatch.sector_name} ({regenTargetBatch.sector_code})
                </p>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setRegenTargetBatch(null)}>
                <X size={15} />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setGenerating(true);
                setError('');
                try {
                  const isSameSeries = regenMode !== 'new_batch';
                  const res = await api.regenerateQrBatch(regenTargetBatch.id, {
                    mode: isSameSeries ? 'update_design' : 'new_batch',
                    count: isSameSeries
                      ? Number(regenTargetBatch.quantity || 10)
                      : Math.min(500, Math.max(1, Number(regenCount) || 1)),
                    design_config: regenUseCurrentDesign ? design : regenTargetBatch.design_json,
                  });
                  const created = res.stickers || [];
                  setGeneratedBatch(created);
                  setReadyDownload(null);
                  setExportError('');
                  setNotice(
                    isSameSeries
                      ? `Regenerated same series ${regenTargetBatch.start_serial} → ${regenTargetBatch.end_serial} (${created.length} tags) from ${regenTargetBatch.batch_code}.`
                      : `Allocated new series (${created[0]?.sticker_id || ''} → ${created[created.length - 1]?.sticker_id || ''}, ${created.length} tags) from ${regenTargetBatch.batch_code}.`
                  );
                  setRegenTargetBatch(null);
                  await loadData();
                  setTimeout(() => batchSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
                } catch (err) {
                  setError(err.message || 'Failed to regenerate batch');
                } finally {
                  setGenerating(false);
                }
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 10 }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <label style={{ fontSize: 12.5, fontWeight: 700, color: '#0F172A' }}>Regeneration Mode</label>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 8,
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: regenMode === 'same_series' ? '1.5px solid #FF2B85' : '1px solid #CBD5E1',
                    background: regenMode === 'same_series' ? '#FFF0F6' : '#FFFFFF',
                    cursor: 'pointer',
                    fontSize: 12.5,
                  }}
                >
                  <input
                    type="radio"
                    name="regenMode"
                    checked={regenMode === 'same_series'}
                    onChange={() => setRegenMode('same_series')}
                    style={{ marginTop: 2 }}
                  />
                  <div>
                    <div style={{ fontWeight: 800, color: '#0F172A' }}>
                      Keep Same Serial Series (<span className="mono">{regenTargetBatch.start_serial} → {regenTargetBatch.end_serial}</span>)
                    </div>
                    <div style={{ color: '#475569', fontSize: 11.5, marginTop: 2 }}>
                      Re-renders these exact {regenTargetBatch.quantity} Tag IDs cleanly for reprint/download without creating a new series.
                    </div>
                  </div>
                </label>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 8,
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: regenMode === 'new_batch' ? '1.5px solid #2563EB' : '1px solid #CBD5E1',
                    background: regenMode === 'new_batch' ? '#EFF6FF' : '#FFFFFF',
                    cursor: 'pointer',
                    fontSize: 12.5,
                  }}
                >
                  <input
                    type="radio"
                    name="regenMode"
                    checked={regenMode === 'new_batch'}
                    onChange={() => setRegenMode('new_batch')}
                    style={{ marginTop: 2 }}
                  />
                  <div>
                    <div style={{ fontWeight: 800, color: '#0F172A' }}>
                      Create Next New Series (New Sequential Tag IDs)
                    </div>
                    <div style={{ color: '#475569', fontSize: 11.5, marginTop: 2 }}>
                      Allocates fresh sequential Tag IDs continuing after your latest serial number.
                    </div>
                  </div>
                </label>
              </div>

              {regenMode === 'new_batch' && (
                <div className="field">
                  <label>Quantity to Generate (1 - 500 tags) *</label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    className="input mono"
                    value={regenCount}
                    onChange={(e) => setRegenCount(Math.min(500, Math.max(1, Number(e.target.value) || 1)))}
                    required
                  />
                </div>
              )}

              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  fontSize: 12.5,
                  color: '#334155',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div>
                  Sector: <strong>{regenTargetBatch.sector_name} ({regenTargetBatch.sector_code})</strong>
                </div>
                <div>
                  Location / Apartment: <strong>{regenTargetBatch.apartment_name || regenTargetBatch.location_name || 'General Sector Stock'}</strong>
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, cursor: 'pointer', marginTop: 4 }}>
                  <input
                    type="checkbox"
                    checked={regenUseCurrentDesign}
                    onChange={(e) => setRegenUseCurrentDesign(e.target.checked)}
                  />
                  Apply current Studio Design ({LAYOUT_TEMPLATES.find((t) => t.id === design.layoutVariant)?.name || 'Current'})
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setRegenTargetBatch(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={generating}>
                  <RefreshCw size={14} />{' '}
                  {generating
                    ? 'Regenerating...'
                    : regenMode === 'same_series'
                      ? `Regenerate Same ${regenTargetBatch.quantity} Tags`
                      : `Generate ${regenCount} New Tags`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
