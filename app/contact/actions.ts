"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { sendContactFormEmail } from "@/lib/email";
import { z } from "zod";

const contactFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(100, "Name too long"),
  email: z.string().email("Invalid email address"),
  message: z.string().min(10, "Message must be at least 10 characters").max(2000, "Message too long"),
});

export async function submitContactForm(formData: FormData) {
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const message = formData.get("message") as string;

  try {
    // Validate input
    const validatedData = contactFormSchema.parse({ name, email, message });

    // Save to database
    const contactMessage = await prisma.contactMessage.create({
      data: {
        name: validatedData.name,
        email: validatedData.email,
        message: validatedData.message,
        status: "unread",
      },
    });

    // Send email notifications
    try {
      await sendContactFormEmail(validatedData);
    } catch (emailError) {
      console.error("Email sending failed:", emailError);
      // Don't fail the entire operation if email fails
      // The message is still saved in database
    }

    return {
      success: true,
      message: "Thank you for your message! We'll get back to you soon.",
    };
  } catch (error: any) {
    console.error("Error submitting contact form:", error);
    
    if (error.name === 'ZodError') {
      return {
        success: false,
        error: error.errors[0]?.message || "Invalid input data",
      };
    }
    
    return {
      success: false,
      error: error.message || "Failed to send message. Please try again.",
    };
  }
}

