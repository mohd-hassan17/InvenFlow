'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { CheckCircle, XCircle } from 'lucide-react'

export default function AdminRequestsPage() {
  const [requests, setRequests] = useState<any[]>([])
  const [inventory, setInventory] = useState<any>({})
  const [employees, setEmployees] = useState<any>({})
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const [filter, setFilter] = useState('pending')
  const [processingId, setProcessingId] = useState<string | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)

      // Fetch all requests
      const { data: requestsData } = await supabase
        .from('requests')
        .select('*')
        .order('created_at', { ascending: false })

      // Fetch inventory
      const { data: inventoryData } = await supabase
        .from('inventory')
        .select('*')

      // Fetch profiles
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('*')

      if (requestsData) setRequests(requestsData)

      if (inventoryData) {
        const inventoryMap: any = {}
        inventoryData.forEach(item => {
          inventoryMap[item.id] = item
        })
        setInventory(inventoryMap)
      }

      if (profilesData) {
        const employeeMap: any = {}
        profilesData.forEach(emp => {
          employeeMap[emp.id] = emp
        })
        setEmployees(employeeMap)
      }

      setLoading(false)
    }

    fetchData()
  }, [])

  const handleApprove = async (requestId: string) => {
    setProcessingId(requestId)
    try {
      const supabase = createClient()
      const request = requests.find(r => r.id === requestId)

      if (!request) return

      // Get current inventory
      const item = inventory[request.item_id]
      if (!item || item.available_stock < request.quantity) {
        alert('Not enough stock available')
        setProcessingId(null)
        return
      }

      // Update request status
      const { error: updateError } = await supabase
        .from('requests')
        .update({
          status: 'approved',
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', requestId)

      if (updateError) {
        alert('Error: ' + updateError.message)
        setProcessingId(null)
        return
      }

      // Update inventory (decrease available stock)
      const { error: inventoryError } = await supabase
        .from('inventory')
        .update({
          available_stock: item.available_stock - request.quantity,
        })
        .eq('id', request.item_id)

      if (inventoryError) {
        alert('Error updating inventory: ' + inventoryError.message)
        setProcessingId(null)
        return
      }

      // Refresh data
      const { data: updatedRequests } = await supabase
        .from('requests')
        .select('*')
        .order('created_at', { ascending: false })

      if (updatedRequests) setRequests(updatedRequests)

      // Refresh inventory
      const { data: updatedInventory } = await supabase
        .from('inventory')
        .select('*')

      if (updatedInventory) {
        const inventoryMap: any = {}
        updatedInventory.forEach(item => {
          inventoryMap[item.id] = item
        })
        setInventory(inventoryMap)
      }
    } catch (err: any) {
      alert('Error: ' + err.message)
    } finally {
      setProcessingId(null)
    }
  }

  const handleReject = async (requestId: string) => {
    setProcessingId(requestId)
    try {
      const supabase = createClient()

      const { error } = await supabase
        .from('requests')
        .update({
          status: 'rejected',
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', requestId)

      if (error) {
        alert('Error: ' + error.message)
        setProcessingId(null)
        return
      }

      // Refresh data
      const { data: updatedRequests } = await supabase
        .from('requests')
        .select('*')
        .order('created_at', { ascending: false })

      if (updatedRequests) setRequests(updatedRequests)
    } catch (err: any) {
      alert('Error: ' + err.message)
    } finally {
      setProcessingId(null)
    }
  }

  if (loading) {
    return <div className="text-center py-8">Loading...</div>
  }

  const filteredRequests = requests.filter(r => r.status === filter)

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Manage Requests</h1>
        <p className="text-gray-600">Review and approve resource requests</p>
      </div>

      <div className="card mb-6">
        <div className="flex gap-2">
          {['pending', 'approved', 'rejected'].map(status => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-lg font-medium transition ${
                filter === status
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
              <span className="ml-2 font-bold">
                ({requests.filter(r => r.status === status).length})
              </span>
            </button>
          ))}
        </div>
      </div>

      {filteredRequests.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-gray-600">No {filter} requests</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRequests.map((request) => {
            const item = inventory[request.item_id]
            const employee = employees[request.employee_id]

            return (
              <div key={request.id} className="card">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <div>
                    <p className="text-xs text-gray-600">Item Requested</p>
                    <p className="text-lg font-bold text-gray-900">{item?.item_name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Requested By</p>
                    <p className="text-lg font-bold text-gray-900">{employee?.full_name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Quantity</p>
                    <p className="text-lg font-bold text-gray-900">{request.quantity}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 py-4 border-y">
                  <div>
                    <p className="text-xs text-gray-600">Available Stock</p>
                    <p className={`text-2xl font-bold ${
                      item?.available_stock >= request.quantity
                        ? 'text-green-600'
                        : 'text-red-600'
                    }`}>
                      {item?.available_stock || 0}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Requested On</p>
                    <p className="font-medium text-gray-900">
                      {new Date(request.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {request.notes && (
                  <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-600 mb-1">Employee Notes</p>
                    <p className="text-gray-700">{request.notes}</p>
                  </div>
                )}

                {request.status === 'pending' && (
                  <div className="flex gap-3">
                    <button
                      onClick={() => handleApprove(request.id)}
                      disabled={processingId === request.id || !item || item.available_stock < request.quantity}
                      className="flex-1 flex items-center justify-center gap-2 btn bg-green-600 text-white hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <CheckCircle size={20} />
                      Approve
                    </button>
                    <button
                      onClick={() => handleReject(request.id)}
                      disabled={processingId === request.id}
                      className="flex-1 flex items-center justify-center gap-2 btn bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <XCircle size={20} />
                      Reject
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
