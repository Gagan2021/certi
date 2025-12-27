import { Navbar } from "@/components/navbar";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = {
  title: "Privacy Policy - Certification Practice Platform",
  description: "Privacy Policy for Certification Practice Platform",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="container py-12 flex-1">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold mb-8">Privacy Policy</h1>
          <Card>
            <CardContent className="py-8 prose prose-slate dark:prose-invert max-w-none">
              <p className="text-muted-foreground mb-4">Last updated: {new Date().toLocaleDateString()}</p>
              
              <h2>Introduction</h2>
              <p>
                At CertPlatform, we take your privacy seriously. This Privacy Policy explains how we collect, use, and protect your personal information when you use our certification practice platform.
              </p>

              <h2>Information We Collect</h2>
              <p>We collect information that you provide directly to us, including:</p>
              <ul>
                <li>Name and email address when you register</li>
                <li>Practice test results and performance data</li>
                <li>Usage analytics and interaction data</li>
              </ul>

              <h2>How We Use Your Information</h2>
              <p>We use the information we collect to:</p>
              <ul>
                <li>Provide and improve our services</li>
                <li>Personalize your learning experience</li>
                <li>Send you updates and notifications</li>
                <li>Analyze usage patterns to enhance our platform</li>
              </ul>

              <h2>Data Security</h2>
              <p>
                We implement appropriate security measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction.
              </p>

              <h2>Contact Us</h2>
              <p>
                If you have any questions about this Privacy Policy, please contact us at{" "}
                <a href="/contact" className="text-primary hover:underline">our contact page</a>.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

