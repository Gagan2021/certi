import { Metadata } from "next";
import { QuestionForm } from "@/components/admin/question-form";
import { Navbar } from "@/components/navbar";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Add Question - Admin Panel",
  robots: {
    index: false,
    follow: false,
  },
};

async function getFormData() {
  try {
    const certifications = await prisma.certification.findMany({
      include: {
        topics: {
          include: {
            concepts: true,
          },
        },
      },
      orderBy: { name: "asc" },
    });

    return { certifications };
  } catch (error) {
    console.error("Error fetching form data:", error);
    return { certifications: [] };
  }
}

export default async function AddQuestionPage() {
  const { certifications } = await getFormData();

  return (
    <div className="flex flex-col h-full space-y-8">
      <div className="flex-none">
        <h1 className="text-3xl font-bold">Add Question</h1>
        <p className="text-muted-foreground">Add a new question to the database</p>
      </div>
      <div className="flex-1 overflow-y-auto min-h-0 pr-2 no-scrollbar">
        <div className="max-w-4xl mx-auto">
          <QuestionForm certifications={certifications} />
        </div>
      </div>
    </div>
  );
}

