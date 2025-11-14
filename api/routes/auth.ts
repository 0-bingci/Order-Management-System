import express from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import db from '../config/database'

const router = express.Router()

// 用户注册
router.post('/register', async (req, res) => {
  try {
    const { username, password, name, role = 'employee' } = req.body

    if (!username || !password || !name) {
      return res.status(400).json({ error: '用户名、密码和姓名不能为空' })
    }

    // 检查用户名是否已存在
    const existingUsers = await db.query('users', { username })
    if (existingUsers.length > 0) {
      return res.status(400).json({ error: '用户名已存在' })
    }

    // 加密密码
    const hashedPassword = await bcrypt.hash(password, 10)

    // 创建用户
    const newUser = await db.insert('users', {
      username,
      password: hashedPassword,
      name,
      role,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })

    res.status(201).json({
      message: '用户创建成功',
      userId: newUser.id
    })
  } catch (error) {
    console.error('注册错误:', error)
    res.status(500).json({ error: '服务器内部错误' })
  }
})

// 用户登录
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body

    if (!username || !password) {
      return res.status(400).json({ error: '用户名和密码不能为空' })
    }

    // 查找用户
    const users = await db.query('users', { username })
    if (users.length === 0) {
      return res.status(401).json({ error: '用户名或密码错误' })
    }

    const user = users[0]

    // 验证密码
    const isPasswordValid = await bcrypt.compare(password, user.password)
    if (!isPasswordValid) {
      return res.status(401).json({ error: '用户名或密码错误' })
    }

    // 生成JWT令牌
    const token = jwt.sign(
      { 
        userId: user.id, 
        username: user.username, 
        name: user.name,
        role: user.role 
      },
      process.env.JWT_SECRET || 'default-secret',
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    )

    res.json({
      message: '登录成功',
      token,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role
      }
    })
  } catch (error) {
    console.error('登录错误:', error)
    res.status(500).json({ error: '服务器内部错误' })
  }
})

// 获取用户信息
router.get('/profile', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1]
    if (!token) {
      return res.status(401).json({ error: '未提供令牌' })
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default-secret') as any
    
    const users = await db.query('users', { id: decoded.userId })
    if (users.length === 0) {
      return res.status(404).json({ error: '用户不存在' })
    }

    const user = users[0]
    res.json({ 
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role
      }
    })
  } catch (error) {
    console.error('获取用户信息错误:', error)
    res.status(500).json({ error: '服务器内部错误' })
  }
})

export default router