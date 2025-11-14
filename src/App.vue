<template>
  <div id="app">
    <router-view />
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { ElMessage } from 'element-plus'

onMounted(() => {
  // 检查是否有token，如果没有则跳转到登录页
  const token = localStorage.getItem('token')
  if (!token && window.location.pathname !== '/login') {
    window.location.href = '/login'
  }
})
</script>

<style>
#app {
  height: 100vh;
}
</style>