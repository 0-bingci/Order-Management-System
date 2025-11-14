<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold text-gray-600">系统主页</h1>
        <p class="text-gray-400 mt-1">欢迎使用简易开单管理系统</p>
      </div>
      <el-button type="primary" @click="$router.push('/orders/create')">
        <el-icon class="mr-2"><Plus /></el-icon>
        新建订单
      </el-button>
    </div>

    <!-- 数据概览卡片 -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <el-card class="hover:shadow-lg transition-all duration-300">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-gray-400 text-sm">今日订单</p>
            <h3 class="text-2xl font-bold mt-1">{{ stats.todayOrders }}</h3>
            <p class="text-success text-xs mt-2 flex items-center">
              <el-icon class="mr-1"><Top /></el-icon>
              较昨日增长 16.7%
            </p>
          </div>
          <div class="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
            <el-icon class="text-xl"><Document /></el-icon>
          </div>
        </div>
      </el-card>
      
      <el-card class="hover:shadow-lg transition-all duration-300">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-gray-400 text-sm">今日营收</p>
            <h3 class="text-2xl font-bold mt-1">¥ {{ stats.todayRevenue }}</h3>
            <p class="text-success text-xs mt-2 flex items-center">
              <el-icon class="mr-1"><Top /></el-icon>
              较昨日增长 8.3%
            </p>
          </div>
          <div class="w-12 h-12 rounded-full bg-success/10 flex items-center justify-center text-success">
            <el-icon class="text-xl"><Money /></el-icon>
          </div>
        </div>
      </el-card>
      
      <el-card class="hover:shadow-lg transition-all duration-300">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-gray-400 text-sm">本月订单</p>
            <h3 class="text-2xl font-bold mt-1">{{ stats.monthOrders }}</h3>
            <p class="text-warning text-xs mt-2 flex items-center">
              <el-icon class="mr-1"><Bottom /></el-icon>
              较上月下降 2.4%
            </p>
          </div>
          <div class="w-12 h-12 rounded-full bg-warning/10 flex items-center justify-center text-warning">
            <el-icon class="text-xl"><Calendar /></el-icon>
          </div>
        </div>
      </el-card>
      
      <el-card class="hover:shadow-lg transition-all duration-300">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-gray-400 text-sm">待处理订单</p>
            <h3 class="text-2xl font-bold mt-1">{{ stats.pendingOrders }}</h3>
            <p class="text-danger text-xs mt-2 flex items-center">
              <el-icon class="mr-1"><Top /></el-icon>
              较昨日增长 25%
            </p>
          </div>
          <div class="w-12 h-12 rounded-full bg-danger/10 flex items-center justify-center text-danger">
            <el-icon class="text-xl"><Clock /></el-icon>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 图表和最近订单 -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <el-card class="lg:col-span-2">
        <template #header>
          <div class="flex items-center justify-between">
            <h3 class="font-semibold">营收趋势</h3>
            <el-radio-group v-model="chartPeriod" size="small">
              <el-radio-button label="today">今日</el-radio-button>
              <el-radio-button label="week">本周</el-radio-button>
              <el-radio-button label="month">本月</el-radio-button>
            </el-radio-group>
          </div>
        </template>
        <div class="h-64 bg-gray-100 rounded-md flex items-center justify-center">
          <div class="text-center text-gray-400">
            <el-icon class="text-4xl mb-2"><TrendCharts /></el-icon>
            <p>营收趋势图表</p>
          </div>
        </div>
      </el-card>
      
      <el-card>
        <template #header>
          <div class="flex items-center justify-between">
            <h3 class="font-semibold">最近订单</h3>
            <el-link type="primary" @click="$router.push('/orders')">查看全部</el-link>
          </div>
        </template>
        <div class="space-y-4">
          <div 
            v-for="order in recentOrders" 
            :key="order.id"
            class="p-3 border border-gray-100 rounded-md hover:border-primary/30 transition-all duration-300 cursor-pointer"
            @click="viewOrder(order.id)"
          >
            <div class="flex items-center justify-between">
              <div class="font-medium text-sm">{{ order.id }}</div>
              <el-tag :type="getOrderStatusType(order.status)" size="small">{{ order.statusText }}</el-tag>
            </div>
            <div class="mt-1 flex justify-between text-xs text-gray-400">
              <span>{{ order.customer }}</span>
              <span>¥ {{ order.amount }}</span>
            </div>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 常用功能快捷入口 -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
      <el-card 
        class="cursor-pointer hover:shadow-lg transition-all duration-300 text-center p-4"
        @click="$router.push('/orders/create')"
      >
        <div class="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto mb-3">
          <el-icon class="text-xl"><Plus /></el-icon>
        </div>
        <p class="text-sm">快速开单</p>
      </el-card>
      
      <el-card class="cursor-pointer hover:shadow-lg transition-all duration-300 text-center p-4">
        <div class="w-12 h-12 rounded-full bg-success/10 text-success flex items-center justify-center mx-auto mb-3">
          <el-icon class="text-xl"><User /></el-icon>
        </div>
        <p class="text-sm">客户管理</p>
      </el-card>
      
      <el-card class="cursor-pointer hover:shadow-lg transition-all duration-300 text-center p-4">
        <div class="w-12 h-12 rounded-full bg-warning/10 text-warning flex items-center justify-center mx-auto mb-3">
          <el-icon class="text-xl"><Goods /></el-icon>
        </div>
        <p class="text-sm">产品管理</p>
      </el-card>
      
      <el-card class="cursor-pointer hover:shadow-lg transition-all duration-300 text-center p-4">
        <div class="w-12 h-12 rounded-full bg-info/10 text-info flex items-center justify-center mx-auto mb-3">
          <el-icon class="text-xl"><Document /></el-icon>
        </div>
        <p class="text-sm">导出报表</p>
      </el-card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import {
  Document,
  Plus,
  Top,
  Bottom,
  Money,
  Calendar,
  Clock,
  TrendCharts,
  User,
  Goods
} from '@element-plus/icons-vue'

const router = useRouter()
const chartPeriod = ref('today')

const stats = reactive({
  todayOrders: 12,
  todayRevenue: '8,560',
  monthOrders: 243,
  pendingOrders: 5
})

const recentOrders = ref([
  {
    id: '2024-10-03-000012',
    customer: '李小明',
    amount: '1,280',
    status: 'completed',
    statusText: '已完成'
  },
  {
    id: '2024-10-03-000011',
    customer: '张小红',
    amount: '960',
    status: 'delivering',
    statusText: '待配送'
  },
  {
    id: '2024-10-03-000010',
    customer: '王大力',
    amount: '2,450',
    status: 'paid',
    statusText: '已付款'
  },
  {
    id: '2024-10-03-000009',
    customer: '赵丽',
    amount: '780',
    status: 'pending',
    statusText: '待付款'
  }
])

const getOrderStatusType = (status: string) => {
  const statusMap: Record<string, string> = {
    'completed': 'success',
    'delivering': 'warning',
    'paid': 'primary',
    'pending': 'info'
  }
  return statusMap[status] || 'info'
}

const viewOrder = (orderId: string) => {
  router.push(`/orders/${orderId}`)
}
</script>