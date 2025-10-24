import { useMemo, useRef, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { firebaseAPIClient } from "@/lib/firebase-client";
import { toast } from "sonner";
import { inferKeywordType, mapCompetitionToLevel } from "@/lib/dataforseo-client";
import { Loader2, Download, Filter, Sparkles } from "lucide-react";

interface KeywordResearchProProps {
  userId: string;
  crawlId: string;
}

type DisplayRow = {
  keyword: string;
  source_endpoint: string;
  raw?: any;
  volume: number | null;
  kd: number | null;
  cpcUsd: number | null;
  competitionLevel: "low" | "medium" | "high" | null;
  selected: boolean;
  type: "primary" | "secondary" | "longtail" | "lsi" | "question";
};

const TOP_LOCATIONS: Array<{ code: number; label: string }> = [
  { code: 2840, label: "United States" },
  { code: 2826, label: "United Kingdom" },
  { code: 2124, label: "Canada" },
  { code: 2036, label: "Australia" },
  { code: 2276, label: "Germany" },
  { code: 2250, label: "France" },
  { code: 2227, label: "Spain" },
  { code: 2380, label: "Italy" },
  { code: 2356, label: "India" },
  { code: 2392, label: "Japan" },
];

const DEFAULT_LANGUAGE = "en";

export function KeywordResearchPro({ userId, crawlId }: KeywordResearchProProps) {
  const [usingServerCreds] = useState(true);
  const [seeds, setSeeds] = useState("");
  const [locationCode, setLocationCode] = useState<number>(2840);
  const [languageCode, setLanguageCode] = useState<string>(DEFAULT_LANGUAGE);
  const [limit, setLimit] = useState<number>(200);
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<DisplayRow[]>([]);
  const [minVolume, setMinVolume] = useState<number>(0);
  const [maxKD, setMaxKD] = useState<number>(100);

  const seedsArray = useMemo(() =>
    Array.from(new Set(
      seeds
        .split(/\n|,/)
        .map((s) => s.trim())
        .filter(Boolean)
    )), [seeds]
  );

  const filteredRows = useMemo(() => rows
    .filter(r => (r.volume ?? 0) >= minVolume)
    .filter(r => (r.kd ?? 0) <= maxKD)
    .sort((a, b) => {
      // Sort by KD asc, then volume desc, then CPC desc
      const kdA = a.kd ?? 999, kdB = b.kd ?? 999;
      if (kdA !== kdB) return kdA - kdB;
      const vA = a.volume ?? 0, vB = b.volume ?? 0;
      if (vA !== vB) return vB - vA;
      const cA = a.cpcUsd ?? 0, cB = b.cpcUsd ?? 0;
      return cB - cA;
    }), [rows, minVolume, maxKD]
  );

  const onRun = async () => {
    if (seedsArray.length === 0) {
      toast.error("Add at least one seed keyword");
      return;
    }
    setLoading(true);
    try {
      console.log('🔥 Running keyword research via Firebase SERP API...');
      const response = await firebaseAPIClient.performKeywordResearch({
        seeds: seedsArray,
        location_code: locationCode,
        language_code: languageCode,
        limit,
      });

      if (!response.success) throw new Error(response.error || 'Keyword research failed');
      const items = response.items as Array<{ keyword: string; volume: number | null; kd: number | null; cpcUsd: number | null; competitionLevel: 'low'|'medium'|'high'|null; source_endpoint: string; raw: any }>;
      const mapped: DisplayRow[] = items.map(i => ({
        keyword: i.keyword,
        volume: i.volume,
        kd: i.kd,
        cpcUsd: i.cpcUsd,
        competitionLevel: i.competitionLevel,
        source_endpoint: i.source_endpoint,
        raw: i.raw,
        selected: false,
        type: inferKeywordType(i.keyword, i.source_endpoint),
      }));
      setRows(mapped);
      console.log('✅ Firebase keyword research completed successfully:', mapped.length, 'keywords');
      toast.success("🔥 Keyword research completed via Firebase SERP API!");
    } catch (e: any) {
      console.error('❌ Firebase keyword research failed:', e);
      const msg = e?.message || "Keyword research failed";
      toast.error(`Firebase keyword research failed: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  const onSaveSelected = async () => {
    const selected = rows.filter(r => r.selected);
    if (selected.length === 0) {
      toast.error("Select at least one keyword to save");
      return;
    }
    try {
      console.log('🔥 Saving keywords to Firebase...', selected.length, 'keywords');
      const payload = {
        crawl_id: crawlId,
        keywords: selected.map((r) => ({
          keyword: r.keyword,
          type: r.type,
          search_volume: r.volume ?? null,
          difficulty: r.kd ?? null,
          cpc: r.cpcUsd ?? null,
          competition_level: r.competitionLevel,
          serp_data: r.raw ?? null,
          selected: true,
        }))
      };

      // Save keywords via Firebase
      await firebaseAPIClient.bulkSaveKeywords(payload);

      console.log('✅ Firebase keywords saved successfully');
      toast.success("🔥 Keywords saved to your project via Firebase!");
    } catch (e: any) {
      console.error('❌ Firebase error saving keywords:', e);
      toast.error(`Firebase error: ${e?.message || "Failed to save keywords"}`);
    }
  };

  const onToggleSelectAll = (value: boolean) => {
    setRows(prev => prev.map(r => ({ ...r, selected: value })));
  };

  return (
    <Card className="bg-card/50 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5" />
          DataForSEO Keyword Research
        </CardTitle>
        <CardDescription>
          High-quality keyword ideas with difficulty, volume, CPC and competition. Client-only calls.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label>Max Results</Label>
            <Input type="number" min={10} max={500} value={limit} onChange={(e) => setLimit(parseInt(e.target.value || "200", 10))} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label>Location</Label>
            <Select value={String(locationCode)} onValueChange={(v) => setLocationCode(parseInt(v, 10))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TOP_LOCATIONS.map(l => (
                  <SelectItem key={l.code} value={String(l.code)}>{l.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Language Code</Label>
            <Input value={languageCode} onChange={(e) => setLanguageCode(e.target.value)} placeholder="en" />
          </div>
          <div className="space-y-2">
            <Label>Seed Keywords (comma or newline)</Label>
            <Input value={seeds} onChange={(e) => setSeeds(e.target.value)} placeholder={"e.g. ai content, article generator"} />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button onClick={onRun} disabled={loading || seedsArray.length === 0}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            <span className="ml-2">Run Research</span>
          </Button>
          <Button variant="outline" onClick={() => onToggleSelectAll(true)}>Select All</Button>
          <Button variant="outline" onClick={() => onToggleSelectAll(false)}>Deselect All</Button>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4" />
              <span>Min Volume</span>
              <Input className="w-24" type="number" min={0} value={minVolume} onChange={(e) => setMinVolume(parseInt(e.target.value || "0", 10))} />
            </div>
            <div className="flex items-center gap-2">
              <span>Max KD</span>
              <Input className="w-24" type="number" min={0} max={100} value={maxKD} onChange={(e) => setMaxKD(parseInt(e.target.value || "100", 10))} />
            </div>
          </div>
        </div>

        <div className="border rounded-md">
          <div className="grid grid-cols-12 gap-2 px-3 py-2 text-xs text-muted-foreground border-b">
            <div className="col-span-4">Keyword</div>
            <div className="col-span-1 text-right">Vol</div>
            <div className="col-span-1 text-right">KD</div>
            <div className="col-span-1 text-right">CPC</div>
            <div className="col-span-2">Comp</div>
            <div className="col-span-2">Type</div>
            <div className="col-span-1 text-right">Select</div>
          </div>
          <div className="max-h-96 overflow-auto divide-y">
            {filteredRows.map((r, idx) => (
              <div key={`${r.keyword}-${idx}`} className="grid grid-cols-12 gap-2 px-3 py-2 items-center text-sm">
                <div className="col-span-4 truncate" title={r.keyword}>{r.keyword}</div>
                <div className="col-span-1 text-right">{r.volume ?? 0}</div>
                <div className="col-span-1 text-right">{r.kd ?? '-'}</div>
                <div className="col-span-1 text-right">{r.cpcUsd ? `$${r.cpcUsd.toFixed(2)}` : '-'}</div>
                <div className="col-span-2">
                  {r.competitionLevel ? <Badge variant="secondary">{r.competitionLevel}</Badge> : <span className="text-muted-foreground">-</span>}
                </div>
                <div className="col-span-2">
                  <Select value={r.type} onValueChange={(v) => setRows(prev => prev.map(p => p.keyword === r.keyword ? { ...p, type: v as any } : p))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="primary">primary</SelectItem>
                      <SelectItem value="secondary">secondary</SelectItem>
                      <SelectItem value="longtail">longtail</SelectItem>
                      <SelectItem value="lsi">lsi</SelectItem>
                      <SelectItem value="question">question</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-1 text-right">
                  <input type="checkbox" checked={r.selected} onChange={(e) => setRows(prev => prev.map(p => p.keyword === r.keyword ? { ...p, selected: e.target.checked } : p))} />
                </div>
              </div>
            ))}
            {filteredRows.length === 0 && (
              <div className="px-3 py-6 text-center text-sm text-muted-foreground">No results yet</div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">{filteredRows.filter(r => r.selected).length} selected</div>
          <Button onClick={onSaveSelected} disabled={filteredRows.filter(r => r.selected).length === 0}>
            <Download className="h-4 w-4" />
            <span className="ml-2">Save Selected</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}


