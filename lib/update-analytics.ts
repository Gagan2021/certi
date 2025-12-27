"use server";

import { computeAnalytics } from "./compute-analytics";

/**
 * Update user analytics after a test submission
 * This function computes and saves analytics to the UserAnalytics table
 */
export async function updateAnalytics(userId: string) {
  try {
    // Use computeAnalytics which handles everything
    await computeAnalytics(userId);
  } catch (error) {
    console.error("Error updating analytics:", error);
    throw error;
  }
}

