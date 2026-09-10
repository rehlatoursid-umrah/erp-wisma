'use client'

import { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { Loader2, Trash2, Plus, Printer, Save } from 'lucide-react'
import { CURRENCIES, DEFAULT_CURRENCY, normalizeCurrency } from '@/lib/currency'
import './manual-invoice-modal.css'

interface ManualInvoiceModalProps {
    isOpen: boolean
    onClose: () => void
    onSuccess: () => void
    initialData?: any // Optional: for viewing/editing existing invoice
}

interface InvoiceItem {
    id: string
    itemName: string
    quantity: number
    priceUnit: number
    total: number
}

// Salespeople will be loaded dynamically

const PREDEFINED_ITEMS: Record<string, { name: string, price: number }[]> = {
    'auditorium': [
        { name: 'Auditorium Paket 4 Jam', price: 540 },
        { name: 'Auditorium Paket 9 Jam', price: 1180 },
        { name: 'Auditorium Paket 12 Jam', price: 1550 },
        { name: 'Auditorium Paket 14 Jam', price: 1760 },
        { name: 'Auditorium Per 1 Jam', price: 140 },
        { name: 'Extra Charge Diluar Jam Operasional', price: 140 },
        { name: 'Ruang VIP', price: 500 },
        { name: 'AC 4 Jam s.d. 6 Jam', price: 190 },
        { name: 'AC 7 Jam s.d. 9 Jam', price: 240 },
        { name: 'AC 10 Jam s.d. 12 Jam', price: 340 },
        { name: 'AC 13 Jam s.d. 14 Jam', price: 390 },
        { name: 'Meja 3 Pcs', price: 140 },
        { name: 'Meja 6 Pcs', price: 240 },
        { name: 'Meja 9 Pcs', price: 300 },
        { name: 'Kursi 3 Pcs', price: 75 },
        { name: 'Kursi 5 Pcs', price: 120 },
        { name: 'Kursi 7 Pcs', price: 160 },
        { name: 'Kursi 10 Pcs', price: 210 },
        { name: 'Kursi 15 Pcs', price: 300 },
        { name: 'Kursi 20 Pcs', price: 380 },
        { name: 'Kursi 30 Pcs', price: 540 },
        { name: 'Kursi 40 Pcs', price: 680 },
        { name: 'Projector Only', price: 250 },
        { name: 'Screen Only', price: 75 },
        { name: 'Projector dan Screen', price: 275 },
        { name: 'Sewa Dapur', price: 220 },
        { name: 'Sudut Serba guna', price: 800 },
        { name: '1 Set Sofa Lesehan', price: 150 },
        { name: '2 Set Sofa Lesehan', price: 200 },
        { name: 'Piring 6 Pcs', price: 60 },
        { name: 'Piring 12 Pcs', price: 110 },
        { name: 'Piring 18 Pcs', price: 160 },
        { name: 'Piring 24 Pcs', price: 200 },
        { name: 'Gelas 6 Pcs', price: 30 },
        { name: 'Gelas 12 Pcs', price: 55 },
        { name: 'Gelas 18 Pcs', price: 80 },
        { name: 'Gelas 24 Pcs', price: 100 },
        { name: 'Gelas 30 Pcs', price: 125 },
        { name: 'Gelas 36 Pcs', price: 135 }
    ],
    'hotel': [
        { name: 'Late check-out Single Bed (8:00 PM to 12:00 PM)', price: 30 },
        { name: 'Late check-out Double Bed (8:00 PM to 12:00 PM)', price: 35 },
        { name: 'Late check-out All rom(1:00 PM to 4:00 PM)', price: 5 },
        { name: 'Reservation Letter', price: 10 },
        { name: 'Room 101 (Double Bed Room)', price: 35 },
        { name: 'Room 102 (Single Bed Room)', price: 30 },
        { name: 'Room 103 (Single Bed Room)', price: 30 },
        { name: 'Room 104 (Double Bed Room)', price: 35 },
        { name: 'Room 105 (Double Bed Room)', price: 35 },
        { name: 'Room 106 (Double Bed Room)', price: 35 },
        { name: 'Room 201 (Double Bed Room)', price: 35 },
        { name: 'Room 202 (Single Bed Room)', price: 30 },
        { name: 'Room 203 (Single Bed Room)', price: 30 },
        { name: 'Room 204 (Tripple Bed Room)', price: 30 },
        { name: 'Room 205 (Quadrupple Bed Room)', price: 35 },
        { name: 'Room 206 (Quadrupple Bed Room)', price: 35 },
        { name: 'Airport Transfer 2-4 seater', price: 35 },
        { name: 'Airport Transfer 4-8 seater', price: 50 },
        { name: 'Early check-in (6:00 AM to 8:00 AM)', price: 15 },
        { name: 'Early check-in (8:00 AM to 12:00 PM)', price: 5 },
        { name: 'Extra Bed', price: 10 }
    ],
    'visa_arrival': [
        { name: 'Visa Approval', price: 35 },
    ],
    'rental': [
        { name: 'Sewa Hiace (1 Hari)', price: 1200 },
        { name: 'Sewa Coaster (1 Hari)', price: 1800 },
        { name: 'Sewa Sedan (1 Hari)', price: 800 }
    ],
    'manual': []
}

export default function ManualInvoiceModal({ isOpen, onClose, onSuccess, initialData }: ManualInvoiceModalProps) {
    const [isLoading, setIsLoading] = useState(false)
    const [mounted, setMounted] = useState(false)
    const [orderNumber, setOrderNumber] = useState('')
    const [salesPeople, setSalesPeople] = useState<{ id: string, name: string }[]>([])

    // Form State
    const [customerName, setCustomerName] = useState('')
    const [customerWA, setCustomerWA] = useState('')
    const [customerNotes, setCustomerNotes] = useState('')
    const [invoiceDate, setInvoiceDate] = useState(() => new Date().toISOString().slice(0, 10))
    const [salesperson, setSalesperson] = useState('')
    const [bookingType, setBookingType] = useState('manual')

    const [items, setItems] = useState<InvoiceItem[]>([
        { id: '1', itemName: '', quantity: 1, priceUnit: 0, total: 0 }
    ])

    const [activeDropdown, setActiveDropdown] = useState<number | null>(null)

    const [currency, setCurrency] = useState<string>(DEFAULT_CURRENCY)
    const [discountType, setDiscountType] = useState<'amount' | 'percent'>('amount')
    const [discountValue, setDiscountValue] = useState(0)
    const [paymentReceived, setPaymentReceived] = useState(false)
    const [paymentMethod, setPaymentMethod] = useState('cash')

    useEffect(() => {
        setMounted(true)
        // Fetch staff for salespeople dropdown
        const fetchStaff = async () => {
            try {
                const res = await fetch('/api/users/list')
                if (res.ok) {
                    const data = await res.json()
                    setSalesPeople(data)
                }
            } catch (error) {
                console.error('Error fetching sales people:', error)
            }
        }
        fetchStaff()
        return () => setMounted(false)
    }, [])

    // Initialize Data or Generate Order Number
    useEffect(() => {
        if (isOpen) {
            if (initialData) {
                // Populate from existing invoice
                setOrderNumber(initialData.invoiceNo || '')
                setCustomerName(initialData.customerName || '')
                setCustomerWA(initialData.customerWA || '')
                setCustomerNotes(initialData.notes || '')
                let parsedDate = new Date().toISOString().slice(0, 10);
                if (initialData.invoiceDate) {
                    try {
                        const d = new Date(initialData.invoiceDate);
                        if (!isNaN(d.getTime())) {
                            parsedDate = d.toISOString().slice(0, 10);
                        }
                    } catch (e) { /* ignore invalid dates */ }
                }
                setInvoiceDate(parsedDate);
                setSalesperson(initialData.salesPersonName || initialData.salesperson || '')
                setBookingType(initialData.bookingType || 'manual')
                setCurrency(normalizeCurrency(initialData.currency))

                if (initialData.items && Array.isArray(initialData.items)) {
                    setItems(initialData.items.map((i: any, idx: number) => ({
                        id: i.id || idx.toString(),
                        itemName: i.itemName,
                        quantity: i.quantity,
                        priceUnit: i.priceUnit,
                        total: i.subtotal
                    })))
                }

                setDiscountValue(initialData.discount || 0)
                setPaymentReceived(initialData.paymentStatus === 'paid')
                setPaymentMethod(initialData.paymentMethod || 'cash')
            } else {
                // Reset for new invoice
                const randomId = Math.floor(Math.random() * 10000).toString().padStart(4, '0')
                setOrderNumber(`INV-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${randomId}`)
                setCustomerName('')
                setCustomerWA('')
                setCustomerNotes('')
                setItems([{ id: '1', itemName: '', quantity: 1, priceUnit: 0, total: 0 }])
                setDiscountValue(0)
                setPaymentReceived(false)
                setCurrency(DEFAULT_CURRENCY)
            }
        }
    }, [isOpen, initialData])

    // Calculations
    const subtotal = items.reduce((sum, item) => sum + item.total, 0)
    const discountAmount = discountType === 'amount'
        ? discountValue
        : (subtotal * discountValue / 100)
    const grandTotal = Math.max(0, subtotal - discountAmount)

    const updateItem = (index: number, field: keyof InvoiceItem, value: any) => {
        setItems(prevItems => {
            const newItems = [...prevItems]
            const item = { ...newItems[index], [field]: value }

            // Auto-calc total
            if (field === 'quantity' || field === 'priceUnit') {
                item.total = Number(item.quantity) * Number(item.priceUnit)
            }

            newItems[index] = item
            return newItems
        })
    }

    const addItem = () => {
        setItems([...items, { id: Date.now().toString(), itemName: '', quantity: 1, priceUnit: 0, total: 0 }])
    }

    const removeItem = (index: number) => {
        if (items.length > 1) {
            setItems(items.filter((_, i) => i !== index))
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!paymentReceived) {
            toast.warning('Mohon konfirmasi penerimaan pembayaran.')
            return
        }
        setIsLoading(true)

        try {
            const isUpdate = !!initialData;

            const payload = {
                id: isUpdate ? initialData.id : undefined,
                invoiceNo: orderNumber,
                customerName,
                customerWA: customerWA || '-',
                items: items.map(i => ({
                    itemName: i.itemName,
                    quantity: i.quantity,
                    priceUnit: i.priceUnit,
                    subtotal: i.total
                })),
                totalAmount: grandTotal,
                subtotal: subtotal,
                discount: discountAmount,
                currency,
                notes: customerNotes,
                salesperson,
                invoiceDate,
                paymentStatus: 'paid', // Validated by checkbox
                paymentMethod: paymentReceived ? paymentMethod : undefined,
                bookingType: bookingType
            };

            const res = await fetch('/api/finance/invoice', {
                method: isUpdate ? 'PUT' : 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            })

            if (res.ok) {
                toast.success('Invoice berhasil disimpan!')
                onSuccess()
                onClose()
            } else {
                const errData = await res.json();
                console.error('Save Error:', errData);
                toast.error('Error: ' + (errData.details || errData.error || 'Unknown error'))
            }
        } catch (error: any) {
            console.error(error)
            toast.error('System Error: ' + error.message)
        } finally {
            setIsLoading(false)
        }
    }

    if (!mounted) return null

    return (
        <Dialog open={isOpen} onOpenChange={open => !open && onClose()}>
            <DialogContent className="manual-invoice-modal max-w-3xl max-h-[90vh] p-0 overflow-hidden">
                <DialogHeader className="modal-header px-6 pt-5 pb-3 border-b">
                    <div className="flex items-center justify-between w-full">
                        <DialogTitle className="text-lg font-semibold">🧾 {initialData ? 'Edit Invoice' : 'New Invoice'}</DialogTitle>
                        <Badge variant="secondary" className="text-xs font-mono">{orderNumber}</Badge>
                    </div>
                    <DialogDescription className="sr-only">Create or edit an invoice</DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="modal-body overflow-y-auto max-h-[70vh] px-6 py-4">
                    {/* Top Definition Section */}
                    <div className="form-grid">
                        <div className="form-group">
                            <label>Invoice Type</label>
                            <select
                                required
                                className="form-input"
                                value={bookingType}
                                onChange={e => setBookingType(e.target.value)}
                                style={{ fontWeight: 'bold', color: '#2563eb' }}
                            >
                                <option value="manual">General / Lainnya</option>
                                <option value="hotel">🏨 Hotel</option>
                                <option value="auditorium">🎤 Auditorium / Aula</option>
                                <option value="visa_arrival">✈️ Visa</option>
                                <option value="rental">🚗 Rental</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label>Customer Name</label>
                            <input
                                required
                                className="form-input"
                                value={customerName}
                                onChange={e => setCustomerName(e.target.value)}
                                placeholder="e.g. Abdullah"
                            />
                        </div>
                        <div className="form-group">
                            <label>WhatsApp (Required)</label>
                            <input
                                required
                                type="tel"
                                className="form-input"
                                value={customerWA}
                                onChange={e => setCustomerWA(e.target.value)}
                                placeholder="+62..."
                            />
                        </div>
                        <div className="form-group">
                            <label>Salesperson</label>
                            <select
                                required
                                className="form-input"
                                value={salesperson}
                                onChange={e => setSalesperson(e.target.value)}
                            >
                                <option value="">Select Staff</option>
                                {salesPeople.map(p => (
                                    <option key={p.id} value={p.name}>{p.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="form-grid two-cols" style={{ marginBottom: '15px' }}>
                        <div className="form-group">
                            <label>Invoice Date</label>
                            <input
                                type="date"
                                className="form-input"
                                value={invoiceDate}
                                onChange={e => setInvoiceDate(e.target.value)}
                            />
                        </div>
                        <div className="form-group">
                            <label>Currency</label>
                            <select
                                className="form-input"
                                value={currency}
                                onChange={e => setCurrency(e.target.value)}
                            >
                                {CURRENCIES.map(c => (
                                    <option key={c.value} value={c.value}>{c.label}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Items Table */}
                    <div className="items-section">
                        <table className="items-table">
                            <thead>
                                <tr>
                                    <th style={{ width: '40%' }}>Item Details</th>
                                    <th style={{ width: '15%' }}>Qty</th>
                                    <th style={{ width: '20%' }}>Price</th>
                                    <th style={{ width: '20%' }}>Amount</th>
                                    <th style={{ width: '5%' }}></th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.map((item, idx) => (
                                    <tr key={item.id}>
                                        <td>
                                            <div style={{ position: 'relative' }}>
                                                <input
                                                    className="table-input"
                                                    value={item.itemName}
                                                    onChange={e => updateItem(idx, 'itemName', e.target.value)}
                                                    onFocus={() => setActiveDropdown(idx)}
                                                    onBlur={() => setTimeout(() => setActiveDropdown(null), 200)}
                                                    placeholder="Service or Item name"
                                                    required
                                                />
                                                {activeDropdown === idx && (
                                                    <div className="item-dropdown">
                                                        {(PREDEFINED_ITEMS[bookingType] || [])
                                                            .filter(pre => pre.name.toLowerCase().includes(item.itemName.toLowerCase()))
                                                            .map((pre, i) => (
                                                                <div
                                                                    key={i}
                                                                    className="dropdown-item"
                                                                    onClick={() => {
                                                                        updateItem(idx, 'itemName', pre.name)
                                                                        updateItem(idx, 'priceUnit', pre.price)
                                                                        setActiveDropdown(null)
                                                                    }}
                                                                >
                                                                    <span className="dropdown-name">{pre.name}</span>
                                                                    <span className="dropdown-price">{pre.price.toLocaleString()}</span>
                                                                </div>
                                                            ))}
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                        <td>
                                            <input
                                                type="number" min="1"
                                                className="table-input"
                                                value={item.quantity}
                                                onChange={e => updateItem(idx, 'quantity', Number(e.target.value))}
                                            />
                                        </td>
                                        <td>
                                            <input
                                                type="number" min="0"
                                                className="table-input"
                                                value={item.priceUnit}
                                                onChange={e => updateItem(idx, 'priceUnit', Number(e.target.value))}
                                            />
                                        </td>
                                        <td>
                                            <div className="amount-display">
                                                {item.total.toLocaleString()}
                                            </div>
                                        </td>
                                        <td>
                                            <button type="button" onClick={() => removeItem(idx)} className="delete-row-btn">×</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <button type="button" onClick={addItem} className="add-item-btn">+ Add Line Item</button>
                    </div>

                    {/* Footer Calculations */}
                    <div className="footer-grid">
                        <div className="notes-section">
                            <label>Customer Notes</label>
                            <textarea
                                className="form-textarea"
                                rows={3}
                                value={customerNotes}
                                onChange={e => setCustomerNotes(e.target.value)}
                                placeholder="Additional notes..."
                            />
                        </div>
                        <div className="totals-section">
                            <div className="total-row">
                                <span>Sub Total</span>
                                <span>{subtotal.toLocaleString()}</span>
                            </div>
                            <div className="total-row">
                                <span>Discount</span>
                                <div className="discount-input-group">
                                    <input
                                        type="number"
                                        className="tiny-input"
                                        value={discountValue}
                                        onChange={e => setDiscountValue(Number(e.target.value))}
                                    />
                                    <select
                                        className="tiny-select"
                                        value={discountType}
                                        onChange={e => setDiscountType(e.target.value as any)}
                                    >
                                        <option value="amount">{currency}</option>
                                        <option value="percent">%</option>
                                    </select>
                                </div>
                            </div>
                            <div className="total-row grand-total">
                                <span>Total</span>
                                <span>{currency} {grandTotal.toLocaleString()}</span>
                            </div>
                        </div>
                    </div>

                    {/* Final Actions */}
                    <div className="final-actions">
                        <label className="checkbox-label">
                            <input
                                type="checkbox"
                                checked={paymentReceived}
                                onChange={e => setPaymentReceived(e.target.checked)}
                            />
                            I have received the payment
                        </label>

                        {paymentReceived && (
                            <select
                                className="form-input"
                                style={{ width: 'auto', marginLeft: '10px' }}
                                value={paymentMethod}
                                onChange={e => setPaymentMethod(e.target.value)}
                            >
                                <option value="cash">💵 Cash</option>
                                <option value="transfer">🏦 Transfer</option>
                                <option value="instapay">📱 Instapay</option>
                                <option value="qris">💳 QRIS</option>
                            </select>
                        )}

                        <div className="buttons">
                            <button
                                type="button"
                                className="action-btn preview"
                                onClick={() => {
                                    if (initialData?.id) {
                                        window.open(`/api/finance/invoice/pdf?id=${initialData.id}`, '_blank');
                                    } else {
                                        toast.warning('Simpan invoice terlebih dahulu sebelum mencetak PDF.');
                                    }
                                }}
                            >
                                {initialData ? '🖨️ Cetak PDF' : '🖨️ Preview / Print'}
                            </button>
                            <button type="submit" disabled={isLoading} className="action-btn save">
                                {isLoading ? 'Saving...' : (initialData ? '💾 Update Invoice' : '💾 Save Invoice')}
                            </button>
                        </div>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    )
}

