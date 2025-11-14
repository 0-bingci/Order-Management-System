<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold text-gray-600">订单查询</h1>
        <p class="text-gray-400 mt-1">查询和管理历史订单</p>
      </div>
      <div class="flex space-x-3">
        <el-button>
          <el-icon class="mr-2"><Download /></el-icon>
          导出数据
        </el-button>
        <el-button type="primary" @click="$router.push('/orders/create')">
          <el-icon class="mr-2"><Plus /></el-icon>
          新建订单
        </el-button>
      </div>
    </div>

    <!-- 搜索筛选栏 -->
    <el-card>
      <el-form :model="searchForm" label-width="100px">
        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="日期范围">
              <el-date-picker
                v-model="searchForm.dateRange"
                type="daterange"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="客户信息">
              <el-input
                v-model="searchForm.customer"
                placeholder="客户姓名或电话"
              />
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="商品关键词">
              <el-input
                v-model="searchForm.product"
                placeholder="商品名称或编号"
              />
            </el-form-item>
          </el-col>
          <el-col :span="4">
            <el-form-item label="订单状态">
              <el-select v-model="searchForm.status" placeholder="全部状态">
                <el-option label="全部状态" value="" />
                <el-option label="待付款" value="pending" />
                <el-option label="已付款" value="paid" />
                <el-option label="配送中" value="delivering" />
                <el-option label="已完成" value="completed" />
                <el-option label="已取消" value="cancelled" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-form-item class="mb-0">
          <div class="flex justify-end space-x-3">
            <el-button @click="resetSearch">重置</el-button>
            <el-button type="primary" @click="searchOrders">搜索</el-button>
          </div>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 订单列表 -->
    <el-card>
      <el-table 
        :data="orderList" 
        style="width: 100%"
        @selection-change="handleSelectionChange"
        v-loading="loading"
      >
        <el-table-column type="selection" width="55" />
        <el-table-column prop="order_number" label="订单编号" width="180">
          <template #default="{ row }">
            <el-link type="primary" @click="viewOrder(row.id)">
              {{ row.order_number }}
            </el-link>
          </template>
        </el-table-column>
        <el-table-column prop="customer_name" label="客户信息" min-width="150">
          <template #default="{ row }">
            <div>
              <div class="font-medium">{{ row.customer_name }}</div>
              <div class="text-sm text-gray-400">{{ row.customer_phone }}</div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="order_date" label="开单日期" width="120" />
        <el-table-column prop="total_amount" label="订单金额" width="120" align="right">
          <template #default="{ row }">
            <span class="font-medium">¥ {{ row.total_amount.toFixed(2) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="payment_method" label="付款方式" width="100">
          <template #default="{ row }">
            <el-tag size="small">{{ getPaymentMethodText(row.payment_method) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="订单状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)" size="small">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <div class="flex space-x-2">
              <el-button type="primary" text size="small" @click="printOrder(row)">
                <el-icon><Printer /></el-icon>
              </el-button>
              <el-button text size="small" @click="editOrder(row)">
                <el-icon><Edit /></el-icon>
              </el-button>
              <el-button type="danger" text size="small" @click="deleteOrder(row)">
                <el-icon><Delete /></el-icon>
              </el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
      
      <!-- 分页 -->
      <div class="mt-4 flex justify-between items-center">
        <div class="text-sm text-gray-400">
          显示 {{ pagination.start }} 至 {{ pagination.end }} 条，共 {{ pagination.total }} 条
        </div>
        <el-pagination
          v-model:current-page="pagination.currentPage"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="pagination.total"
          layout="sizes, prev, pager, next"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Plus,
  Download,
  Printer,
  Edit,
  Delete
} from '@element-plus/icons-vue'
import { orderAPI } from '@/services/api'

const router = useRouter()
const loading = ref(false)

const searchForm = reactive({
  dateRange: [],
  customer: '',
  product: '',
  status: ''
})

const orderList = ref([])

const pagination = reactive({
  currentPage: 1,
  pageSize: 10,
  total: 0,
  start: 1,
  end: 10
})

const selectedOrders = ref([])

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

const viewOrder = (orderId: number) => {
  router.push(`/orders/${orderId}`)
}

const printOrder = (order: any) => {
  ElMessage.info('打印功能开发中')
}

const editOrder = (order: any) => {
  router.push(`/orders/${order.id}/edit`)
}

const deleteOrder = async (order: any) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除订单 ${order.order_number} 吗？`,
      '删除确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    await orderAPI.deleteOrder(order.id)
    ElMessage.success('订单删除成功')
    await loadOrders()
  } catch (error) {
    // 用户取消或删除失败
  }
}

const searchOrders = async () => {
  await loadOrders()
}

const resetSearch = () => {
  searchForm.dateRange = []
  searchForm.customer = ''
  searchForm.product = ''
  searchForm.status = ''
  loadOrders()
}

const handleSelectionChange = (selection: any[]) => {
  selectedOrders.value = selection
}

const handleSizeChange = (size: number) => {
  pagination.pageSize = size
  pagination.currentPage = 1
  loadOrders()
}

const handleCurrentChange = (page: number) => {
  pagination.currentPage = page
  loadOrders()
}

const loadOrders = async () => {
  loading.value = true
  try {
    const params: any = {
      page: pagination.currentPage,
      limit: pagination.pageSize
    }
    
    if (searchForm.status) {
      params.status = searchForm.status
    }
    
    if (searchForm.customer) {
      params.customer = searchForm.customer
    }
    
    if (searchForm.dateRange && searchForm.dateRange.length === 2) {
      params.dateFrom = searchForm.dateRange[0].toISOString().split('T')[0]
      params.dateTo = searchForm.dateRange[1].toISOString().split('T')[0]
    }
    
    const response = await orderAPI.getOrders(params)
    orderList.value = response.data.orders
    pagination.total = response.data.pagination.total
    
    // 更新分页信息
    const start = (pagination.currentPage - 1) * pagination.pageSize + 1
    const end = Math.min(pagination.currentPage * pagination.pageSize, pagination.total)
    pagination.start = start
    pagination.end = end
  } catch (error) {
    ElMessage.error('加载订单列表失败')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadOrders()
})
</script>