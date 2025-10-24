import { useEffect, useState } from "react";

const stats = [
  { value: 10000, suffix: "+", label: "Articles Generated" },
  { value: 500, suffix: "+", label: "Customers" },
  { value: 99.99, suffix: "%", label: "Uptime" },
  { value: 24, suffix: "/7", label: "Support" }
];

export const Stats = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  return (
    <section className="py-10 sm:py-12 md:py-16 bg-gradient-dark">
      <div className="container mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8 text-center">
          {stats.map((stat, index) => (
            <div key={index} className="space-y-1 sm:space-y-2">
              <div className="text-2xl sm:text-3xl md:text-4xl font-bold text-primary">
                {isVisible && (
                  <span className="animate-count-up">
                    {stat.value.toLocaleString()}{stat.suffix}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm md:text-base text-muted-foreground">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};