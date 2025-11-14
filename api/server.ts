/**
 * local server entry file, for local development
 */
import app from './app.js';
import db from './config/database.js';

/**
 * Initialize database and start server
 */
const PORT = process.env.PORT || 3001;

// 初始化数据库
const initializeDatabase = async () => {
  try {
    await db.initDatabase();
    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Database initialization failed:', error);
    process.exit(1);
  }
};

// 启动服务器
const startServer = async () => {
  await initializeDatabase();
  
  const server = app.listen(PORT, () => {
    console.log(`Server ready on port ${PORT}`);
  });

  return server;
};

// 启动服务器
startServer().catch(error => {
  console.error('Failed to start server:', error);
  process.exit(1);
});

/**
 * close server
 */
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received');
  process.exit(0);
});

export default app;