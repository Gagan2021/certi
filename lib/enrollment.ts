import { prisma } from "@/lib/prisma";

export async function ensureEnrollment(userId: string, certificationId: string) {
    try {
        const existingEnrollment = await prisma.userCertification.findUnique({
            where: {
                userId_certificationId: {
                    userId,
                    certificationId,
                },
            },
        });

        if (!existingEnrollment) {
            await prisma.userCertification.create({
                data: {
                    userId,
                    certificationId,
                    isActive: true, // Default to true
                    startedAt: new Date(),
                },
            });
            console.log(`User ${userId} enrolled in certification ${certificationId}`);
        }
    } catch (error) {
        console.error("Error ensuring enrollment:", error);
        // Don't modify return logic or throw, just log. 
        // We don't want to block the user from practicing if enrollment stats fail for some reason.
    }
}
