'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function Home() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user)
      setLoading(false)
    })
  }, [])

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 via-blue-500 to-blue-700">
      <nav className="flex justify-between items-center px-8 py-4 bg-white shadow-md">
        <div className="flex items-center gap-2">
          <div className="text-2xl font-bold text-blue-600">⚡ InfiSpark</div>
          <div className="text-lg text-gray-700">ERP</div>
        </div>
        <div className="flex gap-4">
          {!loading && (
            <>
              {user ? (
                <Link
                  href="/dashboard"
                  className="btn btn-primary"
                >
                  Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    href="/auth/login"
                    className="btn btn-secondary"
                  >
                    Login
                  </Link>
                  <Link
                    href="/auth/signup"
                    className="btn btn-primary"
                  >
                    Sign Up
                  </Link>
                </>
              )}
            </>
          )}
        </div>
      </nav>

      <main className="flex flex-col items-center justify-center min-h-[calc(100vh-80px)] text-white px-8">
        <div className="text-center max-w-2xl">
          <h1 className="text-5xl font-bold mb-6">
            Enterprise ERP System
          </h1>
          <p className="text-xl mb-8 text-blue-100">
            Secure Inventory & Workspace Resource Manager
          </p>
          <p className="text-lg mb-12 text-blue-100">
            Request resources, manage inventory, and streamline your workspace with enterprise-grade security.
          </p>

          <div className="flex gap-4 justify-center">
            {!loading && !user && (
              <>
                <Link
                  href="/auth/login"
                  className="px-8 py-3 bg-white text-blue-600 font-bold rounded-lg hover:bg-gray-100 transition"
                >
                  Login
                </Link>
                <Link
                  href="/auth/signup"
                  className="px-8 py-3 border-2 border-white text-white font-bold rounded-lg hover:bg-blue-500 transition"
                >
                  Create Account
                </Link>
              </>
            )}
            {user && (
              <Link
                href="/dashboard"
                className="px-8 py-3 bg-white text-blue-600 font-bold rounded-lg hover:bg-gray-100 transition"
              >
                Go to Dashboard
              </Link>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-20 w-full max-w-4xl">
          <div className="bg-white bg-opacity-10 backdrop-blur-md p-6 rounded-lg border border-white border-opacity-20">
            <div className="text-3xl mb-4">🔒</div>
            <h3 className="text-xl font-bold mb-2">Secure</h3>
            <p>Enterprise-grade security with row-level access control</p>
          </div>
          <div className="bg-white bg-opacity-10 backdrop-blur-md p-6 rounded-lg border border-white border-opacity-20">
            <div className="text-3xl mb-4">📦</div>
            <h3 className="text-xl font-bold mb-2">Inventory</h3>
            <p>Track resources across your organization in real-time</p>
          </div>
          <div className="bg-white bg-opacity-10 backdrop-blur-md p-6 rounded-lg border border-white border-opacity-20">
            <div className="text-3xl mb-4">⚙️</div>
            <h3 className="text-xl font-bold mb-2">Management</h3>
            <p>Approve requests and manage allocations effortlessly</p>
          </div>
        </div>
      </main>
    </div>
  )
}
