'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { Trash2 } from 'lucide-react'

export default function RequestsPage() {
  const [requests, setRequests] = useState<any[]>([])
  const [inventory, setInventory] = useState<any>({})
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({
    itemId: '',
    quantity: 1,
    notes: '',
    attachment: null as File | null,
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()
  const searchParams = useSearchParams()
  const itemIdParam = searchParams.get('item')

  useEffect(() => {
    const fetchData = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()

      if (user) {
        setUser(user)

        // Fetch user's requests
        const { data: requestsData } = await supabase
          .from('requests')
          .select('*')
          .eq('employee_id', user.id)
          .order('created_at', { ascending: false })

        // Fetch inventory
        const { data: inventoryData } = await supabase
          .from('inventory')
          .select('*')
          .order('item_name')

        if (requestsData) setRequests(requestsData)
        if (inventoryData) {
          const inventoryMap: any = {}
          inventoryData.forEach(item => {
            inventoryMap[item.id] = item
          })
          setInventory(inventoryMap)
        }

        if (itemIdParam) {
          setFormData(prev => ({ ...prev, itemId: itemIdParam }))
          setShowForm(true)
        }
      }
      setLoading(false)
    }

    fetchData()
  }, [itemIdParam])

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError('')

    try {
      const supabase = createClient()

      if (!formData.itemId || formData.quantity < 1) {
        setError('Please select an item and quantity')
        setSubmitting(false)
        return
      }

      let attachmentPath = null

      // Upload file if provided
      if (formData.attachment) {
        const fileName = `${Date.now()}-${formData.attachment.name}`
        const filePath = `receipts/${user.id}/${fileName}`

        const { error: uploadError } = await supabase.storage
          .from('request-receipts')
          .upload(filePath, formData.attachment)

        if (uploadError) {
          setError('Failed to upload attachment: ' + uploadError.message)
          setSubmitting(false)
          return
        }

        attachmentPath = filePath
      }

      // Create request
      const { error: insertError } = await supabase
        .from('requests')
        .insert([
          {
            employee_id: user.id,
            item_id: formData.itemId,
            quantity: formData.quantity,
            notes: formData.notes,
            attachment_path: attachmentPath,
            status: 'pending',
          },
        ])

      if (insertError) {
        setError(insertError.message)
        setSubmitting(false)
        return
      }

      // Refresh requests
      const { data: updatedRequests } = await supabase
        .from('requests')
        .select('*')
        .eq('employee_id', user.id)
        .order('created_at', { ascending: false })

      if (updatedRequests) setRequests(updatedRequests)

      // Reset form
      setFormData({
        itemId: '',
        quantity: 1,
        notes: '',
        attachment: null,
      })
      setShowForm(false)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteRequest = async (requestId: string) => {
    if (!confirm('Are you sure you want to delete this request?')) return

    try {
      const supabase = createClient()
      const { error } = await supabase
        .from('requests')
        .delete()
        .eq('id', requestId)
        .eq('employee_id', user.id)

      if (error) {
        alert('Failed to delete: ' + error.message)
        return
      }

      setRequests(requests.filter(r => r.id !== requestId))
    } catch (err: any) {
      alert('Error: ' + err.message)
    }
  }

  if (loading) {
    return <div className="text-center py-8">Loading...</div>
  }

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800',
    }
    return colors[status] || colors.pending
  }

  return (
    <div>
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">My Requests</h1>
          <p className="text-gray-600">Manage your resource requests</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="btn btn-primary"
        >
          {showForm ? 'Cancel' : '+ New Request'}
        </button>
      </div>

      {showForm && (
        <div className="card mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Create New Request</h2>

          <form onSubmit={handleSubmitRequest} className="space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Item *
              </label>
              <select
                value={formData.itemId}
                onChange={(e) => setFormData({ ...formData, itemId: e.target.value })}
                className="input"
                required
              >
                <option value="">Choose an item...</option>
                {Object.values(inventory).map((item: any) => (
                  <option key={item.id} value={item.id}>
                    {item.item_name} ({item.available_stock} available)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Quantity *
              </label>
              <input
                type="number"
                min="1"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 1 })}
                className="input"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Notes
              </label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="input h-24"
                placeholder="Add any additional notes..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Upload Receipt/Proof (Optional)
              </label>
              <input
                type="file"
                onChange={(e) => setFormData({ ...formData, attachment: e.target.files?.[0] || null })}
                className="input"
                accept="image/*,.pdf"
              />
              <p className="text-xs text-gray-500 mt-1">Accepted: Images, PDF (max 5MB)</p>
            </div>

            <div className="flex gap-4">
              <button
                type="submit"
                disabled={submitting}
                className="btn btn-primary flex-1"
              >
                {submitting ? 'Submitting...' : 'Submit Request'}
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

      {requests.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-gray-600 mb-4">No requests yet</p>
          <button
            onClick={() => setShowForm(true)}
            className="btn btn-primary"
          >
            Create Your First Request
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((request) => {
            const item = inventory[request.item_id]
            return (
              <div key={request.id} className="card">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">
                      {item?.item_name || 'Unknown Item'}
                    </h3>
                    <p className="text-sm text-gray-600">
                      Requested {request.quantity} unit(s)
                    </p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(request.status)}`}>
                    {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                  </span>
                </div>

                {request.notes && (
                  <p className="text-gray-600 mb-3">
                    <strong>Notes:</strong> {request.notes}
                  </p>
                )}

                <div className="text-xs text-gray-500 space-y-1 mb-4">
                  <p>Requested on {new Date(request.created_at).toLocaleDateString()}</p>
                  {request.reviewed_at && (
                    <p>Reviewed on {new Date(request.reviewed_at).toLocaleDateString()}</p>
                  )}
                </div>

                {request.status === 'pending' && (
                  <button
                    onClick={() => handleDeleteRequest(request.id)}
                    className="text-red-600 hover:text-red-700 flex items-center gap-2 text-sm"
                  >
                    <Trash2 size={16} />
                    Delete Request
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
