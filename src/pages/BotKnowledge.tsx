import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Plus, Trash2, FileText, Globe, Type } from "lucide-react";
import CrawlerLoader from "@/components/CrawlerLoader";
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

  useEffect(() => {
    fetchSources();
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
        })
        .select()
        .single();

      if (error) throw error;

      // Trigger website crawling if it's a website source
      if (sourceType === "website" && newSource) {
        toast({ 
          title: "Crawling website...", 
          description: "This may take a few moments"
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

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Button variant="ghost" onClick={() => navigate("/dashboard")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <h1 className="text-xl font-semibold">Knowledge Base</h1>
          <div className="w-24" />
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-5xl">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-3xl font-bold mb-2">Knowledge Sources</h2>
            <p className="text-muted-foreground">
              Add documents and URLs to train your bot
            </p>
          </div>

          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="hero">
                <Plus className="w-4 h-4 mr-2" />
                Add Source
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Add Knowledge Source</DialogTitle>
                <DialogDescription>
                  Add documents, URLs, or text to train your chatbot
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 mt-4">
                <div>
                  <Label>Source Type</Label>
                  <Select
                    value={sourceType}
                    onValueChange={(val: "website" | "text" | "document") => setSourceType(val)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="text">Text Content</SelectItem>
                      <SelectItem value="website">Website URL</SelectItem>
                      <SelectItem value="document">Document Upload</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {sourceType === "website" ? (
                  <div>
                    <Label htmlFor="url">Website URL</Label>
                    <Input
                      id="url"
                      type="url"
                      value={sourceUrl}
                      onChange={(e) => setSourceUrl(e.target.value)}
                      placeholder="https://example.com/documentation"
                    />
                  </div>
                ) : sourceType === "document" ? (
                  <div>
                    <Label htmlFor="file">Upload Document</Label>
                    <Input
                      id="file"
                      type="file"
                      accept=".pdf,.txt,.doc,.docx"
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                    />
                    <p className="text-sm text-muted-foreground mt-1">
                      Supported formats: PDF, TXT, DOC, DOCX
                    </p>
                  </div>
                ) : (
                  <div>
                    <Label htmlFor="content">Text Content</Label>
                    <Textarea
                      id="content"
                      value={textContent}
                      onChange={(e) => setTextContent(e.target.value)}
                      placeholder="Paste your text content here..."
                      rows={10}
                    />
                  </div>
                )}

                <Button
                  onClick={addSource}
                  variant="hero"
                  className="w-full"
                  disabled={
                    uploading ||
                    (sourceType === "website" ? !sourceUrl : 
                     sourceType === "document" ? !file : 
                     !textContent)
                  }
                >
                  {uploading ? "Uploading..." : "Add Source"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading sources...</p>
          </div>
        ) : sources.length === 0 ? (
          <Card className="p-12 text-center">
            <FileText className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-xl font-semibold mb-2">No knowledge sources yet</h3>
            <p className="text-muted-foreground mb-6">
              Add sources to help your bot answer questions
            </p>
            <Button variant="hero" onClick={() => setDialogOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Your First Source
            </Button>
          </Card>
        ) : (
          <div className="space-y-4">
            {sources.map((source) => (
              <Card key={source.id} className="p-6 relative overflow-hidden">
                {/* Show loader animation for pending sources */}
                {source.status === "pending" && (
                  <div className="absolute inset-0 bg-background/95 backdrop-blur-sm z-10 rounded-lg">
                    <CrawlerLoader />
                  </div>
                )}

                <div className="flex items-start justify-between">
                  <div className="flex gap-4 flex-1">
                    <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center flex-shrink-0 shadow-lg">
                      {source.source_type === "website" && (
                        <Globe className="w-6 h-6 text-primary-foreground" />
                      )}
                      {source.source_type === "text" && (
                        <Type className="w-6 h-6 text-primary-foreground" />
                      )}
                      {source.source_type === "document" && (
                        <FileText className="w-6 h-6 text-primary-foreground" />
                      )}
                    </div>

                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold">
                          {source.source_type === "website"
                            ? source.source_url
                            : source.file_name || "Text Content"}
                        </h3>
                        <div
                          className={`px-3 py-1 rounded-full text-xs font-medium transition-all duration-200 ${
                            source.status === "completed"
                              ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300 shadow-sm"
                              : "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300 animate-pulse shadow-sm"
                          }`}
                        >
                          {source.status === "pending" ? "Processing" : source.status}
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {source.content?.substring(0, 200)}
                        {source.content && source.content.length > 200 ? "..." : ""}
                      </p>
                    </div>
                  </div>

                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteSource(source.id)}
                    className="transition-all duration-200 hover:scale-110"
                  >
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}