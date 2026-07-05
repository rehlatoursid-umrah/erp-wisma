'use client'

import { useState, useEffect } from 'react'
import {
    ChevronLeft,
    ChevronRight,
    Send,
    ClipboardList,
    Building2,
    Home,
    Check
} from 'lucide-react'

// ─── Constants ───────────────────────────────────────────────────────────────

// Staff list will be fetched dynamically from API

const LAMPU_OPTIONS = ['Sudah', 'Belum', 'Dimatikan orang lain']
const KEBERSIHAN_OPTIONS = ['Sudah disapu', 'Sudah lap Meja', 'Meja sudah dirapihkan']

const RUANGAN_OPTIONS = [
    'Auditorium',
    'Kantor MPA-BPA PPMI Mesir',
    'Kantor Wihdah PPMI Mesir',
    'Kantor ICMI',
    'Kamar Mandi Aula',
    'Gudang Print House',
    'Gudang Talazza',
    'PMIK',
    'Tidak ada',
    'Yang lain',
]

const KAMAR_OPTIONS = [
    'Kosong', '101', '102', '103', '104', '105', '106',
    '201', '202', '203', '204', '205', '206', '207',
    'Homestay', 'All room',
]

const SNACK_OPTIONS = [
    'Aman semua', 'Roti', 'Air galon', 'Susu',
    'Teh', 'Selai roti', 'Gula', 'Nescafe',
]

const LOBBY_OPTIONS = [
    'Buang sampah hostel',
    'Beresin dapur hostel',
    'Beresin meja makan',
    'Menyapu lobby',
    'Nyuci piring kotor',
    'Tidak ada tamu',
    'Yang lain',
]

const PENYEWA_OPTIONS = ['Tidak ada penyewa', 'Yang lain']

const PEMBAYARAN_LAIN_OPTIONS = [
    'Tidak Ada',
    'Sewa Ruangan',
    'Sewa Proyektor',
    'Sewa Layar',
    'Sewa Kursi Ke Luar',
    'Sewa Meja Ke Luar',
    'Yang lain',
]

// ─── Types ───────────────────────────────────────────────────────────────────

interface FormData {
    // Page 1
    email: string
    tanggal: string
    namaPetugas: string
    jamMasuk: string
    jamKeluar: string
    lampu: string[]
    laporanKeamanan: string
    kebersihan: string[]
    ruangan: string[]
    ruanganLain: string
    kegiatanHariIni: string
    kegiatanEsokHari: string
    meteranAir: string
    meteranListrik: string
    // Page 2
    kamarTerisi: string[]
    snack: string[]
    beresLobby: string[]
    beresLobbyLain: string
    wifiHostel: string
    adaPembayaranHostel: string
    rincianPembayaranHostel: string
    // Page 3
    penyewa1: string
    penyewa1Nama: string
    rincianBiaya1: string
    totalBiaya1: string
    penyewa2: string
    penyewa2Nama: string
    rincianBiaya2: string
    totalBiaya2: string
    pembayaranLain: string[]
    pembayaranLainCustom: string
    rincianBiayaLain: string
}

const initialFormData: FormData = {
    email: '',
    tanggal: new Date().toISOString().split('T')[0],
    namaPetugas: '',
    jamMasuk: '',
    jamKeluar: '',
    lampu: [],
    laporanKeamanan: '',
    kebersihan: [],
    ruangan: [],
    ruanganLain: '',
    kegiatanHariIni: '',
    kegiatanEsokHari: '',
    meteranAir: '',
    meteranListrik: '',
    kamarTerisi: [],
    snack: [],
    beresLobby: [],
    beresLobbyLain: '',
    wifiHostel: '',
    adaPembayaranHostel: '',
    rincianPembayaranHostel: '',
    penyewa1: '',
    penyewa1Nama: '',
    rincianBiaya1: '',
    totalBiaya1: '',
    penyewa2: '',
    penyewa2Nama: '',
    rincianBiaya2: '',
    totalBiaya2: '',
    pembayaranLain: [],
    pembayaranLainCustom: '',
    rincianBiayaLain: '',
}

// ─── Reusable Sub-Components ─────────────────────────────────────────────────

function MultiCheck({ label, options, selected, onChange, customKey, customValue, onCustomChange, dense }: {
    label: string
    options: string[]
    selected: string[]
    onChange: (val: string[]) => void
    customKey?: string
    customValue?: string
    onCustomChange?: (val: string) => void
    dense?: boolean
}) {
    const toggle = (opt: string) => {
        onChange(selected.includes(opt) ? selected.filter(s => s !== opt) : [...selected, opt])
    }
    return (
        <div className="piket-field">
            <label className="piket-label">{label}</label>
            <div className={`piket-check-grid ${dense ? 'dense' : ''}`}>
                {options.map(opt => (
                    <label key={opt} className={`piket-check-item ${selected.includes(opt) ? 'checked' : ''}`}>
                        <input type="checkbox" checked={selected.includes(opt)} onChange={() => toggle(opt)} />
                        {!dense && <span className="piket-check-box"><Check size={14} /></span>}
                        <span>{opt}</span>
                    </label>
                ))}
            </div>
            {customKey && selected.includes(customKey) && (
                <input
                    className="piket-input"
                    style={{ marginTop: 12 }}
                    placeholder={`Sebutkan ${label.toLowerCase()}...`}
                    value={customValue || ''}
                    onChange={e => onCustomChange?.(e.target.value)}
                />
            )}
        </div>
    )
}

function SingleSelect({ label, options, value, onChange, customKey, customValue, onCustomChange }: {
    label: string
    options: string[]
    value: string
    onChange: (val: string) => void
    customKey?: string
    customValue?: string
    onCustomChange?: (val: string) => void
}) {
    return (
        <div className="piket-field">
            <label className="piket-label">{label}</label>
            <div className="piket-check-grid">
                {options.map(opt => (
                    <label key={opt} className={`piket-check-item radio ${value === opt ? 'checked' : ''}`}>
                        <input type="radio" name={label} checked={value === opt} onChange={() => onChange(opt)} />
                        <span className="piket-radio-dot" />
                        <span>{opt}</span>
                    </label>
                ))}
            </div>
            {customKey && value === customKey && (
                <input
                    className="piket-input"
                    style={{ marginTop: 12 }}
                    placeholder="Masukkan nama..."
                    value={customValue || ''}
                    onChange={e => onCustomChange?.(e.target.value)}
                />
            )}
        </div>
    )
}

// ─── Steps ───────────────────────────────────────────────────────────────────

const STEPS = [
    { title: 'Info Umum', icon: ClipboardList },
    { title: 'Hostel', icon: Home },
    { title: 'Auditorium', icon: Building2 },
]

// ─── Main Component ──────────────────────────────────────────────────────────

export default function LaporanPiketForm() {
    const [step, setStep] = useState(0)
    const [form, setForm] = useState<FormData>(initialFormData)
    const [submitted, setSubmitted] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [staffOptions, setStaffOptions] = useState<string[]>([])
    const [loadingStaff, setLoadingStaff] = useState(true)

    useEffect(() => {
        const fetchStaff = async () => {
            try {
                const res = await fetch('/api/users/list')
                if (res.ok) {
                    const data = await res.json()
                    const names = data.map((u: any) => u.name)
                    // Optionally add a fallback/temporary option
                    if (!names.includes('Pengganti Sementara')) {
                        names.push('Pengganti Sementara')
                    }
                    setStaffOptions(names)
                }
            } catch (err) {
                console.error('Failed to fetch staff:', err)
            } finally {
                setLoadingStaff(false)
            }
        }
        fetchStaff()
    }, [])

    const set = <K extends keyof FormData>(key: K, value: FormData[K]) =>
        setForm(prev => ({ ...prev, [key]: value }))

    const handleSubmit = async () => {
        setSubmitting(true)
        try {
            const res = await fetch('/api/laporan-piket', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form),
            })
            if (!res.ok) throw new Error('Failed to submit')
            setSubmitted(true)
        } catch (err) {
            console.error(err)
            alert('Gagal mengirim laporan. Silakan coba lagi.')
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div>
            {submitted ? (
                <div className="piket-success-page">
                    {/* Animated background circles */}
                    <div className="success-bg-circle c1" />
                    <div className="success-bg-circle c2" />
                    <div className="success-bg-circle c3" />

                    <div className="success-card">
                        {/* Animated checkmark */}
                        <div className="success-check-ring">
                            <svg className="success-check-svg" viewBox="0 0 52 52">
                                <circle className="success-check-circle" cx="26" cy="26" r="24" fill="none" />
                                <path className="success-check-path" fill="none" d="M14 27l7 7 16-16" />
                            </svg>
                        </div>

                        <h2 className="success-title">Laporan Berhasil Terkirim!</h2>
                        <p className="success-subtitle">
                            Laporan piket kantor telah tersimpan di sistem dan siap untuk direkapitulasi.
                        </p>

                        {/* Summary */}
                        <div className="success-summary">
                            <div className="success-summary-item">
                                <span className="success-summary-label">Petugas</span>
                                <span className="success-summary-value">{form.namaPetugas || '—'}</span>
                            </div>
                            <div className="success-summary-divider" />
                            <div className="success-summary-item">
                                <span className="success-summary-label">Tanggal</span>
                                <span className="success-summary-value">
                                    {form.tanggal ? new Date(form.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'}
                                </span>
                            </div>
                            <div className="success-summary-divider" />
                            <div className="success-summary-item">
                                <span className="success-summary-label">Shift</span>
                                <span className="success-summary-value">{form.jamMasuk || '--:--'} — {form.jamKeluar || '--:--'}</span>
                            </div>
                        </div>

                        {/* Action buttons */}
                        <div className="success-actions">
                            <button className="piket-btn primary" onClick={() => { setForm(initialFormData); setSubmitted(false); setStep(0) }}>
                                <ClipboardList size={18} /> Buat Laporan Baru
                            </button>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="piket-container">
                    {/* Step Indicators */}
                    <div className="piket-steps-wrapper">
                        <div className="piket-step-line-bg" />
                        <div className="piket-step-line-progress" style={{ width: `${(step / (STEPS.length - 1)) * 100}%` }} />
                        <div className="piket-steps">
                            {STEPS.map((s, i) => (
                                <div key={i} className={`piket-step ${i === step ? 'active' : ''} ${i < step ? 'done' : ''}`} onClick={() => i < step && setStep(i)}>
                                    <div className="piket-step-circle">
                                        {i < step ? <Check size={20} /> : <s.icon size={20} />}
                                    </div>
                                    <span className="piket-step-label">{s.title}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Form Body */}
                    <div className="piket-form-body shadow-xl">
                        {/* ──── PAGE 1 ──── */}
                        {step === 0 && (
                            <div className="piket-page" key="page1">
                                <h3 className="piket-page-title"><ClipboardList size={24} /> Informasi Umum</h3>

                                <div className="piket-section">
                                    <div className="piket-row">
                                        <div className="piket-field">
                                            <label className="piket-label">Email Petugas</label>
                                            <input className="piket-input" type="email" placeholder="email@contoh.com" value={form.email} onChange={e => set('email', e.target.value)} />
                                        </div>
                                        <div className="piket-field">
                                            <label className="piket-label">Tanggal Laporan</label>
                                            <input className="piket-input" type="date" value={form.tanggal} onChange={e => set('tanggal', e.target.value)} />
                                        </div>
                                    </div>

                                    <div className="piket-field">
                                        <label className="piket-label">Nama Petugas Piket</label>
                                        <select className="piket-input" value={form.namaPetugas} onChange={e => set('namaPetugas', e.target.value)} disabled={loadingStaff}>
                                            <option value="">— Pilih Petugas —</option>
                                            {loadingStaff && <option value="" disabled>Memuat data...</option>}
                                            {staffOptions.map(p => <option key={p} value={p}>{p}</option>)}
                                        </select>
                                    </div>

                                    <div className="piket-row">
                                        <div className="piket-field">
                                            <label className="piket-label">Jam Masuk</label>
                                            <input className="piket-input" type="time" value={form.jamMasuk} onChange={e => set('jamMasuk', e.target.value)} />
                                        </div>
                                        <div className="piket-field">
                                            <label className="piket-label">Jam Keluar</label>
                                            <input className="piket-input" type="time" value={form.jamKeluar} onChange={e => set('jamKeluar', e.target.value)} />
                                        </div>
                                    </div>
                                </div>

                                <div className="piket-section">
                                    <h4 className="piket-section-title">Pemeliharaan & Keamanan</h4>
                                    <MultiCheck label="Lampu Pagi Hari" options={LAMPU_OPTIONS} selected={form.lampu} onChange={v => set('lampu', v)} />

                                    <div className="piket-field">
                                        <label className="piket-label">Laporan Keamanan & Insiden</label>
                                        <textarea className="piket-input piket-textarea" placeholder="Tuliskan jika ada insiden atau laporan keamanan khusus..." value={form.laporanKeamanan} onChange={e => set('laporanKeamanan', e.target.value)} />
                                    </div>

                                    <MultiCheck label="Kebersihan Kantor" options={KEBERSIHAN_OPTIONS} selected={form.kebersihan} onChange={v => set('kebersihan', v)} />

                                    <MultiCheck
                                        label="Ruangan yang Digunakan"
                                        options={RUANGAN_OPTIONS}
                                        selected={form.ruangan}
                                        onChange={v => set('ruangan', v)}
                                        customKey="Yang lain"
                                        customValue={form.ruanganLain}
                                        onCustomChange={v => set('ruanganLain', v)}
                                        dense
                                    />
                                </div>

                                <div className="piket-section">
                                    <h4 className="piket-section-title">Log Aktivitas & Utilitas</h4>
                                    <div className="piket-field">
                                        <label className="piket-label">Kegiatan Hari Ini</label>
                                        <textarea className="piket-input piket-textarea" placeholder="Apa saja yang dikerjakan hari ini?" value={form.kegiatanHariIni} onChange={e => set('kegiatanHariIni', e.target.value)} />
                                    </div>

                                    <div className="piket-field">
                                        <label className="piket-label">Kegiatan Esok Hari (Rencana)</label>
                                        <textarea className="piket-input piket-textarea" placeholder="Rencana kegiatan untuk besok..." value={form.kegiatanEsokHari} onChange={e => set('kegiatanEsokHari', e.target.value)} />
                                    </div>

                                    <div className="piket-row">
                                        <div className="piket-field">
                                            <label className="piket-label">Meteran Air (EGP)</label>
                                            <input className="piket-input" type="text" placeholder="Angka meteran..." value={form.meteranAir} onChange={e => set('meteranAir', e.target.value)} />
                                        </div>
                                        <div className="piket-field">
                                            <label className="piket-label">Meteran Listrik (EGP)</label>
                                            <input className="piket-input" type="text" placeholder="Angka meteran..." value={form.meteranListrik} onChange={e => set('meteranListrik', e.target.value)} />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* ──── PAGE 2 ──── */}
                        {step === 1 && (
                            <div className="piket-page" key="page2">
                                <h3 className="piket-page-title"><Home size={24} /> Operasional Hostel</h3>

                                <div className="piket-section">
                                    <MultiCheck label="Kamar yang Terisi" options={KAMAR_OPTIONS} selected={form.kamarTerisi} onChange={v => set('kamarTerisi', v)} dense />
                                </div>

                                <div className="piket-section">
                                    <MultiCheck label="Persediaan Snack & Dapur" options={SNACK_OPTIONS} selected={form.snack} onChange={v => set('snack', v)} />
                                </div>

                                <div className="piket-section">
                                    <MultiCheck
                                        label="Beres-beres Area Lobby"
                                        options={LOBBY_OPTIONS}
                                        selected={form.beresLobby}
                                        onChange={v => set('beresLobby', v)}
                                        customKey="Yang lain"
                                        customValue={form.beresLobbyLain}
                                        onCustomChange={v => set('beresLobbyLain', v)}
                                    />
                                </div>

                                <div className="piket-section">
                                    <h4 className="piket-section-title">Teknis & Keuangan Hostel</h4>
                                    <div className="piket-row">
                                        <div className="piket-field">
                                            <label className="piket-label">Kondisi Wifi Hostel</label>
                                            <input className="piket-input" type="text" placeholder="Lancar / Gangguan / Rincian..." value={form.wifiHostel} onChange={e => set('wifiHostel', e.target.value)} />
                                        </div>
                                        <div className="piket-field">
                                            <label className="piket-label">Status Pembayaran</label>
                                            <input className="piket-input" type="text" placeholder="Ada Pelunasan? / Tidak..." value={form.adaPembayaranHostel} onChange={e => set('adaPembayaranHostel', e.target.value)} />
                                        </div>
                                    </div>

                                    <div className="piket-field">
                                        <label className="piket-label">Rincian Pembayaran Hostel</label>
                                        <textarea className="piket-input piket-textarea" placeholder="Nama tamu and jumlah pembayaran jika ada..." value={form.rincianPembayaranHostel} onChange={e => set('rincianPembayaranHostel', e.target.value)} />
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* ──── PAGE 3 ──── */}
                        {step === 2 && (
                            <div className="piket-page" key="page3">
                                <h3 className="piket-page-title"><Building2 size={24} /> Operasional Auditorium</h3>

                                <div className="piket-row">
                                    {/* Penyewa 1 */}
                                    <div className="piket-section-card">
                                        <h4 className="piket-section-subtitle">Penyewa Utama</h4>
                                        <SingleSelect
                                            label="Nama Penyewa / Organisasi"
                                            options={PENYEWA_OPTIONS}
                                            value={form.penyewa1}
                                            onChange={v => set('penyewa1', v)}
                                            customKey="Yang lain"
                                            customValue={form.penyewa1Nama}
                                            onCustomChange={v => set('penyewa1Nama', v)}
                                        />
                                        <div className="piket-field">
                                            <label className="piket-label">Rincian Sewa</label>
                                            <input className="piket-input" type="text" placeholder="Aula 4 jam + proyektor..." value={form.rincianBiaya1} onChange={e => set('rincianBiaya1', e.target.value)} />
                                        </div>
                                        <div className="piket-field">
                                            <label className="piket-label">Total Biaya (EGP)</label>
                                            <input className="piket-input" type="text" placeholder="0" value={form.totalBiaya1} onChange={e => set('totalBiaya1', e.target.value)} />
                                        </div>
                                    </div>

                                    {/* Penyewa 2 */}
                                    <div className="piket-section-card">
                                        <h4 className="piket-section-subtitle">Penyewa Tambahan</h4>
                                        <SingleSelect
                                            label="Nama Penyewa / Organisasi"
                                            options={PENYEWA_OPTIONS}
                                            value={form.penyewa2}
                                            onChange={v => set('penyewa2', v)}
                                            customKey="Yang lain"
                                            customValue={form.penyewa2Nama}
                                            onCustomChange={v => set('penyewa2Nama', v)}
                                        />
                                        <div className="piket-field">
                                            <label className="piket-label">Rincian Sewa</label>
                                            <input className="piket-input" type="text" placeholder="..." value={form.rincianBiaya2} onChange={e => set('rincianBiaya2', e.target.value)} />
                                        </div>
                                        <div className="piket-field">
                                            <label className="piket-label">Total Biaya (EGP)</label>
                                            <input className="piket-input" type="text" placeholder="0" value={form.totalBiaya2} onChange={e => set('totalBiaya2', e.target.value)} />
                                        </div>
                                    </div>
                                </div>

                                <div className="piket-section">
                                    <h4 className="piket-section-title">Lain-lain</h4>
                                    <MultiCheck
                                        label="Item Pembayaran Lainnya"
                                        options={PEMBAYARAN_LAIN_OPTIONS}
                                        selected={form.pembayaranLain}
                                        onChange={v => set('pembayaranLain', v)}
                                        customKey="Yang lain"
                                        customValue={form.pembayaranLainCustom}
                                        onCustomChange={v => set('pembayaranLainCustom', v)}
                                    />

                                    <div className="piket-field">
                                        <label className="piket-label">Rincian Biaya Tambahan</label>
                                        <textarea className="piket-input piket-textarea" placeholder="Contoh: Sewa Kursi 50 pcs (500 EGP)" value={form.rincianBiayaLain} onChange={e => set('rincianBiayaLain', e.target.value)} />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Navigation */}
                    <div className="piket-nav">
                        {step > 0 && (
                            <button className="piket-btn secondary" onClick={() => setStep(step - 1)}>
                                <ChevronLeft size={20} /> Kembali
                            </button>
                        )}
                        <div style={{ flex: 1 }} />
                        {step < STEPS.length - 1 ? (
                            <button className="piket-btn primary" onClick={() => setStep(step + 1)}>
                                Lanjut <ChevronRight size={20} />
                            </button>
                        ) : (
                            <button className="piket-btn submit" onClick={handleSubmit} disabled={submitting}>
                                {submitting ? 'Mengirim...' : 'Kirim Laporan'} <Send size={20} />
                            </button>
                        )}
                    </div>

                </div>
            )}

            {/* Inline Styles */}
            <style jsx global>{`
        .piket-container {
          max-width: 900px;
          margin: 0 auto;
          padding: 20px 0;
          animation: fadeIn var(--transition-base) ease-out;
        }

        /* Step Indicators */
        .piket-steps-wrapper {
          position: relative;
          margin-bottom: 40px;
          padding: 0 40px;
        }
        
        .piket-steps {
          display: flex;
          justify-content: space-between;
          align-items: center;
          position: relative;
          z-index: 1;
        }

        .piket-step-line-bg {
          position: absolute;
          top: 24px;
          left: 40px;
          right: 40px;
          height: 2px;
          background: var(--color-bg-secondary);
          z-index: 0;
        }

        .piket-step-line-progress {
          position: absolute;
          top: 24px;
          left: 40px;
          height: 2px;
          background: var(--color-primary);
          transition: width var(--transition-slow);
          z-index: 0;
        }

        .piket-step {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
          cursor: default;
          transition: transform var(--transition-base);
        }

        .piket-step.done { 
          cursor: pointer; 
        }
        
        .piket-step.done:hover {
          transform: translateY(-2px);
        }

        .piket-step-circle {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--color-bg-card);
          color: var(--color-text-muted);
          border: 2px solid var(--color-bg-secondary);
          transition: all var(--transition-base);
          box-shadow: var(--shadow-sm);
        }

        .piket-step.active .piket-step-circle {
          background: var(--color-primary);
          color: white;
          border-color: var(--color-primary);
          box-shadow: 0 8px 16px rgba(139, 69, 19, 0.2);
          transform: scale(1.1);
        }

        .piket-step.done .piket-step-circle {
          background: var(--color-success);
          color: white;
          border-color: var(--color-success);
        }

        .piket-step-label {
          font-size: 0.85rem;
          font-weight: 600;
          color: var(--color-text-muted);
          transition: color var(--transition-base);
          text-align: center;
          max-width: 120px;
        }

        .piket-step.active .piket-step-label { 
          color: var(--color-primary); 
          font-weight: 700;
        }
        .piket-step.done .piket-step-label { 
          color: var(--color-success); 
        }

        /* Form Body */
        .piket-form-body {
          background: var(--color-bg-card);
          border-radius: var(--radius-2xl);
          box-shadow: var(--shadow-xl);
          padding: 40px;
          border: 1px solid rgba(139, 69, 19, 0.08);
          position: relative;
          overflow: hidden;
          min-height: 400px;
        }

        .piket-page {
          animation: slideUp var(--transition-base) ease-out;
        }

        .piket-page-title {
          font-size: 1.5rem;
          margin-bottom: 24px;
          display: flex;
          align-items: center;
          gap: 12px;
          color: var(--color-primary);
          border-bottom: 1px solid var(--color-bg-secondary);
          padding-bottom: 16px;
        }

        /* Grouping */
        .piket-section {
          margin-bottom: 32px;
        }
        
        .piket-section-title {
           font-size: 0.9rem;
           text-transform: uppercase;
           letter-spacing: 0.05em;
           color: var(--color-text-muted);
           margin-bottom: 16px;
           font-weight: 700;
        }

        /* Fields */
        .piket-field { 
          margin-bottom: 24px; 
        }

        .piket-label {
          display: block;
          margin-bottom: 8px;
          font-size: 0.9rem;
          font-weight: 600;
          color: var(--color-text-secondary);
        }

        .piket-input {
          width: 100%;
          padding: 12px 16px;
          font-size: 1rem;
          border: 1.5px solid rgba(139, 69, 19, 0.1);
          border-radius: var(--radius-lg);
          background: var(--color-bg-primary);
          color: var(--color-text-primary);
          transition: all var(--transition-fast);
          font-family: inherit;
        }

        .piket-input:focus {
          outline: none;
          border-color: var(--color-primary);
          background: var(--color-bg-card);
          box-shadow: 0 0 0 4px rgba(139, 69, 19, 0.08);
        }

        .piket-input::placeholder {
          color: var(--color-text-muted);
          opacity: 0.6;
        }

        .piket-textarea {
          min-height: 100px;
          resize: vertical;
        }

        .piket-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
        }

        @media (max-width: 600px) {
          .piket-row { grid-template-columns: 1fr; }
          .piket-steps-wrapper { padding: 0 10px; }
          .piket-steps { gap: 10px; }
          .piket-step-line-bg, .piket-step-line-progress { display: none; }
        }

        /* Checkbox/Selectable Grid */
        .piket-check-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
          gap: 8px;
        }

        .piket-check-item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 14px;
          border-radius: 10px;
          border: 1.5px solid rgba(139, 69, 19, 0.08);
          background: var(--color-bg-primary);
          cursor: pointer;
          font-size: 0.88rem;
          color: var(--color-text-secondary);
          transition: all 0.2s ease;
          user-select: none;
          position: relative;
          line-height: 1.4;
        }

        .piket-check-item:hover {
          border-color: rgba(139, 69, 19, 0.25);
          background: rgba(139, 69, 19, 0.03);
        }

        .piket-check-item.checked {
          border-color: var(--color-primary);
          background: rgba(139, 69, 19, 0.06);
          color: var(--color-text-primary);
        }

        .piket-check-item input { 
          position: absolute; 
          opacity: 0; 
          pointer-events: none;
        }

        .piket-check-box {
          width: 18px;
          height: 18px;
          min-width: 18px;
          border-radius: 5px;
          border: 2px solid rgba(139, 69, 19, 0.18);
          display: flex;
          align-items: center;
          justify-content: center;
          color: transparent;
          transition: all 0.2s ease;
          flex-shrink: 0;
          background: var(--color-bg-card);
        }

        .piket-check-item.checked .piket-check-box {
          background: var(--color-primary);
          border-color: var(--color-primary);
          color: white;
        }

        .piket-check-item.checked .piket-check-box svg {
          width: 12px;
          height: 12px;
          stroke-width: 3;
        }

        /* Radio Styling */
        .piket-radio-dot {
          width: 18px;
          height: 18px;
          min-width: 18px;
          border-radius: 50%;
          border: 2px solid rgba(139, 69, 19, 0.18);
          position: relative;
          flex-shrink: 0;
          transition: all 0.2s ease;
          background: var(--color-bg-card);
        }

        .piket-check-item.radio.checked .piket-radio-dot {
          border-color: var(--color-primary);
          border-width: 2px;
        }

        .piket-check-item.radio.checked .piket-radio-dot::after {
          content: '';
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: var(--color-primary);
        }

        /* Dense variant for compact grids (rooms, etc.) */
        .piket-check-grid.dense {
          grid-template-columns: repeat(auto-fill, minmax(90px, 1fr));
          gap: 6px;
        }
        
        .piket-check-grid.dense .piket-check-item {
          padding: 8px 10px;
          font-size: 0.82rem;
          justify-content: center;
          text-align: center;
          border-radius: 8px;
        }
        
        .piket-check-grid.dense .piket-check-box,
        .piket-check-grid.dense .piket-radio-dot {
          display: none;
        }

        /* Section Cards (Page 3) */
        .piket-section-card {
          background: var(--color-bg-primary);
          border-radius: var(--radius-xl);
          padding: 24px;
          margin-bottom: 24px;
          border: 1.5px solid rgba(139, 69, 19, 0.06);
          transition: border-color var(--transition-base);
        }
        
        .piket-section-card:hover {
          border-color: rgba(139, 69, 19, 0.15);
        }

        .piket-section-subtitle {
          font-size: 1.1rem;
          color: var(--color-primary-dark);
          margin-bottom: 20px;
          font-weight: 700;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        /* Navigation */
        .piket-nav {
          display: flex;
          gap: 16px;
          margin-top: 32px;
          padding: 0 4px;
        }

        .piket-btn {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          padding: 14px 28px;
          font-size: 1rem;
          font-weight: 700;
          border: none;
          border-radius: var(--radius-lg);
          cursor: pointer;
          transition: all var(--transition-base);
          font-family: inherit;
        }

        .piket-btn.primary {
          background: linear-gradient(135deg, var(--color-primary), var(--color-primary-dark));
          color: white;
          box-shadow: 0 4px 12px rgba(139, 69, 19, 0.2);
        }

        .piket-btn.primary:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 16px rgba(139, 69, 19, 0.3);
        }

        .piket-btn.secondary {
          background: var(--color-bg-card);
          color: var(--color-text-secondary);
          border: 1.5px solid rgba(139, 69, 19, 0.15);
        }

        .piket-btn.secondary:hover {
          background: var(--color-bg-secondary);
          border-color: var(--color-primary);
          color: var(--color-primary);
        }

        .piket-btn.submit {
          background: linear-gradient(135deg, var(--color-success), #16a34a);
          color: white;
          box-shadow: 0 4px 12px rgba(34, 197, 94, 0.2);
        }

        .piket-btn.submit:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 16px rgba(34, 197, 94, 0.3);
        }

        /* ═══════ Success Page ═══════ */
        .piket-success-page {
          position: relative;
          min-height: 60vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 40px 20px;
          overflow: hidden;
        }

        .success-bg-circle {
          position: absolute;
          border-radius: 50%;
          opacity: 0.06;
          pointer-events: none;
        }
        .success-bg-circle.c1 {
          width: 400px; height: 400px;
          background: var(--color-success, #22c55e);
          top: -80px; right: -100px;
          animation: floatCircle 6s ease-in-out infinite;
        }
        .success-bg-circle.c2 {
          width: 250px; height: 250px;
          background: var(--color-primary, #8B4513);
          bottom: -40px; left: -60px;
          animation: floatCircle 8s ease-in-out infinite reverse;
        }
        .success-bg-circle.c3 {
          width: 180px; height: 180px;
          background: #3b82f6;
          top: 50%; left: 60%;
          animation: floatCircle 7s ease-in-out infinite 1s;
        }

        @keyframes floatCircle {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(15px, -20px) scale(1.08); }
        }

        .success-card {
          position: relative;
          z-index: 1;
          text-align: center;
          max-width: 520px;
          width: 100%;
          background: var(--color-bg-card, #fff);
          border-radius: 24px;
          padding: 48px 40px 40px;
          box-shadow:
            0 4px 6px rgba(0,0,0,0.04),
            0 20px 50px rgba(0,0,0,0.08);
          border: 1px solid rgba(34, 197, 94, 0.1);
          animation: cardEntrance 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        @keyframes cardEntrance {
          0% { opacity: 0; transform: translateY(30px) scale(0.96); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }

        /* Animated SVG Checkmark */
        .success-check-ring {
          width: 80px;
          height: 80px;
          margin: 0 auto 24px;
          animation: ringPop 0.5s 0.2s cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        @keyframes ringPop {
          0% { transform: scale(0); opacity: 0; }
          60% { transform: scale(1.15); }
          100% { transform: scale(1); opacity: 1; }
        }

        .success-check-svg {
          width: 80px;
          height: 80px;
        }

        .success-check-circle {
          stroke: var(--color-success, #22c55e);
          stroke-width: 2;
          stroke-dasharray: 166;
          stroke-dashoffset: 166;
          animation: strokeDraw 0.6s 0.4s cubic-bezier(0.65, 0, 0.45, 1) forwards;
        }

        .success-check-path {
          stroke: var(--color-success, #22c55e);
          stroke-width: 3;
          stroke-linecap: round;
          stroke-linejoin: round;
          stroke-dasharray: 48;
          stroke-dashoffset: 48;
          animation: strokeDraw 0.4s 0.8s cubic-bezier(0.65, 0, 0.45, 1) forwards;
        }

        @keyframes strokeDraw {
          to { stroke-dashoffset: 0; }
        }

        .success-title {
          font-size: 1.6rem;
          font-weight: 700;
          color: var(--color-text-primary, #111);
          margin-bottom: 8px;
          animation: fadeSlideUp 0.5s 0.6s both;
        }

        .success-subtitle {
          font-size: 0.95rem;
          color: var(--color-text-muted, #6b7280);
          line-height: 1.6;
          margin-bottom: 28px;
          animation: fadeSlideUp 0.5s 0.7s both;
        }

        @keyframes fadeSlideUp {
          0% { opacity: 0; transform: translateY(12px); }
          100% { opacity: 1; transform: translateY(0); }
        }

        /* Summary strip */
        .success-summary {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0;
          background: var(--color-bg-primary, #faf8f5);
          border-radius: 14px;
          padding: 16px 8px;
          margin-bottom: 28px;
          animation: fadeSlideUp 0.5s 0.8s both;
        }

        .success-summary-item {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          padding: 0 12px;
        }

        .success-summary-label {
          font-size: 0.72rem;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: var(--color-text-muted, #9ca3af);
          font-weight: 600;
        }

        .success-summary-value {
          font-size: 0.92rem;
          font-weight: 600;
          color: var(--color-text-primary, #111);
        }

        .success-summary-divider {
          width: 1px;
          height: 32px;
          background: rgba(0,0,0,0.08);
          flex-shrink: 0;
        }

        .success-actions {
          display: flex;
          justify-content: center;
          gap: 12px;
          animation: fadeSlideUp 0.5s 0.9s both;
        }

        @media (max-width: 500px) {
          .success-card { padding: 36px 24px 32px; }
          .success-summary { flex-direction: column; gap: 12px; }
          .success-summary-divider { width: 60%; height: 1px; }
          .success-actions { flex-direction: column; }
        }
      `}</style>
        </div>
    )
}
