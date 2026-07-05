import type { CollectionConfig, Access } from 'payload'

// ── Access Control Helpers ──

/** Anyone who is logged in can read */
const isAuthenticated: Access = ({ req: { user } }) => {
    return Boolean(user)
}

/** Only sekretaris can create/delete users */
const isSekretaris: Access = ({ req: { user } }) => {
    if (!user) return false
    return (user as any).role === 'sekretaris'
}

/** Users can update their own data; sekretaris can update anyone */
const isSelfOrSekretaris: Access = ({ req: { user } }) => {
    if (!user) return false
    if ((user as any).role === 'sekretaris') return true
    // Return a query filter that only matches the logged-in user's own doc
    return { id: { equals: user.id } }
}

export const Users: CollectionConfig = {
    slug: 'users',
    admin: {
        useAsTitle: 'email',
        group: 'System',
    },
    auth: true,
    access: {
        read: isAuthenticated,
        create: isSekretaris,
        update: isSelfOrSekretaris,
        delete: isSekretaris,
    },
    fields: [
        {
            name: 'name',
            type: 'text',
            required: true,
        },
        {
            name: 'role',
            type: 'select',
            required: true,
            options: [
                { label: 'Direktur', value: 'direktur' },
                { label: 'Bendahara', value: 'bendahara' },
                { label: 'Sekretaris', value: 'sekretaris' },
                { label: 'BPUPD', value: 'bpupd' },
                { label: 'BPPG', value: 'bppg' },
                { label: 'PMIK', value: 'pmik' },
                { label: 'Pengawas Wisma', value: 'pengawas' },
                { label: 'Staff', value: 'staff' },
            ],
            defaultValue: 'staff',
        },
        {
            name: 'pin',
            type: 'text',
            admin: {
                description: 'PIN untuk akses Bendahara (6 digit)',
                condition: (data) => data?.role === 'bendahara',
            },
        },
        {
            name: 'phoneWA',
            type: 'text',
            admin: {
                description: 'Nomor WhatsApp untuk OTP',
            },
        },
        {
            name: 'deviceId',
            type: 'text',
            admin: {
                description: 'Device ID untuk verifikasi keamanan',
                condition: (data) => data?.role === 'bendahara',
            },
        },
        {
            name: 'otpSecret',
            type: 'text',
            hidden: true,
        },
        {
            name: 'avatar',
            type: 'upload',
            relationTo: 'media',
        },
    ],
}
