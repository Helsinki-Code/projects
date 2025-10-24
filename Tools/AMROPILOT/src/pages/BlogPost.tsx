import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { LinkPreview } from "@/components/ui/link-preview";
import { ArrowLeft, Calendar, User, Clock, Share2, Bookmark, ExternalLink } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { useEffect, useState } from "react";

interface BlogPost {
  id: string;
  title: string;
  content: string;
  date: string;
  author: string;
  readTime: string;
  category: string;
  image?: string;
  fileName: string;
}

const blogPostData: Record<string, BlogPost> = {
  "1": {
    id: "1",
    title: "Automated Article Creation: The $3.53 Billion Revolution That's Transforming Content Marketing Forever",
    content: "",
    date: "March 15, 2025",
    author: "AmroPilot Team",
    readTime: "12 min read",
    category: "AI Technology",
    image: "https://user-gen-media-assets.s3.amazonaws.com/gemini_images/aff4df7b-2ee4-448b-b7d9-c93ee8d12359.png",
    fileName: "Automated Article Creation_ The $3.53 Billion Revo.md"
  },
  "2": {
    id: "2",
    title: "Blog Post Automation Platform: The $3.7 Billion Revolution Transforming Content Marketing",
    content: "",
    date: "March 10, 2025",
    author: "Content Strategy Team",
    readTime: "10 min read",
    category: "Content Marketing",
    image: "https://user-gen-media-assets.s3.amazonaws.com/gemini_images/335c2aff-3f65-4fba-a06d-c00c146c06dd.png",
    fileName: "Blog Post Automation Platform_ The $3.7 Billion Re.md"
  },
  "3": {
    id: "3",
    title: "The Ultimate Human-Like Content Generator That's Changing Everything",
    content: "",
    date: "March 5, 2025",
    author: "AI Research Team",
    readTime: "8 min read",
    category: "Innovation",
    image: "https://user-gen-media-assets.s3.amazonaws.com/gemini_images/d013cec0-845a-43ed-9ad1-d9c9e8bfe3bf.png",
    fileName: "The Ultimate Human-Like Content Generator That's C.md"
  }
};

const BlogPost = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [content, setContent] = useState<string>("");

  useEffect(() => {
    if (id && blogPostData[id]) {
      const blogPost = blogPostData[id];
      setPost(blogPost);

      // Fetch the markdown content
      fetch(`/blogs/${blogPost.fileName}`)
        .then(response => response.text())
        .then(text => {
          setContent(text);
        })
        .catch(error => {
          console.error('Error loading blog content:', error);
          setContent("# Content not found\n\nThe requested blog post content could not be loaded.");
        });
    }
  }, [id]);

  if (!post) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Blog post not found</h1>
          <Button onClick={() => navigate('/blog')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Blog
          </Button>
        </div>
      </div>
    );
  }

  // Enhanced markdown to JSX converter with LinkPreview support
  const formatContent = (content: string) => {
    // First, let's split the content into sections and process them
    const sections = content.split(/\n\n+/);

    return sections.map((section, sectionIndex) => {
      // Handle headings
      if (section.match(/^# /)) {
        const title = section.replace(/^# /, '');
        return (
          <h1 key={sectionIndex} className="text-3xl font-bold mb-6 mt-8 text-foreground">
            {title}
          </h1>
        );
      }

      if (section.match(/^## /)) {
        const title = section.replace(/^## /, '');
        return (
          <h2 key={sectionIndex} className="text-2xl font-bold mb-4 mt-8 text-foreground">
            {title}
          </h2>
        );
      }

      if (section.match(/^### /)) {
        const title = section.replace(/^### /, '');
        return (
          <h3 key={sectionIndex} className="text-xl font-bold mb-3 mt-6 text-foreground">
            {title}
          </h3>
        );
      }

      // Handle images
      if (section.match(/^\!\[.*\]\(.*\)/)) {
        const imageMatch = section.match(/^\!\[(.*)\]\((.*)\)/);
        if (imageMatch) {
          return (
            <div key={sectionIndex} className="my-8">
              <img
                src={imageMatch[2]}
                alt={imageMatch[1]}
                className="w-full rounded-lg shadow-lg"
              />
              {imageMatch[1] && (
                <p className="text-sm text-muted-foreground text-center mt-2 italic">
                  {imageMatch[1]}
                </p>
              )}
            </div>
          );
        }
      }

      // Handle bullet points
      if (section.includes('- **') || section.includes('* ')) {
        const items = section.split('\n').filter(line => line.trim().startsWith('-') || line.trim().startsWith('*'));
        return (
          <ul key={sectionIndex} className="mb-6 space-y-2">
            {items.map((item, itemIndex) => (
              <li key={itemIndex} className="flex items-start">
                <span className="text-primary mr-2">•</span>
                <span className="text-muted-foreground">
                  {formatInlineContent(item.replace(/^[-*]\s*/, ''))}
                </span>
              </li>
            ))}
          </ul>
        );
      }

      // Handle tables
      if (section.includes('|') && section.includes('--')) {
        const lines = section.split('\n').filter(line => line.trim());
        const headers = lines[0].split('|').map(h => h.trim()).filter(h => h);
        const rows = lines.slice(2).map(line =>
          line.split('|').map(cell => cell.trim()).filter(cell => cell)
        );

        return (
          <div key={sectionIndex} className="my-8 overflow-x-auto">
            <table className="w-full border-collapse border border-border rounded-lg">
              <thead>
                <tr className="bg-card">
                  {headers.map((header, headerIndex) => (
                    <th key={headerIndex} className="border border-border p-3 text-left font-semibold text-foreground">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, rowIndex) => (
                  <tr key={rowIndex} className="hover:bg-card/50">
                    {row.map((cell, cellIndex) => (
                      <td key={cellIndex} className="border border-border p-3 text-muted-foreground">
                        {formatInlineContent(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }

      // Handle regular paragraphs
      if (section.trim()) {
        return (
          <p key={sectionIndex} className="mb-4 text-muted-foreground leading-relaxed">
            {formatInlineContent(section)}
          </p>
        );
      }

      return null;
    }).filter(Boolean);
  };

  // Helper function to format inline content with LinkPreview
  const formatInlineContent = (text: string) => {
    const parts = [];
    let lastIndex = 0;

    // Match markdown links
    const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
    let match;

    while ((match = linkRegex.exec(text)) !== null) {
      // Add text before the link
      if (match.index > lastIndex) {
        const beforeText = text.slice(lastIndex, match.index);
        parts.push(formatTextStyles(beforeText));
      }

      // Add the LinkPreview component
      const linkText = match[1];
      const linkUrl = match[2];

      parts.push(
        <LinkPreview
          key={match.index}
          url={linkUrl}
          className="font-bold text-primary hover:text-primary/80 transition-colors underline decoration-primary/30 hover:decoration-primary/60"
        >
          {linkText}
        </LinkPreview>
      );

      lastIndex = match.index + match[0].length;
    }

    // Add remaining text
    if (lastIndex < text.length) {
      parts.push(formatTextStyles(text.slice(lastIndex)));
    }

    return parts.length > 0 ? parts : formatTextStyles(text);
  };

  // Helper function to format bold, italic, etc.
  const formatTextStyles = (text: string) => {
    // Handle bold text
    const boldParts = text.split(/\*\*(.*?)\*\*/g);
    return boldParts.map((part, index) => {
      if (index % 2 === 1) {
        return <strong key={index} className="font-bold text-foreground">{part}</strong>;
      }

      // Handle italic text in non-bold parts
      const italicParts = part.split(/\*(.*?)\*/g);
      return italicParts.map((italicPart, italicIndex) => {
        if (italicIndex % 2 === 1) {
          return <em key={`${index}-${italicIndex}`} className="italic">{italicPart}</em>;
        }
        return italicPart;
      });
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />

      {/* Hero Section */}
      <section className="relative pt-20 pb-8">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="max-w-4xl mx-auto">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/blog')}
              className="mb-6 text-muted-foreground hover:text-primary"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Blog
            </Button>

            <div className="mb-6">
              <span className="px-3 py-1 bg-primary/10 text-primary text-sm font-medium rounded-full">
                {post.category}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-6 text-foreground leading-tight">
              {post.title}
            </h1>

            <div className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground mb-8">
              <span className="flex items-center">
                <Calendar className="w-4 h-4 mr-2" />
                {post.date}
              </span>
              <span className="flex items-center">
                <User className="w-4 h-4 mr-2" />
                {post.author}
              </span>
              <span className="flex items-center">
                <Clock className="w-4 h-4 mr-2" />
                {post.readTime}
              </span>
            </div>

            <div className="flex items-center gap-3 mb-8">
              <Button variant="outline" size="sm">
                <Share2 className="w-4 h-4 mr-2" />
                Share
              </Button>
              <Button variant="outline" size="sm">
                <Bookmark className="w-4 h-4 mr-2" />
                Save
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Image */}
      {post.image && (
        <section className="mb-12">
          <div className="container mx-auto px-4 sm:px-6">
            <div className="max-w-4xl mx-auto">
              <div className="relative h-64 sm:h-80 md:h-96 rounded-2xl overflow-hidden">
                <img
                  src={post.image}
                  alt={post.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Article Content */}
      <section className="pb-16">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="max-w-4xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
              {/* Main Content */}
              <div className="lg:col-span-3">
                <div className="prose prose-lg max-w-none">
                  {formatContent(content)}
                </div>

                {/* Author Bio */}
                <div className="mt-12 p-6 bg-card rounded-2xl border border-border">
                  <div className="flex items-start gap-4">
                    <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
                      <span className="text-lg font-bold text-primary">
                        {post.author.split(' ').map(word => word[0]).join('').slice(0, 2)}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-lg font-bold mb-2 text-foreground">{post.author}</h3>
                      <p className="text-muted-foreground text-sm mb-3">
                        Expert in AI content creation and automation technology. Passionate about helping businesses leverage AI for content marketing success.
                      </p>
                      <Button variant="outline" size="sm">
                        View Profile
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sidebar */}
              <div className="lg:col-span-1">
                <div className="sticky top-24 space-y-6">
                  {/* Table of Contents */}
                  <div className="p-4 bg-card rounded-xl border border-border">
                    <h3 className="font-bold mb-3 text-foreground">In This Article</h3>
                    <nav className="space-y-2 text-sm">
                      <a href="#market-explosion" className="block text-muted-foreground hover:text-primary transition-colors">
                        Market Explosion
                      </a>
                      <a href="#amropilot-leader" className="block text-muted-foreground hover:text-primary transition-colors">
                        AmroPilot Leadership
                      </a>
                      <a href="#technology-revolution" className="block text-muted-foreground hover:text-primary transition-colors">
                        Technology Revolution
                      </a>
                      <a href="#roi-impact" className="block text-muted-foreground hover:text-primary transition-colors">
                        ROI and Impact
                      </a>
                    </nav>
                  </div>

                  {/* CTA */}
                  <div className="p-4 bg-gradient-to-br from-primary/5 to-accent/5 rounded-xl border border-border">
                    <h3 className="font-bold mb-2 text-foreground">Ready to Get Started?</h3>
                    <p className="text-sm text-muted-foreground mb-3">
                      Join thousands of content creators using AmroPilot's AI platform.
                    </p>
                    <Button
                      size="sm"
                      className="w-full"
                      onClick={() => navigate('/auth')}
                    >
                      Start Free Trial
                    </Button>
                  </div>

                  {/* Related Articles */}
                  <div className="p-4 bg-card rounded-xl border border-border">
                    <h3 className="font-bold mb-3 text-foreground">Related Articles</h3>
                    <div className="space-y-3">
                      <a href="#" className="block text-sm text-muted-foreground hover:text-primary transition-colors">
                        AI Content Strategy Guide 2025
                      </a>
                      <a href="#" className="block text-sm text-muted-foreground hover:text-primary transition-colors">
                        Marketing Automation Best Practices
                      </a>
                      <a href="#" className="block text-sm text-muted-foreground hover:text-primary transition-colors">
                        Future of Content Creation
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default BlogPost;