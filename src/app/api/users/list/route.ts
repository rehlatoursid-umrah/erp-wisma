import { NextResponse, NextRequest } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { headers } from 'next/headers'

/**
 * GET /api/users/list
 * Returns a simplified list of users (id, name, role) for dropdowns.
 * Accessible to any authenticated user.
 * 
 * Query params:
 *   ?role=bpupd   → filter by specific role
 *   ?role=bpupd,bppg → filter by multiple roles (comma-separated)
 *   (no role)     → returns all users
 */
export async function GET(req: NextRequest) {
    try {
        const payload = await getPayload({ config: await configPromise })
        const reqHeaders = await headers()
        const { user } = await payload.auth({ headers: reqHeaders })

        // Check if user is logged in
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Build query with optional role filter
        const roleParam = req.nextUrl.searchParams.get('role')
        const where: any = {}

        if (roleParam) {
            const roles = roleParam.split(',').map(r => r.trim()).filter(Boolean)
            if (roles.length === 1) {
                where.role = { equals: roles[0] }
            } else if (roles.length > 1) {
                where.role = { in: roles }
            }
        }

        // Fetch users
        const result = await payload.find({
            collection: 'users',
            sort: 'name',
            limit: 200,
            depth: 0,
            where,
        })

        // Map to a simplified array
        const staffList = result.docs.map(doc => ({
            id: doc.id,
            name: doc.name,
            role: doc.role,
        }))

        return NextResponse.json(staffList)
    } catch (error) {
        console.error('Error fetching users list:', error)
        return NextResponse.json({ error: 'Failed to load staff data' }, { status: 500 })
    }
}
