import { Navbar } from "@/components/navbar";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";

export const metadata = {
  title: {
    default: "Terms of Service - CertiPrep",
    template: "%s | CertiPrep"
  },
  description: "Terms of Service for CertiPrep",
};

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="container py-12 flex-1">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold mb-8">Terms of Service</h1>
          <Card>
            <CardContent className="py-8 space-y-6">
              <div>
                <p className="text-muted-foreground mb-4">
                  Last updated: {new Date().toLocaleDateString()}
                </p>
              </div>

              <section className="space-y-4">
                <h2 className="text-2xl font-semibold">1. Acceptance of Terms</h2>
                <p className="text-muted-foreground">
                  By accessing and using CertiPrep, you accept and agree to be bound by the terms and provision of this agreement. If you do not agree to abide by the above, please do not use this service.
                </p>
              </section>

              <section className="space-y-4">
                <h2 className="text-2xl font-semibold">2. Use License</h2>
                <p className="text-muted-foreground">
                  Permission is granted to temporarily download one copy of the materials (information or software) on CertiPrep for personal, non-commercial transitory viewing only. This is the grant of a license, not a transfer of title, and under this license you may not:
                </p>
                <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                  <li>Modifying or copying the materials</li>
                  <li>Using the materials for any commercial purpose or for any public display</li>
                  <li>Attempting to decompile or reverse engineer any software contained on CertiPrep</li>
                  <li>Removing any copyright or other proprietary notations from the materials</li>
                  <li>Transferring the materials to another person or "mirroring" the materials on any other server</li>
                </ul>
              </section>

              <section className="space-y-4">
                <h2 className="text-2xl font-semibold">3. Disclaimer</h2>
                <p className="text-muted-foreground">
                  The materials on CertiPrep are provided on an 'as is' basis. CertiPrep makes no warranties, expressed or implied, and hereby disclaims and negates all other warranties including, without limitation, implied warranties or conditions of merchantability, fitness for a particular purpose, or non-infringement of intellectual property or other violation of rights.
                </p>
              </section>

              <section className="space-y-4">
                <h2 className="text-2xl font-semibold">4. Limitations</h2>
                <p className="text-muted-foreground">
                  In no event shall CertiPrep or its suppliers be liable for any damages (including, without limitation, damages for loss of data or profit, or due to business interruption) arising out of the use or inability to use the materials on CertiPrep, even if CertiPrep or an authorized representative has been notified orally or in writing of the possibility of such damage.
                </p>
              </section>

              <section className="space-y-4">
                <h2 className="text-2xl font-semibold">5. Accuracy of Materials</h2>
                <p className="text-muted-foreground">
                  The materials appearing on CertiPrep could include technical, typographical, or photographic errors. CertiPrep does not warrant that any of the materials on its website are accurate, complete, or current. CertiPrep may make changes to the materials contained on its website at any time without notice.
                </p>
              </section>

              <section className="space-y-4">
                <h2 className="text-2xl font-semibold">6. Links</h2>
                <p className="text-muted-foreground">
                  CertiPrep has not reviewed all of the sites linked to its website and is not responsible for the contents of any such linked site. The inclusion of any link does not imply endorsement by CertiPrep of the site. Use of any such linked website is at the user's own risk.
                </p>
              </section>

              <section className="space-y-4">
                <h2 className="text-2xl font-semibold">7. Modifications</h2>
                <p className="text-muted-foreground">
                  CertiPrep may revise these terms of service for its website at any time without notice. By using this website, you are agreeing to be bound by the then current version of these terms of service.
                </p>
              </section>

              <section className="space-y-4">
                <h2 className="text-2xl font-semibold">8. Governing Law</h2>
                <p className="text-muted-foreground">
                  These terms and conditions are governed by and construed in accordance with the laws of the jurisdiction in which CertiPrep operates, and you irrevocably submit to the exclusive jurisdiction of the courts in that location.
                </p>
              </section>

              <section className="space-y-4">
                <h2 className="text-2xl font-semibold">9. User Accounts</h2>
                <p className="text-muted-foreground">
                  If you create an account on CertiPrep, you are responsible for maintaining the confidentiality of your account information and password. You agree to accept responsibility for all activities that occur under your account. You must notify us immediately of any unauthorized use of your account.
                </p>
              </section>

              <section className="space-y-4">
                <h2 className="text-2xl font-semibold">10. Prohibited Activities</h2>
                <p className="text-muted-foreground">
                  You agree not to engage in any of the following prohibited activities:
                </p>
                <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                  <li>Harassing or causing distress or inconvenience to any person</li>
                  <li>Obscene or abusive language</li>
                  <li>Disrupting the normal flow of dialogue within our website</li>
                  <li>Attempting to gain unauthorized access to our systems</li>
                  <li>Transmitting obscene or abusive content</li>
                </ul>
              </section>

              <section className="space-y-4">
                <h2 className="text-2xl font-semibold">11. Contact Information</h2>
                <p className="text-muted-foreground">
                  If you have any questions about these Terms of Service, please contact us at{" "}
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
