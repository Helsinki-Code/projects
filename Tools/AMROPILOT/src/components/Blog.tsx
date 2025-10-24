import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

const blogPosts = [
  {
    id: "1",
    date: "March 15, 2025",
    category: "AI Technology",
    title: "Automated Article Creation: The $3.53 Billion Revolution",
    excerpt: "The automated article creation industry has exploded into a $3.53 billion market in 2025, growing at an unprecedented 21.9% CAGR and projected to reach $15.8 billion by 2030.",
    author: "AmroPilot Team",
    image: "https://user-gen-media-assets.s3.amazonaws.com/gemini_images/aff4df7b-2ee4-448b-b7d9-c93ee8d12359.png"
  },
  {
    id: "2",
    date: "March 10, 2025",
    category: "Content Marketing",
    title: "Blog Post Automation Platform: The $3.7 Billion Revolution",
    excerpt: "The blog post automation platform industry has exploded into a $3.7 billion market, transforming how businesses approach content creation with 76% user adoption rates.",
    author: "Content Strategy Team",
    image: "https://user-gen-media-assets.s3.amazonaws.com/gemini_images/335c2aff-3f65-4fba-a06d-c00c146c06dd.png"
  },
  {
    id: "3",
    date: "March 5, 2025",
    category: "Innovation",
    title: "The Ultimate Human-Like Content Generator",
    excerpt: "Discover the revolutionary AI content generation technology that's producing human-like content at scale, changing everything we know about automated content creation.",
    author: "AI Research Team",
    image: "https://user-gen-media-assets.s3.amazonaws.com/gemini_images/d013cec0-845a-43ed-9ad1-d9c9e8bfe3bf.png"
  }
];

export const Blog = () => {
  const navigate = useNavigate();

  return (
    <section className="py-12 sm:py-16 md:py-20 bg-card" id="blog">
      <div className="container mx-auto px-4 sm:px-6">
        <div className="text-center mb-8 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-3 sm:mb-4 text-foreground">AI-POWERED INSIGHTS</h2>
          <p className="text-sm sm:text-base md:text-lg text-muted-foreground">
            Discover the latest trends and innovations in AI content creation technology.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 md:gap-8 mb-8 sm:mb-12">
          {blogPosts.map((post, index) => (
            <article
              key={index}
              className="bg-background rounded-2xl border border-border overflow-hidden hover:border-cyan-400/50 transition-all duration-300 hover:shadow-lg hover:shadow-cyan-400/10 group cursor-pointer transform hover:-translate-y-2"
              onClick={() => navigate(`/blog/${post.id}`)}
            >
              {/* Featured Image */}
              <div className="relative h-48 overflow-hidden">
                <img
                  src={post.image}
                  alt={post.title}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                <div className="absolute top-4 left-4">
                  <span className="px-3 py-1 bg-cyan-400/90 text-black text-xs font-bold rounded-full backdrop-blur-sm">
                    {post.category}
                  </span>
                </div>
              </div>

              {/* Content */}
              <div className="p-4 sm:p-5 md:p-6">
                <div className="flex items-center space-x-2 text-xs sm:text-sm text-muted-foreground mb-2 sm:mb-3">
                  <span>{post.date}</span>
                  <span>•</span>
                  <span className="text-cyan-400">{post.category}</span>
                </div>

                <h3 className="text-base sm:text-lg md:text-xl font-semibold mb-2 sm:mb-3 text-foreground group-hover:text-cyan-400 transition-colors line-clamp-2">
                  {post.title}
                </h3>

                <p className="text-xs sm:text-sm text-muted-foreground mb-3 sm:mb-4 line-clamp-3">{post.excerpt}</p>

                <div className="flex items-center space-x-2 sm:space-x-3">
                  <div className="w-6 sm:w-8 h-6 sm:h-8 bg-cyan-400/10 rounded-full flex items-center justify-center">
                    <span className="text-[10px] sm:text-xs font-bold text-cyan-400">
                      {post.author.split(' ').map(word => word[0]).join('').slice(0, 2)}
                    </span>
                  </div>
                  <span className="text-xs sm:text-sm text-muted-foreground">{post.author}</span>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="text-center">
          <Button
            variant="outline"
            size="sm"
            className="sm:hidden"
            onClick={() => navigate('/blog')}
          >
            Browse all posts
            <ArrowRight className="ml-2" size={16} />
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="hidden sm:inline-flex"
            onClick={() => navigate('/blog')}
          >
            Browse all posts
            <ArrowRight className="ml-2" size={20} />
          </Button>
        </div>
      </div>
    </section>
  );
};