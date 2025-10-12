<script setup>
import ChessBoard from './components/BoardSvg.vue'
</script>

<template>
  <div class="app">
    <header class="header">
      <h1>中国象棋</h1>
    </header>
    <main class="main">
      <ChessBoard />
    </main>
  </div>
</template>

<style scoped>
.app {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 100vh;
  background-color: #f5f5f5;
}

.header {
  padding: 20px 0;
}

.header h1 {
  color: #8B4513;
  font-size: 2em;
  margin: 0;
  text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
}

.main {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px;
}
</style>
