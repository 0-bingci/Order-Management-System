import express from 'express'
import db from '../config/database'
import { authenticateToken } from '../middleware/auth'

const router = express.Router()

// 获取订单列表
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 10, status, customer, dateFrom, dateTo } = req.query
    
    let orders = await db.query('orders')
    const customers = await db.query('customers')
    
    // 过滤条件
    if (status) {
      orders = orders.filter((order: any) => order.status === status)
    }
    
    if (customer) {
      orders = orders.filter((order: any) => {
        const orderCustomer = customers.find((c: any) => c.id === order.customer_id)
        return orderCustomer && 
          (orderCustomer.name.toLowerCase().includes(customer.toString().toLowerCase()) ||
           orderCustomer.phone.includes(customer))
      })
    }
    
    if (dateFrom) {
      orders = orders.filter((order: any) => 
        new Date(order.order_date) >= new Date(dateFrom as string)
      )
    }
    
    if (dateTo) {
      orders = orders.filter((order: any) => 
        new Date(order.order_date) <= new Date(dateTo as string)
      )
    }
    
    // 关联客户信息
    orders = orders.map((order: any) => {
      const orderCustomer = customers.find((c: any) => c.id === order.customer_id)
      return {
        ...order,
        customer_name: orderCustomer?.name || '',
        customer_phone: orderCustomer?.phone || ''
      }
    })
    
    // 分页
    const total = orders.length
    const startIndex = (Number(page) - 1) * Number(limit)
    const endIndex = startIndex + Number(limit)
    const paginatedOrders = orders.slice(startIndex, endIndex)
    
    res.json({
      orders: paginatedOrders,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    })
  } catch (error) {
    console.error('获取订单列表错误:', error)
    res.status(500).json({ error: '服务器内部错误' })
  }
})

// 获取订单详情
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params
    
    const orders = await db.query('orders', { id: Number(id) })
    if (orders.length === 0) {
      return res.status(404).json({ error: '订单不存在' })
    }
    
    const order = orders[0]
    const customers = await db.query('customers')
    const users = await db.query('users')
    const orderItems = await db.query('orderItems', { order_id: Number(id) })
    const orderLogs = await db.query('orderLogs', { order_id: Number(id) })
    
    // 关联客户信息
    const customer = customers.find((c: any) => c.id === order.customer_id)
    const user = users.find((u: any) => u.id === order.user_id)
    
    // 关联订单日志的用户信息
    const logsWithUser = orderLogs.map((log: any) => {
      const logUser = users.find((u: any) => u.id === log.user_id)
      return {
        ...log,
        user_name: logUser?.name || ''
      }
    })
    
    res.json({
      ...order,
      customer_name: customer?.name || '',
      customer_phone: customer?.phone || '',
      customer_address: customer?.address || '',
      user_name: user?.name || '',
      items: orderItems,
      logs: logsWithUser
    })
  } catch (error) {
    console.error('获取订单详情错误:', error)
    res.status(500).json({ error: '服务器内部错误' })
  }
})

// 创建订单
router.post('/', authenticateToken, async (req, res) => {
  try {
    const {
      customer,
      deliveryDate,
      deliveryTime,
      paymentMethod,
      products,
      shippingFee = 0,
      floorFee = 0,
      discount = 0,
      surcharge = 0,
      deposit = 0,
      remarks
    } = req.body

    // 验证必填字段
    if (!customer?.name || !customer?.phone) {
      return res.status(400).json({ error: '客户信息不完整' })
    }

    if (!products || !Array.isArray(products) || products.length === 0) {
      return res.status(400).json({ error: '订单商品不能为空' })
    }

    // 计算金额
    const subtotal = products.reduce((sum, item) => sum + (item.quantity * item.price), 0)
    const discountAmount = subtotal * (discount / 100)
    const totalAmount = subtotal + Number(shippingFee) + Number(floorFee) + Number(surcharge) - discountAmount
    const balance = totalAmount - Number(deposit)

    // 处理客户信息
    let customerId: number
    const customers = await db.query('customers')
    const existingCustomer = customers.find((c: any) => c.phone === customer.phone)
    
    if (existingCustomer) {
      customerId = existingCustomer.id
      // 更新客户信息
      await db.update('customers', customerId, {
        name: customer.name,
        address: customer.address || '',
        updated_at: new Date().toISOString()
      })
    } else {
      // 创建新客户
      const newCustomer = await db.insert('customers', {
        name: customer.name,
        phone: customer.phone,
        address: customer.address || '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      customerId = newCustomer.id
    }

    // 生成订单号
    const orderNumber = generateOrderNumber()

    // 创建订单
    const newOrder = await db.insert('orders', {
      order_number: orderNumber,
      customer_id: customerId,
      user_id: req.user.userId,
      order_date: new Date().toISOString().split('T')[0],
      delivery_date: deliveryDate || null,
      delivery_time: deliveryTime || null,
      payment_method: paymentMethod || '',
      status: 'pending',
      subtotal,
      shipping_fee: Number(shippingFee),
      floor_fee: Number(floorFee),
      discount_amount: discountAmount,
      surcharge: Number(surcharge),
      total_amount: totalAmount,
      deposit: Number(deposit),
      balance,
      remarks: remarks || '',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })

    // 创建订单明细
    for (const product of products) {
      await db.insert('orderItems', {
        order_id: newOrder.id,
        product_id: product.id || null,
        product_code: product.code || '',
        product_name: product.name,
        quantity: product.quantity,
        price: product.price,
        total: product.quantity * product.price,
        remarks: product.remarks || '',
        created_at: new Date().toISOString()
      })
    }

    // 创建订单日志
    await db.insert('orderLogs', {
      order_id: newOrder.id,
      action: 'created',
      description: '订单创建',
      user_id: req.user.userId,
      created_at: new Date().toISOString()
    })

    res.status(201).json({
      message: '订单创建成功',
      orderId: newOrder.id,
      orderNumber
    })
  } catch (error) {
    console.error('创建订单错误:', error)
    res.status(500).json({ error: '服务器内部错误' })
  }
})

// 更新订单状态
router.put('/:id/status', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params
    const { status, description } = req.body

    if (!status) {
      return res.status(400).json({ error: '订单状态不能为空' })
    }

    // 更新订单状态
    await db.update('orders', Number(id), {
      status,
      updated_at: new Date().toISOString()
    })

    // 记录日志
    await db.insert('orderLogs', {
      order_id: Number(id),
      action: 'status_changed',
      description: description || `订单状态更新为${status}`,
      user_id: req.user.userId,
      created_at: new Date().toISOString()
    })

    res.json({ message: '订单状态更新成功' })
  } catch (error) {
    console.error('更新订单状态错误:', error)
    res.status(500).json({ error: '服务器内部错误' })
  }
})

// 删除订单
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params

    // 删除订单（级联删除订单明细和日志）
    await db.remove('orders', Number(id))
    
    // 删除相关的订单明细
    const orderItems = await db.query('orderItems', { order_id: Number(id) })
    for (const item of orderItems) {
      await db.remove('orderItems', item.id)
    }
    
    // 删除相关的订单日志
    const orderLogs = await db.query('orderLogs', { order_id: Number(id) })
    for (const log of orderLogs) {
      await db.remove('orderLogs', log.id)
    }

    res.json({ message: '订单删除成功' })
  } catch (error) {
    console.error('删除订单错误:', error)
    res.status(500).json({ error: '服务器内部错误' })
  }
})

// 生成订单号
function generateOrderNumber(): string {
  const date = new Date()
  const dateStr = date.toISOString().split('T')[0].replace(/-/g, '')
  const random = Math.floor(Math.random() * 1000000).toString().padStart(6, '0')
  return `${dateStr}-${random}`
}

export default router