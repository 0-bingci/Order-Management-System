<template>
  <div class="h-screen flex">
    <!-- 左侧导航菜单 -->
    <aside class="w-64 bg-white shadow-card z-10 flex flex-col transition-all duration-300">
      <div class="p-4 border-b border-gray-200 flex items-center justify-between">
        <div class="flex items-center">
          <div class="w-10 h-10 rounded-md bg-primary text-white flex items-center justify-center">
            <el-icon><Document /></el-icon>
          </div>
          <h2 class="ml-3 font-bold text-lg">开单系统</h2>
        </div>
      </div>
      
      <nav class="flex-1 overflow-y-auto py-4">
        <el-menu
          :default-active="$route.path"
          class="el-menu-vertical"
          :collapse="false"
          router
        >
          <el-menu-item index="/dashboard">
            <el-icon><Monitor /></el-icon>
            <template #title>系统主页</template>
          </el-menu-item>
          
          <el-menu-item index="/orders/create">
            <el-icon><Plus /></el-icon>
            <template #title>创建订单</template>
          </el-menu-item>
          
          <el-menu-item index="/orders">
            <el-icon><Document /></el-icon>
            <template #title>订单查询</template>
          </el-menu-item>
          
          <el-menu-item index="/customers">
            <el-icon><User /></el-icon>
            <template #title>客户管理</template>
          </el-menu-item>
          
          <el-sub-menu index="4">
            <template #title>
              <el-icon><TrendCharts /></el-icon>
              <span>数据统计</span>
            </template>
            <el-menu-item index="/reports/daily">日报</el-menu-item>
            <el-menu-item index="/reports/monthly">月报</el-menu-item>
          </el-sub-menu>
          
          <el-sub-menu index="5">
            <template #title>
              <el-icon><Setting /></el-icon>
              <span>系统管理</span>
            </template>
            <el-menu-item index="/users">用户管理</el-menu-item>
            <el-menu-item index="/settings">系统设置</el-menu-item>
          </el-sub-menu>
        </el-menu>
      </nav>
      
      <div class="p-4 border-t border-gray-200">
        <div class="flex items-center">
          <el-avatar :size="40" :src="userInfo.avatar">
            {{ userInfo.name.charAt(0) }}
          </el-avatar>
          <div class="ml-3">
            <div class="text-sm font-medium">{{ userInfo.name }}</div>
            <div class="text-xs text-gray-400">{{ userInfo.role }}</div>
          </div>
          <el-button class="ml-auto" text @click="logout">
            <el-icon><SwitchButton /></el-icon>
          </el-button>
        </div>
      </div>
    </aside>

    <!-- 主内容区域 -->
    <div class="flex-1 flex flex-col overflow-hidden">
      <!-- 顶部状态栏 -->
      <header class="bg-white shadow-sm z-10">
        <div class="flex items-center justify-between px-6 h-16">
          <div class="flex items-center">
            <div class="relative">
              <el-input
                v-model="globalSearch"
                placeholder="全局搜索..."
                class="w-80"
                prefix-icon="Search"
              />
            </div>
          </div>
          
          <div class="flex items-center space-x-4">
            <el-button text>
              <el-badge :value="3" class="item">
                <el-icon><Bell /></el-icon>
              </el-badge>
            </el-button>
            
            <el-button text>
              <el-icon><QuestionFilled /></el-icon>
            </el-button>
            
            <div class="h-6 w-px bg-gray-200"></div>
            
            <div class="text-sm">
              <div>{{ currentDate }}</div>
              <div class="text-gray-400">{{ currentTime }}</div>
            </div>
          </div>
        </div>
      </header>

      <!-- 页面内容区域 -->
      <main class="flex-1 overflow-y-auto p-6 bg-gray-50">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  Document,
  Monitor,
  Plus,
  TrendCharts,
  Setting,
  Search,
  Bell,
  QuestionFilled,
  SwitchButton,
  User
} from '@element-plus/icons-vue'

const router = useRouter()
const globalSearch = ref('')
const currentDate = ref('')
const currentTime = ref('')

const userInfo = reactive({
  name: '张三',
  role: '管理员',
  avatar: ''
})

let timer: number | null = null

const updateDateTime = () => {
  const now = new Date()
  
  // 格式化日期
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  currentDate.value = `${year}年${month}月${day}日`
  
  // 格式化时间
  const hours = String(now.getHours()).padStart(2, '0')
  const minutes = String(now.getMinutes()).padStart(2, '0')
  const seconds = String(now.getSeconds()).padStart(2, '0')
  currentTime.value = `${hours}:${minutes}:${seconds}`
}

const logout = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
  ElMessage.success('退出登录成功')
  router.push('/login')
}

onMounted(() => {
  updateDateTime()
  timer = window.setInterval(updateDateTime, 1000)
  
  // 获取用户信息
  const user = localStorage.getItem('user')
  if (user) {
    const userData = JSON.parse(user)
    userInfo.name = userData.username || '用户'
    userInfo.role = userData.role || '员工'
  }
})

onUnmounted(() => {
  if (timer) {
    clearInterval(timer)
  }
})
</script>

<style scoped>
.shadow-card {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}
</style>