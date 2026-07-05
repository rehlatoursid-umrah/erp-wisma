import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { headers } from 'next/headers'

/**
 * GET /api/users/list
 * Returns a simplified list of users (id, name, role) for dropdowns.
 * Accessible to any authenticated user.
 */
export async function GET() {
    try {
        const payload = await getPayload({ config: await configPromise })
        const reqHeaders = await headers()
        const { user } = await payload.auth({ headers: reqHeaders })

        // Check if user is logged in
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Fetch users
        const result = await payload.find({
            collection: 'users',
            sort: 'name', // sort alphabetically by name
            limit: 200, // adjust if there are more than 200 staff members
            depth: 0,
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
