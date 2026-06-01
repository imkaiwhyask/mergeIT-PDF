import { createApp } from "vue";
import { createRouter, createWebHistory } from "vue-router";
import App from "./App.vue";
import Home from "./views/Home.vue";
import Merge from "./views/Merge.vue";
import Split from "./views/Split.vue";
import Compress from "./views/Compress.vue";
import Organize from "./views/Organize.vue";
import "./style.css";

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", component: Home },
    { path: "/merge", component: Merge },
    { path: "/split", component: Split },
    { path: "/compress", component: Compress },
    { path: "/organize", component: Organize },
  ],
});

createApp(App).use(router).mount("#app");
