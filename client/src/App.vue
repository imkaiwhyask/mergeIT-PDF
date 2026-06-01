<template>
  <header class="navbar">
    <router-link to="/" class="logo">merge<span>IT</span></router-link>
    <nav>
      <router-link to="/merge">Merge</router-link>
      <router-link to="/split">Split</router-link>
      <router-link to="/compress">Compress</router-link>
      <router-link to="/organize">Organize</router-link>
    </nav>
  </header>
  <main>
    <router-view />
  </main>
</template>
