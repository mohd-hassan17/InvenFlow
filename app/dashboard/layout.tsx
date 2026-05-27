'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { LogOut, Menu, X } from 'lucide-react'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    const fetchUser = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()

      if (user) {
        setUser(user)
        const { data: profileData } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single()

        setProfile(profileData)
      }
      setLoading(false)
    }

    fetchUser()
  }, [])

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin">⚙️</div>
      </div>
    )
  }

  const isAdmin = profile?.role === 'admin' || profile?.role === 'manager'

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-64' : 'w-20'} bg-blue-900 text-white transition-all duration-300 flex flex-col`}>
        <div className="p-6 flex items-center justify-between">
          {sidebarOpen && <span className="text-2xl font-bold">⚡ InfiSpark</span>}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 hover:bg-blue-800 rounded"
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2">
          <Link
            href="/dashboard"
            className={`flex items-center gap-3 px-4 py-3 rounded-lg transition ${
              pathname === '/dashboard'
                ? 'bg-blue-700'
                : 'hover:bg-blue-800'
            }`}
          >
            <span>📊</span>
            {sidebarOpen && <span>Dashboard</span>}
          </Link>

          <Link
            href="/dashboard/requests"
            className={`flex items-center gap-3 px-4 py-3 rounded-lg transition ${
              pathname === '/dashboard/requests'
                ? 'bg-blue-700'
                : 'hover:bg-blue-800'
            }`}
          >
            <span>📝</span>
            {sidebarOpen && <span>My Requests</span>}
          </Link>

          <Link
            href="/dashboard/inventory"
            className={`flex items-center gap-3 px-4 py-3 rounded-lg transition ${
              pathname === '/dashboard/inventory'
                ? 'bg-blue-700'
                : 'hover:bg-blue-800'
            }`}
          >
            <span>📦</span>
            {sidebarOpen && <span>Inventory</span>}
          </Link>

          {isAdmin && (
            <>
              <div className="pt-4 border-t border-blue-700">
                {sidebarOpen && <p className="text-xs text-blue-300 px-4 py-2">ADMIN</p>}
              </div>

              <Link
                href="/admin/requests"
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                  pathname === '/admin/requests'
                    ? 'bg-blue-700'
                    : 'hover:bg-blue-800'
                }`}
              >
                <span>✅</span>
                {sidebarOpen && <span>Approve Requests</span>}
              </Link>

              <Link
                href="/admin/inventory"
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                  pathname === '/admin/inventory'
                    ? 'bg-blue-700'
                    : 'hover:bg-blue-800'
                }`}
              >
                <span>🔧</span>
                {sidebarOpen && <span>Manage Inventory</span>}
              </Link>
            </>
          )}
        </nav>

        <div className="p-4 border-t border-blue-700 space-y-2">
          {sidebarOpen && (
            <div className="px-4 py-2 text-sm">
              <p className="text-blue-300">Logged in as</p>
              <p className="font-semibold truncate">{profile?.full_name}</p>
              <p className="text-xs text-blue-300 capitalize">{profile?.role}</p>
            </div>
          )}
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 bg-red-600 hover:bg-red-700 rounded-lg transition"
          >
            <LogOut size={20} />
            {sidebarOpen && <span>Logout</span>}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        <div className="p-8">
          {children}
        </div>
      </div>
    </div>
  )
}
