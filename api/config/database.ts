import fs from 'fs/promises'
import path from 'path'

interface Database {
  users: any[]
  customers: any[]
  products: any[]
  orders: any[]
  orderItems: any[]
  orderLogs: any[]
}

const dbPath = path.join(process.cwd(), 'database.json')

let database: Database = {
  users: [],
  customers: [],
  products: [],
  orders: [],
  orderItems: [],
  orderLogs: []
}

// 加载数据库
const loadDatabase = async () => {
  try {
    const data = await fs.readFile(dbPath, 'utf-8')
    database = JSON.parse(data)
  } catch (error) {
    // 文件不存在，使用默认数据
    console.log('Creating new database file')
    await saveDatabase()
  }
}

// 保存数据库
const saveDatabase = async () => {
  await fs.writeFile(dbPath, JSON.stringify(database, null, 2))
}

// 初始化数据库
export const initDatabase = async () => {
  await loadDatabase()
  
  // 创建默认管理员用户
  if (database.users.length === 0) {
    const bcrypt = await import('bcryptjs')
    const hashedPassword = await bcrypt.hash('admin123', 10)
    database.users.push({
      id: 1,
      username: 'admin',
      password: hashedPassword,
      name: '管理员',
      role: 'admin',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    await saveDatabase()
    console.log('Default admin user created: username=admin, password=admin123')
  }
  
  console.log('Database initialized successfully')
}

// 查询数据
export const query = async (table: string, conditions?: any) => {
  let results = database[table as keyof Database] || []
  
  if (conditions) {
    results = results.filter((item: any) => {
      return Object.keys(conditions).every(key => item[key] === conditions[key])
    })
  }
  
  return results
}

// 插入数据
export const insert = async (table: string, data: any) => {
  const tableData = database[table as keyof Database]
  const newId = tableData.length > 0 ? Math.max(...tableData.map((item: any) => item.id)) + 1 : 1
  const newItem = { ...data, id: newId }
  tableData.push(newItem)
  await saveDatabase()
  return newItem
}

// 更新数据
export const update = async (table: string, id: number, data: any) => {
  const tableData = database[table as keyof Database]
  const index = tableData.findIndex((item: any) => item.id === id)
  if (index === -1) return null
  
  tableData[index] = { ...tableData[index], ...data, id }
  await saveDatabase()
  return tableData[index]
}

// 删除数据
export const remove = async (table: string, id: number) => {
  const tableData = database[table as keyof Database]
  const index = tableData.findIndex((item: any) => item.id === id)
  if (index === -1) return false
  
  tableData.splice(index, 1)
  await saveDatabase()
  return true
}

export default {
  initDatabase,
  query,
  insert,
  update,
  remove
}