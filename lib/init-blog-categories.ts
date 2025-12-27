"use server";

import { initializeBlogCategories } from "./blog-actions";

/**
 * Initialize blog categories on app start
 * Call this from a server component or API route
 */
export async function initBlogCategories() {
  try {
    await initializeBlogCategories();
  } catch (error) {
    console.error("Error initializing blog categories:", error);
  }
}

