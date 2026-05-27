'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

export default function DashboardPage() {
  const [stats, setStats] = useState({
    totalRequests: 0,
    pendingRequests: 0,
    approvedRequests: 0,
    totalItems: 0,
  })
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)

  useEffect(() => {
    const fetchStats = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)

      if (user) {
        // Get user requests
        const { data: requests } = await supabase
          .from('requests')
          .select('*')
          .eq('employee_id', user.id)

        const { data: inventory } = await supabase
          .from('inventory')
          .select('*')

        if (requests) {
          setStats({
            totalRequests: requests.length,
            pendingRequests: requests.filter(r => r.status === 'pending').length,
            approvedRequests: requests.filter(r => r.status === 'approved').length,
            totalItems: inventory?.length || 0,
          })
        }
      }

      setLoading(false)
    }

    fetchStats()
  }, [])

  if (loading) {
    return <div className="text-center py-8">Loading...</div>
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600">Welcome back!</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Total Requests</p>
              <p className="text-3xl font-bold text-gray-900">{stats.totalRequests}</p>
            </div>
            <span className="text-4xl">📝</span>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Pending</p>
              <p className="text-3xl font-bold text-yellow-600">{stats.pendingRequests}</p>
            </div>
            <span className="text-4xl">⏳</span>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Approved</p>
              <p className="text-3xl font-bold text-green-600">{stats.approvedRequests}</p>
            </div>
            <span className="text-4xl">✅</span>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Available Items</p>
              <p className="text-3xl font-bold text-blue-600">{stats.totalItems}</p>
            </div>
            <span className="text-4xl">📦</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
          <div className="space-y-3">
            <Link
              href="/dashboard/requests"
              className="block p-4 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 transition"
            >
              <p className="font-medium text-blue-900">View All Requests</p>
              <p className="text-sm text-blue-600">Check the status of your requests</p>
            </Link>

            <Link
              href="/dashboard/inventory"
              className="block p-4 bg-green-50 hover:bg-green-100 rounded-lg border border-green-200 transition"
            >
              <p className="font-medium text-green-900">Browse Inventory</p>
              <p className="text-sm text-green-600">View available resources</p>
            </Link>

            <Link
              href="/dashboard/requests"
              className="block p-4 bg-purple-50 hover:bg-purple-100 rounded-lg border border-purple-200 transition"
            >
              <p className="font-medium text-purple-900">New Request</p>
              <p className="text-sm text-purple-600">Request new resources</p>
            </Link>
          </div>
        </div>

        <div className="card">
          <h2 className="text-xl font-bold text-gray-900 mb-4">About InfiSpark ERP</h2>
          <div className="space-y-3 text-sm text-gray-600">
            <p>
              <strong>Secure:</strong> Enterprise-grade security with row-level access control
            </p>
            <p>
              <strong>Efficient:</strong> Streamlined resource requests and approvals
            </p>
            <p>
              <strong>Transparent:</strong> Real-time visibility into inventory and requests
            </p>
            <p>
              <strong>Reliable:</strong> Database-backed with transaction safety
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
