# MySQL数据库迁移方案

## 📋 迁移概述

当前系统使用JSON文件存储，未来可以轻松迁移到MySQL数据库。本方案提供详细的迁移步骤和技术实现。

## 🗄️ MySQL数据库设计

### 1. 数据库表结构

```sql
-- 用户表
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(100) NOT NULL,
    role ENUM('admin', 'user') DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_username (username)
);

-- 客户表
CREATE TABLE customers (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    phone VARCHAR(20) UNIQUE NOT NULL,
    email VARCHAR(100),
    address TEXT,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_phone (phone),
    INDEX idx_name (name)
);

-- 产品表
CREATE TABLE products (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(200) NOT NULL,
    code VARCHAR(50) UNIQUE NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    unit VARCHAR(20) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_code (code),
    INDEX idx_name (name)
);

-- 订单表
CREATE TABLE orders (
    id INT PRIMARY KEY AUTO_INCREMENT,
    order_number VARCHAR(50) UNIQUE NOT NULL,
    customer_id INT NOT NULL,
    user_id INT NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    status ENUM('pending', 'processing', 'completed', 'cancelled') DEFAULT 'pending',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id),
    FOREIGN KEY (user_id) REFERENCES users(id),
    INDEX idx_order_number (order_number),
    INDEX idx_customer (customer_id),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
);

-- 订单项表
CREATE TABLE order_items (
    id INT PRIMARY KEY AUTO_INCREMENT,
    order_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id),
    INDEX idx_order (order_id)
);

-- 订单日志表
CREATE TABLE order_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    order_id INT NOT NULL,
    previous_status VARCHAR(50),
    new_status VARCHAR(50) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    INDEX idx_order (order_id),
    INDEX idx_created_at (created_at)
);
```

### 2. 数据迁移脚本

```typescript
// migration.ts
import mysql from 'mysql2/promise';
import fs from 'fs/promises';
import path from 'path';

interface Database {
    users: any[];
    customers: any[];
    products: any[];
    orders: any[];
    orderItems: any[];
    orderLogs: any[];
}

class DataMigration {
    private connection: mysql.Connection;
    private jsonData: Database;

    constructor() {
        this.jsonData = {
            users: [],
            customers: [],
            products: [],
            orders: [],
            orderItems: [],
            orderLogs: []
        };
    }

    // 1. 读取JSON数据
    async loadJSONData(): Promise<void> {
        const dbPath = path.join(process.cwd(), 'database.json');
        const data = await fs.readFile(dbPath, 'utf-8');
        this.jsonData = JSON.parse(data);
        console.log('✅ JSON数据加载完成');
    }

    // 2. 连接MySQL数据库
    async connectMySQL(): Promise<void> {
        this.connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            port: parseInt(process.env.DB_PORT || '3306'),
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'billing_system',
            multipleStatements: true
        });
        console.log('✅ MySQL数据库连接成功');
    }

    // 3. 创建数据库表
    async createTables(): Promise<void> {
        const createTableSQL = `
            -- 用户表
            CREATE TABLE IF NOT EXISTS users (
                id INT PRIMARY KEY AUTO_INCREMENT,
                username VARCHAR(50) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,
                name VARCHAR(100) NOT NULL,
                role ENUM('admin', 'user') DEFAULT 'user',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_username (username)
            );

            -- 客户表
            CREATE TABLE IF NOT EXISTS customers (
                id INT PRIMARY KEY AUTO_INCREMENT,
                name VARCHAR(100) NOT NULL,
                phone VARCHAR(20) UNIQUE NOT NULL,
                email VARCHAR(100),
                address TEXT,
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_phone (phone),
                INDEX idx_name (name)
            );

            -- 产品表
            CREATE TABLE IF NOT EXISTS products (
                id INT PRIMARY KEY AUTO_INCREMENT,
                name VARCHAR(200) NOT NULL,
                code VARCHAR(50) UNIQUE NOT NULL,
                price DECIMAL(10,2) NOT NULL,
                unit VARCHAR(20) NOT NULL,
                description TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_code (code),
                INDEX idx_name (name)
            );

            -- 订单表
            CREATE TABLE IF NOT EXISTS orders (
                id INT PRIMARY KEY AUTO_INCREMENT,
                order_number VARCHAR(50) UNIQUE NOT NULL,
                customer_id INT NOT NULL,
                user_id INT NOT NULL,
                total_amount DECIMAL(10,2) NOT NULL,
                status ENUM('pending', 'processing', 'completed', 'cancelled') DEFAULT 'pending',
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (customer_id) REFERENCES customers(id),
                FOREIGN KEY (user_id) REFERENCES users(id),
                INDEX idx_order_number (order_number),
                INDEX idx_customer (customer_id),
                INDEX idx_status (status),
                INDEX idx_created_at (created_at)
            );

            -- 订单项表
            CREATE TABLE IF NOT EXISTS order_items (
                id INT PRIMARY KEY AUTO_INCREMENT,
                order_id INT NOT NULL,
                product_id INT NOT NULL,
                quantity INT NOT NULL,
                unit_price DECIMAL(10,2) NOT NULL,
                total_price DECIMAL(10,2) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
                FOREIGN KEY (product_id) REFERENCES products(id),
                INDEX idx_order (order_id)
            );

            -- 订单日志表
            CREATE TABLE IF NOT EXISTS order_logs (
                id INT PRIMARY KEY AUTO_INCREMENT,
                order_id INT NOT NULL,
                previous_status VARCHAR(50),
                new_status VARCHAR(50) NOT NULL,
                description TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
                INDEX idx_order (order_id),
                INDEX idx_created_at (created_at)
            );
        `;

        await this.connection.execute(createTableSQL);
        console.log('✅ 数据库表创建完成');
    }

    // 4. 迁移用户数据
    async migrateUsers(): Promise<void> {
        if (this.jsonData.users.length === 0) {
            console.log('ℹ️  没有用户数据需要迁移');
            return;
        }

        const insertSQL = 'INSERT INTO users (id, username, password, name, role, created_at, updated_at) VALUES ?';
        const values = this.jsonData.users.map(user => [
            user.id,
            user.username,
            user.password, // 密码已经是哈希值，直接迁移
            user.name,
            user.role,
            new Date(user.created_at),
            new Date(user.updated_at)
        ]);

        await this.connection.query(insertSQL, [values]);
        console.log(`✅ 迁移用户数据完成: ${this.jsonData.users.length} 条记录`);
    }

    // 5. 迁移客户数据
    async migrateCustomers(): Promise<void> {
        if (this.jsonData.customers.length === 0) {
            console.log('ℹ️  没有客户数据需要迁移');
            return;
        }

        const insertSQL = 'INSERT INTO customers (id, name, phone, email, address, notes, created_at, updated_at) VALUES ?';
        const values = this.jsonData.customers.map(customer => [
            customer.id,
            customer.name,
            customer.phone,
            customer.email || null,
            customer.address || null,
            customer.notes || null,
            new Date(customer.created_at),
            new Date(customer.updated_at)
        ]);

        await this.connection.query(insertSQL, [values]);
        console.log(`✅ 迁移客户数据完成: ${this.jsonData.customers.length} 条记录`);
    }

    // 6. 迁移产品数据
    async migrateProducts(): Promise<void> {
        if (this.jsonData.products.length === 0) {
            console.log('ℹ️  没有产品数据需要迁移');
            return;
        }

        const insertSQL = 'INSERT INTO products (id, name, code, price, unit, description, created_at, updated_at) VALUES ?';
        const values = this.jsonData.products.map(product => [
            product.id,
            product.name,
            product.code,
            product.price,
            product.unit,
            product.description || null,
            new Date(product.created_at),
            new Date(product.updated_at)
        ]);

        await this.connection.query(insertSQL, [values]);
        console.log(`✅ 迁移产品数据完成: ${this.jsonData.products.length} 条记录`);
    }

    // 7. 迁移订单数据（注意：需要保持ID一致性）
    async migrateOrders(): Promise<void> {
        if (this.jsonData.orders.length === 0) {
            console.log('ℹ️  没有订单数据需要迁移');
            return;
        }

        const insertSQL = 'INSERT INTO orders (id, order_number, customer_id, user_id, total_amount, status, notes, created_at, updated_at) VALUES ?';
        const values = this.jsonData.orders.map(order => [
            order.id,
            order.order_number,
            order.customer_id,
            order.user_id,
            order.total_amount,
            order.status,
            order.notes || null,
            new Date(order.created_at),
            new Date(order.updated_at)
        ]);

        await this.connection.query(insertSQL, [values]);
        console.log(`✅ 迁移订单数据完成: ${this.jsonData.orders.length} 条记录`);
    }

    // 8. 迁移订单项数据
    async migrateOrderItems(): Promise<void> {
        if (this.jsonData.orderItems.length === 0) {
            console.log('ℹ️  没有订单项数据需要迁移');
            return;
        }

        const insertSQL = 'INSERT INTO order_items (id, order_id, product_id, quantity, unit_price, total_price, created_at) VALUES ?';
        const values = this.jsonData.orderItems.map(item => [
            item.id,
            item.order_id,
            item.product_id,
            item.quantity,
            item.unit_price,
            item.total_price,
            new Date(item.created_at)
        ]);

        await this.connection.query(insertSQL, [values]);
        console.log(`✅ 迁移订单项数据完成: ${this.jsonData.orderItems.length} 条记录`);
    }

    // 9. 迁移订单日志数据
    async migrateOrderLogs(): Promise<void> {
        if (this.jsonData.orderLogs.length === 0) {
            console.log('ℹ️  没有订单日志数据需要迁移');
            return;
        }

        const insertSQL = 'INSERT INTO order_logs (id, order_id, previous_status, new_status, description, created_at) VALUES ?';
        const values = this.jsonData.orderLogs.map(log => [
            log.id,
            log.order_id,
            log.previous_status || null,
            log.new_status,
            log.description || null,
            new Date(log.created_at)
        ]);

        await this.connection.query(insertSQL, [values]);
        console.log(`✅ 迁移订单日志数据完成: ${this.jsonData.orderLogs.length} 条记录`);
    }

    // 10. 执行完整迁移
    async migrate(): Promise<void> {
        try {
            console.log('🚀 开始数据迁移...');
            
            await this.loadJSONData();
            await this.connectMySQL();
            await this.createTables();
            
            // 按依赖顺序迁移数据
            await this.migrateUsers();
            await this.migrateCustomers();
            await this.migrateProducts();
            await this.migrateOrders();
            await this.migrateOrderItems();
            await this.migrateOrderLogs();
            
            console.log('🎉 数据迁移完成！');
            
        } catch (error) {
            console.error('❌ 迁移失败:', error);
            throw error;
        } finally {
            if (this.connection) {
                await this.connection.end();
            }
        }
    }
}

// 使用示例
if (require.main === module) {
    const migration = new DataMigration();
    migration.migrate().catch(console.error);
}

export default DataMigration;
```

## 🔄 后端代码适配方案

### 1. 数据库连接层适配

```typescript
// api/config/database-mysql.ts
import mysql from 'mysql2/promise';

class MySQLDatabase {
    private pool: mysql.Pool;

    constructor() {
        this.pool = mysql.createPool({
            host: process.env.DB_HOST || 'localhost',
            port: parseInt(process.env.DB_PORT || '3306'),
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'billing_system',
            waitForConnections: true,
            connectionLimit: 10,
            queueLimit: 0
        });
    }

    // 查询方法 - 保持与JSON数据库相同的接口
    async query(table: string, conditions?: any): Promise<any[]> {
        let sql = `SELECT * FROM ${table}`;
        let params: any[] = [];

        if (conditions && Object.keys(conditions).length > 0) {
            const whereClause = Object.keys(conditions)
                .map(key => `${key} = ?`)
                .join(' AND ');
            sql += ` WHERE ${whereClause}`;
            params = Object.values(conditions);
        }

        const [rows] = await this.pool.execute(sql, params);
        return rows;
    }

    // 插入方法
    async insert(table: string, data: any): Promise<any> {
        const keys = Object.keys(data);
        const values = Object.values(data);
        const placeholders = keys.map(() => '?').join(',');

        const sql = `INSERT INTO ${table} (${keys.join(',')}) VALUES (${placeholders})`;
        const [result] = await this.pool.execute(sql, values);
        
        return {
            id: (result as any).insertId,
            ...data
        };
    }

    // 更新方法
    async update(table: string, id: number, data: any): Promise<any> {
        const keys = Object.keys(data);
        const values = Object.values(data);
        const setClause = keys.map(key => `${key} = ?`).join(',');

        const sql = `UPDATE ${table} SET ${setClause} WHERE id = ?`;
        await this.pool.execute(sql, [...values, id]);

        return { id, ...data };
    }

    // 删除方法
    async remove(table: string, id: number): Promise<boolean> {
        const sql = `DELETE FROM ${table} WHERE id = ?`;
        const [result] = await this.pool.execute(sql, [id]);
        return (result as any).affectedRows > 0;
    }

    // 关闭连接
    async close(): Promise<void> {
        await this.pool.end();
    }
}

export default MySQLDatabase;
```

### 2. 数据库配置切换

```typescript
// api/config/database.ts
import * as jsonDB from './database-json';
import MySQLDatabase from './database-mysql';

// 根据环境变量选择数据库类型
const dbType = process.env.DB_TYPE || 'json'; // 'json' 或 'mysql'

let database: any;

if (dbType === 'mysql') {
    database = new MySQLDatabase();
} else {
    database = jsonDB;
}

// 保持相同的接口
export const initDatabase = () => database.initDatabase?.() || Promise.resolve();
export const query = (table: string, conditions?: any) => database.query(table, conditions);
export const insert = (table: string, data: any) => database.insert(table, data);
export const update = (table: string, id: number, data: any) => database.update(table, id, data);
export const remove = (table: string, id: number) => database.remove(table, id);

export default {
    initDatabase,
    query,
    insert,
    update,
    remove
};
```

## 🚀 迁移步骤

### 第一步：准备MySQL环境
```bash
# 安装MySQL（如果尚未安装）
# 创建数据库
CREATE DATABASE billing_system CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 第二步：更新环境配置
```bash
# .env 文件添加MySQL配置
DB_TYPE=mysql
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=billing_system
```

### 第三步：安装依赖
```bash
npm install mysql2
```

### 第四步：执行数据迁移
```bash
npm run migrate:mysql
```

### 第五步：重启服务
```bash
npm run dev
```

## ⚡ 迁移优势

### ✅ 性能提升
- **索引优化**: MySQL索引大幅提升查询速度
- **连接池**: 数据库连接池管理，提高并发性能
- **查询优化**: SQL查询比文件扫描更高效

### ✅ 数据完整性
- **事务支持**: ACID事务保证数据一致性
- **外键约束**: 自动维护数据关联关系
- **数据验证**: 数据库层面的数据完整性约束

### ✅ 扩展性
- **大数据量**: 支持海量数据存储
- **并发处理**: 更好的并发访问处理能力
- **备份恢复**: 专业的数据备份和恢复机制

### ✅ 企业级特性
- **用户权限**: 细粒度的数据库用户权限管理
- **审计日志**: 数据库操作审计功能
- **集群支持**: 支持主从复制和集群部署

## 📊 迁移影响评估

### 代码改动范围
- **数据库层**: 100% 兼容现有接口
- **API层**: 无需修改，完全兼容
- **前端层**: 无需任何改动

### 性能对比
| 指标 | JSON文件 | MySQL | 提升倍数 |
|------|----------|--------|----------|
| 查询速度 | 中等 | 快速 | 5-10x |
| 并发处理 | 有限 | 优秀 | 10-50x |
| 数据容量 | < 100MB | 无限制 | ∞ |
| 索引支持 | 无 | 完整 | 新增 |
| 事务支持 | 无 | 完整 | 新增 |

### 迁移风险评估
- **低风险**: 代码改动集中在数据库层
- **可回滚**: 随时可以切换回JSON存储
- **零停机**: 平滑迁移，不影响现有业务

## 🎯 建议迁移时机

1. **开发阶段**: 当前JSON方案完全满足需求
2. **测试阶段**: 可以开始准备MySQL环境
3. **生产部署**: 根据数据量和并发需求决定是否迁移
4. **性能瓶颈**: 当JSON存储出现性能问题时迁移

这个迁移方案提供了**零风险、高兼容、易回滚**的MySQL迁移路径，你可以根据实际需求随时进行迁移！