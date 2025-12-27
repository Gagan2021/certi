"use client";

import { useState } from "react";
import { Navbar } from "@/components/navbar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Search, HelpCircle, BookOpen, Zap, BarChart3, Users } from "lucide-react";
import Link from "next/link";

const faqCategories = [
  {
    title: "Getting Started",
    icon: BookOpen,
    faqs: [
      {
        question: "How do I create an account?",
        answer:
          "Click on 'Get Started' or 'Sign In' in the top right corner. You can sign up using your email or Google account. Fill in your details and you'll be ready to start practicing!",
      },
      {
        question: "Is CertPlatform free?",
        answer:
          "CertPlatform offers both free and premium content. You can access many practice questions and features for free. Some advanced features and certifications may require a subscription.",
      },
      {
        question: "Which certifications are available?",
        answer:
          "We offer practice materials for major IT certifications including AWS, Azure, Google Cloud, Kubernetes, Linux, and many more. Check our Certifications page for the complete list.",
      },
      {
        question: "Can I use CertPlatform on mobile?",
        answer:
          "Yes! CertPlatform is fully responsive and works on mobile devices. We're also developing native mobile apps for iOS and Android (coming soon).",
      },
    ],
  },
  {
    title: "Practice & Learning",
    icon: Zap,
    faqs: [
      {
        question: "How do I start practicing?",
        answer:
          "Navigate to Certifications, select your desired certification, choose a topic, and select your preferred difficulty level. You can then start practicing immediately!",
      },
      {
        question: "What are the different practice modes?",
        answer:
          "We offer three practice modes: Practice Mode (no time limit), Timed Mode (with time limit), and Mock Test Mode (full exam simulation). Choose based on your learning needs.",
      },
      {
        question: "How are difficulty levels determined?",
        answer:
          "Questions are rated on a 1-5 scale: Easy (1-2), Medium (3), Hard (4-5). Our AI analyzes real exam patterns to ensure difficulty levels match actual certification exams.",
      },
      {
        question: "Can I see explanations for answers?",
        answer:
          "Yes! After answering each question, you'll see the correct answer along with a detailed explanation. This helps you understand the concept, not just memorize answers.",
      },
      {
        question: "How do mock tests work?",
        answer:
          "Mock tests simulate the actual certification exam experience with realistic questions, time limits, and scoring. They're AI-generated to ensure variety and appropriate difficulty.",
      },
    ],
  },
  {
    title: "Analytics & Progress",
    icon: BarChart3,
    faqs: [
      {
        question: "How do I track my progress?",
        answer:
          "Visit your Dashboard to see your overall statistics, XP, level, and streaks. The Analytics section provides detailed performance breakdowns by topic and concept.",
      },
      {
        question: "What are weak concepts?",
        answer:
          "Weak concepts are topics where you've struggled or made mistakes. Our algorithm identifies these and recommends focused practice to improve your understanding.",
      },
      {
        question: "How is my score calculated?",
        answer:
          "Your score is calculated as: (Correct Answers / Total Questions) × 100. For mock tests, we also provide a pass/fail prediction based on your performance.",
      },
      {
        question: "What is XP and how do I earn it?",
        answer:
          "XP (Experience Points) are earned by completing practice sessions and mock tests. More difficult questions and higher accuracy earn more XP. XP contributes to your level progression.",
      },
      {
        question: "How do leaderboards work?",
        answer:
          "Leaderboards rank users based on their XP, streaks, and accuracy. We have daily, weekly, and monthly leaderboards. Your rank is calculated using a weighted formula of these metrics.",
      },
    ],
  },
  {
    title: "Account & Settings",
    icon: Users,
    faqs: [
      {
        question: "How do I update my profile?",
        answer:
          "Go to your Profile page to update your name, email, and other information. You can also change your password from the security settings.",
      },
      {
        question: "How do I reset my password?",
        answer:
          "Click 'Forgot Password' on the login page. Enter your email, and we'll send you a password reset link. Follow the link to create a new password.",
      },
      {
        question: "Can I delete my account?",
        answer:
          "Yes, you can delete your account from your Profile settings. Please note that this action is permanent and cannot be undone.",
      },
      {
        question: "How is my data protected?",
        answer:
          "We use industry-standard encryption and security measures to protect your data. Your passwords are hashed and never stored in plain text. See our Privacy Policy for more details.",
      },
      {
        question: "Can I export my progress?",
        answer:
          "You can view and screenshot your analytics dashboard. We're working on adding export functionality for detailed progress reports.",
      },
    ],
  },
  {
    title: "Technical Support",
    icon: HelpCircle,
    faqs: [
      {
        question: "What browsers are supported?",
        answer:
          "CertPlatform works best on modern browsers: Chrome, Firefox, Safari, and Edge. We recommend keeping your browser updated for the best experience.",
      },
      {
        question: "I'm experiencing technical issues. What should I do?",
        answer:
          "Try clearing your browser cache and cookies, then refresh the page. If the issue persists, contact us through the Contact page with details about the problem.",
      },
      {
        question: "Why are some questions not loading?",
        answer:
          "This could be due to a slow internet connection or temporary server issues. Try refreshing the page or checking your internet connection.",
      },
      {
        question: "How do I report a bug or issue?",
        answer:
          "Please use our Contact page to report any bugs or issues. Include as much detail as possible, including what you were doing when the issue occurred.",
      },
      {
        question: "Is there an API for developers?",
        answer:
          "We're currently developing an API for third-party integrations. Check back soon for updates on API availability.",
      },
    ],
  },
];

export default function HelpCenterPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedCategory, setExpandedCategory] = useState<number | null>(0);

  const filteredCategories = faqCategories.map((category) => ({
    ...category,
    faqs: category.faqs.filter(
      (faq) =>
        faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
        faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
    ),
  }));

  const hasResults = filteredCategories.some((cat) => cat.faqs.length > 0);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="container py-12 flex-1">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <h1 className="text-4xl font-bold">Help Center</h1>
            <p className="text-lg text-muted-foreground">
              Find answers to common questions about CertPlatform
            </p>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="Search help articles..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-12 text-base"
            />
          </div>

          {!hasResults && searchQuery && (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground mb-4">
                  No results found for "{searchQuery}"
                </p>
                <p className="text-sm text-muted-foreground mb-6">
                  Try different keywords or contact us for help
                </p>
                <Button asChild>
                  <Link href="/contact">Contact Support</Link>
                </Button>
              </CardContent>
            </Card>
          )}

          <div className="space-y-6">
            {filteredCategories.map((category, categoryIndex) => {
              if (category.faqs.length === 0 && searchQuery) return null;

              const Icon = category.icon;
              return (
                <Card key={categoryIndex}>
                  <CardHeader
                    className="cursor-pointer hover:bg-muted/50 transition"
                    onClick={() =>
                      setExpandedCategory(
                        expandedCategory === categoryIndex ? null : categoryIndex
                      )
                    }
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="h-6 w-6 text-primary" />
                      <div className="flex-1">
                        <CardTitle>{category.title}</CardTitle>
                        <CardDescription>
                          {category.faqs.length} articles
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>

                  {expandedCategory === categoryIndex && (
                    <CardContent className="border-t pt-6">
                      <Accordion type="single" collapsible className="w-full">
                        {category.faqs.map((faq, faqIndex) => (
                          <AccordionItem
                            key={faqIndex}
                            value={`${categoryIndex}-${faqIndex}`}
                          >
                            <AccordionTrigger className="text-left hover:no-underline">
                              <span className="text-base font-medium">
                                {faq.question}
                              </span>
                            </AccordionTrigger>
                            <AccordionContent className="text-muted-foreground">
                              {faq.answer}
                            </AccordionContent>
                          </AccordionItem>
                        ))}
                      </Accordion>
                    </CardContent>
                  )}
                </Card>
              );
            })}
          </div>

          <Card className="bg-gradient-to-r from-primary/10 to-primary/5 border-primary/20">
            <CardHeader>
              <CardTitle>Still need help?</CardTitle>
              <CardDescription>
                Can't find what you're looking for? We're here to help!
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild>
                <Link href="/contact">Contact Support</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
