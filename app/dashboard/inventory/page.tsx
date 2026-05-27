'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { Search } from 'lucide-react'

export default function InventoryPage() {
  const [inventory, setInventory] = useState<any[]>([])
  const [filteredInventory, setFilteredInventory] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')

  useEffect(() => {
    const fetchInventory = async () => {
      const supabase = createClient()
      const { data } = await supabase
        .from('inventory')
        .select('*')
        .order('item_name')

      if (data) {
        setInventory(data)
        setFilteredInventory(data)
      }
      setLoading(false)
    }

    fetchInventory()
  }, [])

  useEffect(() => {
    let filtered = inventory

    if (search) {
      filtered = filtered.filter(item =>
        item.item_name.toLowerCase().includes(search.toLowerCase()) ||
        item.description?.toLowerCase().includes(search.toLowerCase())
      )
    }

    if (categoryFilter) {
      filtered = filtered.filter(item => item.category === categoryFilter)
    }

    setFilteredInventory(filtered)
  }, [search, categoryFilter, inventory])

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      laptop: 'bg-blue-100 text-blue-800',
      screen: 'bg-green-100 text-green-800',
      software: 'bg-purple-100 text-purple-800',
      peripheral: 'bg-orange-100 text-orange-800',
      other: 'bg-gray-100 text-gray-800',
    }
    return colors[category] || colors.other
  }

  if (loading) {
    return <div className="text-center py-8">Loading inventory...</div>
  }

  const categories = Array.from(new Set(inventory.map(i => i.category)))

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Available Inventory</h1>
        <p className="text-gray-600">Browse and request resources</p>
      </div>

      <div className="card mb-6">
        <div className="flex gap-4 flex-col md:flex-row">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Search
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-3 text-gray-400" size={20} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or description..."
                className="input pl-10"
              />
            </div>
          </div>

          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Category
            </label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="input"
            >
              <option value="">All Categories</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>
                  {cat.charAt(0).toUpperCase() + cat.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {filteredInventory.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-gray-600 mb-4">No items found</p>
          <button
            onClick={() => {
              setSearch('')
              setCategoryFilter('')
            }}
            className="btn btn-primary"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredInventory.map((item) => (
            <div key={item.id} className="card hover:shadow-lg transition">
              <div className="mb-4">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="text-lg font-bold text-gray-900">{item.item_name}</h3>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${getCategoryColor(item.category)}`}>
                    {item.category}
                  </span>
                </div>
                {item.description && (
                  <p className="text-gray-600 text-sm">{item.description}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4 py-4 border-y">
                <div>
                  <p className="text-xs text-gray-600">Total Stock</p>
                  <p className="text-2xl font-bold text-gray-900">{item.total_stock}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600">Available</p>
                  <p className={`text-2xl font-bold ${
                    item.available_stock > 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {item.available_stock}
                  </p>
                </div>
              </div>

              {item.available_stock > 0 ? (
                <Link
                  href={`/dashboard/requests?item=${item.id}`}
                  className="btn btn-primary w-full"
                >
                  Request Item
                </Link>
              ) : (
                <button disabled className="btn bg-gray-300 text-gray-500 w-full cursor-not-allowed">
                  Out of Stock
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
