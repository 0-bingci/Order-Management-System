import express from 'express'
import db from '../config/database'
import { authenticateToken } from '../middleware/auth'

const router = express.Router()

// 获取客户列表
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 10, search } = req.query
    
    let customers = await db.query('customers')
    
    // 搜索过滤
    if (search) {
      customers = customers.filter((customer: any) => 
        customer.name.toLowerCase().includes(search.toString().toLowerCase()) ||
        customer.phone.includes(search)
      )
    }
    
    // 分页
    const total = customers.length
    const startIndex = (Number(page) - 1) * Number(limit)
    const endIndex = startIndex + Number(limit)
    const paginatedCustomers = customers.slice(startIndex, endIndex)
    
    res.json({
      customers: paginatedCustomers,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    })
  } catch (error) {
    console.error('获取客户列表错误:', error)
    res.status(500).json({ error: '服务器内部错误' })
  }
})

// 获取客户详情
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params
    
    const customers = await db.query('customers', { id: Number(id) })
    if (customers.length === 0) {
      return res.status(404).json({ error: '客户不存在' })
    }
    
    // 获取客户相关的订单
    const orders = await db.query('orders', { customer_id: Number(id) })
    
    const customer = customers[0]
    res.json({
      ...customer,
      orders: orders || []
    })
  } catch (error) {
    console.error('获取客户详情错误:', error)
    res.status(500).json({ error: '服务器内部错误' })
  }
})

// 创建客户
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { name, phone, email, address, company, notes } = req.body
    
    if (!name || !phone) {
      return res.status(400).json({ error: '客户姓名和电话不能为空' })
    }
    
    // 检查电话号码是否已存在
    const existingCustomers = await db.query('customers', { phone })
    if (existingCustomers.length > 0) {
      return res.status(400).json({ error: '该电话号码已存在' })
    }
    
    const newCustomer = await db.insert('customers', {
      name,
      phone,
      email: email || '',
      address: address || '',
      company: company || '',
      notes: notes || '',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    
    res.status(201).json({
      message: '客户创建成功',
      customer: newCustomer
    })
  } catch (error) {
    console.error('创建客户错误:', error)
    res.status(500).json({ error: '服务器内部错误' })
  }
})

// 更新客户信息
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params
    const { name, phone, email, address, company, notes } = req.body
    
    if (!name || !phone) {
      return res.status(400).json({ error: '客户姓名和电话不能为空' })
    }
    
    // 检查客户是否存在
    const customers = await db.query('customers', { id: Number(id) })
    if (customers.length === 0) {
      return res.status(404).json({ error: '客户不存在' })
    }
    
    // 检查电话号码是否被其他客户使用
    const existingCustomers = await db.query('customers', { phone })
    const otherCustomers = existingCustomers.filter((c: any) => c.id !== Number(id))
    if (otherCustomers.length > 0) {
      return res.status(400).json({ error: '该电话号码已被其他客户使用' })
    }
    
    const updatedCustomer = await db.update('customers', Number(id), {
      name,
      phone,
      email: email || '',
      address: address || '',
      company: company || '',
      notes: notes || '',
      updated_at: new Date().toISOString()
    })
    
    res.json({
      message: '客户信息更新成功',
      customer: updatedCustomer
    })
  } catch (error) {
    console.error('更新客户信息错误:', error)
    res.status(500).json({ error: '服务器内部错误' })
  }
})

// 删除客户
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params
    
    // 检查客户是否存在
    const customers = await db.query('customers', { id: Number(id) })
    if (customers.length === 0) {
      return res.status(404).json({ error: '客户不存在' })
    }
    
    // 检查客户是否有订单
    const orders = await db.query('orders', { customer_id: Number(id) })
    if (orders.length > 0) {
      return res.status(400).json({ error: '该客户已有订单，无法删除' })
    }
    
    await db.remove('customers', Number(id))
    
    res.json({ message: '客户删除成功' })
  } catch (error) {
    console.error('删除客户错误:', error)
    res.status(500).json({ error: '服务器内部错误' })
  }
})

// 根据电话号码搜索客户
router.get('/search/:phone', authenticateToken, async (req, res) => {
  try {
    const { phone } = req.params
    
    const customers = await db.query('customers')
    const matchingCustomers = customers.filter((customer: any) => 
      customer.phone.includes(phone)
    )
    
    res.json({
      customers: matchingCustomers
    })
  } catch (error) {
    console.error('搜索客户错误:', error)
    res.status(500).json({ error: '服务器内部错误' })
  }
})

export default router