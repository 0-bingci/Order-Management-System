<template>
  <div class="customer-detail-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>客户详情</span>
          <div>
            <el-button @click="goBack">返回</el-button>
            <el-button type="primary" @click="handleEdit">
              <el-icon><Edit /></el-icon>
              编辑
            </el-button>
          </div>
        </div>
      </template>

      <div v-loading="loading">
        <!-- 客户基本信息 -->
        <el-descriptions title="基本信息" :column="2" border>
          <el-descriptions-item label="客户ID">{{ customer.id }}</el-descriptions-item>
          <el-descriptions-item label="客户姓名">{{ customer.name }}</el-descriptions-item>
          <el-descriptions-item label="手机号">{{ customer.phone }}</el-descriptions-item>
          <el-descriptions-item label="邮箱">{{ customer.email || '-' }}</el-descriptions-item>
          <el-descriptions-item label="地址" :span="2">{{ customer.address || '-' }}</el-descriptions-item>
          <el-descriptions-item label="备注" :span="2">{{ customer.notes || '-' }}</el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ formatDate(customer.created_at) }}</el-descriptions-item>
          <el-descriptions-item label="更新时间">{{ formatDate(customer.updated_at) }}</el-descriptions-item>
        </el-descriptions>

        <!-- 订单历史 -->
        <div class="order-history">
          <h3>订单历史</h3>
          <el-table
            v-if="customer.orders && customer.orders.length > 0"
            :data="customer.orders"
            style="width: 100%"
            stripe
          >
            <el-table-column prop="order_number" label="订单号" min-width="150" />
            <el-table-column prop="total_amount" label="订单金额" min-width="100">
              <template #default="{ row }">
                ¥{{ row.total_amount.toFixed(2) }}
              </template>
            </el-table-column>
            <el-table-column prop="status" label="订单状态" min-width="100">
              <template #default="{ row }">
                <el-tag :type="getStatusType(row.status)">
                  {{ getStatusText(row.status) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="created_at" label="下单时间" min-width="160">
              <template #default="{ row }">
                {{ formatDate(row.created_at) }}
              </template>
            </el-table-column>
            <el-table-column label="操作" width="100" fixed="right">
              <template #default="{ row }">
                <el-button type="primary" link @click="viewOrder(row)">
                  查看
                </el-button>
              </template>
            </el-table-column>
          </el-table>
          <el-empty v-else description="暂无订单记录" />
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Edit } from '@element-plus/icons-vue'
import { customerAPI } from '@/services/api'

const route = useRoute()
const router = useRouter()

// 数据状态
const loading = ref(false)
const customer = ref({
  id: '',
  name: '',
  phone: '',
  email: '',
  address: '',
  notes: '',
  created_at: '',
  updated_at: '',
  orders: []
})

// 获取客户详情
const fetchCustomerDetail = async () => {
  const customerId = route.params.id
  if (!customerId) {
    ElMessage.error('客户ID不能为空')
    router.push('/customers')
    return
  }

  loading.value = true
  try {
    const response = await customerAPI.getCustomer(Number(customerId))
    customer.value = response.data
  } catch (error: any) {
    ElMessage.error(error.response?.data?.message || '获取客户详情失败')
    router.push('/customers')
  } finally {
    loading.value = false
  }
}

// 返回
const goBack = () => {
  router.push('/customers')
}

// 编辑客户
const handleEdit = () => {
  router.push(`/customers/${customer.value.id}/edit`)
}

// 查看订单详情
const viewOrder = (order: any) => {
  router.push(`/orders/${order.id}`)
}

// 格式化日期
const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleString('zh-CN')
}

// 获取状态标签类型
const getStatusType = (status: string) => {
  const statusMap: Record<string, string> = {
    pending: 'warning',
    processing: 'info',
    completed: 'success',
    cancelled: 'danger'
  }
  return statusMap[status] || 'info'
}

// 获取状态文本
const getStatusText = (status: string) => {
  const statusMap: Record<string, string> = {
    pending: '待处理',
    processing: '处理中',
    completed: '已完成',
    cancelled: '已取消'
  }
  return statusMap[status] || status
}

onMounted(() => {
  fetchCustomerDetail()
})
</script>

<style scoped>
.customer-detail-page {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.order-history {
  margin-top: 30px;
}

.order-history h3 {
  margin-bottom: 16px;
  color: #303133;
}
</style>