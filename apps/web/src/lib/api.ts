import axios from 'axios'

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:4000'

export const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Stats
export const getStats = () => api.get('/api/stats')

// Invoices
export const getInvoices = (params?: any) => api.get('/api/invoices', { params })
export const getInvoiceTrends = (params?: any) => api.get('/api/invoices/trends', { params })

// Vendors
export const getTopVendors = () => api.get('/api/vendors/top10')

// Categories
export const getCategorySpend = () => api.get('/api/categories/spend')

// Cash Flow
export const getCashOutflow = (params?: any) => api.get('/api/cash-outflow', { params })

// Chat
export const chatWithData = (query: string) => api.post('/api/chat', { query })
