<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold text-gray-600">订单详情</h1>
        <p class="text-gray-400 mt-1">订单编号: {{ order.orderNumber }}</p>
      </div>
      <div class="flex space-x-3">
        <el-button @click="exportPDF">
          <el-icon class="mr-2"><Download /></el-icon>
          导出 PDF
        </el-button>
        <el-button type="primary" @click="printOrder">
          <el-icon class="mr-2"><Printer /></el-icon>
          打印订单
        </el-button>
        <el-button @click="$router.push('/orders')">
          <el-icon class="mr-2"><ArrowLeft /></el-icon>
          返回列表
        </el-button>
      </div>
    </div>

    <!-- 订单概览卡片 -->
    <el-row :gutter="20">
      <el-col :span="8">
        <el-card>
          <div class="text-sm text-gray-400 mb-1">客户信息</div>
          <div class="font-medium text-lg mb-2">{{ order.customerName }}</div>
          <div class="flex items-center text-sm text-gray-500 mb-1">
            <el-icon class="mr-2 w-4"><Phone /></el-icon>
            {{ order.customerPhone }}
          </div>
          <div class="flex items-center text-sm text-gray-500">
            <el-icon class="mr-2 w-4"><Location /></el-icon>
            {{ order.customerAddress }}
          </div>
        </el-card>
      </el-col>
      
      <el-col :span="8">
        <el-card>
          <div class="text-sm text-gray-400 mb-1">订单信息</div>
          <el-row :gutter="10">
            <el-col :span="12">
              <div class="text-sm text-gray-400">开单日期</div>
              <div class="font-medium">{{ order.orderDate }}</div>
            </el-col>
            <el-col :span="12">
              <div class="text-sm text-gray-400">送货日期</div>
              <div class="font-medium">{{ order.deliveryDate }}</div>
            </el-col>
            <el-col :span="12" class="mt-2">
              <div class="text-sm text-gray-400">付款方式</div>
              <div class="font-medium">{{ getPaymentMethodText(order.paymentMethod) }}</div>
            </el-col>
            <el-col :span="12" class="mt-2">
              <div class="text-sm text-gray-400">订单状态</div>
              <el-tag :type="getStatusType(order.status)" size="small">
                {{ getStatusText(order.status) }}
              </el-tag>
            </el-col>
          </el-row>
        </el-card>
      </el-col>
      
      <el-col :span="8">
        <el-card>
          <div class="text-sm text-gray-400 mb-1">金额信息</div>
          <div class="flex justify-between items-center mb-2">
            <span class="text-gray-500">商品总额:</span>
            <span>¥ {{ order.subtotal.toFixed(2) }}</span>
          </div>
          <div class="flex justify-between items-center mb-2">
            <span class="text-gray-500">运杂费:</span>
            <span>¥ {{ order.shippingFee.toFixed(2) }}</span>
          </div>
          <div class="flex justify-between items-center mb-2">
            <span class="text-gray-500">楼层费:</span>
            <span>¥ {{ order.floorFee.toFixed(2) }}</span>
          </div>
          <div class="flex justify-between items-center mb-2">
            <span class="text-gray-500">优惠折扣:</span>
            <span class="text-danger">-¥ {{ order.discountAmount.toFixed(2) }}</span>
          </div>
          <div class="border-t border-gray-100 pt-3 mt-3 flex justify-between items-center">
            <span class="font-medium">订单总计:</span>
            <span class="font-bold text-lg text-primary">¥ {{ order.totalAmount.toFixed(2) }}</span>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 商品明细 -->
    <el-card>
      <template #header>
        <h3 class="font-medium">商品明细</h3>
      </template>
      <el-table :data="order.products" style="width: 100%">
        <el-table-column prop="code" label="商品编号" width="120" />
        <el-table-column prop="name" label="商品名称" />
        <el-table-column prop="quantity" label="数量" width="100" align="center" />
        <el-table-column prop="price" label="单价" width="120" align="right">
          <template #default="{ row }">
            ¥ {{ row.price.toFixed(2) }}
          </template>
        </el-table-column>
        <el-table-column prop="total" label="金额" width="120" align="right">
          <template #default="{ row }">
            ¥ {{ row.total.toFixed(2) }}
          </template>
        </el-table-column>
        <el-table-column prop="remarks" label="备注" />
      </el-table>
      <div class="mt-4 text-right">
        <el-text type="info">商品总额: ¥ {{ order.subtotal.toFixed(2) }}</el-text>
      </div>
    </el-card>

    <!-- 订单操作日志 -->
    <el-card>
      <template #header>
        <h3 class="font-medium">订单操作日志</h3>
      </template>
      <el-timeline>
        <el-timeline-item
          v-for="(log, index) in orderLogs"
          :key="index"
          :timestamp="log.timestamp"
          :type="log.type"
        >
          <div class="font-medium">{{ log.title }}</div>
          <p class="text-sm text-gray-500">{{ log.description }}</p>
        </el-timeline-item>
      </el-timeline>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Download,
  Printer,
  ArrowLeft,
  Phone,
  Location
} from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()

const order = reactive({
  id: 1,
  orderNumber: '2024-10-03-000012',
  orderDate: '2024-10-03',
  deliveryDate: '2024-10-05',
  customerName: '李小明',
  customerPhone: '138****1234',
  customerAddress: '北京市朝阳区建国路88号',
  paymentMethod: 'cash',
  status: 'completed',
  subtotal: 1280.00,
  shippingFee: 50.00,
  floorFee: 0.00,
  discountAmount: 80.00,
  totalAmount: 1250.00,
  products: [
    {
      code: 'PRD-001',
      name: '高级办公椅',
      quantity: 1,
      price: 899.00,
      total: 899.00,
      remarks: ''
    },
    {
      code: 'PRD-002',
      name: '电脑桌',
      quantity: 1,
      price: 381.00,
      total: 381.00,
      remarks: '黑色'
    }
  ]
})

const orderLogs = ref([
  {
    timestamp: '2024-10-03 14:30:25',
    title: '订单完成',
    description: '订单已完成配送，交易成功',
    type: 'success'
  },
  {
    timestamp: '2024-10-03 10:15:48',
    title: '开始配送',
    description: '订单已发货，正在配送中',
    type: 'primary'
  },
  {
    timestamp: '2024-10-03 09:23:10',
    title: '支付完成',
    description: '客户已完成支付，金额：¥ 1,250.00',
    type: 'primary'
  },
  {
    timestamp: '2024-10-03 08:56:37',
    title: '订单创建',
    description: '订单由张三创建',
    type: 'info'
  }
])

const getPaymentMethodText = (method: string) => {
  const methodMap: Record<string, string> = {
    'cash': '现金',
    'transfer': '汇款',
    'credit': '信用卡',
    'shopee': '虾皮'
  }
  return methodMap[method] || method
}

const getStatusText = (status: string) => {
  const statusMap: Record<string, string> = {
    'pending': '待付款',
    'paid': '已付款',
    'delivering': '配送中',
    'completed': '已完成',
    'cancelled': '已取消'
  }
  return statusMap[status] || status
}

const getStatusType = (status: string) => {
  const typeMap: Record<string, string> = {
    'pending': 'info',
    'paid': 'primary',
    'delivering': 'warning',
    'completed': 'success',
    'cancelled': 'danger'
  }
  return typeMap[status] || 'info'
}

const exportPDF = () => {
  // 这里添加PDF导出逻辑
  console.log('导出PDF功能')
}

const printOrder = () => {
  // 这里添加打印逻辑
  window.print()
}
</script>