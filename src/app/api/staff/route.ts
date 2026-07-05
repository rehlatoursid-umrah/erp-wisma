import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { headers } from 'next/headers'

/**
 * Helper: Authenticate request and verify sekretaris role.
 * Returns { payload, user } on success, or a NextResponse error.
 */
async function authSekretaris() {
    const payload = await getPayload({ config: await configPromise })
    const reqHeaders = await headers()
    const { user } = await payload.auth({ headers: reqHeaders })

    if (!user) {
        return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
    }

    if (user.role !== 'sekretaris') {
        return { error: NextResponse.json({ error: 'Forbidden — hanya Sekretaris yang bisa mengakses' }, { status: 403 }) }
    }

    return { payload, user }
}

/**
 * GET /api/staff
 * Returns all users sorted by newest first.
 */
export async function GET() {
    try {
        const auth = await authSekretaris()
        if ('error' in auth) return auth.error

        const { payload } = auth

        const result = await payload.find({
            collection: 'users',
            sort: '-createdAt',
            limit: 200,
            depth: 1,
        })

        return NextResponse.json({
            staff: result.docs,
            totalDocs: result.totalDocs,
        })
    } catch (error) {
        console.error('Error fetching staff:', error)
        return NextResponse.json({ error: 'Gagal memuat data staff' }, { status: 500 })
    }
}

/**
 * POST /api/staff
 * Creates a new user (staff registration).
 * Body: { name, email, password, role, phoneWA? }
 */
export async function POST(req: Request) {
    try {
        const auth = await authSekretaris()
        if ('error' in auth) return auth.error

        const { payload } = auth
        const body = await req.json()
        const { name, email, password, role, phoneWA } = body

        // ── Validation ──
        if (!name || !name.trim()) {
            return NextResponse.json({ error: 'Nama wajib diisi' }, { status: 400 })
        }
        if (!email || !email.trim()) {
            return NextResponse.json({ error: 'Email wajib diisi' }, { status: 400 })
        }
        if (!password || password.length < 6) {
            return NextResponse.json({ error: 'Password minimal 6 karakter' }, { status: 400 })
        }

        const validRoles = ['direktur', 'bendahara', 'sekretaris', 'bpupd', 'bppg', 'pmik', 'pengawas', 'staff']
        if (!role || !validRoles.includes(role)) {
            return NextResponse.json({ error: 'Role tidak valid' }, { status: 400 })
        }

        // ── Check email uniqueness ──
        const existing = await payload.find({
            collection: 'users',
            where: { email: { equals: email.trim().toLowerCase() } },
            limit: 1,
        })

        if (existing.totalDocs > 0) {
            return NextResponse.json({ error: 'Email sudah terdaftar' }, { status: 409 })
        }

        // ── Create user ──
        const newUser = await payload.create({
            collection: 'users',
            data: {
                name: name.trim(),
                email: email.trim().toLowerCase(),
                password,
                role,
                ...(phoneWA ? { phoneWA: phoneWA.trim() } : {}),
            },
        })

        return NextResponse.json({
            success: true,
            message: 'Staff berhasil didaftarkan',
            user: {
                id: newUser.id,
                name: newUser.name,
                email: newUser.email,
                role: newUser.role,
            },
        }, { status: 201 })
    } catch (error) {
        console.error('Error creating staff:', error)
        return NextResponse.json({ error: 'Gagal mendaftarkan staff' }, { status: 500 })
    }
}
