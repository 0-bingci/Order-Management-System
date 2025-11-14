<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold text-gray-600">创建订单</h1>
        <p class="text-gray-400 mt-1">快速创建新订单并计算金额</p>
      </div>
      <div class="flex space-x-3">
        <el-button @click="saveDraft">
          <el-icon class="mr-2"><Document /></el-icon>
          保存草稿
        </el-button>
        <el-button type="primary" @click="printOrder">
          <el-icon class="mr-2"><Printer /></el-icon>
          打印订单
        </el-button>
      </div>
    </div>

    <!-- 订单信息卡片 -->
    <el-card>
      <template #header>
        <div class="flex flex-col md:flex-row md:items-center justify-between">
          <div>
            <div class="text-sm text-gray-400">订单编号</div>
            <div class="font-medium text-lg">{{ orderForm.orderNumber }}</div>
          </div>
          <div class="mt-4 md:mt-0 flex flex-wrap gap-4">
            <div>
              <div class="text-sm text-gray-400">开单日期</div>
              <div class="font-medium">{{ orderForm.orderDate }}</div>
            </div>
            <div>
              <div class="text-sm text-gray-400">送货日期</div>
              <el-date-picker
                v-model="orderForm.deliveryDate"
                type="date"
                placeholder="选择送货日期"
                size="small"
              />
            </div>
            <div>
              <div class="text-sm text-gray-400">送货时段</div>
              <el-select v-model="orderForm.deliveryTime" placeholder="选择时段" size="small">
                <el-option label="上午(08:00-12:00)" value="morning" />
                <el-option label="下午(13:00-18:00)" value="afternoon" />
                <el-option label="晚上(18:00-21:00)" value="evening" />
              </el-select>
            </div>
          </div>
        </div>
      </template>

      <!-- 客户信息 -->
      <el-form :model="orderForm" label-width="100px">
        <el-row :gutter="20">
          <el-col :span="12">
            <h3 class="font-medium mb-4">客户信息</h3>
            <el-form-item label="客户姓名" required>
              <el-input v-model="orderForm.customer.name" placeholder="请输入客户姓名" />
            </el-form-item>
            <el-form-item label="联系电话" required>
              <el-input v-model="orderForm.customer.phone" placeholder="请输入联系电话" />
            </el-form-item>
            <el-form-item label="详细地址">
              <el-input v-model="orderForm.customer.address" placeholder="请输入详细地址" />
            </el-form-item>
          </el-col>
          
          <el-col :span="12">
            <h3 class="font-medium mb-4">订单信息</h3>
            <el-form-item label="付款方式">
              <el-select v-model="orderForm.paymentMethod" placeholder="选择付款方式">
                <el-option label="现金" value="cash" />
                <el-option label="汇款" value="transfer" />
                <el-option label="信用卡" value="credit" />
                <el-option label="虾皮" value="shopee" />
              </el-select>
            </el-form-item>
            <el-form-item label="经手人">
              <el-select v-model="orderForm.handler" placeholder="选择经手人">
                <el-option label="张三" value="张三" />
                <el-option label="李四" value="李四" />
                <el-option label="王五" value="王五" />
              </el-select>
            </el-form-item>
            <el-form-item label="订单备注">
              <el-input
                v-model="orderForm.remarks"
                type="textarea"
                placeholder="请输入订单备注信息"
                rows="2"
              />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </el-card>

    <!-- 商品明细 -->
    <el-card>
      <template #header>
        <div class="flex items-center justify-between">
          <h3 class="font-medium">商品明细</h3>
          <el-button type="text" @click="showRecentProducts">
            <el-icon class="mr-1"><Clock /></el-icon>
            最近使用商品
          </el-button>
        </div>
      </template>
      
      <el-table :data="orderForm.products" style="width: 100%">
        <el-table-column prop="code" label="商品编号" width="120">
          <template #default="{ row, $index }">
            <el-input v-model="row.code" placeholder="商品编号" />
          </template>
        </el-table-column>
        <el-table-column prop="name" label="商品名称">
          <template #default="{ row, $index }">
            <el-input v-model="row.name" placeholder="商品名称" />
          </template>
        </el-table-column>
        <el-table-column prop="quantity" label="数量" width="100" align="center">
          <template #default="{ row, $index }">
            <el-input-number 
              v-model="row.quantity" 
              :min="1" 
              @change="calculateProductTotal(row)"
            />
          </template>
        </el-table-column>
        <el-table-column prop="price" label="单价" width="120" align="right">
          <template #default="{ row, $index }">
            <el-input-number 
              v-model="row.price" 
              :precision="2" 
              :min="0"
              @change="calculateProductTotal(row)"
            />
          </template>
        </el-table-column>
        <el-table-column prop="total" label="金额" width="120" align="right">
          <template #default="{ row, $index }">
            <span class="font-medium">¥ {{ row.total.toFixed(2) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="remarks" label="备注" width="150">
          <template #default="{ row, $index }">
            <el-input v-model="row.remarks" placeholder="备注" />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="80" align="center">
          <template #default="{ $index }">
            <el-button type="danger" text @click="removeProduct($index)">
              <el-icon><Delete /></el-icon>
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      
      <div class="mt-3">
        <el-button type="text" @click="addProduct">
          <el-icon class="mr-1"><Plus /></el-icon>
          添加商品
        </el-button>
      </div>
    </el-card>

    <!-- 费用明细 -->
    <el-card>
      <el-row :gutter="20">
        <el-col :span="6">
          <el-form-item label="运杂费">
            <el-input-number 
              v-model="orderForm.shippingFee" 
              :precision="2" 
              :min="0"
              @change="calculateTotal"
            />
          </el-form-item>
        </el-col>
        <el-col :span="6">
          <el-form-item label="楼层费">
            <el-input-number 
              v-model="orderForm.floorFee" 
              :precision="2" 
              :min="0"
              @change="calculateTotal"
            />
          </el-form-item>
        </el-col>
        <el-col :span="6">
          <el-form-item label="折扣(%)">
            <el-input-number 
              v-model="orderForm.discount" 
              :precision="2" 
              :min="0" 
              :max="100"
              @change="calculateTotal"
            />
          </el-form-item>
        </el-col>
        <el-col :span="6">
          <el-form-item label="加价">
            <el-input-number 
              v-model="orderForm.surcharge" 
              :precision="2" 
              :min="0"
              @change="calculateTotal"
            />
          </el-form-item>
        </el-col>
      </el-row>
    </el-card>

    <!-- 金额汇总 -->
    <el-card>
      <div class="flex flex-col md:flex-row md:justify-end space-y-3 md:space-y-0 md:space-x-12">
        <div class="flex items-center">
          <span class="text-gray-400 mr-4">商品总额:</span>
          <span class="font-medium">¥ {{ orderForm.subtotal.toFixed(2) }}</span>
        </div>
        <div class="flex items-center">
          <span class="text-gray-400 mr-4">其他费用:</span>
          <span class="font-medium">¥ {{ orderForm.otherFees.toFixed(2) }}</span>
        </div>
        <div class="flex items-center">
          <span class="text-gray-400 mr-4">优惠金额:</span>
          <span class="font-medium text-danger">-¥ {{ orderForm.discountAmount.toFixed(2) }}</span>
        </div>
        <div class="flex items-center">
          <span class="text-gray-400 mr-4">订单总计:</span>
          <span class="font-bold text-lg text-primary">¥ {{ orderForm.totalAmount.toFixed(2) }}</span>
        </div>
      </div>
      <div class="flex flex-col md:flex-row md:justify-end space-y-3 md:space-y-0 md:space-x-12 mt-4">
        <div class="flex items-center">
          <span class="text-gray-400 mr-4">订金:</span>
          <el-input-number 
            v-model="orderForm.deposit" 
            :precision="2" 
            :min="0"
            @change="calculateBalance"
          />
        </div>
        <div class="flex items-center">
          <span class="text-gray-400 mr-4">尾款:</span>
          <span class="font-medium text-primary">¥ {{ orderForm.balance.toFixed(2) }}</span>
        </div>
      </div>
    </el-card>

    <!-- 操作按钮 -->
    <div class="flex justify-end space-x-3">
      <el-button @click="saveDraft">保存草稿</el-button>
      <el-button type="primary" @click="createOrder" :loading="loading">
        创建并打印订单
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  Document,
  Printer,
  Plus,
  Delete,
  Clock,
  Money
} from '@element-plus/icons-vue'
import { orderAPI } from '@/services/api'

const router = useRouter()
const loading = ref(false)

const orderForm = reactive({
  orderNumber: generateOrderNumber(),
  orderDate: new Date().toISOString().split('T')[0],
  deliveryDate: '',
  deliveryTime: 'morning',
  customer: {
    name: '',
    phone: '',
    address: ''
  },
  paymentMethod: 'cash',
  handler: '张三',
  remarks: '',
  products: [
    {
      code: '',
      name: '',
      quantity: 1,
      price: 0,
      total: 0,
      remarks: ''
    }
  ],
  shippingFee: 0,
  floorFee: 0,
  discount: 0,
  surcharge: 0,
  subtotal: 0,
  otherFees: 0,
  discountAmount: 0,
  totalAmount: 0,
  deposit: 0,
  balance: 0
})

function generateOrderNumber() {
  const date = new Date()
  const dateStr = date.toISOString().split('T')[0].replace(/-/g, '')
  const random = Math.floor(Math.random() * 1000000).toString().padStart(6, '0')
  return `${dateStr}-${random}`
}

const addProduct = () => {
  orderForm.products.push({
    code: '',
    name: '',
    quantity: 1,
    price: 0,
    total: 0,
    remarks: ''
  })
}

const removeProduct = (index: number) => {
  if (orderForm.products.length > 1) {
    orderForm.products.splice(index, 1)
    calculateTotal()
  }
}

const calculateProductTotal = (product: any) => {
  product.total = product.quantity * product.price
  calculateTotal()
}

const calculateTotal = () => {
  // 计算商品总额
  orderForm.subtotal = orderForm.products.reduce((sum, product) => sum + product.total, 0)
  
  // 计算其他费用
  orderForm.otherFees = orderForm.shippingFee + orderForm.floorFee + orderForm.surcharge
  
  // 计算折扣金额
  orderForm.discountAmount = orderForm.subtotal * (orderForm.discount / 100)
  
  // 计算订单总计
  orderForm.totalAmount = orderForm.subtotal + orderForm.otherFees - orderForm.discountAmount
  
  calculateBalance()
}

const calculateBalance = () => {
  orderForm.balance = orderForm.totalAmount - orderForm.deposit
}

const saveDraft = () => {
  ElMessage.success('草稿已保存')
}

const createOrder = async () => {
  if (!orderForm.customer.name || !orderForm.customer.phone) {
    ElMessage.error('请填写客户姓名和联系电话')
    return
  }
  
  if (orderForm.products.some(p => !p.name || p.price === 0)) {
    ElMessage.error('请完善商品信息')
    return
  }
  
  loading.value = true
  try {
    const orderData = {
      customer: orderForm.customer,
      deliveryDate: orderForm.deliveryDate,
      deliveryTime: orderForm.deliveryTime,
      paymentMethod: orderForm.paymentMethod,
      handler: orderForm.handler,
      products: orderForm.products,
      shippingFee: orderForm.shippingFee,
      floorFee: orderForm.floorFee,
      discount: orderForm.discount,
      surcharge: orderForm.surcharge,
      deposit: orderForm.deposit,
      remarks: orderForm.remarks
    }
    
    const response = await orderAPI.createOrder(orderData)
    ElMessage.success('订单创建成功')
    
    // 跳转到订单详情页
    router.push(`/orders/${response.data.orderId}`)
  } catch (error: any) {
    ElMessage.error(error.response?.data?.message || '创建订单失败')
  } finally {
    loading.value = false
  }
}

const printOrder = () => {
  // 这里添加打印逻辑
  ElMessage.info('打印功能开发中')
}

const showRecentProducts = () => {
  ElMessage.info('最近使用商品功能开发中')
}
</script>