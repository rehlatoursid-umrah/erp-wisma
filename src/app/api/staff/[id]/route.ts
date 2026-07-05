import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { headers } from 'next/headers'

/**
 * DELETE /api/staff/[id]
 * Deletes a user by ID. Only accessible by sekretaris.
 * Requires password confirmation in body: { password }
 * Sekretaris cannot delete themselves.
 */
export async function DELETE(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const payload = await getPayload({ config: await configPromise })
        const reqHeaders = await headers()
        const { user } = await payload.auth({ headers: reqHeaders })

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        if (user.role !== 'sekretaris') {
            return NextResponse.json({ error: 'Forbidden — hanya Sekretaris yang bisa menghapus staff' }, { status: 403 })
        }

        const { id } = await params

        // ── Prevent self-deletion ──
        if (id === user.id) {
            return NextResponse.json({ error: 'Anda tidak bisa menghapus akun sendiri' }, { status: 400 })
        }

        // ── Password verification ──
        const body = await req.json()
        const { password } = body

        if (!password) {
            return NextResponse.json({ error: 'Password wajib diisi untuk konfirmasi' }, { status: 400 })
        }

        // Verify sekretaris password by attempting login
        try {
            await payload.login({
                collection: 'users',
                data: {
                    email: user.email!,
                    password,
                },
            })
        } catch {
            return NextResponse.json({ error: 'Password salah' }, { status: 403 })
        }

        // ── Verify target user exists ──
        try {
            await payload.findByID({
                collection: 'users',
                id,
            })
        } catch {
            return NextResponse.json({ error: 'Staff tidak ditemukan' }, { status: 404 })
        }

        // ── Delete user ──
        await payload.delete({
            collection: 'users',
            id,
        })

        return NextResponse.json({
            success: true,
            message: 'Staff berhasil dihapus',
        })
    } catch (error) {
        console.error('Error deleting staff:', error)
        return NextResponse.json({ error: 'Gagal menghapus staff' }, { status: 500 })
    }
}

/**
 * PATCH /api/staff/[id]
 * Updates a user's role by ID. Only accessible by sekretaris.
 */
export async function PATCH(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const payload = await getPayload({ config: await configPromise })
        const reqHeaders = await headers()
        const { user } = await payload.auth({ headers: reqHeaders })

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        if (user.role !== 'sekretaris') {
            return NextResponse.json({ error: 'Forbidden — hanya Sekretaris yang bisa mengubah role staff' }, { status: 403 })
        }

        const { id } = await params
        const body = await req.json()
        const { role } = body

        if (!role) {
            return NextResponse.json({ error: 'Role wajib diisi' }, { status: 400 })
        }

        // Prevent sekretaris from changing their own role to avoid lockout
        if (id === user.id) {
            return NextResponse.json({ error: 'Anda tidak bisa mengubah role akun sendiri' }, { status: 400 })
        }

        // Update user
        await payload.update({
            collection: 'users',
            id,
            data: {
                role,
            },
        })

        return NextResponse.json({
            success: true,
            message: 'Role staff berhasil diperbarui',
        })
    } catch (error) {
        console.error('Error updating staff role:', error)
        return NextResponse.json({ error: 'Gagal memperbarui role staff' }, { status: 500 })
    }
}
