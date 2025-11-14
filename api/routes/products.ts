import express from 'express'
import db from '../config/database'
import { authenticateToken } from '../middleware/auth'

const router = express.Router()

// 获取产品列表
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 10, search } = req.query
    const offset = (Number(page) - 1) * Number(limit)

    let whereClause = ''
    let params: any[] = []

    if (search) {
      whereClause = 'WHERE code LIKE ? OR name LIKE ?'
      params.push(`%${search}%`, `%${search}%`)
    }

    // 获取产品列表
    const products = await db.query(`
      SELECT 
        id,
        code,
        name,
        price,
        description,
        created_at,
        updated_at
      FROM products
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `, [...params, Number(limit), offset])

    // 获取总记录数
    const countResult = await db.query(`
      SELECT COUNT(*) as total
      FROM products
      ${whereClause}
    `, params)

    const total = Array.isArray(countResult) ? countResult[0].total : 0

    res.json({
      products: Array.isArray(products) ? products : [],
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    })
  } catch (error) {
    console.error('获取产品列表错误:', error)
    res.status(500).json({ error: '服务器内部错误' })
  }
})

// 获取产品详情
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params

    const products = await db.query(`
      SELECT * FROM products WHERE id = ?
    `, [id])

    if (!Array.isArray(products) || products.length === 0) {
      return res.status(404).json({ error: '产品不存在' })
    }

    res.json({ product: products[0] })
  } catch (error) {
    console.error('获取产品详情错误:', error)
    res.status(500).json({ error: '服务器内部错误' })
  }
})

// 创建产品
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { code, name, price, description } = req.body

    if (!code || !name || price === undefined) {
      return res.status(400).json({ error: '产品编号、名称和价格不能为空' })
    }

    // 检查产品编号是否已存在
    const existingProducts = await db.query('SELECT * FROM products WHERE code = ?', [code])
    if (Array.isArray(existingProducts) && existingProducts.length > 0) {
      return res.status(400).json({ error: '产品编号已存在' })
    }

    const result = await db.query(
      'INSERT INTO products (code, name, price, description) VALUES (?, ?, ?, ?)',
      [code, name, price, description || '']
    )

    res.status(201).json({
      message: '产品创建成功',
      productId: (result as any).insertId
    })
  } catch (error) {
    console.error('创建产品错误:', error)
    res.status(500).json({ error: '服务器内部错误' })
  }
})

// 更新产品
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params
    const { code, name, price, description } = req.body

    if (!code || !name || price === undefined) {
      return res.status(400).json({ error: '产品编号、名称和价格不能为空' })
    }

    // 检查产品编号是否已被其他产品使用
    const existingProducts = await db.query('SELECT * FROM products WHERE code = ? AND id != ?', [code, id])
    if (Array.isArray(existingProducts) && existingProducts.length > 0) {
      return res.status(400).json({ error: '产品编号已被其他产品使用' })
    }

    const result = await db.query(
      'UPDATE products SET code = ?, name = ?, price = ?, description = ? WHERE id = ?',
      [code, name, price, description || '', id]
    )

    if ((result as any).affectedRows === 0) {
      return res.status(404).json({ error: '产品不存在' })
    }

    res.json({ message: '产品更新成功' })
  } catch (error) {
    console.error('更新产品错误:', error)
    res.status(500).json({ error: '服务器内部错误' })
  }
})

// 删除产品
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params

    // 检查产品是否有订单记录
    const orderItems = await db.query('SELECT * FROM order_items WHERE product_id = ?', [id])
    if (Array.isArray(orderItems) && orderItems.length > 0) {
      return res.status(400).json({ error: '该产品有订单记录，不能删除' })
    }

    const result = await db.query('DELETE FROM products WHERE id = ?', [id])

    if ((result as any).affectedRows === 0) {
      return res.status(404).json({ error: '产品不存在' })
    }

    res.json({ message: '产品删除成功' })
  } catch (error) {
    console.error('删除产品错误:', error)
    res.status(500).json({ error: '服务器内部错误' })
  }
})

// 根据产品编号搜索产品
router.get('/search/:code', authenticateToken, async (req, res) => {
  try {
    const { code } = req.params

    if (!code) {
      return res.status(400).json({ error: '产品编号不能为空' })
    }

    const products = await db.query(`
      SELECT id, code, name, price
      FROM products
      WHERE code LIKE ?
      ORDER BY created_at DESC
      LIMIT 10
    `, [`%${code}%`])

    res.json({
      products: Array.isArray(products) ? products : []
    })
  } catch (error) {
    console.error('搜索产品错误:', error)
    res.status(500).json({ error: '服务器内部错误' })
  }
})

export default router