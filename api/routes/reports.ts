import express from 'express'
import db from '../config/database'
import { authenticateToken } from '../middleware/auth'

const router = express.Router()

// 获取销售统计
router.get('/sales', authenticateToken, async (req, res) => {
  try {
    const { period = 'today' } = req.query // today, week, month, year

    let dateCondition = ''
    let dateFormat = '%Y-%m-%d'

    switch (period) {
      case 'today':
        dateCondition = "DATE(o.order_date) = CURDATE()"
        break
      case 'week':
        dateCondition = "YEARWEEK(o.order_date, 1) = YEARWEEK(CURDATE(), 1)"
        break
      case 'month':
        dateCondition = "DATE_FORMAT(o.order_date, '%Y-%m') = DATE_FORMAT(CURDATE(), '%Y-%m')"
        dateFormat = '%Y-%m-%d'
        break
      case 'year':
        dateCondition = "YEAR(o.order_date) = YEAR(CURDATE())"
        dateFormat = '%Y-%m'
        break
      default:
        dateCondition = "DATE(o.order_date) = CURDATE()"
    }

    // 销售统计
    const salesStats = await db.query(`
      SELECT 
        COUNT(*) as total_orders,
        SUM(total_amount) as total_revenue,
        AVG(total_amount) as avg_order_value,
        SUM(CASE WHEN status = 'completed' THEN total_amount ELSE 0 END) as completed_revenue
      FROM orders o
      WHERE ${dateCondition} AND status != 'cancelled'
    `)

    // 按日期统计
    const dailyStats = await db.query(`
      SELECT 
        DATE_FORMAT(order_date, '${dateFormat}') as date,
        COUNT(*) as orders,
        SUM(total_amount) as revenue
      FROM orders
      WHERE ${dateCondition} AND status != 'cancelled'
      GROUP BY DATE_FORMAT(order_date, '${dateFormat}')
      ORDER BY date
    `)

    // 按状态统计
    const statusStats = await db.query(`
      SELECT 
        status,
        COUNT(*) as count,
        SUM(total_amount) as revenue
      FROM orders
      WHERE ${dateCondition}
      GROUP BY status
    `)

    res.json({
      period,
      summary: Array.isArray(salesStats) && salesStats.length > 0 ? salesStats[0] : {},
      dailyStats: Array.isArray(dailyStats) ? dailyStats : [],
      statusStats: Array.isArray(statusStats) ? statusStats : []
    })
  } catch (error) {
    console.error('获取销售统计错误:', error)
    res.status(500).json({ error: '服务器内部错误' })
  }
})

// 获取产品统计
router.get('/products', authenticateToken, async (req, res) => {
  try {
    const { period = 'month' } = req.query

    let dateCondition = ''

    switch (period) {
      case 'today':
        dateCondition = "DATE(o.order_date) = CURDATE()"
        break
      case 'week':
        dateCondition = "YEARWEEK(o.order_date, 1) = YEARWEEK(CURDATE(), 1)"
        break
      case 'month':
        dateCondition = "DATE_FORMAT(o.order_date, '%Y-%m') = DATE_FORMAT(CURDATE(), '%Y-%m')"
        break
      case 'year':
        dateCondition = "YEAR(o.order_date) = YEAR(CURDATE())"
        break
      default:
        dateCondition = "DATE_FORMAT(o.order_date, '%Y-%m') = DATE_FORMAT(CURDATE(), '%Y-%m')"
    }

    // 畅销产品统计
    const topProducts = await db.query(`
      SELECT 
        oi.product_code,
        oi.product_name,
        SUM(oi.quantity) as total_quantity,
        SUM(oi.total) as total_revenue,
        COUNT(DISTINCT oi.order_id) as order_count
      FROM order_items oi
      JOIN orders o ON oi.order_id = o.id
      WHERE ${dateCondition} AND o.status != 'cancelled'
      GROUP BY oi.product_code, oi.product_name
      ORDER BY total_quantity DESC
      LIMIT 10
    `)

    // 产品库存价值（如果后续添加了库存功能）
    const productValues = await db.query(`
      SELECT 
        code,
        name,
        price,
        0 as stock_quantity,
        0 as stock_value
      FROM products
      ORDER BY created_at DESC
    `)

    res.json({
      period,
      topProducts: Array.isArray(topProducts) ? topProducts : [],
      productValues: Array.isArray(productValues) ? productValues : []
    })
  } catch (error) {
    console.error('获取产品统计错误:', error)
    res.status(500).json({ error: '服务器内部错误' })
  }
})

// 获取客户统计
router.get('/customers', authenticateToken, async (req, res) => {
  try {
    const { period = 'month' } = req.query

    let dateCondition = ''

    switch (period) {
      case 'today':
        dateCondition = "DATE(o.order_date) = CURDATE()"
        break
      case 'week':
        dateCondition = "YEARWEEK(o.order_date, 1) = YEARWEEK(CURDATE(), 1)"
        break
      case 'month':
        dateCondition = "DATE_FORMAT(o.order_date, '%Y-%m') = DATE_FORMAT(CURDATE(), '%Y-%m')"
        break
      case 'year':
        dateCondition = "YEAR(o.order_date) = YEAR(CURDATE())"
        break
      default:
        dateCondition = "DATE_FORMAT(o.order_date, '%Y-%m') = DATE_FORMAT(CURDATE(), '%Y-%m')"
    }

    // 活跃客户统计
    const activeCustomers = await db.query(`
      SELECT 
        c.id,
        c.name,
        c.phone,
        COUNT(o.id) as order_count,
        SUM(o.total_amount) as total_spent,
        AVG(o.total_amount) as avg_order_value,
        MAX(o.order_date) as last_order_date
      FROM customers c
      JOIN orders o ON c.id = o.customer_id
      WHERE ${dateCondition} AND o.status != 'cancelled'
      GROUP BY c.id, c.name, c.phone
      ORDER BY total_spent DESC
      LIMIT 10
    `)

    // 客户增长趋势
    const customerGrowth = await db.query(`
      SELECT 
        DATE_FORMAT(created_at, '%Y-%m-%d') as date,
        COUNT(*) as new_customers
      FROM customers
      WHERE DATE_FORMAT(created_at, '%Y-%m') = DATE_FORMAT(CURDATE(), '%Y-%m')
      GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d')
      ORDER BY date
    `)

    res.json({
      period,
      activeCustomers: Array.isArray(activeCustomers) ? activeCustomers : [],
      customerGrowth: Array.isArray(customerGrowth) ? customerGrowth : []
    })
  } catch (error) {
    console.error('获取客户统计错误:', error)
    res.status(500).json({ error: '服务器内部错误' })
  }
})

// 导出报表数据
router.get('/export', authenticateToken, async (req, res) => {
  try {
    const { type = 'orders', format = 'json', startDate, endDate } = req.query

    let data: any[] = []
    let filename = ''

    switch (type) {
      case 'orders':
        data = await db.query(`
          SELECT 
            o.order_number as '订单编号',
            o.order_date as '开单日期',
            c.name as '客户姓名',
            c.phone as '客户电话',
            o.total_amount as '订单金额',
            o.payment_method as '付款方式',
            o.status as '订单状态',
            o.handler as '经手人'
          FROM orders o
          LEFT JOIN customers c ON o.customer_id = c.id
          WHERE o.order_date >= ? AND o.order_date <= ?
          ORDER BY o.order_date DESC
        `, [startDate, endDate])
        filename = `订单报表_${startDate}_${endDate}`
        break

      case 'products':
        data = await db.query(`
          SELECT 
            oi.product_code as '产品编号',
            oi.product_name as '产品名称',
            SUM(oi.quantity) as '销售数量',
            SUM(oi.total) as '销售金额',
            AVG(oi.price) as '平均单价'
          FROM order_items oi
          JOIN orders o ON oi.order_id = o.id
          WHERE o.order_date >= ? AND o.order_date <= ? AND o.status != 'cancelled'
          GROUP BY oi.product_code, oi.product_name
          ORDER BY SUM(oi.quantity) DESC
        `, [startDate, endDate])
        filename = `产品报表_${startDate}_${endDate}`
        break

      default:
        return res.status(400).json({ error: '不支持的报表类型' })
    }

    if (format === 'json') {
      res.json({
        type,
        filename,
        data: Array.isArray(data) ? data : []
      })
    } else {
      // 这里可以添加CSV或Excel格式的导出
      res.status(501).json({ error: '该格式暂不支持' })
    }
  } catch (error) {
    console.error('导出报表错误:', error)
    res.status(500).json({ error: '服务器内部错误' })
  }
})

export default router