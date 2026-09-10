import { getPayload } from 'payload'
import config from '@payload-config'
import { NextResponse } from 'next/server'
import { normalizeCurrency } from '@/lib/currency'

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
    const payload = await getPayload({ config })
    const { searchParams } = new URL(req.url)
    const month = searchParams.get('month')  // 0-11
    const year  = searchParams.get('year')

    try {
        const division = searchParams.get('division')

        // Build cashflow query with optional month/year filter
        const cashflowWhere: any = {}
        const andConditions: any[] = []

        if (month !== null && year !== null) {
            const m = Number(month)
            const y = Number(year)
            const startOfMonth = new Date(y, m, 1).toISOString()
            const endOfMonth   = new Date(y, m + 1, 0, 23, 59, 59, 999).toISOString()
            andConditions.push(
                { transactionDate: { greater_than_equal: startOfMonth } },
                { transactionDate: { less_than_equal: endOfMonth } }
            )
        }

        if (division) {
            if (division === 'bpupd') {
                // Support legacy data which has no division set
                andConditions.push({
                    or: [
                        { division: { equals: 'bpupd' } },
                        { division: { exists: false } },
                        { division: { equals: null } }
                    ]
                })
            } else {
                andConditions.push({ division: { equals: division } })
            }
        }

        if (andConditions.length > 0) {
            cashflowWhere.and = andConditions
        }

        const cashflow = await payload.find({
            collection: 'cashflow',
            where: cashflowWhere,
            sort: '-transactionDate',
            limit: 500,
            pagination: false,
        })

        const invoices = await payload.find({
            collection: 'transactions',
            where: { paymentStatus: { equals: 'paid' } },
            sort: '-updatedAt',
            limit: 10000,
            pagination: false,
            depth: 2,
        })

        return NextResponse.json({
            cashflow: cashflow.docs,
            invoices: invoices.docs
        })
    } catch (error) {
        console.error('Error fetching transactions:', error)
        return NextResponse.json({ error: 'Failed to fetch transactions' }, { status: 500 })
    }
}

export async function POST(req: Request) {
    const payload = await getPayload({ config })

    try {
        const body = await req.json()
        const { transactionDate, category, amount, currency, type, description, quantity, unitPrice, proofImage, division, approvalStatus } = body

        if (!transactionDate || !category || !amount || !currency || !type) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
        }

        const newTransaction = await payload.create({
            collection: 'cashflow',
            data: {
                transactionDate,
                type,
                category,
                division: division || undefined,
                amount: Number(amount),
                currency: normalizeCurrency(currency),
                description,
                quantity:   quantity   ? Number(quantity)   : undefined,
                unitPrice:  unitPrice  ? Number(unitPrice)  : undefined,
                proofImage: proofImage || undefined,
                approvalStatus: approvalStatus || 'approved',
            },
        })

        return NextResponse.json(newTransaction)
    } catch (error) {
        console.error('Error creating transaction:', error)
        return NextResponse.json({ error: 'Failed to create transaction' }, { status: 500 })
    }
}

export async function PATCH(req: Request) {
    const payload = await getPayload({ config })

    try {
        const body = await req.json()
        const { id, approvalStatus } = body

        if (!id || !approvalStatus) {
            return NextResponse.json({ error: 'Missing id or approvalStatus' }, { status: 400 })
        }

        const updateData: any = {
            approvalStatus
        }

        if (approvalStatus === 'approved') {
            updateData.approvedAt = new Date().toISOString()
        }

        const updatedTx = await payload.update({
            collection: 'cashflow',
            id,
            data: updateData,
        })

        return NextResponse.json(updatedTx)
    } catch (error) {
        console.error('Error updating transaction:', error)
        return NextResponse.json({ error: 'Failed to update transaction' }, { status: 500 })
    }
}

export async function DELETE(req: Request) {
    const payload = await getPayload({ config })

    try {
        const { searchParams } = new URL(req.url)
        const id = searchParams.get('id')

        if (!id) {
            return NextResponse.json({ error: 'Missing transaction ID' }, { status: 400 })
        }

        await payload.delete({ collection: 'cashflow', id })
        return NextResponse.json({ success: true, deleted: id })
    } catch (error) {
        console.error('Error deleting transaction:', error)
        return NextResponse.json({ error: 'Failed to delete transaction' }, { status: 500 })
    }
}
