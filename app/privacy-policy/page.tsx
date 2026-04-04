import { Navbar } from "@/components/navbar";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = {
  title: {
    default: "Privacy Policy - CertiPrep",
    template: "%s | CertiPrep"
  },
  description: "Privacy Policy for CertiPrep",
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
                At CertiPrep, accessible from https://certiprep.space, one of our main priorities is the privacy of our visitors. This Privacy Policy document contains types of information that is collected and recorded by CertiPrep and how we use it.
              </p>

              <h2>Information We Collect</h2>
              <p>We collect information that you provide directly to us, including:</p>
              <ul>
                <li>Name and email address when you register</li>
                <li>Practice test results and performance data</li>
                <li>Usage analytics and interaction data</li>
              </ul>

              <h2>Log Files</h2>
              <p>
                CertiPrep follows a standard procedure of using log files. These files log visitors when they visit websites. All hosting companies do this and a part of hosting services' analytics. The information collected by log files include internet protocol (IP) addresses, browser type, Internet Service Provider (ISP), date and time stamp, referring/exit pages, and possibly the number of clicks. These are not linked to any information that is personally identifiable.
              </p>

              <h2>Cookies and Web Beacons</h2>
              <p>
                Like any other website, CertiPrep uses 'cookies'. These cookies are used to store information including visitors' preferences, and the pages on the website that the visitor accessed or visited. The information is used to optimize the users' experience by customizing our web page content based on visitors' browser type and/or other information.
              </p>

              <h2>Google DoubleClick DART Cookie</h2>
              <p>
                Google is one of a third-party vendor on our site. It also uses cookies, known as DART cookies, to serve ads to our site visitors based upon their visit to our site and other sites on the internet. However, visitors may choose to decline the use of DART cookies by visiting the Google ad and content network Privacy Policy at the following URL – <a href="https://policies.google.com/technologies/ads">https://policies.google.com/technologies/ads</a>
              </p>

              <h2>GDPR Data Protection Rights</h2>
              <p>
                We would like to make sure you are fully aware of all of your data protection rights. Every user is entitled to the following:
              </p>
              <ul>
                <li>The right to access – You have the right to request copies of your personal data.</li>
                <li>The right to rectification – You have the right to request that we correct any information you believe is inaccurate.</li>
                <li>The right to erasure – You have the right to request that we erase your personal data, under certain conditions.</li>
              </ul>

              <h2>Children's Information</h2>
              <p>
                Another part of our priority is adding protection for children while using the internet. We encourage parents and guardians to observe, participate in, and/or monitor and guide their online activity. CertiPrep does not knowingly collect any Personal Identifiable Information from children under the age of 13.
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

