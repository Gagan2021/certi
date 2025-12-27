import { Card, CardContent, CardHeader } from "@/components/ui/card";

export function TestimonialsSection() {
  const testimonials = [
    {
      name: "Sarah Chen",
      role: "AWS Solutions Architect",
      content: "The adaptive retest system helped me focus on my weak areas. Passed AWS SAA in first attempt!",
    },
    {
      name: "Michael Rodriguez",
      role: "Kubernetes Administrator",
      content: "Best practice platform I've used. The analytics dashboard shows exactly where I need to improve.",
    },
    {
      name: "Emily Johnson",
      role: "Azure Cloud Engineer",
      content: "The study plan generator created a perfect roadmap. Followed it and passed with flying colors.",
    },
  ];

  return (
    <section className="container py-24">
      <div className="text-center space-y-4 mb-12">
        <h2 className="text-3xl md:text-4xl font-bold">What Our Users Say</h2>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {testimonials.map((testimonial, index) => (
          <Card key={index}>
            <CardHeader>
              <div className="flex items-center space-x-4">
                <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center">
                  <span className="text-lg font-semibold">{testimonial.name[0]}</span>
                </div>
                <div>
                  <div className="font-semibold">{testimonial.name}</div>
                  <div className="text-sm text-muted-foreground">{testimonial.role}</div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">"{testimonial.content}"</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}

