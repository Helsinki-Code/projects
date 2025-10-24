import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { LinkPreview } from "@/components/ui/link-preview";
import { ArrowLeft, Calendar, User, Clock, ExternalLink } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface BlogPost {
  id: string;
  title: string;
  excerpt: string;
  date: string;
  author: string;
  readTime: string;
  category: string;
  image?: string;
  fileName: string;
}

const blogPosts: BlogPost[] = [
  {
    id: "1",
    title: "Automated Article Creation: The $3.53 Billion Revolution That's Transforming Content Marketing Forever",
    excerpt: "The automated article creation industry has exploded into a $3.53 billion market in 2025, growing at an unprecedented 21.9% CAGR and projected to reach $15.8 billion by 2030. Discover how leading platforms like AmroPilot are delivering industry-best $5.89 ROI per dollar invested.",
    date: "March 15, 2025",
    author: "AmroPilot Team",
    readTime: "12 min read",
    category: "AI Technology",
    image: "https://user-gen-media-assets.s3.amazonaws.com/gemini_images/aff4df7b-2ee4-448b-b7d9-c93ee8d12359.png",
    fileName: "Automated Article Creation_ The $3.53 Billion Revo.md"
  },
  {
    id: "2",
    title: "Blog Post Automation Platform: The $3.7 Billion Revolution Transforming Content Marketing",
    excerpt: "The blog post automation platform industry has exploded into a $3.7 billion market in 2025, growing at a remarkable 14.2% CAGR and projected to reach $7.1 billion by 2030. Learn how AI-powered platforms are revolutionizing content creation.",
    date: "March 10, 2025",
    author: "Content Strategy Team",
    readTime: "10 min read",
    category: "Content Marketing",
    image: "https://user-gen-media-assets.s3.amazonaws.com/gemini_images/335c2aff-3f65-4fba-a06d-c00c146c06dd.png",
    fileName: "Blog Post Automation Platform_ The $3.7 Billion Re.md"
  },
  {
    id: "3",
    title: "The Ultimate Human-Like Content Generator That's Changing Everything",
    excerpt: "Discover the revolutionary AI content generation technology that's producing human-like content at scale. From advanced natural language processing to seamless integration capabilities, explore the future of automated content creation.",
    date: "March 5, 2025",
    author: "AI Research Team",
    readTime: "8 min read",
    category: "Innovation",
    image: "https://user-gen-media-assets.s3.amazonaws.com/gemini_images/d013cec0-845a-43ed-9ad1-d9c9e8bfe3bf.png",
    fileName: "The Ultimate Human-Like Content Generator That's C.md"
  }
];

const BlogPage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <Navigation />

      {/* Hero Section */}
      <section className="relative pt-20 pb-16 bg-gradient-to-br from-primary/5 via-transparent to-accent/5">
        <div className="absolute inset-0 bg-grid-pattern opacity-5" />
        <div className="container mx-auto px-4 sm:px-6 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <div className="flex items-center justify-center mb-6">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/')}
                className="text-muted-foreground hover:text-primary"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Home
              </Button>
            </div>

            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold mb-6 bg-gradient-hero bg-clip-text text-transparent">
              AI-Powered Insights
            </h1>
            <p className="text-lg sm:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Discover the latest trends, insights, and innovations in AI content creation and automation technology.
              Learn from industry experts at{" "}
              <LinkPreview
                url="https://amropilot.com"
                className="font-bold text-primary hover:text-primary/80 transition-colors underline decoration-primary/30 hover:decoration-primary/60"
              >
                AmroPilot
              </LinkPreview>
              {" "}about the future of content automation.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-muted-foreground">
              <span className="flex items-center">
                <Calendar className="w-4 h-4 mr-2" />
                Updated Weekly
              </span>
              <span className="flex items-center">
                <User className="w-4 h-4 mr-2" />
                Expert Authors
              </span>
              <span className="flex items-center">
                <ExternalLink className="w-4 h-4 mr-2" />
                Industry Research
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Blog Posts Grid */}
      <section className="py-16">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8">
            {blogPosts.map((post) => (
              <article
                key={post.id}
                className="group bg-card rounded-2xl border border-border overflow-hidden hover:shadow-2xl hover:shadow-cyan-400/10 hover:border-cyan-400/50 transition-all duration-500 hover:-translate-y-2"
              >
                {/* Image */}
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
                <div className="p-6">
                  <div className="flex items-center gap-4 text-xs text-muted-foreground mb-3">
                    <span className="flex items-center">
                      <Calendar className="w-3 h-3 mr-1" />
                      {post.date}
                    </span>
                    <span className="flex items-center">
                      <Clock className="w-3 h-3 mr-1" />
                      {post.readTime}
                    </span>
                  </div>

                  <h2 className="text-xl font-bold mb-3 text-foreground group-hover:text-cyan-400 transition-colors line-clamp-2">
                    {post.title}
                  </h2>

                  <p className="text-muted-foreground text-sm mb-4 line-clamp-3">
                    {post.excerpt}
                  </p>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="w-8 h-8 bg-cyan-400/10 rounded-full flex items-center justify-center mr-3">
                        <span className="text-xs font-bold text-cyan-400">
                          {post.author.split(' ').map(word => word[0]).join('').slice(0, 2)}
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground">{post.author}</span>
                    </div>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => navigate(`/blog/${post.id}`)}
                      className="text-cyan-400 hover:text-black hover:bg-cyan-400"
                    >
                      Read More
                      <ArrowLeft className="w-4 h-4 ml-2 rotate-180" />
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Load More Section */}
          <div className="text-center mt-12">
            <p className="text-muted-foreground mb-6">
              Want to stay updated with the latest AI insights and industry trends? Join{" "}
              <LinkPreview
                url="https://amropilot.com"
                className="font-bold text-primary hover:text-primary/80 transition-colors underline decoration-primary/30 hover:decoration-primary/60"
              >
                AmroPilot's community
              </LinkPreview>
              {" "}of content creators and automation experts.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button variant="outline" size="lg">
                Subscribe to Newsletter
              </Button>
              <Button
                size="lg"
                onClick={() => navigate('/auth')}
              >
                Join AmroPilot Platform
              </Button>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default BlogPage;