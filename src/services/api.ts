import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// 请求拦截器
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// 响应拦截器
api.interceptors.response.use(
  (response) => {
    return response
  },
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// 认证相关
export const authAPI = {
  login: (username: string, password: string) =>
    api.post('/auth/login', { username, password }),
  
  register: (userData: any) =>
    api.post('/auth/register', userData),
  
  getProfile: () =>
    api.get('/auth/profile')
}

// 订单相关
export const orderAPI = {
  getOrders: (params?: any) =>
    api.get('/orders', { params }),
  
  getOrder: (id: number) =>
    api.get(`/orders/${id}`),
  
  createOrder: (orderData: any) =>
    api.post('/orders', orderData),
  
  updateOrderStatus: (id: number, status: string, description?: string) =>
    api.put(`/orders/${id}/status`, { status, description }),
  
  deleteOrder: (id: number) =>
    api.delete(`/orders/${id}`)
}

// 客户相关
export const customerAPI = {
  getCustomers: (params?: any) =>
    api.get('/customers', { params }),
  
  getCustomer: (id: number) =>
    api.get(`/customers/${id}`),
  
  createCustomer: (customerData: any) =>
    api.post('/customers', customerData),
  
  updateCustomer: (id: number, customerData: any) =>
    api.put(`/customers/${id}`, customerData),
  
  deleteCustomer: (id: number) =>
    api.delete(`/customers/${id}`),
  
  searchCustomers: (phone: string) =>
    api.get(`/customers/search/${phone}`)
}

// 产品相关
export const productAPI = {
  getProducts: (params?: any) =>
    api.get('/products', { params }),
  
  getProduct: (id: number) =>
    api.get(`/products/${id}`),
  
  createProduct: (productData: any) =>
    api.post('/products', productData),
  
  updateProduct: (id: number, productData: any) =>
    api.put(`/products/${id}`, productData),
  
  deleteProduct: (id: number) =>
    api.delete(`/products/${id}`),
  
  searchProducts: (code: string) =>
    api.get(`/products/search/${code}`)
}

// 报表相关
export const reportAPI = {
  getSalesStats: (params?: any) =>
    api.get('/reports/sales', { params }),
  
  getProductStats: (params?: any) =>
    api.get('/reports/products', { params }),
  
  getCustomerStats: (params?: any) =>
    api.get('/reports/customers', { params }),
  
  exportReport: (params?: any) =>
    api.get('/reports/export', { params })
}

export default api