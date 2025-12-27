import { Navbar } from "@/components/navbar";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import Link from "next/link";

export const metadata = {
  title: "Disclaimer - Certification Practice Platform",
  description: "Disclaimer for CertPlatform",
};

export default function DisclaimerPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="container py-12 flex-1">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold mb-8">Disclaimer</h1>
          <Card>
            <CardContent className="py-8 space-y-6">
              <div className="flex gap-4 p-4 bg-yellow-50 dark:bg-yellow-950 rounded-lg border border-yellow-200 dark:border-yellow-800">
                <AlertCircle className="h-6 w-6 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-yellow-800 dark:text-yellow-200">
                  Please read this disclaimer carefully before using CertPlatform.
                </p>
              </div>

              <section className="space-y-4">
                <h2 className="text-2xl font-semibold">General Disclaimer</h2>
                <p className="text-muted-foreground">
                  The information provided on CertPlatform is for educational purposes only. While we strive to provide accurate and up-to-date information, we make no representations or warranties of any kind, express or implied, about the completeness, accuracy, reliability, suitability, or availability with respect to the website or the information, products, services, or related graphics contained on the website.
                </p>
              </section>

              <section className="space-y-4">
                <h2 className="text-2xl font-semibold">Certification Exam Preparation</h2>
                <p className="text-muted-foreground">
                  CertPlatform is an independent learning platform and is not affiliated with, endorsed by, or associated with any certification bodies or exam providers. The practice questions and study materials on our platform are designed to help you prepare for certification exams, but passing our practice tests does not guarantee success on the actual certification exam.
                </p>
                <p className="text-muted-foreground">
                  Certification exam content, format, and difficulty may vary. We recommend consulting official exam guides and resources provided by the certification bodies for the most accurate and current information.
                </p>
              </section>

              <section className="space-y-4">
                <h2 className="text-2xl font-semibold">No Guarantee of Results</h2>
                <p className="text-muted-foreground">
                  While our platform is designed to help you prepare effectively, we do not guarantee that using CertPlatform will result in passing any certification exam. Your success depends on various factors including your prior knowledge, study effort, and exam performance on the day of the test.
                </p>
              </section>

              <section className="space-y-4">
                <h2 className="text-2xl font-semibold">Accuracy of Content</h2>
                <p className="text-muted-foreground">
                  We make every effort to ensure that the practice questions and explanations on CertPlatform are accurate and reflect current industry standards. However, technology and certification requirements change frequently. We recommend verifying critical information with official sources before relying on it for exam preparation.
                </p>
              </section>

              <section className="space-y-4">
                <h2 className="text-2xl font-semibold">Third-Party Content</h2>
                <p className="text-muted-foreground">
                  CertPlatform may contain links to third-party websites and resources. We are not responsible for the content, accuracy, or practices of these external sites. Your use of third-party websites is at your own risk and subject to their terms and conditions.
                </p>
              </section>

              <section className="space-y-4">
                <h2 className="text-2xl font-semibold">Limitation of Liability</h2>
                <p className="text-muted-foreground">
                  In no event shall CertPlatform, its owners, operators, or content providers be liable for any indirect, incidental, special, consequential, or punitive damages, including but not limited to damages for loss of profits, goodwill, use, data, or other intangible losses, even if advised of the possibility of such damages.
                </p>
              </section>

              <section className="space-y-4">
                <h2 className="text-2xl font-semibold">User Responsibility</h2>
                <p className="text-muted-foreground">
                  You are responsible for your own learning and exam preparation. CertPlatform provides tools and resources to support your learning journey, but ultimately, your success depends on your effort and dedication. We recommend:
                </p>
                <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                  <li>Using multiple learning resources and study materials</li>
                  <li>Consulting official certification exam guides</li>
                  <li>Practicing regularly and consistently</li>
                  <li>Seeking additional help if needed</li>
                  <li>Verifying information with official sources</li>
                </ul>
              </section>

              <section className="space-y-4">
                <h2 className="text-2xl font-semibold">Changes to Disclaimer</h2>
                <p className="text-muted-foreground">
                  CertPlatform reserves the right to modify this disclaimer at any time. Changes will be effective immediately upon posting to the website. Your continued use of the platform following the posting of revised terms means that you accept and agree to the changes.
                </p>
              </section>

              <section className="space-y-4">
                <h2 className="text-2xl font-semibold">Contact Us</h2>
                <p className="text-muted-foreground">
                  If you have questions about this disclaimer, please contact us at{" "}
                  <Link href="/contact" className="text-primary hover:underline">
                    our contact page
                  </Link>
                  .
                </p>
              </section>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
