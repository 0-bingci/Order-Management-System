import { createRouter, createWebHistory } from 'vue-router'
import LoginPage from '@/pages/LoginPage.vue'
import MainLayout from '@/layouts/MainLayout.vue'
import DashboardPage from '@/pages/DashboardPage.vue'
import CreateOrderPage from '@/pages/orders/CreateOrderPage.vue'
import OrderListPage from '@/pages/orders/OrderListPage.vue'
import OrderDetailPage from '@/pages/orders/OrderDetailPage.vue'
import CustomerListPage from '@/pages/customers/CustomerListPage.vue'
import CustomerDetailPage from '@/pages/customers/CustomerDetailPage.vue'
import CustomerFormPage from '@/pages/customers/CustomerFormPage.vue'

// 路由守卫
const requireAuth = (to: any, from: any, next: any) => {
  const token = localStorage.getItem('token')
  if (token) {
    next()
  } else {
    next('/login')
  }
}

// 定义路由配置
const routes = [
  {
    path: '/login',
    name: 'login',
    component: LoginPage,
  },
  {
    path: '/',
    component: MainLayout,
    beforeEnter: requireAuth,
    children: [
      {
        path: '',
        redirect: '/dashboard',
      },
      {
        path: '/dashboard',
        name: 'dashboard',
        component: DashboardPage,
      },
      {
        path: '/orders',
        name: 'orders',
        component: OrderListPage,
      },
      {
        path: '/orders/create',
        name: 'create-order',
        component: CreateOrderPage,
      },
      {
        path: '/orders/:id',
        name: 'order-detail',
        component: OrderDetailPage,
      },
      {
        path: '/customers',
        name: 'customers',
        component: CustomerListPage,
      },
      {
        path: '/customers/create',
        name: 'create-customer',
        component: CustomerFormPage,
      },
      {
        path: '/customers/:id',
        name: 'customer-detail',
        component: CustomerDetailPage,
      },
      {
        path: '/customers/:id/edit',
        name: 'edit-customer',
        component: CustomerFormPage,
      },
    ],
  },
]

// 创建路由实例
const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router
