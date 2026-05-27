'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Edit2, Save, X } from 'lucide-react'

export default function AdminInventoryPage() {
  const [inventory, setInventory] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editData, setEditData] = useState<any>({})
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    item_name: '',
    category: 'other',
    total_stock: 0,
    available_stock: 0,
    description: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchInventory = async () => {
      const supabase = createClient()
      const { data } = await supabase
        .from('inventory')
        .select('*')
        .order('item_name')

      if (data) setInventory(data)
      setLoading(false)
    }

    fetchInventory()
  }, [])

  const handleStartEdit = (item: any) => {
    setEditingId(item.id)
    setEditData({ ...item })
  }

  const handleSaveEdit = async (itemId: string) => {
    try {
      const supabase = createClient()

      const { error: updateError } = await supabase
        .from('inventory')
        .update({
          item_name: editData.item_name,
          category: editData.category,
          total_stock: editData.total_stock,
          available_stock: editData.available_stock,
          description: editData.description,
        })
        .eq('id', itemId)

      if (updateError) {
        alert('Error: ' + updateError.message)
        return
      }

      setInventory(inventory.map(item =>
        item.id === itemId ? { ...item, ...editData } : item
      ))
      setEditingId(null)
    } catch (err: any) {
      alert('Error: ' + err.message)
    }
  }

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError('')

    try {
      if (formData.available_stock > formData.total_stock) {
        setError('Available stock cannot exceed total stock')
        setSubmitting(false)
        return
      }

      const supabase = createClient()
      const { error: insertError } = await supabase
        .from('inventory')
        .insert([formData])

      if (insertError) {
        setError(insertError.message)
        setSubmitting(false)
        return
      }

      // Refresh inventory
      const { data } = await supabase
        .from('inventory')
        .select('*')
        .order('item_name')

      if (data) setInventory(data)

      setFormData({
        item_name: '',
        category: 'other',
        total_stock: 0,
        available_stock: 0,
        description: '',
      })
      setShowForm(false)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div className="text-center py-8">Loading...</div>
  }

  return (
    <div>
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Manage Inventory</h1>
          <p className="text-gray-600">Add and update resources</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="btn btn-primary"
        >
          {showForm ? 'Cancel' : '+ Add Item'}
        </button>
      </div>

      {showForm && (
        <div className="card mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Add New Item</h2>

          <form onSubmit={handleAddItem} className="space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Item Name *
              </label>
              <input
                type="text"
                value={formData.item_name}
                onChange={(e) => setFormData({ ...formData, item_name: e.target.value })}
                className="input"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Category *
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="input"
                required
              >
                <option value="laptop">Laptop</option>
                <option value="screen">Screen</option>
                <option value="software">Software</option>
                <option value="peripheral">Peripheral</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Total Stock *
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.total_stock}
                  onChange={(e) => setFormData({ ...formData, total_stock: parseInt(e.target.value) || 0 })}
                  className="input"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Available Stock *
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.available_stock}
                  onChange={(e) => setFormData({ ...formData, available_stock: parseInt(e.target.value) || 0 })}
                  className="input"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="input h-20"
              />
            </div>

            <div className="flex gap-4">
              <button
                type="submit"
                disabled={submitting}
                className="btn btn-primary flex-1"
              >
                {submitting ? 'Adding...' : 'Add Item'}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="btn btn-secondary flex-1"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="space-y-4">
        {inventory.map((item) => (
          <div key={item.id} className="card">
            {editingId === item.id ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700">Item Name</label>
                    <input
                      type="text"
                      value={editData.item_name}
                      onChange={(e) => setEditData({ ...editData, item_name: e.target.value })}
                      className="input mt-1"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-700">Category</label>
                    <select
                      value={editData.category}
                      onChange={(e) => setEditData({ ...editData, category: e.target.value })}
                      className="input mt-1"
                    >
                      <option value="laptop">Laptop</option>
                      <option value="screen">Screen</option>
                      <option value="software">Software</option>
                      <option value="peripheral">Peripheral</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700">Total Stock</label>
                    <input
                      type="number"
                      min="0"
                      value={editData.total_stock}
                      onChange={(e) => setEditData({ ...editData, total_stock: parseInt(e.target.value) || 0 })}
                      className="input mt-1"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium text-gray-700">Available</label>
                    <input
                      type="number"
                      min="0"
                      value={editData.available_stock}
                      onChange={(e) => setEditData({ ...editData, available_stock: parseInt(e.target.value) || 0 })}
                      className="input mt-1"
                    />
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => handleSaveEdit(item.id)}
                    className="flex-1 flex items-center justify-center gap-2 btn btn-primary"
                  >
                    <Save size={20} />
                    Save
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    className="flex-1 flex items-center justify-center gap-2 btn btn-secondary"
                  >
                    <X size={20} />
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-4 mb-3">
                    <h3 className="text-lg font-bold text-gray-900">{item.item_name}</h3>
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 text-xs font-medium rounded-full">
                      {item.category}
                    </span>
                  </div>

                  {item.description && (
                    <p className="text-gray-600 mb-3">{item.description}</p>
                  )}

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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
                    <div>
                      <p className="text-xs text-gray-600">In Use</p>
                      <p className="text-2xl font-bold text-blue-600">
                        {item.total_stock - item.available_stock}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-600">Usage %</p>
                      <p className="text-2xl font-bold text-orange-600">
                        {Math.round(((item.total_stock - item.available_stock) / item.total_stock) * 100)}%
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleStartEdit(item)}
                  className="ml-4 p-3 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                >
                  <Edit2 size={20} />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
