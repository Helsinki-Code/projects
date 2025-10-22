import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { 
  ArrowLeft, Plus, Trash2, FileText, Globe, Type, Clock, 
  Sparkles, TrendingUp, Database, Zap, RefreshCw, Calendar,
  CheckCircle2, AlertCircle, Loader2, Link2, FileCode, Lock
} from "lucide-react";
import logo from "@/assets/amrobot-logo.png";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import AdvancedCrawlerLoader from "@/components/AdvancedCrawlerLoader";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function BotKnowledge() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [sources, setSources] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [sourceType, setSourceType] = useState<"website" | "text" | "document">("text");
  const [sourceUrl, setSourceUrl] = useState("");
  const [textContent, setTextContent] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [crawlFrequency, setCrawlFrequency] = useState<'once' | 'hourly' | 'daily' | 'weekly' | 'monthly'>('once');
  const [hasSubscription, setHasSubscription] = useState(false);
  const [checkingSubscription, setCheckingSubscription] = useState(true);

  useEffect(() => {
    checkSubscription();
    fetchSources();
  }, [id]);

  const checkSubscription = async () => {
    try {
      const { data, error } = await supabase.functions.invoke("check-subscription");
      if (error) throw error;
      setHasSubscription(data?.subscribed || false);
      if (!data?.subscribed) {
        toast({
          variant: "destructive",
          title: "Subscription Required",
          description: "You need an active subscription to manage knowledge sources",
        });
        setTimeout(() => navigate("/dashboard"), 2000);
      }
    } catch (error) {
      console.error("Subscription check error:", error);
      navigate("/dashboard");
    } finally {
      setCheckingSubscription(false);
    }
  };

  // Real-time updates for crawl progress
  useEffect(() => {
    if (!id) return;

    const channel = supabase
      .channel('knowledge-sources-changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'knowledge_sources',
          filter: `chatbot_id=eq.${id}`
        },
        (payload) => {
          console.log('Real-time update received:', payload);
          setSources(prev => prev.map(s => 
            s.id === payload.new.id ? payload.new as any : s
          ));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id]);

  const fetchSources = async () => {
    try {
      const { data, error } = await supabase
        .from("knowledge_sources")
        .select("*")
        .eq("chatbot_id", id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setSources(data || []);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error loading sources",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const addSource = async () => {
    try {
      setUploading(true);
      let filePath = null;
      let uploadedFileName = null;
      let content = textContent;
      let status = "completed";

      // Handle file upload
      if (sourceType === "document" && file) {
        const fileExt = file.name.split('.').pop();
        const fileStoragePath = `${id}/${Date.now()}.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('knowledge-documents')
          .upload(fileStoragePath, file);

        if (uploadError) throw uploadError;
        
        filePath = fileStoragePath;
        uploadedFileName = file.name;
        
        // For documents, we'll store the file path
        // In a production app, you'd process the document content here
        content = `Document: ${file.name} (${(file.size / 1024).toFixed(2)} KB)`;
      }

      // Handle website crawling
      if (sourceType === "website") {
        status = "pending";
        content = "Crawling website...";
      }

      const { data: newSource, error } = await supabase
        .from("knowledge_sources")
        .insert({
          chatbot_id: id,
          source_type: sourceType,
          source_url: sourceType === "website" ? sourceUrl : null,
          file_name: uploadedFileName,
          file_path: filePath,
          content: content,
          status: status,
          crawl_frequency: sourceType === "website" ? crawlFrequency : 'once',
        })
        .select()
        .single();

      if (error) throw error;

      // Trigger website crawling if it's a website source
      if (sourceType === "website" && newSource) {
        const crawlMessage = crawlFrequency === 'once' 
          ? "This may take a few moments"
          : `Will auto-crawl ${crawlFrequency} to stay updated`;
        
        toast({ 
          title: "Crawling website...", 
          description: crawlMessage
        });
        
        // Call crawl-website edge function
        const CRAWL_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/crawl-website`;
        
        fetch(CRAWL_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            url: sourceUrl,
            sourceId: newSource.id,
            frequency: crawlFrequency,
          }),
        }).then(async (response) => {
          if (response.ok) {
            toast({ title: "Website crawled successfully!" });
            fetchSources();
          } else {
            const error = await response.json();
            toast({
              variant: "destructive",
              title: "Crawling failed",
              description: error.error || "Failed to crawl website",
            });
          }
        }).catch((err) => {
          console.error("Crawl error:", err);
          toast({
            variant: "destructive",
            title: "Crawling failed",
            description: "Network error while crawling",
          });
        });
      } else {
        toast({ title: "Source added successfully!" });
      }

      setDialogOpen(false);
      setSourceUrl("");
      setTextContent("");
      setFile(null);
      setCrawlFrequency('once');
      fetchSources();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error adding source",
        description: error.message,
      });
    } finally {
      setUploading(false);
    }
  };

  const deleteSource = async (sourceId: string) => {
    try {
      const { error } = await supabase
        .from("knowledge_sources")
        .delete()
        .eq("id", sourceId);

      if (error) throw error;
      toast({ title: "Source deleted" });
      fetchSources();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    }
  };

  // Calculate stats
  const totalSources = sources.length;
  const completedSources = sources.filter(s => s.status === 'completed').length;
  const totalPages = sources.reduce((acc, s) => acc + (s.metadata?.pages_crawled || 0), 0);
  const totalWords = sources.reduce((acc, s) => acc + (s.metadata?.word_count || 0), 0);

  if (checkingSubscription) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Checking subscription...</p>
        </div>
      </div>
    );
  }

  if (!hasSubscription) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="p-8 max-w-md text-center">
          <Lock className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">Subscription Required</h2>
          <p className="text-muted-foreground mb-4">
            You need an active subscription to manage knowledge sources
          </p>
          <Button onClick={() => navigate("/dashboard")}>
            Return to Dashboard
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-accent/5">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/80 backdrop-blur-xl sticky top-0 z-40">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <img src={logo} alt="AmroBot Logo" className="w-10 h-10" />
              <Button 
                variant="ghost" 
                onClick={() => navigate("/dashboard")}
                className="hover:bg-accent/10 transition-all duration-200"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              <div className="h-8 w-px bg-border/50" />
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
                  Knowledge Base
                </h1>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Professional AI-powered content management
                </p>
              </div>
            </div>
            
            {/* Stats Pills */}
            <div className="hidden md:flex items-center gap-3">
              <div className="px-4 py-2 rounded-full bg-primary/10 border border-primary/20 flex items-center gap-2">
                <Database className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium">{totalSources} Sources</span>
              </div>
              <div className="px-4 py-2 rounded-full bg-accent/10 border border-accent/20 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-accent" />
                <span className="text-sm font-medium">{totalWords.toLocaleString()} Words</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8 max-w-7xl">
        {/* Hero Section with Stats */}
        <div className="mb-8 relative">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-accent/5 to-primary/5 rounded-3xl blur-3xl -z-10" />
          
          <div className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-2xl p-8 shadow-lg">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg">
                    <Sparkles className="w-6 h-6 text-primary-foreground" />
                  </div>
                  <div>
                    <h2 className="text-3xl font-bold">Intelligent Knowledge Sources</h2>
                    <p className="text-muted-foreground">
                      Advanced crawling & AI-powered content processing
                    </p>
                  </div>
                </div>
                
                {/* Quick Stats Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
                  <div className="bg-background/50 rounded-xl p-4 border border-border/50">
                    <div className="flex items-center gap-2 mb-1">
                      <FileCode className="w-4 h-4 text-primary" />
                      <span className="text-xs font-medium text-muted-foreground">Sources</span>
                    </div>
                    <p className="text-2xl font-bold">{totalSources}</p>
                  </div>
                  
                  <div className="bg-background/50 rounded-xl p-4 border border-border/50">
                    <div className="flex items-center gap-2 mb-1">
                      <CheckCircle2 className="w-4 h-4 text-green-500" />
                      <span className="text-xs font-medium text-muted-foreground">Active</span>
                    </div>
                    <p className="text-2xl font-bold">{completedSources}</p>
                  </div>
                  
                  <div className="bg-background/50 rounded-xl p-4 border border-border/50">
                    <div className="flex items-center gap-2 mb-1">
                      <Globe className="w-4 h-4 text-accent" />
                      <span className="text-xs font-medium text-muted-foreground">Pages</span>
                    </div>
                    <p className="text-2xl font-bold">{totalPages}</p>
                  </div>
                  
                  <div className="bg-background/50 rounded-xl p-4 border border-border/50">
                    <div className="flex items-center gap-2 mb-1">
                      <Zap className="w-4 h-4 text-yellow-500" />
                      <span className="text-xs font-medium text-muted-foreground">Words</span>
                    </div>
                    <p className="text-2xl font-bold">{(totalWords / 1000).toFixed(1)}K</p>
                  </div>
                </div>
              </div>

              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button 
                    size="lg"
                    className="bg-gradient-to-r from-primary to-accent hover:opacity-90 shadow-lg hover:shadow-xl transition-all duration-300 group lg:self-start"
                  >
                    <Plus className="w-5 h-5 mr-2 group-hover:rotate-90 transition-transform duration-300" />
                    Add Source
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle className="text-2xl flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-primary" />
                      Add Knowledge Source
                    </DialogTitle>
                    <DialogDescription>
                      Add documents, URLs, or text to train your chatbot with professional-grade crawling
                    </DialogDescription>
                  </DialogHeader>

                  <div className="space-y-6 mt-4">
                    <div>
                      <Label className="text-base font-semibold mb-3 block">Source Type</Label>
                      <div className="grid grid-cols-3 gap-3">
                        {[
                          { value: 'text', icon: Type, label: 'Text Content', desc: 'Paste text directly' },
                          { value: 'website', icon: Globe, label: 'Website', desc: 'Crawl entire site' },
                          { value: 'document', icon: FileText, label: 'Document', desc: 'Upload files' },
                        ].map((type) => (
                          <button
                            key={type.value}
                            onClick={() => setSourceType(type.value as any)}
                            className={`p-4 rounded-xl border-2 transition-all duration-200 hover:scale-105 ${
                              sourceType === type.value
                                ? 'border-primary bg-primary/10 shadow-lg'
                                : 'border-border bg-card hover:border-primary/50'
                            }`}
                          >
                            <type.icon className={`w-6 h-6 mx-auto mb-2 ${
                              sourceType === type.value ? 'text-primary' : 'text-muted-foreground'
                            }`} />
                            <p className="font-semibold text-sm">{type.label}</p>
                            <p className="text-xs text-muted-foreground mt-1">{type.desc}</p>
                          </button>
                        ))}
                      </div>
                    </div>

                    {sourceType === "website" ? (
                      <>
                        <div>
                          <Label htmlFor="url" className="text-base font-semibold mb-2 flex items-center gap-2">
                            <Link2 className="w-4 h-4" />
                            Website URL
                          </Label>
                          <Input
                            id="url"
                            type="url"
                            value={sourceUrl}
                            onChange={(e) => setSourceUrl(e.target.value)}
                            placeholder="https://example.com/documentation"
                            className="h-12 text-base"
                          />
                        </div>
                        <div>
                          <Label htmlFor="frequency" className="text-base font-semibold mb-2 flex items-center gap-2">
                            <RefreshCw className="w-4 h-4" />
                            Crawl Frequency
                          </Label>
                          <Select value={crawlFrequency} onValueChange={(val: any) => setCrawlFrequency(val)}>
                            <SelectTrigger id="frequency" className="h-12 text-base">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="once">🔵 One Time Only</SelectItem>
                              <SelectItem value="hourly">⚡ Every Hour</SelectItem>
                              <SelectItem value="daily">📅 Daily</SelectItem>
                              <SelectItem value="weekly">📆 Weekly</SelectItem>
                              <SelectItem value="monthly">🗓️ Monthly</SelectItem>
                            </SelectContent>
                          </Select>
                          <p className="text-sm text-muted-foreground mt-2 p-3 bg-muted/50 rounded-lg">
                            {crawlFrequency === 'once' 
                              ? '🔒 Website will be crawled once and stored permanently'
                              : `🔄 Website will be automatically re-crawled ${crawlFrequency} to keep knowledge fresh and up-to-date`
                            }
                          </p>
                        </div>
                      </>
                    ) : sourceType === "document" ? (
                      <div>
                        <Label htmlFor="file" className="text-base font-semibold mb-2 flex items-center gap-2">
                          <FileText className="w-4 h-4" />
                          Upload Document
                        </Label>
                        <Input
                          id="file"
                          type="file"
                          accept=".pdf,.txt,.doc,.docx"
                          onChange={(e) => setFile(e.target.files?.[0] || null)}
                          className="h-12"
                        />
                        <div className="mt-3 p-4 bg-muted/50 rounded-lg">
                          <p className="text-sm font-medium mb-2">📄 Supported formats:</p>
                          <div className="flex gap-2 flex-wrap">
                            {['PDF', 'TXT', 'DOC', 'DOCX'].map(format => (
                              <Badge key={format} variant="secondary">{format}</Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <Label htmlFor="content" className="text-base font-semibold mb-2 flex items-center gap-2">
                          <Type className="w-4 h-4" />
                          Text Content
                        </Label>
                        <Textarea
                          id="content"
                          value={textContent}
                          onChange={(e) => setTextContent(e.target.value)}
                          placeholder="Paste your text content here..."
                          rows={12}
                          className="font-mono text-sm"
                        />
                      </div>
                    )}

                    <Button
                      onClick={addSource}
                      size="lg"
                      className="w-full bg-gradient-to-r from-primary to-accent hover:opacity-90 shadow-lg"
                      disabled={
                        uploading ||
                        (sourceType === "website" ? !sourceUrl : 
                         sourceType === "document" ? !file : 
                         !textContent)
                      }
                    >
                      {uploading ? (
                        <>
                          <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-5 h-5 mr-2" />
                          Add Source
                        </>
                      )}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </div>

        {/* Sources List */}
        {loading ? (
          <div className="text-center py-20">
            <Loader2 className="w-12 h-12 mx-auto mb-4 text-primary animate-spin" />
            <p className="text-lg font-medium text-muted-foreground">Loading knowledge sources...</p>
          </div>
        ) : sources.length === 0 ? (
          <Card className="p-16 text-center border-dashed border-2 bg-card/50 backdrop-blur-sm">
            <div className="max-w-md mx-auto">
              <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
                <Database className="w-10 h-10 text-primary" />
              </div>
              <h3 className="text-2xl font-bold mb-3">No knowledge sources yet</h3>
              <p className="text-muted-foreground mb-8 text-lg">
                Add your first source to train your AI chatbot with professional-grade content
              </p>
              <Button 
                size="lg"
                className="bg-gradient-to-r from-primary to-accent hover:opacity-90 shadow-lg"
                onClick={() => setDialogOpen(true)}
              >
                <Sparkles className="w-5 h-5 mr-2" />
                Add Your First Source
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid gap-6">
            {sources.map((source) => {
              const crawlStats = source.crawl_stats as any;
              const isCrawling = source.status === 'pending' || source.status === 'crawling';
              const progress = crawlStats?.pages_crawled && crawlStats?.total_pages 
                ? (crawlStats.pages_crawled / crawlStats.total_pages) * 100 
                : 0;

              return (
                <Card 
                  key={source.id} 
                  className="group hover:shadow-xl transition-all duration-300 border-border/50 bg-card/50 backdrop-blur-sm overflow-hidden relative animate-fade-in"
                >
                  {/* Background Gradient Effect */}
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  
                  {/* Crawling Overlay */}
                  {isCrawling && (
                    <div className="absolute inset-0 bg-background/98 backdrop-blur-md z-10 rounded-lg">
                      <AdvancedCrawlerLoader
                        websiteUrl={source.source_url}
                        realTimeData={{
                          pages_crawled: crawlStats?.pages_crawled || 0,
                          total_pages: crawlStats?.total_pages || undefined,
                          current_page: crawlStats?.current_page,
                          characters_extracted: crawlStats?.characters_extracted || 0,
                          links_found: crawlStats?.links_found || 0,
                          processing_time: crawlStats?.processing_time || 0
                        }}
                      />
                    </div>
                  )}

                  <div className="p-6 relative">
                    <div className="flex items-start justify-between gap-6">
                      {/* Icon & Content */}
                      <div className="flex gap-5 flex-1 min-w-0">
                        <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center flex-shrink-0 shadow-lg group-hover:scale-110 transition-transform duration-300">
                          {source.source_type === "website" && <Globe className="w-7 h-7 text-primary-foreground" />}
                          {source.source_type === "text" && <Type className="w-7 h-7 text-primary-foreground" />}
                          {source.source_type === "document" && <FileText className="w-7 h-7 text-primary-foreground" />}
                        </div>

                        <div className="flex-1 min-w-0">
                          {/* Header */}
                          <div className="flex items-start gap-3 mb-3 flex-wrap">
                            <h3 className="font-bold text-lg truncate flex-1 min-w-0">
                              {source.source_type === "website"
                                ? source.source_url
                                : source.metadata?.title || source.file_name || "Text Content"}
                            </h3>
                            
                            <div className="flex gap-2 flex-wrap">
                              <Badge
                                variant={source.status === "completed" ? "default" : "secondary"}
                                className={`${
                                  source.status === "completed"
                                    ? "bg-green-500/20 text-green-700 dark:text-green-400 border-green-500/30"
                                    : source.status === "crawling"
                                    ? "bg-blue-500/20 text-blue-700 dark:text-blue-400 border-blue-500/30 animate-pulse"
                                    : "bg-yellow-500/20 text-yellow-700 dark:text-yellow-400 border-yellow-500/30 animate-pulse"
                                } shadow-sm`}
                              >
                                {source.status === "completed" && <CheckCircle2 className="w-3 h-3 mr-1" />}
                                {source.status === "crawling" && <Loader2 className="w-3 h-3 mr-1 animate-spin" />}
                                {source.status === "pending" && <AlertCircle className="w-3 h-3 mr-1" />}
                                {source.status === "pending" ? "Processing" : source.status}
                              </Badge>
                              
                              {source.crawl_frequency && source.crawl_frequency !== 'once' && (
                                <Badge className="bg-purple-500/20 text-purple-700 dark:text-purple-400 border-purple-500/30 shadow-sm">
                                  <RefreshCw className="w-3 h-3 mr-1" />
                                  Auto-crawls {source.crawl_frequency}
                                </Badge>
                              )}
                            </div>
                          </div>

                          {/* Crawling Progress */}
                          {isCrawling && crawlStats && (
                            <div className="mb-4 p-4 rounded-xl bg-gradient-to-br from-primary/10 to-accent/10 border border-primary/20 space-y-3">
                              <div className="flex items-center justify-between">
                                <span className="font-semibold flex items-center gap-2">
                                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                                  Crawling in progress
                                </span>
                                <span className="text-sm font-mono bg-background/50 px-3 py-1 rounded-full">
                                  {crawlStats.pages_crawled || 0} / {crawlStats.total_pages || '?'} pages
                                </span>
                              </div>
                              <Progress value={progress} className="h-2.5 bg-background/50" />
                              {crawlStats.current_page && (
                                <p className="text-xs text-muted-foreground truncate flex items-center gap-2">
                                  <Globe className="w-3 h-3" />
                                  {crawlStats.current_page}
                                </p>
                              )}
                              <div className="flex gap-4 text-sm">
                                <span className="flex items-center gap-1.5 text-muted-foreground">
                                  <FileCode className="w-4 h-4" />
                                  {crawlStats.characters_extracted?.toLocaleString() || 0} chars
                                </span>
                                <span className="flex items-center gap-1.5 text-muted-foreground">
                                  <Link2 className="w-4 h-4" />
                                  {crawlStats.links_found || 0} links
                                </span>
                              </div>
                            </div>
                          )}

                          {/* Content Preview */}
                          {source.content && !isCrawling && (
                            <div className="mb-4">
                              <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                                {source.content.substring(0, 200)}...
                              </p>
                            </div>
                          )}

                          {/* Metadata Grid */}
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {source.metadata?.pages_crawled > 0 && (
                              <div className="flex items-center gap-2 text-sm bg-background/50 px-3 py-2 rounded-lg">
                                <Globe className="w-4 h-4 text-primary flex-shrink-0" />
                                <span className="font-semibold">{source.metadata.pages_crawled}</span>
                                <span className="text-muted-foreground">pages</span>
                              </div>
                            )}
                            {source.metadata?.word_count > 0 && (
                              <div className="flex items-center gap-2 text-sm bg-background/50 px-3 py-2 rounded-lg">
                                <FileCode className="w-4 h-4 text-accent flex-shrink-0" />
                                <span className="font-semibold">{source.metadata.word_count.toLocaleString()}</span>
                                <span className="text-muted-foreground">words</span>
                              </div>
                            )}
                            {source.last_crawled_at && (
                              <div className="flex items-center gap-2 text-sm bg-background/50 px-3 py-2 rounded-lg">
                                <Calendar className="w-4 h-4 text-green-500 flex-shrink-0" />
                                <span className="text-muted-foreground truncate">
                                  {new Date(source.last_crawled_at).toLocaleDateString()}
                                </span>
                              </div>
                            )}
                            {source.next_crawl_at && (
                              <div className="flex items-center gap-2 text-sm bg-background/50 px-3 py-2 rounded-lg">
                                <Clock className="w-4 h-4 text-purple-500 flex-shrink-0" />
                                <span className="text-muted-foreground truncate">
                                  {new Date(source.next_crawl_at).toLocaleDateString()}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Delete Button */}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteSource(source.id)}
                        disabled={isCrawling}
                        className="hover:bg-destructive/10 hover:text-destructive flex-shrink-0 transition-all duration-200"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}