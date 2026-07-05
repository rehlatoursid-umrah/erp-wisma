'use client'

import { useState, useEffect } from 'react'
import Sidebar from '@/components/layout/Sidebar'
import Header from '@/components/layout/Header'
import PortalPinGuard from '@/components/auth/PortalPinGuard'
import { Pencil, Trash2, X, KanbanSquare } from 'lucide-react'
import ProkerBoard from '@/components/dashboard/ProkerBoard'

export default function SekretarisPortal() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'proker' | 'beranda' | 'jawaban_piket' | 'arsip_bulanan'>('proker')

  // Piket Tab State
  const [piketData, setPiketData] = useState<any[]>([])
  const [piketPetugas, setPiketPetugas] = useState('')
  const [piketMonth, setPiketMonth] = useState(new Date().getMonth() + 1)
  const [piketYear, setPiketYear] = useState(new Date().getFullYear())
  const [piketLoading, setPiketLoading] = useState(false)
  const [piketDetailIdx, setPiketDetailIdx] = useState<number | null>(null)
  const [pdfGenerating, setPdfGenerating] = useState(false)
  const [editingPiket, setEditingPiket] = useState<any | null>(null)

  // Arsip Bulanan State
  const [arsipYear, setArsipYear] = useState(new Date().getFullYear())
  const [arsipPetugas, setArsipPetugas] = useState('')
  const [arsipData, setArsipData] = useState<{ month: number; count: number; totalHours: string }[]>([])
  const [arsipLoading, setArsipLoading] = useState(false)
  const [arsipPdfGen, setArsipPdfGen] = useState<number | null>(null)

  const [petugasList, setPetugasList] = useState<string[]>([])
  const [loadingPetugas, setLoadingPetugas] = useState(true)

  useEffect(() => {
    const fetchStaff = async () => {
      try {
        const res = await fetch('/api/users/list')
        if (res.ok) {
          const data = await res.json()
          setPetugasList(data.map((u: any) => u.name))
        }
      } catch (err) {
        console.error(err)
      } finally {
        setLoadingPetugas(false)
      }
    }
    fetchStaff()
  }, [])
  const MONTH_NAMES = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']

  const fetchPiketData = async () => {
    setPiketLoading(true)
    try {
      const params = new URLSearchParams()
      if (piketPetugas) params.set('petugas', piketPetugas)
      params.set('month', String(piketMonth))
      params.set('year', String(piketYear))
      const res = await fetch(`/api/laporan-piket?${params.toString()}`)
      const data = await res.json()
      setPiketData(Array.isArray(data) ? data : [])
    } catch { setPiketData([]) }
    finally { setPiketLoading(false) }
  }

  const handleDeletePiket = async (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus laporan piket ini?')) return
    try {
      const res = await fetch('/api/laporan-piket', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      })
      if (res.ok) {
        alert('Laporan berhasil dihapus')
        fetchPiketData()
      } else {
        alert('Gagal menghapus laporan')
      }
    } catch (error) {
      alert('Terjadi kesalahan saat menghapus laporan')
    }
  }

  const handleUpdatePiket = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingPiket) return
    
    try {
      const res = await fetch('/api/laporan-piket', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingPiket)
      })
      
      if (res.ok) {
        alert('Laporan berhasil diperbarui')
        setEditingPiket(null)
        fetchPiketData()
      } else {
        alert('Gagal memperbarui laporan')
      }
    } catch (error) {
      alert('Terjadi kesalahan saat memperbarui laporan')
    }
  }

  // Fetch arsip overview for selected year + optional petugas
  const fetchArsipOverview = async () => {
    setArsipLoading(true)
    const results: { month: number; count: number; totalHours: string }[] = []
    try {
      const now = new Date()
      const maxMonth = now.getFullYear() === arsipYear ? now.getMonth() + 1 : 12
      for (let m = 1; m <= maxMonth; m++) {
        const params = new URLSearchParams({ month: String(m), year: String(arsipYear) })
        if (arsipPetugas) params.set('petugas', arsipPetugas)
        const res = await fetch(`/api/laporan-piket?${params.toString()}`)
        const data = await res.json()
        const docs = Array.isArray(data) ? data : []
        let totalMins = 0
        docs.forEach((d: any) => {
          if (d.jamMasuk && d.jamKeluar) {
            const [h1, m1] = d.jamMasuk.split(':').map(Number)
            const [h2, m2] = d.jamKeluar.split(':').map(Number)
            totalMins += (h2 * 60 + m2) - (h1 * 60 + m1)
          }
        })
        const hrs = Math.floor(totalMins / 60)
        const mins = totalMins % 60
        results.push({ month: m, count: docs.length, totalHours: `${hrs}j ${mins}m` })
      }
    } catch { /* ignore */ }
    setArsipData(results)
    setArsipLoading(false)
  }

  useEffect(() => {
    if (activeTab === 'arsip_bulanan') fetchArsipOverview()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, arsipYear, arsipPetugas])

  // ── PDF Generation (Clean Table) ──
  const generatePDF = async (month: number, year: number, petugasFilter?: string) => {
    const jsPDFModule = await import('jspdf')
    const jsPDF = jsPDFModule.default || jsPDFModule
    const autoTable = (await import('jspdf-autotable')).default

    // Fetch data for the PDF
    const params = new URLSearchParams({ month: String(month), year: String(year) })
    if (petugasFilter) params.set('petugas', petugasFilter)
    const res = await fetch(`/api/laporan-piket?${params.toString()}`)
    const rawData = await res.json()
    const data: any[] = Array.isArray(rawData) ? rawData : []

    if (data.length === 0) {
      alert('Tidak ada data untuk periode ini.')
      return
    }

    const doc: any = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
    const monthName = MONTH_NAMES[month - 1]
    const pageW = doc.internal.pageSize.getWidth()
    const pageH = doc.internal.pageSize.getHeight()

    // ── Header ──
    doc.setFillColor(139, 69, 19)
    doc.rect(0, 0, pageW, 28, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(16)
    doc.setFont('helvetica', 'bold')
    doc.text('REKAP LAPORAN PIKET KANTOR', pageW / 2, 12, { align: 'center' })
    doc.setFontSize(10)
    doc.setFont('helvetica', 'normal')
    doc.text(`Wisma Nusantara Cairo — ${monthName} ${year}${petugasFilter ? ` — ${petugasFilter}` : ''}`, pageW / 2, 20, { align: 'center' })

    // ── Summary Stats ──
    let totalMins = 0
    let shiftComplete = 0
    data.forEach((d: any) => {
      if (d.jamMasuk && d.jamKeluar) {
        shiftComplete++
        const [h1, m1] = d.jamMasuk.split(':').map(Number)
        const [h2, m2] = d.jamKeluar.split(':').map(Number)
        totalMins += (h2 * 60 + m2) - (h1 * 60 + m1)
      }
    })
    const totalHrs = Math.floor(totalMins / 60)
    const totalMinsR = totalMins % 60

    doc.setTextColor(80, 80, 80)
    doc.setFontSize(9)
    doc.setFont('helvetica', 'bold')
    doc.text(`Total Laporan: ${data.length}`, 14, 34)
    doc.text(`Shift Lengkap: ${shiftComplete}`, 90, 34)
    doc.text(`Total Jam Kerja: ${totalHrs}j ${totalMinsR}m`, 170, 34)
    doc.setFont('helvetica', 'normal')

    // ── Main Data Table (7 columns — matches UI) ──
    const NORMAL_SHIFT_MINS = 14 * 60 // 14 hours = 840 minutes
    const durasiMins: number[] = [] // track minutes per row for coloring
    const tableData = data.map((d: any, i: number) => {
      let durasi = '-'
      let diffMins = 0
      if (d.jamMasuk && d.jamKeluar) {
        const [h1, m1] = d.jamMasuk.split(':').map(Number)
        const [h2, m2] = d.jamKeluar.split(':').map(Number)
        diffMins = (h2 * 60 + m2) - (h1 * 60 + m1)
        durasi = `${Math.floor(diffMins / 60)}j ${diffMins % 60}m`
      }
      durasiMins.push(diffMins)
      const tgl = d.tanggal ? new Date(d.tanggal).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'
      return [i + 1, tgl, d.namaPetugas || '-', d.jamMasuk || '-', d.jamKeluar || '-', durasi, d.kegiatanHariIni || '-']
    })

    autoTable(doc, {
      startY: 40,
      head: [['No', 'Tanggal', 'Petugas', 'Masuk', 'Keluar', 'Durasi', 'Kegiatan']],
      body: tableData,
      styles: { fontSize: 9, cellPadding: 4, lineColor: [220, 220, 220], lineWidth: 0.2 },
      headStyles: { fillColor: [139, 69, 19], textColor: 255, fontStyle: 'bold', fontSize: 9 },
      alternateRowStyles: { fillColor: [254, 252, 249] },
      columnStyles: {
        0: { cellWidth: 12, halign: 'center' },
        1: { cellWidth: 30 },
        2: { cellWidth: 50 },
        3: { cellWidth: 20, halign: 'center' },
        4: { cellWidth: 20, halign: 'center' },
        5: { cellWidth: 22, halign: 'center' },
        6: { cellWidth: 'auto' },
      },
      margin: { left: 14, right: 14 },
      didParseCell: (hookData: any) => {
        // Color Durasi column green if > 14 hours
        if (hookData.section === 'body' && hookData.column.index === 5) {
          const rowIdx = hookData.row.index
          if (durasiMins[rowIdx] && durasiMins[rowIdx] > NORMAL_SHIFT_MINS) {
            hookData.cell.styles.textColor = [22, 101, 52]
            hookData.cell.styles.fontStyle = 'bold'
          }
        }
      },
      didDrawPage: () => {
        // Footer on every page
        doc.setFontSize(7)
        doc.setTextColor(150, 150, 150)
        doc.text(`Dicetak: ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}`, 14, pageH - 6)
        doc.text(`Halaman ${doc.internal.getNumberOfPages()}`, pageW - 14, pageH - 6, { align: 'right' })
      }
    })




    // ══════════════════════════════════════
    // LAST PAGE: Ringkasan Per Petugas
    // ══════════════════════════════════════
    doc.addPage()
    doc.setFillColor(139, 69, 19)
    doc.rect(0, 0, pageW, 22, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(14)
    doc.setFont('helvetica', 'bold')
    doc.text(`RINGKASAN PER PETUGAS — ${monthName} ${year}`, pageW / 2, 14, { align: 'center' })

    // Build per-person stats — each submission is a separate row
    const personStats: Record<string, { count: number; totalMins: number; shifts: number }> = {}
    data.forEach((d: any) => {
      const name = d.namaPetugas || 'Tidak Diketahui'
      if (!personStats[name]) personStats[name] = { count: 0, totalMins: 0, shifts: 0 }
      personStats[name].count++
      if (d.jamMasuk && d.jamKeluar) {
        personStats[name].shifts++
        const [h1, m1] = d.jamMasuk.split(':').map(Number)
        const [h2, m2] = d.jamKeluar.split(':').map(Number)
        personStats[name].totalMins += (h2 * 60 + m2) - (h1 * 60 + m1)
      }
    })

    const personTableData = Object.entries(personStats).map(([name, stats], i) => {
      const hrs = Math.floor(stats.totalMins / 60)
      const mins = stats.totalMins % 60
      return [i + 1, name, stats.count, stats.shifts, `${hrs}j ${mins}m`]
    })

    autoTable(doc, {
      startY: 28,
      head: [['No', 'Nama Petugas', 'Jumlah Laporan', 'Shift Lengkap', 'Total Jam Kerja']],
      body: personTableData,
      styles: { fontSize: 10, cellPadding: 5 },
      headStyles: { fillColor: [139, 69, 19], textColor: 255, fontStyle: 'bold', fontSize: 10 },
      alternateRowStyles: { fillColor: [254, 252, 249] },
      columnStyles: { 0: { cellWidth: 12 }, 1: { cellWidth: 60 } },
      margin: { left: 14, right: 14 },
    })

    // Footer on last page
    doc.setFontSize(7)
    doc.setTextColor(150, 150, 150)
    doc.text(`Dicetak: ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}`, 14, pageH - 6)

    // Save
    const filename = `Rekap_Piket_${monthName}_${year}${petugasFilter ? `_${petugasFilter.replace(/\s+/g, '_')}` : ''}.pdf`
    doc.save(filename)
  }

  // Download from Jawaban Piket tab
  const handleDownloadPDF = async () => {
    setPdfGenerating(true)
    try {
      await generatePDF(piketMonth, piketYear, piketPetugas || undefined)
    } catch (err) {
      console.error(err)
      alert('Gagal generate PDF')
    }
    setPdfGenerating(false)
  }

  // Download from Arsip tab
  const handleArsipDownload = async (month: number) => {
    setArsipPdfGen(month)
    try {
      await generatePDF(month, arsipYear, arsipPetugas || undefined)
    } catch (err) {
      console.error(err)
      alert('Gagal generate PDF')
    }
    setArsipPdfGen(null)
  }

  return (
    <PortalPinGuard portalName="Sekretaris" expectedPin={process.env.NEXT_PUBLIC_SEKRETARIS_PIN}>
      <div className="dashboard-layout">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <main className="main-content">
          <Header onMenuClick={() => setSidebarOpen(true)} />

          <div className="portal-header" style={{ margin: '0 var(--spacing-lg) var(--spacing-xl)' }}>
            <h1>🗄️ Portal Sekretaris</h1>
            <p>Admin & HR Management</p>
          </div>

          <div className="tabs-container">
            <div className="tabs">
              <button className={`tab ${activeTab === 'proker' ? 'active' : ''}`} onClick={() => setActiveTab('proker')}><KanbanSquare size={16} /> Proker Bulanan</button>
              <button className={`tab ${activeTab === 'beranda' ? 'active' : ''}`} onClick={() => setActiveTab('beranda')}>🏠 Beranda</button>
              <button className={`tab ${activeTab === 'jawaban_piket' ? 'active' : ''}`} onClick={() => setActiveTab('jawaban_piket')}>📋 Jawaban Laporan Piket</button>
              <button className={`tab ${activeTab === 'arsip_bulanan' ? 'active' : ''}`} onClick={() => setActiveTab('arsip_bulanan')}>📁 Arsip Bulanan</button>
            </div>
          </div>

          {/* ═══════ PROKER BULANAN TAB ═══════ */}
          {activeTab === 'proker' && (
            <ProkerBoard 
              category="sekretaris" 
              staffList={[
                { name: 'Sekretaris', initials: 'SK', color: '#10b981' }
              ]} 
            />
          )}

          {/* ═══════ BERANDA TAB ═══════ */}
          {activeTab === 'beranda' && (
            <div className="portal-grid" style={{ padding: '0 var(--spacing-lg)' }}>
              <div className="card">
                <h3>📝 Master Data</h3>
                <p className="card-desc">Kelola data layanan dan pengguna</p>
                <div className="menu-list">
                  <a href="/admin" className="menu-item"><span>🛏️</span><span>Harga Kamar</span></a>
                  <a href="/admin" className="menu-item"><span>👤</span><span>Tambah User Baru</span></a>
                  <a href="/admin" className="menu-item"><span>📋</span><span>Daftar Layanan</span></a>
                </div>
              </div>
              <div className="card">
                <h3>👥 HR Monitor</h3>
                <p className="card-desc">Rekap absensi dan performa staff</p>
                <table className="data-table">
                  <thead><tr><th>Nama</th><th>Piket</th><th>Input</th></tr></thead>
                  <tbody>
                    <tr><td>Ahmad</td><td>12 hari</td><td>45 trx</td></tr>
                    <tr><td>Budi</td><td>10 hari</td><td>38 trx</td></tr>
                    <tr><td>Citra</td><td>8 hari</td><td>32 trx</td></tr>
                  </tbody>
                </table>
              </div>
              <div className="card">
                <h3>📜 Audit Log</h3>
                <p className="card-desc">Riwayat perubahan data</p>
                <div className="log-list">
                  <div className="log-item"><span className="log-action edit">EDIT</span><span className="log-detail">Ahmad mengedit harga Kamar 101</span><span className="log-time">5 menit lalu</span></div>
                  <div className="log-item"><span className="log-action create">CREATE</span><span className="log-detail">Budi membuat transaksi INV-20260202-0012</span><span className="log-time">1 jam lalu</span></div>
                  <div className="log-item"><span className="log-action delete">DELETE</span><span className="log-detail">Admin menghapus task lama</span><span className="log-time">2 jam lalu</span></div>
                </div>
              </div>
            </div>
          )}

          {/* ═══════ JAWABAN PIKET TAB ═══════ */}
          {activeTab === 'jawaban_piket' && (
            <div style={{ padding: '0 var(--spacing-lg)' }}>
              {/* Filter Bar */}
              <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#6b7280' }}>Petugas</label>
                  <select value={piketPetugas} onChange={e => setPiketPetugas(e.target.value)} style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.9rem', minWidth: '200px' }} disabled={loadingPetugas}>
                    <option value=''>Semua Petugas</option>
                    {loadingPetugas && <option value="" disabled>Memuat...</option>}
                    {petugasList.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#6b7280' }}>Bulan</label>
                  <select value={piketMonth} onChange={e => setPiketMonth(Number(e.target.value))} style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.9rem' }}>
                    {MONTH_NAMES.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                  </select>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#6b7280' }}>Tahun</label>
                  <select value={piketYear} onChange={e => setPiketYear(Number(e.target.value))} style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.9rem' }}>
                    {[2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>
                <button onClick={fetchPiketData} style={{ padding: '8px 20px', borderRadius: '8px', background: 'var(--color-primary, #8B4513)', color: 'white', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem', height: '38px' }}>
                  {piketLoading ? 'Memuat...' : '🔍 Tampilkan'}
                </button>
                {piketData.length > 0 && (
                  <button onClick={handleDownloadPDF} disabled={pdfGenerating} style={{ padding: '8px 20px', borderRadius: '8px', background: '#dc2626', color: 'white', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem', height: '38px', opacity: pdfGenerating ? 0.6 : 1 }}>
                    {pdfGenerating ? '⏳ Generating...' : '📄 Download PDF'}
                  </button>
                )}
              </div>

              {/* Summary Cards */}
              {piketData.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '20px' }}>
                  <div style={{ background: '#eff6ff', borderRadius: '12px', padding: '16px', textAlign: 'center' }}>
                    <div style={{ fontSize: '2rem', fontWeight: 700, color: '#1e40af' }}>{piketData.length}</div>
                    <div style={{ fontSize: '0.85rem', color: '#3b82f6' }}>Total Laporan</div>
                  </div>
                  <div style={{ background: '#f0fdf4', borderRadius: '12px', padding: '16px', textAlign: 'center' }}>
                    <div style={{ fontSize: '2rem', fontWeight: 700, color: '#166534' }}>{piketData.filter(d => d.jamMasuk && d.jamKeluar).length}</div>
                    <div style={{ fontSize: '0.85rem', color: '#22c55e' }}>Shift Lengkap</div>
                  </div>
                  <div style={{ background: '#fefce8', borderRadius: '12px', padding: '16px', textAlign: 'center' }}>
                    <div style={{ fontSize: '2rem', fontWeight: 700, color: '#854d0e' }}>
                      {(() => {
                        let totalMins = 0
                        piketData.forEach(d => {
                          if (d.jamMasuk && d.jamKeluar) {
                            const [h1, m1] = d.jamMasuk.split(':').map(Number)
                            const [h2, m2] = d.jamKeluar.split(':').map(Number)
                            totalMins += (h2 * 60 + m2) - (h1 * 60 + m1)
                          }
                        })
                        return `${Math.floor(totalMins / 60)}j ${totalMins % 60}m`
                      })()}
                    </div>
                    <div style={{ fontSize: '0.85rem', color: '#a16207' }}>Total Jam Kerja</div>
                  </div>
                </div>
              )}

              {/* Data Table */}
              <div style={{ overflowX: 'auto', borderRadius: '12px', border: '1px solid #e5e7eb' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                  <thead>
                    <tr style={{ background: '#f9fafb' }}>
                      <th style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 600, borderBottom: '1px solid #e5e7eb' }}>No</th>
                      <th style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 600, borderBottom: '1px solid #e5e7eb' }}>Tanggal</th>
                      <th style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 600, borderBottom: '1px solid #e5e7eb' }}>Petugas</th>
                      <th style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 600, borderBottom: '1px solid #e5e7eb' }}>Masuk</th>
                      <th style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 600, borderBottom: '1px solid #e5e7eb' }}>Keluar</th>
                      <th style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 600, borderBottom: '1px solid #e5e7eb' }}>Durasi</th>
                      <th style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 600, borderBottom: '1px solid #e5e7eb' }}>Kegiatan</th>
                      <th style={{ padding: '10px 14px', textAlign: 'center', fontWeight: 600, borderBottom: '1px solid #e5e7eb' }}>Detail</th>
                    </tr>
                  </thead>
                  <tbody>
                    {piketData.map((d, i) => {
                      let durasi = '-'
                      let diffMins = 0
                      if (d.jamMasuk && d.jamKeluar) {
                        const [h1, m1] = d.jamMasuk.split(':').map(Number)
                        const [h2, m2] = d.jamKeluar.split(':').map(Number)
                        diffMins = (h2 * 60 + m2) - (h1 * 60 + m1)
                        durasi = `${Math.floor(diffMins / 60)}j ${diffMins % 60}m`
                      }
                      const isOvertime = diffMins > 14 * 60
                      const tgl = d.tanggal ? new Date(d.tanggal).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'
                      return (
                        <>
                          <tr key={d.id} style={{ borderBottom: '1px solid #f3f4f6', cursor: 'pointer' }} onClick={() => setPiketDetailIdx(piketDetailIdx === i ? null : i)}>
                            <td style={{ padding: '10px 14px' }}>{i + 1}</td>
                            <td style={{ padding: '10px 14px' }}>{tgl}</td>
                            <td style={{ padding: '10px 14px', fontWeight: 500 }}>{d.namaPetugas || '-'}</td>
                            <td style={{ padding: '10px 14px' }}>{d.jamMasuk || '-'}</td>
                            <td style={{ padding: '10px 14px' }}>{d.jamKeluar || '-'}</td>
                            <td style={{ padding: '10px 14px', color: isOvertime ? '#166534' : undefined, fontWeight: isOvertime ? 700 : undefined, background: isOvertime ? '#dcfce7' : undefined, borderRadius: isOvertime ? '6px' : undefined }}>{durasi}</td>
                            <td style={{ padding: '10px 14px', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.kegiatanHariIni || '-'}</td>
                            <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                              <button style={{ background: 'none', border: '1px solid #d1d5db', borderRadius: '6px', padding: '4px 10px', cursor: 'pointer', fontSize: '0.8rem' }}>
                                {piketDetailIdx === i ? '▲' : '▼'}
                              </button>
                            </td>
                          </tr>
                          {piketDetailIdx === i && (
                            <tr key={`detail-${d.id}`}>
                              <td colSpan={8} style={{ padding: '16px 24px', background: '#f9fafb', fontSize: '0.85rem', lineHeight: 1.7 }}>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                                  <div>
                                    <strong>📧 Email:</strong> {d.email || '-'}<br />
                                    <strong>💡 Lampu:</strong> {Array.isArray(d.lampu) ? d.lampu.join(', ') : '-'}<br />
                                    <strong>🧹 Kebersihan:</strong> {Array.isArray(d.kebersihan) ? d.kebersihan.join(', ') : '-'}<br />
                                    <strong>🚪 Ruangan:</strong> {Array.isArray(d.ruangan) ? d.ruangan.join(', ') : '-'} {d.ruanganLain ? `(${d.ruanganLain})` : ''}<br />
                                    <strong>🔒 Keamanan:</strong> {d.laporanKeamanan || 'Aman'}<br />
                                    <strong>📝 Kegiatan Hari Ini:</strong> {d.kegiatanHariIni || '-'}<br />
                                    <strong>📅 Kegiatan Esok:</strong> {d.kegiatanEsokHari || '-'}<br />
                                    <strong>💧 Meteran Air:</strong> {d.meteranAir || '-'} | <strong>⚡ Listrik:</strong> {d.meteranListrik || '-'}
                                    
                                    <div style={{ marginTop: '16px', display: 'flex', gap: '8px' }}>
                                      <button 
                                        onClick={(e) => { e.stopPropagation(); setEditingPiket(d) }}
                                        style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#3b82f6', color: 'white', padding: '6px 12px', borderRadius: '6px', border: 'none', cursor: 'pointer', fontSize: '0.8rem' }}
                                      >
                                        <Pencil size={14} /> Edit
                                      </button>
                                      <button 
                                        onClick={(e) => { e.stopPropagation(); handleDeletePiket(d.id) }}
                                        style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#ef4444', color: 'white', padding: '6px 12px', borderRadius: '6px', border: 'none', cursor: 'pointer', fontSize: '0.8rem' }}
                                      >
                                        <Trash2 size={14} /> Hapus
                                      </button>
                                    </div>
                                  </div>
                                  <div>
                                    <strong>🏨 Kamar Terisi:</strong> {Array.isArray(d.kamarTerisi) ? d.kamarTerisi.join(', ') : '-'}<br />
                                    <strong>🍪 Snack:</strong> {Array.isArray(d.snack) ? d.snack.join(', ') : '-'}<br />
                                    <strong>🧹 Lobby:</strong> {Array.isArray(d.beresLobby) ? d.beresLobby.join(', ') : '-'} {d.beresLobbyLain ? `(${d.beresLobbyLain})` : ''}<br />
                                    <strong>📶 Wifi:</strong> {d.wifiHostel || '-'}<br />
                                    <strong>💰 Pembayaran Hostel:</strong> {d.adaPembayaranHostel || '-'}<br />
                                    <strong>📝 Rincian:</strong> {d.rincianPembayaranHostel || '-'}<br />
                                    <strong>🏛️ Penyewa 1:</strong> {d.penyewa1 || '-'} {d.penyewa1Nama ? `(${d.penyewa1Nama})` : ''} — {d.totalBiaya1 || '0'}<br />
                                    <strong>🏛️ Penyewa 2:</strong> {d.penyewa2 || '-'} {d.penyewa2Nama ? `(${d.penyewa2Nama})` : ''} — {d.totalBiaya2 || '0'}
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </>
                      )
                    })}
                    {piketData.length === 0 && !piketLoading && (
                      <tr><td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>Klik &quot;Tampilkan&quot; untuk memuat data, atau belum ada data untuk filter ini.</td></tr>
                    )}
                    {piketLoading && (
                      <tr><td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}><div style={{ fontSize: '2rem', animation: 'spin 1s linear infinite', display: 'inline-block' }}>⏳</div><br />Memuat data...</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ═══════ ARSIP BULANAN TAB ═══════ */}
          {activeTab === 'arsip_bulanan' && (
            <div style={{ padding: '0 var(--spacing-lg)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px', flexWrap: 'wrap' }}>
                <h3 style={{ margin: 0, fontSize: '1.1rem' }}>📁 Arsip Rekap Piket Bulanan</h3>
                <select value={arsipYear} onChange={e => setArsipYear(Number(e.target.value))} style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.9rem' }}>
                  {[2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
                </select>
                <select value={arsipPetugas} onChange={e => setArsipPetugas(e.target.value)} style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.9rem', minWidth: '200px' }} disabled={loadingPetugas}>
                  <option value=''>Semua Petugas</option>
                  {loadingPetugas && <option value="" disabled>Memuat...</option>}
                  {petugasList.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>

              {arsipLoading ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: '#6b7280' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '8px', animation: 'spin 1s linear infinite', display: 'inline-block' }}>⏳</div>
                  <p>Memuat arsip bulanan...</p>
                </div>
              ) : (
                <div className="arsip-grid">
                  {arsipData.map(item => (
                    <div key={item.month} className={`arsip-folder ${item.count === 0 ? 'empty' : ''}`}>
                      <div className="arsip-folder-icon">{item.count > 0 ? '📂' : '📁'}</div>
                      <div className="arsip-folder-name">{MONTH_NAMES[item.month - 1]} {arsipYear}</div>
                      <div className="arsip-folder-stats">
                        <span>{item.count} laporan</span>
                        {item.count > 0 && <span> · {item.totalHours}</span>}
                      </div>
                      {item.count > 0 && (
                        <button
                          className="arsip-download-btn"
                          onClick={() => handleArsipDownload(item.month)}
                          disabled={arsipPdfGen === item.month}
                        >
                          {arsipPdfGen === item.month ? '⏳ Generating...' : '📄 Download PDF'}
                        </button>
                      )}
                      {item.count === 0 && (
                        <span className="arsip-empty-label">Belum ada data</span>
                      )}
                    </div>
                  ))}
                  {arsipData.length === 0 && !arsipLoading && (
                    <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '3rem', color: '#9ca3af' }}>Tidak ada data untuk tahun {arsipYear}</div>
                  )}
                </div>
              )}
            </div>
          )}

        </main>

        {/* Edit Modal */}
        {editingPiket && (
          <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '20px' }}>
            <div style={{ background: 'white', width: '100%', maxWidth: '600px', borderRadius: '12px', padding: '24px', maxHeight: '90vh', overflowY: 'auto', position: 'relative' }}>
              <button 
                onClick={() => setEditingPiket(null)}
                style={{ position: 'absolute', top: '16px', right: '16px', background: 'none', border: 'none', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
              <h3 style={{ marginTop: 0, marginBottom: '20px', fontSize: '1.25rem', color: '#111827' }}>Edit Laporan Piket</h3>
              
              <form onSubmit={handleUpdatePiket} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', fontWeight: 500 }}>Jam Masuk</label>
                    <input type="time" required value={editingPiket.jamMasuk || ''} onChange={e => setEditingPiket({ ...editingPiket, jamMasuk: e.target.value })} style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #d1d5db' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', fontWeight: 500 }}>Jam Keluar</label>
                    <input type="time" required value={editingPiket.jamKeluar || ''} onChange={e => setEditingPiket({ ...editingPiket, jamKeluar: e.target.value })} style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #d1d5db' }} />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', fontWeight: 500 }}>Kegiatan Hari Ini</label>
                  <textarea rows={3} value={editingPiket.kegiatanHariIni || ''} onChange={e => setEditingPiket({ ...editingPiket, kegiatanHariIni: e.target.value })} style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #d1d5db' }} />
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', fontWeight: 500 }}>Kegiatan Esok Hari</label>
                  <textarea rows={2} value={editingPiket.kegiatanEsokHari || ''} onChange={e => setEditingPiket({ ...editingPiket, kegiatanEsokHari: e.target.value })} style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #d1d5db' }} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', fontWeight: 500 }}>Meteran Air</label>
                    <input type="text" value={editingPiket.meteranAir || ''} onChange={e => setEditingPiket({ ...editingPiket, meteranAir: e.target.value })} style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #d1d5db' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.85rem', fontWeight: 500 }}>Meteran Listrik</label>
                    <input type="text" value={editingPiket.meteranListrik || ''} onChange={e => setEditingPiket({ ...editingPiket, meteranListrik: e.target.value })} style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #d1d5db' }} />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px' }}>
                  <button type="button" onClick={() => setEditingPiket(null)} style={{ padding: '8px 16px', borderRadius: '6px', border: '1px solid #d1d5db', background: 'white', cursor: 'pointer' }}>Batal</button>
                  <button type="submit" style={{ padding: '8px 16px', borderRadius: '6px', border: 'none', background: '#b45309', color: 'white', fontWeight: 500, cursor: 'pointer' }}>Simpan Perubahan</button>
                </div>
              </form>
            </div>
          </div>
        )}

        <style jsx global>{`
        .dashboard-layout { display: flex; min-height: 100vh; background: var(--color-bg-primary); }
        .portal-header { animation: slideDown 0.4s cubic-bezier(0.4, 0, 0.2, 1); }
        .portal-header h1 { margin-bottom: var(--spacing-xs); font-size: 2rem; color: var(--color-text-primary); }
        .portal-header p { color: var(--color-text-muted); }
        
        .tabs-container { margin: 0 var(--spacing-lg) 1.5rem; border-bottom: 1.5px solid var(--color-bg-secondary); padding-bottom: 1px; display: flex; overflow-x: auto; scrollbar-width: none; }
        .tabs-container::-webkit-scrollbar { display: none; }
        .tabs { display: flex; gap: 8px; }
        .tab { display: inline-flex; align-items: center; gap: 8px; padding: 12px 18px; border: none; background: transparent; color: var(--color-text-secondary); font-size: 0.92rem; font-weight: 600; cursor: pointer; border-bottom: 3px solid transparent; transition: all 0.2s ease; white-space: nowrap; }
        .tab:hover { color: var(--color-primary); background: rgba(139, 69, 19, 0.04); border-radius: 8px 8px 0 0; }
        .tab.active { color: var(--color-primary); border-bottom-color: var(--color-primary); }
        
        .portal-grid { display: flex; gap: var(--spacing-lg); width: 100%; animation: slideUp 0.4s cubic-bezier(0.4, 0, 0.2, 1); }
        .portal-grid > .card { flex: 1; min-width: 0; }
        
        .card { background: var(--color-bg-card); border-radius: var(--radius-xl); padding: 24px; box-shadow: var(--shadow-sm); border: 1px solid var(--color-bg-secondary); transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
        .card:hover { transform: translateY(-4px); box-shadow: var(--shadow-md); border-color: var(--color-primary-light); }
        .card h3 { margin-top: 0; margin-bottom: 4px; font-size: 1.25rem; color: var(--color-text-primary); }
        .card-desc { color: var(--color-text-muted); font-size: 0.9375rem; margin-bottom: var(--spacing-lg); }
        
        .menu-list { display: flex; flex-direction: column; gap: var(--spacing-md); }
        .menu-item { display: flex; align-items: center; gap: var(--spacing-lg); padding: var(--spacing-lg); background: var(--color-bg-secondary); border-radius: var(--radius-lg); text-decoration: none; color: var(--color-text-primary); transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); font-size: 1rem; }
        .menu-item:hover { background: linear-gradient(135deg, var(--color-primary) 0%, var(--color-primary-dark) 100%); color: white; transform: translateX(8px); box-shadow: var(--shadow-md); }
        
        .data-table { width: 100%; border-collapse: collapse; }
        .data-table th, .data-table td { padding: var(--spacing-md) var(--spacing-lg); text-align: left; border-bottom: 1px solid rgba(139, 69, 19, 0.1); }
        .data-table tr { transition: all 0.2s ease; }
        .data-table tbody tr:hover { background: var(--color-bg-secondary); }
        .data-table th { font-weight: 600; color: var(--color-text-secondary); font-size: 0.875rem; }
        
        .log-list { display: flex; flex-direction: column; gap: var(--spacing-md); }
        .log-item { display: flex; align-items: center; gap: var(--spacing-md); padding: var(--spacing-md); font-size: 0.9375rem; transition: all 0.2s ease; border-radius: var(--radius-md); border: 1px solid var(--color-bg-secondary); }
        .log-item:hover { background: var(--color-bg-secondary); transform: translateX(4px); }
        .log-action { padding: 4px 10px; border-radius: var(--radius-md); font-size: 0.75rem; font-weight: 600; }
        .log-action.edit { background: var(--color-warning-light); color: #854D0E; }
        .log-action.create { background: var(--color-success-light); color: #166534; }
        .log-action.delete { background: var(--color-error-light); color: #991B1B; }
        .log-detail { flex: 1; }
        .log-time { color: var(--color-text-muted); font-size: 0.8125rem; }

        .arsip-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; animation: slideUp 0.4s cubic-bezier(0.4, 0, 0.2, 1); }
        .arsip-folder { background: white; border: 1px solid #e5e7eb; border-radius: 16px; padding: 24px 20px; text-align: center; transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1); display: flex; flex-direction: column; align-items: center; gap: 8px; }
        .arsip-folder:hover { transform: translateY(-4px); box-shadow: 0 8px 24px rgba(0,0,0,0.08); border-color: var(--color-primary, #8B4513); }
        .arsip-folder.empty { opacity: 0.5; }
        .arsip-folder.empty:hover { transform: none; box-shadow: none; border-color: #e5e7eb; }
        .arsip-folder-icon { font-size: 2.5rem; line-height: 1; }
        .arsip-folder-name { font-weight: 700; font-size: 1rem; color: var(--color-text-primary, #111); }
        .arsip-folder-stats { font-size: 0.82rem; color: #6b7280; }
        .arsip-download-btn { margin-top: 8px; padding: 8px 16px; border-radius: 8px; background: #dc2626; color: white; border: none; cursor: pointer; font-weight: 600; font-size: 0.82rem; transition: all 0.2s; }
        .arsip-download-btn:hover { background: #b91c1c; transform: scale(1.04); }
        .arsip-download-btn:disabled { opacity: 0.6; cursor: wait; }
        .arsip-empty-label { margin-top: 4px; font-size: 0.78rem; color: #9ca3af; font-style: italic; }

        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes slideDown { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @media (max-width: 968px) { .portal-grid { flex-direction: column; } .arsip-grid { grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); } }
      `}</style>
      </div>
    </PortalPinGuard>
  )
}
