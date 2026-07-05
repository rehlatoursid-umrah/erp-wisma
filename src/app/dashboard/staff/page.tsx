'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Sidebar from '@/components/layout/Sidebar'
import Header from '@/components/layout/Header'
import {
    ChevronLeft,
    UserPlus,
    Trash2,
    Search,
    X,
    Eye,
    EyeOff,
    Users,
    Shield,
    Mail,
    Phone,
    Lock,
    Check,
    AlertTriangle,
    Loader2,
    UserCircle2,
    Pencil,
} from 'lucide-react'

// ── Types ──
type StaffMember = {
    id: string
    name: string
    email: string
    role: string
    phoneWA?: string
    avatar?: { url?: string } | string | null
    createdAt: string
}

const ROLE_OPTIONS = [
    { label: 'Direktur', value: 'direktur' },
    { label: 'Bendahara', value: 'bendahara' },
    { label: 'Sekretaris', value: 'sekretaris' },
    { label: 'BPUPD', value: 'bpupd' },
    { label: 'BPPG', value: 'bppg' },
    { label: 'PMIK', value: 'pmik' },
    { label: 'Pengawas Wisma', value: 'pengawas' },
    { label: 'Staff', value: 'staff' },
]

const ROLE_LABELS: Record<string, string> = {
    direktur: 'Direktur',
    bendahara: 'Bendahara',
    sekretaris: 'Sekretaris',
    bpupd: 'BPUPD',
    bppg: 'BPPG',
    pmik: 'PMIK',
    pengawas: 'Pengawas Wisma',
    staff: 'Staff',
}

const ROLE_COLORS: Record<string, string> = {
    direktur: '#dc2626',
    bendahara: '#059669',
    sekretaris: '#7c3aed',
    bpupd: '#2563eb',
    bppg: '#d97706',
    pmik: '#0891b2',
    pengawas: '#be185d',
    staff: '#6b7280',
}

export default function StaffManagementPage() {
    const router = useRouter()

    // ── Layout state ──
    const [isSidebarOpen, setIsSidebarOpen] = useState(false)

    // ── Auth state ──
    const [currentUser, setCurrentUser] = useState<StaffMember | null>(null)
    const [authLoading, setAuthLoading] = useState(true)

    // ── Staff list ──
    const [staffList, setStaffList] = useState<StaffMember[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState('')

    // ── Add staff modal ──
    const [showAddModal, setShowAddModal] = useState(false)
    const [addForm, setAddForm] = useState({
        name: '',
        email: '',
        password: '',
        role: 'staff',
        phoneWA: '',
    })
    const [showAddPassword, setShowAddPassword] = useState(false)
    const [addLoading, setAddLoading] = useState(false)
    const [addError, setAddError] = useState('')
    const [addSuccess, setAddSuccess] = useState(false)

    // ── Delete confirmation modal ──
    const [deleteTarget, setDeleteTarget] = useState<StaffMember | null>(null)
    const [deletePassword, setDeletePassword] = useState('')
    const [showDeletePassword, setShowDeletePassword] = useState(false)
    const [deleteLoading, setDeleteLoading] = useState(false)
    const [deleteError, setDeleteError] = useState('')

    // ── Edit role modal ──
    const [editTarget, setEditTarget] = useState<StaffMember | null>(null)
    const [editRoleValue, setEditRoleValue] = useState('')
    const [editLoading, setEditLoading] = useState(false)
    const [editError, setEditError] = useState('')

    // ── Toast ──
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)

    // ── Auth check ──
    useEffect(() => {
        fetch('/api/users/me')
            .then(res => res.json())
            .then(data => {
                if (data?.user?.role === 'sekretaris') {
                    setCurrentUser(data.user)
                } else {
                    router.push('/dashboard')
                }
            })
            .catch(() => router.push('/'))
            .finally(() => setAuthLoading(false))
    }, [router])

    // ── Fetch staff ──
    const fetchStaff = useCallback(async () => {
        setLoading(true)
        try {
            const res = await fetch('/api/staff')
            if (res.ok) {
                const data = await res.json()
                setStaffList(data.staff || [])
            }
        } catch (err) {
            console.error('Failed to fetch staff:', err)
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        if (currentUser) fetchStaff()
    }, [currentUser, fetchStaff])

    // ── Toast auto-dismiss ──
    useEffect(() => {
        if (toast) {
            const timer = setTimeout(() => setToast(null), 3500)
            return () => clearTimeout(timer)
        }
    }, [toast])

    // ── Filtered staff ──
    const filteredStaff = staffList.filter(s => {
        const q = searchQuery.toLowerCase()
        return (
            s.name.toLowerCase().includes(q) ||
            s.email.toLowerCase().includes(q) ||
            (ROLE_LABELS[s.role] || s.role).toLowerCase().includes(q)
        )
    })

    // ── Add Staff ──
    const handleEditRole = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!editTarget) return

        setEditLoading(true)
        setEditError('')
        
        try {
            const res = await fetch(`/api/staff/${editTarget.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ role: editRoleValue }),
            })

            const data = await res.json()

            if (!res.ok) {
                setEditError(data.error || 'Gagal memperbarui role staff')
                return
            }

            setToast({ message: 'Role staff berhasil diperbarui', type: 'success' })
            setEditTarget(null)
            fetchStaff()
        } catch (err) {
            setEditError('Terjadi kesalahan jaringan')
        } finally {
            setEditLoading(false)
        }
    }

    const handleAddStaff = async (e: React.FormEvent) => {
        e.preventDefault()
        setAddError('')
        setAddLoading(true)

        try {
            const res = await fetch('/api/staff', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(addForm),
            })
            const data = await res.json()

            if (res.ok) {
                setAddSuccess(true)
                setToast({ message: `${addForm.name} berhasil didaftarkan!`, type: 'success' })
                setTimeout(() => {
                    setShowAddModal(false)
                    setAddSuccess(false)
                    setAddForm({ name: '', email: '', password: '', role: 'staff', phoneWA: '' })
                    fetchStaff()
                }, 1200)
            } else {
                setAddError(data.error || 'Gagal mendaftarkan staff')
            }
        } catch {
            setAddError('Terjadi kesalahan koneksi')
        } finally {
            setAddLoading(false)
        }
    }

    // ── Delete Staff ──
    const handleDeleteStaff = async () => {
        if (!deleteTarget) return
        setDeleteError('')
        setDeleteLoading(true)

        try {
            const res = await fetch(`/api/staff/${deleteTarget.id}`, {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: deletePassword }),
            })
            const data = await res.json()

            if (res.ok) {
                setToast({ message: `${deleteTarget.name} berhasil dihapus`, type: 'success' })
                setDeleteTarget(null)
                setDeletePassword('')
                fetchStaff()
            } else {
                setDeleteError(data.error || 'Gagal menghapus staff')
            }
        } catch {
            setDeleteError('Terjadi kesalahan koneksi')
        } finally {
            setDeleteLoading(false)
        }
    }

    // ── Get avatar URL ──
    const getAvatarUrl = (staff: StaffMember): string | null => {
        if (!staff.avatar) return null
        if (typeof staff.avatar === 'object' && staff.avatar.url) return staff.avatar.url
        return null
    }

    // ── Loading state ──
    if (authLoading) {
        return (
            <div className="dashboard-layout">
                <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
                <div className="main-content">
                    <Header onMenuClick={() => setIsSidebarOpen(prev => !prev)} />
                    <main className="content-area" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
                        <Loader2 size={32} className="animate-spin" style={{ color: 'var(--color-primary)' }} />
                    </main>
                </div>
            </div>
        )
    }

    return (
        <div className="dashboard-layout">
            <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
            <div className="main-content">
                <Header onMenuClick={() => setIsSidebarOpen(prev => !prev)} />
                <main className="content-area staff-management-page">

                    {/* ═══ HEADER ═══ */}
                    <div className="staff-page-header">
                        <button className="staff-back-btn" onClick={() => router.push('/dashboard')}>
                            <ChevronLeft size={18} /> Kembali
                        </button>
                        <div className="staff-title-row">
                            <div className="staff-title-group">
                                <h1 className="staff-page-title">
                                    <Shield size={24} /> Kelola Staff
                                </h1>
                                <span className="staff-count-badge">{staffList.length} anggota</span>
                            </div>
                            <button className="staff-add-btn" onClick={() => setShowAddModal(true)}>
                                <UserPlus size={18} />
                                <span>Tambah Staff</span>
                            </button>
                        </div>
                    </div>

                    {/* ═══ SEARCH BAR ═══ */}
                    <div className="staff-search-wrapper">
                        <Search size={16} className="staff-search-icon" />
                        <input
                            type="text"
                            className="staff-search-input"
                            placeholder="Cari nama, email, atau jabatan..."
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                        />
                        {searchQuery && (
                            <button className="staff-search-clear" onClick={() => setSearchQuery('')}>
                                <X size={14} />
                            </button>
                        )}
                    </div>

                    {/* ═══ STAFF LIST ═══ */}
                    {loading ? (
                        <div className="staff-loading">
                            <Loader2 size={28} className="animate-spin" style={{ color: 'var(--color-primary)' }} />
                            <p>Memuat data staff...</p>
                        </div>
                    ) : filteredStaff.length === 0 ? (
                        <div className="staff-empty">
                            <Users size={48} />
                            <p>{searchQuery ? 'Tidak ada staff yang cocok' : 'Belum ada staff terdaftar'}</p>
                        </div>
                    ) : (
                        <div className="staff-list">
                            {filteredStaff.map(staff => (
                                <div key={staff.id} className="staff-card">
                                    <div className="staff-card-left">
                                        <div className="staff-avatar">
                                            {getAvatarUrl(staff) ? (
                                                <img src={getAvatarUrl(staff)!} alt={staff.name} />
                                            ) : (
                                                <UserCircle2 size={22} />
                                            )}
                                        </div>
                                        <div className="staff-info">
                                            <h3 className="staff-name">{staff.name}</h3>
                                            <p className="staff-email">{staff.email}</p>
                                            <div className="staff-meta">
                                                <span
                                                    className="staff-role-badge"
                                                    style={{
                                                        background: `${ROLE_COLORS[staff.role] || '#6b7280'}14`,
                                                        color: ROLE_COLORS[staff.role] || '#6b7280',
                                                        borderColor: `${ROLE_COLORS[staff.role] || '#6b7280'}30`,
                                                    }}
                                                >
                                                    {ROLE_LABELS[staff.role] || staff.role}
                                                </span>
                                                {staff.phoneWA && (
                                                    <span className="staff-phone">
                                                        <Phone size={11} /> {staff.phoneWA}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="staff-card-right">
                                        <span className="staff-joined">
                                            Bergabung {new Date(staff.createdAt).toLocaleDateString('id-ID', {
                                                day: 'numeric',
                                                month: 'short',
                                                year: 'numeric',
                                            })}
                                        </span>
                                        {staff.id !== currentUser?.id && (
                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                <button
                                                    className="staff-delete-btn"
                                                    style={{ backgroundColor: '#f3f4f6', color: '#4b5563' }}
                                                    onClick={() => {
                                                        setEditTarget(staff)
                                                        setEditRoleValue(staff.role)
                                                        setEditError('')
                                                    }}
                                                    title="Edit Role"
                                                >
                                                    <Pencil size={15} />
                                                </button>
                                                <button
                                                    className="staff-delete-btn"
                                                    onClick={() => {
                                                        setDeleteTarget(staff)
                                                        setDeletePassword('')
                                                        setDeleteError('')
                                                    }}
                                                    title="Hapus staff"
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* ═══ EDIT ROLE MODAL ═══ */}
                    {editTarget && (
                        <div className="staff-modal-overlay" onClick={() => !editLoading && setEditTarget(null)}>
                            <div className="staff-modal" onClick={e => e.stopPropagation()}>
                                <div className="staff-modal-accent accent-edit" style={{ backgroundColor: '#f59e0b' }} />
                                <div className="staff-modal-header">
                                    <div className="staff-modal-title-row">
                                        <Pencil size={20} color="#f59e0b" />
                                        <h2>Edit Role Staff</h2>
                                    </div>
                                    <button
                                        type="button"
                                        className="staff-modal-close"
                                        onClick={() => setEditTarget(null)}
                                        disabled={editLoading}
                                    >
                                        <X size={20} />
                                    </button>
                                </div>

                                <div className="staff-delete-warning" style={{ backgroundColor: '#fffbeb', color: '#b45309', border: '1px solid #fde68a' }}>
                                    <AlertTriangle size={18} />
                                    <p>Anda akan mengubah role untuk <strong>{editTarget.name}</strong>.</p>
                                </div>

                                <form onSubmit={handleEditRole} className="staff-modal-form">
                                    <div className="staff-field">
                                        <label className="staff-field-label">
                                            <Shield size={13} /> Role Baru
                                        </label>
                                        <select
                                            className="staff-field-input staff-field-select"
                                            value={editRoleValue}
                                            onChange={e => setEditRoleValue(e.target.value)}
                                            disabled={editLoading}
                                        >
                                            {ROLE_OPTIONS.map(opt => (
                                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                                            ))}
                                        </select>
                                    </div>

                                    {editError && (
                                        <div className="staff-form-error">
                                            <AlertTriangle size={14} /> {editError}
                                        </div>
                                    )}

                                    <div className="staff-delete-actions" style={{ marginTop: '24px' }}>
                                        <button
                                            type="button"
                                            className="staff-cancel-btn"
                                            onClick={() => setEditTarget(null)}
                                            disabled={editLoading}
                                        >
                                            Batal
                                        </button>
                                        <button
                                            type="submit"
                                            className="staff-submit-btn"
                                            style={{ backgroundColor: '#f59e0b', margin: 0, height: '42px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                                            disabled={editLoading}
                                        >
                                            {editLoading ? (
                                                <><Loader2 className="animate-spin" size={16} /> Menyimpan...</>
                                            ) : (
                                                <><Check size={16} /> Simpan Perubahan</>
                                            )}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    )}

                    {/* ═══ ADD STAFF MODAL ═══ */}
                    {showAddModal && (
                        <div className="staff-modal-overlay" onClick={() => !addLoading && setShowAddModal(false)}>
                            <div className="staff-modal" onClick={e => e.stopPropagation()}>
                                <div className="staff-modal-accent accent-add" />
                                <div className="staff-modal-header">
                                    <div className="staff-modal-title-row">
                                        <UserPlus size={20} />
                                        <h2>Daftarkan Staff Baru</h2>
                                    </div>
                                    <button className="staff-modal-close" onClick={() => !addLoading && setShowAddModal(false)}>
                                        <X size={18} />
                                    </button>
                                </div>

                                <form onSubmit={handleAddStaff} className="staff-modal-form">
                                    {/* Name */}
                                    <div className="staff-field">
                                        <label className="staff-field-label">
                                            <UserCircle2 size={13} /> Nama Lengkap
                                        </label>
                                        <input
                                            type="text"
                                            className="staff-field-input"
                                            placeholder="Nama lengkap staff"
                                            value={addForm.name}
                                            onChange={e => setAddForm({ ...addForm, name: e.target.value })}
                                            required
                                        />
                                    </div>

                                    {/* Email */}
                                    <div className="staff-field">
                                        <label className="staff-field-label">
                                            <Mail size={13} /> Email
                                        </label>
                                        <input
                                            type="email"
                                            className="staff-field-input"
                                            placeholder="email@wisma.com"
                                            value={addForm.email}
                                            onChange={e => setAddForm({ ...addForm, email: e.target.value })}
                                            required
                                        />
                                    </div>

                                    {/* Role */}
                                    <div className="staff-field">
                                        <label className="staff-field-label">
                                            <Shield size={13} /> Jabatan
                                        </label>
                                        <select
                                            className="staff-field-input staff-field-select"
                                            value={addForm.role}
                                            onChange={e => setAddForm({ ...addForm, role: e.target.value })}
                                        >
                                            {ROLE_OPTIONS.map(opt => (
                                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                                            ))}
                                        </select>
                                    </div>

                                    {/* Password */}
                                    <div className="staff-field">
                                        <label className="staff-field-label">
                                            <Lock size={13} /> Password
                                        </label>
                                        <div className="staff-pw-wrapper">
                                            <input
                                                type={showAddPassword ? 'text' : 'password'}
                                                className="staff-field-input staff-pw-input"
                                                placeholder="Min. 6 karakter"
                                                value={addForm.password}
                                                onChange={e => setAddForm({ ...addForm, password: e.target.value })}
                                                required
                                                minLength={6}
                                            />
                                            <button
                                                type="button"
                                                className="staff-pw-toggle"
                                                onClick={() => setShowAddPassword(!showAddPassword)}
                                            >
                                                {showAddPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                                            </button>
                                        </div>
                                    </div>

                                    {/* WhatsApp */}
                                    <div className="staff-field">
                                        <label className="staff-field-label">
                                            <Phone size={13} /> WhatsApp <span className="staff-optional">(opsional)</span>
                                        </label>
                                        <input
                                            type="text"
                                            className="staff-field-input"
                                            placeholder="+62..."
                                            value={addForm.phoneWA}
                                            onChange={e => setAddForm({ ...addForm, phoneWA: e.target.value })}
                                        />
                                    </div>

                                    {addError && (
                                        <div className="staff-form-error">
                                            <AlertTriangle size={14} /> {addError}
                                        </div>
                                    )}

                                    <button
                                        type="submit"
                                        disabled={addLoading}
                                        className={`staff-submit-btn ${addSuccess ? 'staff-submit-success' : ''}`}
                                    >
                                        {addSuccess ? (
                                            <><Check size={18} /> Berhasil Didaftarkan!</>
                                        ) : addLoading ? (
                                            <><Loader2 size={18} className="animate-spin" /> Mendaftarkan...</>
                                        ) : (
                                            <><UserPlus size={18} /> Daftarkan Staff</>
                                        )}
                                    </button>
                                </form>
                            </div>
                        </div>
                    )}

                    {/* ═══ DELETE CONFIRMATION MODAL ═══ */}
                    {deleteTarget && (
                        <div className="staff-modal-overlay" onClick={() => !deleteLoading && setDeleteTarget(null)}>
                            <div className="staff-modal staff-modal-delete" onClick={e => e.stopPropagation()}>
                                <div className="staff-modal-accent accent-delete" />
                                <div className="staff-modal-header">
                                    <div className="staff-modal-title-row">
                                        <AlertTriangle size={20} className="text-danger" />
                                        <h2>Konfirmasi Hapus Staff</h2>
                                    </div>
                                    <button className="staff-modal-close" onClick={() => !deleteLoading && setDeleteTarget(null)}>
                                        <X size={18} />
                                    </button>
                                </div>

                                <div className="staff-delete-info">
                                    <div className="staff-delete-avatar">
                                        {getAvatarUrl(deleteTarget) ? (
                                            <img src={getAvatarUrl(deleteTarget)!} alt={deleteTarget.name} />
                                        ) : (
                                            <UserCircle2 size={28} />
                                        )}
                                    </div>
                                    <div>
                                        <p className="staff-delete-name">{deleteTarget.name}</p>
                                        <p className="staff-delete-email">{deleteTarget.email}</p>
                                        <span
                                            className="staff-role-badge"
                                            style={{
                                                background: `${ROLE_COLORS[deleteTarget.role] || '#6b7280'}14`,
                                                color: ROLE_COLORS[deleteTarget.role] || '#6b7280',
                                                borderColor: `${ROLE_COLORS[deleteTarget.role] || '#6b7280'}30`,
                                            }}
                                        >
                                            {ROLE_LABELS[deleteTarget.role] || deleteTarget.role}
                                        </span>
                                    </div>
                                </div>

                                <div className="staff-delete-warning">
                                    <AlertTriangle size={14} />
                                    <p>Data staff akan dihapus permanen dan tidak bisa dikembalikan. Masukkan password Anda untuk konfirmasi.</p>
                                </div>

                                <div className="staff-field">
                                    <label className="staff-field-label">
                                        <Lock size={13} /> Password Anda (Sekretaris)
                                    </label>
                                    <div className="staff-pw-wrapper">
                                        <input
                                            type={showDeletePassword ? 'text' : 'password'}
                                            className="staff-field-input staff-pw-input"
                                            placeholder="Masukkan password Anda"
                                            value={deletePassword}
                                            onChange={e => setDeletePassword(e.target.value)}
                                        />
                                        <button
                                            type="button"
                                            className="staff-pw-toggle"
                                            onClick={() => setShowDeletePassword(!showDeletePassword)}
                                        >
                                            {showDeletePassword ? <EyeOff size={15} /> : <Eye size={15} />}
                                        </button>
                                    </div>
                                </div>

                                {deleteError && (
                                    <div className="staff-form-error">
                                        <AlertTriangle size={14} /> {deleteError}
                                    </div>
                                )}

                                <div className="staff-delete-actions">
                                    <button
                                        className="staff-cancel-btn"
                                        onClick={() => setDeleteTarget(null)}
                                        disabled={deleteLoading}
                                    >
                                        Batal
                                    </button>
                                    <button
                                        className="staff-confirm-delete-btn"
                                        onClick={handleDeleteStaff}
                                        disabled={deleteLoading || !deletePassword}
                                    >
                                        {deleteLoading ? (
                                            <><Loader2 size={16} className="animate-spin" /> Menghapus...</>
                                        ) : (
                                            <><Trash2 size={16} /> Hapus Staff</>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ═══ TOAST ═══ */}
                    {toast && (
                        <div className={`staff-toast staff-toast-${toast.type}`}>
                            {toast.type === 'success' ? <Check size={16} /> : <AlertTriangle size={16} />}
                            {toast.message}
                        </div>
                    )}

                </main>

                {/* ═══ STYLES ═══ */}
                <style jsx global>{`
                    /* ═══ Staff Management Page ═══ */
                    .staff-management-page {
                        padding: 1rem var(--spacing-lg) 3rem;
                        max-width: 720px;
                        margin: 0 auto;
                    }

                    /* Header */
                    .staff-page-header {
                        margin-bottom: 1.25rem;
                    }
                    .staff-back-btn {
                        display: inline-flex; align-items: center; gap: 0.3rem;
                        background: none; border: none; cursor: pointer;
                        font-size: 0.85rem; font-weight: 700; color: var(--color-primary);
                        padding: 0.5rem 0; margin-bottom: 0.25rem;
                    }
                    .staff-title-row {
                        display: flex; align-items: center; justify-content: space-between;
                        flex-wrap: wrap; gap: 0.75rem;
                    }
                    .staff-title-group {
                        display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap;
                    }
                    .staff-page-title {
                        display: flex; align-items: center; gap: 0.5rem;
                        font-size: 1.35rem; font-weight: 800;
                        font-family: var(--font-heading);
                        color: var(--color-text-primary); margin: 0;
                    }
                    .staff-count-badge {
                        font-size: 0.7rem; font-weight: 700;
                        padding: 3px 10px; border-radius: var(--radius-full);
                        background: rgba(139, 69, 19, 0.08); color: var(--color-primary);
                    }
                    .staff-add-btn {
                        display: flex; align-items: center; gap: 0.45rem;
                        padding: 0.6rem 1.1rem; border-radius: var(--radius-lg); border: none;
                        background: linear-gradient(135deg, var(--color-primary), #a0522d);
                        color: white; font-weight: 700; font-size: 0.82rem;
                        cursor: pointer; box-shadow: var(--shadow-md);
                        transition: all 0.2s;
                    }
                    .staff-add-btn:active { transform: scale(0.97); }

                    /* Search */
                    .staff-search-wrapper {
                        position: relative; margin-bottom: 1rem;
                    }
                    .staff-search-icon {
                        position: absolute; left: 0.85rem; top: 50%; transform: translateY(-50%);
                        color: var(--color-text-muted); pointer-events: none;
                    }
                    .staff-search-input {
                        width: 100%; box-sizing: border-box;
                        padding: 0.75rem 2.5rem 0.75rem 2.5rem;
                        border: 1.5px solid var(--color-bg-secondary);
                        border-radius: var(--radius-lg);
                        font-size: 0.88rem; font-weight: 500;
                        outline: none; background: var(--color-bg-card);
                        color: var(--color-text-primary);
                        transition: border-color 0.2s, box-shadow 0.2s;
                        -webkit-appearance: none;
                    }
                    .staff-search-input:focus {
                        border-color: var(--color-primary);
                        box-shadow: 0 0 0 3px rgba(139, 69, 19, 0.08);
                    }
                    .staff-search-input::placeholder {
                        color: var(--color-text-muted); font-weight: 400;
                    }
                    .staff-search-clear {
                        position: absolute; right: 0.75rem; top: 50%; transform: translateY(-50%);
                        background: rgba(0,0,0,0.06); border: none; cursor: pointer;
                        width: 22px; height: 22px; border-radius: 50%;
                        display: flex; align-items: center; justify-content: center;
                        color: var(--color-text-muted);
                    }

                    /* Loading / Empty */
                    .staff-loading, .staff-empty {
                        display: flex; flex-direction: column; align-items: center;
                        justify-content: center; gap: 0.75rem;
                        min-height: 30vh; color: var(--color-text-muted);
                    }
                    .staff-empty p, .staff-loading p {
                        font-weight: 600; font-size: 0.9rem; margin: 0;
                    }

                    /* Staff List */
                    .staff-list {
                        display: flex; flex-direction: column; gap: 0.65rem;
                    }
                    .staff-card {
                        display: flex; align-items: center; justify-content: space-between;
                        background: var(--color-bg-card);
                        border: 1px solid var(--color-bg-secondary);
                        border-radius: var(--radius-xl);
                        padding: 0.9rem 1rem;
                        box-shadow: var(--shadow-sm);
                        transition: all 0.2s;
                        gap: 0.75rem;
                    }
                    .staff-card:hover {
                        box-shadow: var(--shadow-md);
                        border-color: rgba(139, 69, 19, 0.15);
                    }
                    .staff-card-left {
                        display: flex; align-items: center; gap: 0.75rem;
                        min-width: 0; flex: 1;
                    }
                    .staff-avatar {
                        width: 42px; height: 42px; border-radius: 50%; flex-shrink: 0;
                        background: rgba(139, 69, 19, 0.06);
                        display: flex; align-items: center; justify-content: center;
                        overflow: hidden; color: var(--color-primary);
                        border: 2px solid rgba(139, 69, 19, 0.12);
                    }
                    .staff-avatar img {
                        width: 100%; height: 100%; object-fit: cover;
                    }
                    .staff-info {
                        min-width: 0;
                    }
                    .staff-name {
                        font-size: 0.92rem; font-weight: 700; margin: 0;
                        color: var(--color-text-primary);
                        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
                    }
                    .staff-email {
                        font-size: 0.75rem; color: var(--color-text-muted);
                        margin: 0.1rem 0 0.35rem;
                        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
                    }
                    .staff-meta {
                        display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;
                    }
                    .staff-role-badge {
                        font-size: 0.65rem; font-weight: 800; text-transform: uppercase;
                        letter-spacing: 0.04em;
                        padding: 2px 8px; border-radius: var(--radius-full);
                        border: 1px solid;
                    }
                    .staff-phone {
                        font-size: 0.68rem; color: var(--color-text-muted);
                        display: flex; align-items: center; gap: 0.2rem;
                    }
                    .staff-card-right {
                        display: flex; flex-direction: column; align-items: flex-end;
                        gap: 0.4rem; flex-shrink: 0;
                    }
                    .staff-joined {
                        font-size: 0.65rem; color: var(--color-text-muted); font-weight: 500;
                        white-space: nowrap;
                    }
                    .staff-delete-btn {
                        display: flex; align-items: center; justify-content: center;
                        width: 32px; height: 32px; border-radius: var(--radius-md);
                        border: 1.5px solid #fecaca; background: #fff5f5;
                        color: #dc2626; cursor: pointer;
                        transition: all 0.2s;
                    }
                    .staff-delete-btn:active {
                        background: #dc2626; color: white; border-color: #dc2626;
                        transform: scale(0.92);
                    }

                    /* ═══ MODALS ═══ */
                    .staff-modal-overlay {
                        position: fixed; inset: 0; z-index: 9999;
                        background: rgba(0, 0, 0, 0.45);
                        backdrop-filter: blur(4px);
                        display: flex; align-items: center; justify-content: center;
                        padding: 1rem;
                        animation: staffFadeIn 0.2s ease;
                    }
                    @keyframes staffFadeIn { from { opacity: 0; } to { opacity: 1; } }

                    .staff-modal {
                        background: var(--color-bg-card);
                        border-radius: var(--radius-xl);
                        box-shadow: 0 20px 60px rgba(0,0,0,0.2);
                        width: 100%; max-width: 440px;
                        max-height: 90vh; overflow-y: auto;
                        position: relative; overflow-x: hidden;
                        animation: staffSlideUp 0.25s ease;
                    }
                    @keyframes staffSlideUp {
                        from { opacity: 0; transform: translateY(20px); }
                        to { opacity: 1; transform: translateY(0); }
                    }
                    .staff-modal-accent {
                        position: absolute; top: 0; left: 0; right: 0; height: 3px;
                    }
                    .accent-add {
                        background: linear-gradient(90deg, var(--color-primary), #d4a574);
                    }
                    .accent-delete {
                        background: linear-gradient(90deg, #dc2626, #f87171);
                    }
                    .staff-modal-header {
                        display: flex; align-items: center; justify-content: space-between;
                        padding: 1.25rem 1.15rem 0;
                    }
                    .staff-modal-title-row {
                        display: flex; align-items: center; gap: 0.5rem;
                        color: var(--color-text-primary);
                    }
                    .staff-modal-title-row h2 {
                        font-size: 1.05rem; font-weight: 800; margin: 0;
                    }
                    .staff-modal-close {
                        background: none; border: none; cursor: pointer;
                        color: var(--color-text-muted); padding: 0.25rem;
                        border-radius: var(--radius-md);
                        transition: all 0.15s;
                    }
                    .staff-modal-close:hover {
                        background: rgba(0,0,0,0.06); color: var(--color-text-primary);
                    }
                    .staff-modal-form {
                        display: flex; flex-direction: column; gap: 0.85rem;
                        padding: 1rem 1.15rem 1.5rem;
                    }

                    /* Form fields */
                    .staff-field {
                        display: flex; flex-direction: column;
                    }
                    .staff-field-label {
                        display: flex; align-items: center; gap: 0.3rem;
                        font-size: 0.7rem; font-weight: 800; color: var(--color-text-secondary);
                        text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.3rem;
                    }
                    .staff-optional {
                        font-weight: 500; text-transform: none; color: var(--color-text-muted);
                        font-size: 0.65rem;
                    }
                    .staff-field-input {
                        width: 100%; box-sizing: border-box;
                        padding: 0.75rem 0.85rem;
                        border: 1.5px solid var(--color-bg-secondary);
                        border-radius: var(--radius-lg);
                        font-size: 0.88rem; font-weight: 500;
                        outline: none; background: var(--color-bg-card);
                        color: var(--color-text-primary);
                        transition: border-color 0.2s, box-shadow 0.2s;
                        -webkit-appearance: none; appearance: none;
                    }
                    .staff-field-input:focus {
                        border-color: var(--color-primary);
                        box-shadow: 0 0 0 3px rgba(139, 69, 19, 0.08);
                        background: white;
                    }
                    .staff-field-input::placeholder {
                        color: var(--color-text-muted); font-weight: 400;
                    }
                    .staff-field-select {
                        cursor: pointer;
                        background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%239ca3af' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
                        background-repeat: no-repeat;
                        background-position: right 0.8rem center;
                        padding-right: 2.2rem;
                    }

                    /* Password wrapper */
                    .staff-pw-wrapper {
                        position: relative; display: flex; align-items: center;
                    }
                    .staff-pw-input { padding-right: 2.8rem; }
                    .staff-pw-toggle {
                        position: absolute; right: 0.75rem; top: 50%; transform: translateY(-50%);
                        background: none; border: none; cursor: pointer;
                        color: var(--color-text-muted); display: flex; padding: 0;
                    }

                    /* Error */
                    .staff-form-error {
                        display: flex; align-items: center; gap: 0.4rem;
                        font-size: 0.78rem; font-weight: 700; color: var(--color-error);
                        padding: 0.55rem 0.75rem;
                        background: var(--color-error-light, #fef2f2);
                        border-radius: var(--radius-md);
                    }

                    /* Submit */
                    .staff-submit-btn {
                        display: flex; align-items: center; justify-content: center; gap: 0.5rem;
                        padding: 0.85rem; border-radius: var(--radius-lg); border: none;
                        background: linear-gradient(135deg, var(--color-primary), #a0522d);
                        color: white; font-weight: 700; font-size: 0.9rem;
                        cursor: pointer; width: 100%; margin-top: 0.25rem;
                        box-shadow: var(--shadow-md);
                        transition: all 0.2s;
                    }
                    .staff-submit-btn:active { transform: scale(0.98); }
                    .staff-submit-btn:disabled { opacity: 0.6; cursor: not-allowed; }
                    .staff-submit-success {
                        background: linear-gradient(135deg, var(--color-success, #22c55e), #15803d) !important;
                    }

                    /* ═══ DELETE MODAL SPECIFICS ═══ */
                    .staff-modal-delete .staff-modal-title-row {
                        color: #dc2626;
                    }
                    .staff-delete-info {
                        display: flex; align-items: center; gap: 0.75rem;
                        padding: 1rem 1.15rem 0;
                    }
                    .staff-delete-avatar {
                        width: 48px; height: 48px; border-radius: 50%; flex-shrink: 0;
                        background: rgba(220, 38, 38, 0.06);
                        display: flex; align-items: center; justify-content: center;
                        overflow: hidden; color: #dc2626;
                        border: 2px solid rgba(220, 38, 38, 0.15);
                    }
                    .staff-delete-avatar img {
                        width: 100%; height: 100%; object-fit: cover;
                    }
                    .staff-delete-name {
                        font-size: 0.95rem; font-weight: 700; margin: 0;
                        color: var(--color-text-primary);
                    }
                    .staff-delete-email {
                        font-size: 0.78rem; color: var(--color-text-muted); margin: 0.1rem 0 0.35rem;
                    }
                    .staff-delete-warning {
                        display: flex; gap: 0.5rem; align-items: flex-start;
                        margin: 0.75rem 1.15rem 0;
                        padding: 0.65rem 0.75rem;
                        background: #fef3c7; border-radius: var(--radius-md);
                        border: 1px solid #fbbf24;
                    }
                    .staff-delete-warning p {
                        font-size: 0.78rem; font-weight: 600; margin: 0;
                        color: #92400e; line-height: 1.45;
                    }
                    .staff-delete-warning svg {
                        color: #d97706; flex-shrink: 0; margin-top: 1px;
                    }
                    .staff-modal-delete .staff-field {
                        padding: 0.75rem 1.15rem 0;
                    }
                    .staff-modal-delete .staff-form-error {
                        margin: 0 1.15rem;
                    }
                    .staff-delete-actions {
                        display: flex; gap: 0.65rem;
                        padding: 0.75rem 1.15rem 1.25rem;
                    }
                    .staff-cancel-btn {
                        flex: 1; padding: 0.75rem; border-radius: var(--radius-lg);
                        border: 1.5px solid var(--color-bg-secondary);
                        background: var(--color-bg-card);
                        color: var(--color-text-secondary); font-weight: 700; font-size: 0.85rem;
                        cursor: pointer; transition: all 0.2s;
                    }
                    .staff-cancel-btn:hover { background: var(--color-bg-primary); }
                    .staff-confirm-delete-btn {
                        flex: 1; display: flex; align-items: center; justify-content: center; gap: 0.4rem;
                        padding: 0.75rem; border-radius: var(--radius-lg); border: none;
                        background: linear-gradient(135deg, #dc2626, #b91c1c);
                        color: white; font-weight: 700; font-size: 0.85rem;
                        cursor: pointer; box-shadow: var(--shadow-sm);
                        transition: all 0.2s;
                    }
                    .staff-confirm-delete-btn:active { transform: scale(0.97); }
                    .staff-confirm-delete-btn:disabled { opacity: 0.5; cursor: not-allowed; }

                    /* ═══ TOAST ═══ */
                    .staff-toast {
                        position: fixed; bottom: 1.5rem; left: 50%; transform: translateX(-50%);
                        display: flex; align-items: center; gap: 0.5rem;
                        padding: 0.75rem 1.25rem; border-radius: var(--radius-lg);
                        font-size: 0.85rem; font-weight: 700;
                        box-shadow: 0 10px 30px rgba(0,0,0,0.15);
                        z-index: 10000;
                        animation: staffToastIn 0.3s ease;
                        white-space: nowrap;
                    }
                    .staff-toast-success {
                        background: linear-gradient(135deg, #22c55e, #16a34a);
                        color: white;
                    }
                    .staff-toast-error {
                        background: linear-gradient(135deg, #dc2626, #b91c1c);
                        color: white;
                    }
                    @keyframes staffToastIn {
                        from { opacity: 0; transform: translateX(-50%) translateY(12px); }
                        to { opacity: 1; transform: translateX(-50%) translateY(0); }
                    }

                    /* Responsive */
                    @media (max-width: 480px) {
                        .staff-management-page { padding: 0.75rem 1rem 2rem; }
                        .staff-card { padding: 0.75rem 0.85rem; }
                        .staff-page-title { font-size: 1.15rem; }
                        .staff-add-btn span { display: none; }
                        .staff-add-btn { padding: 0.6rem 0.8rem; }
                    }
                `}</style>
            </div>
        </div>
    )
}
