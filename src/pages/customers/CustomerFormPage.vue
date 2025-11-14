<template>
  <div class="customer-form-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>{{ isEdit ? '编辑客户' : '新增客户' }}</span>
          <el-button @click="goBack">返回</el-button>
        </div>
      </template>

      <el-form
        ref="formRef"
        :model="customerForm"
        :rules="rules"
        label-width="100px"
        style="max-width: 600px"
        v-loading="loading"
      >
        <el-form-item label="客户姓名" prop="name">
          <el-input
            v-model="customerForm.name"
            placeholder="请输入客户姓名"
            maxlength="50"
          />
        </el-form-item>

        <el-form-item label="手机号" prop="phone">
          <el-input
            v-model="customerForm.phone"
            placeholder="请输入手机号"
            maxlength="11"
          />
        </el-form-item>

        <el-form-item label="邮箱" prop="email">
          <el-input
            v-model="customerForm.email"
            placeholder="请输入邮箱（可选）"
            maxlength="100"
          />
        </el-form-item>

        <el-form-item label="地址" prop="address">
          <el-input
            v-model="customerForm.address"
            type="textarea"
            placeholder="请输入地址（可选）"
            maxlength="200"
            :rows="3"
          />
        </el-form-item>

        <el-form-item label="备注" prop="notes">
          <el-input
            v-model="customerForm.notes"
            type="textarea"
            placeholder="请输入备注（可选）"
            maxlength="500"
            :rows="4"
          />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="handleSubmit" :loading="submitLoading">
            {{ isEdit ? '更新' : '创建' }}
          </el-button>
          <el-button @click="goBack">取消</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { customerAPI } from '@/services/api'

const route = useRoute()
const router = useRouter()

// 表单引用
const formRef = ref()

// 加载状态
const loading = ref(false)
const submitLoading = ref(false)

// 表单数据
const customerForm = reactive({
  name: '',
  phone: '',
  email: '',
  address: '',
  notes: ''
})

// 表单验证规则
const rules = {
  name: [
    { required: true, message: '请输入客户姓名', trigger: 'blur' },
    { min: 2, max: 50, message: '姓名长度在 2 到 50 个字符', trigger: 'blur' }
  ],
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }
  ],
  email: [
    { 
      pattern: /^[\w-]+(\.[\w-]+)*@[\w-]+(\.[\w-]+)+$/,
      message: '请输入正确的邮箱地址',
      trigger: 'blur'
    }
  ],
  address: [
    { max: 200, message: '地址长度不能超过 200 个字符', trigger: 'blur' }
  ],
  notes: [
    { max: 500, message: '备注长度不能超过 500 个字符', trigger: 'blur' }
  ]
}

// 判断是否为编辑模式
const isEdit = computed(() => !!route.params.id)

// 获取客户详情（编辑模式）
const fetchCustomerDetail = async () => {
  const customerId = route.params.id
  if (!customerId) return

  loading.value = true
  try {
    const response = await customerAPI.getCustomer(Number(customerId))
    const customer = response.data
    Object.assign(customerForm, {
      name: customer.name,
      phone: customer.phone,
      email: customer.email || '',
      address: customer.address || '',
      notes: customer.notes || ''
    })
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

// 提交表单
const handleSubmit = async () => {
  if (!formRef.value) return

  await formRef.value.validate(async (valid: boolean) => {
    if (!valid) return

    submitLoading.value = true
    try {
      if (isEdit.value) {
        // 编辑模式
        await customerAPI.updateCustomer(Number(route.params.id), customerForm)
        ElMessage.success('客户信息更新成功')
      } else {
        // 创建模式
        await customerAPI.createCustomer(customerForm)
        ElMessage.success('客户创建成功')
      }
      router.push('/customers')
    } catch (error: any) {
      ElMessage.error(error.response?.data?.message || (isEdit.value ? '更新失败' : '创建失败'))
    } finally {
      submitLoading.value = false
    }
  })
}

onMounted(() => {
  if (isEdit.value) {
    fetchCustomerDetail()
  }
})
</script>

<style scoped>
.customer-form-page {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>