import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { firebaseAPIClient } from "@/lib/firebase-client";
import { toast } from "sonner";
import { CreditCard, Users, TrendingUp, Package, Edit, Save, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";

export function CreditManagementPanel() {
  const [bulkCredits, setBulkCredits] = useState<string>("");
  const [selectedEmails, setSelectedEmails] = useState<string>("");
  const [bulkReason, setBulkReason] = useState<string>("");
  const [isAllocating, setIsAllocating] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const [packages, setPackages] = useState<any[]>([]);
  const [editingPackage, setEditingPackage] = useState<any>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  useEffect(() => {
    fetchStats();
    fetchPackages();

    // Periodic refresh instead of WebSocket
    const interval = setInterval(() => {
      fetchStats();
      fetchPackages();
    }, 30000); // Refresh every 30 seconds

    return () => clearInterval(interval);
  }, []);

  const fetchStats = async () => {
    try {
      console.log('🔥 Fetching Firebase admin stats...');
      const data = await firebaseAPIClient.getPlatformStats();
      setStats(data);
      console.log('✅ Firebase admin stats loaded:', data);
    } catch (error) {
      console.error('Error fetching Firebase credit stats:', error);
    }
  };

  const fetchPackages = async () => {
    try {
      console.log('🔥 Fetching Firebase credit packages...');
      const packages = await firebaseAPIClient.getCreditPackages();
      setPackages(packages || []);
      console.log('✅ Firebase credit packages loaded:', packages?.length || 0);
    } catch (error) {
      console.error('Error fetching Firebase packages:', error);
    }
  };

  const handleBulkCreditAllocation = async () => {
    if (!bulkCredits || !selectedEmails) {
      toast.error("Please enter credit amount and email addresses");
      return;
    }

    setIsAllocating(true);
    const emails = selectedEmails.split(',').map(e => e.trim()).filter(e => e);
    const creditAmount = parseInt(bulkCredits);

    try {
      console.log('🔥 Firebase bulk credit allocation not yet implemented');
      toast.error("Bulk credit allocation via Firebase is not yet implemented. Please use individual user management.");

      // For now, just reset the form
      setBulkCredits("");
      setSelectedEmails("");
      setBulkReason("");
    } catch (error: any) {
      toast.error(error.message || "Failed to allocate credits");
    } finally {
      setIsAllocating(false);
    }
  };

  const handleEditPackage = (pkg: any) => {
    setEditingPackage({
      ...pkg,
      features: Array.isArray(pkg.features) ? pkg.features.join('\n') : ''
    });
    setIsEditDialogOpen(true);
  };

  const handleSavePackage = async () => {
    if (!editingPackage) return;

    try {
      console.log('🔥 Firebase credit package editing not implemented');
      toast.error("Credit packages are now configured in Firebase backend code. Contact the developer to update packages.");

      setIsEditDialogOpen(false);
      setEditingPackage(null);
    } catch (error: any) {
      toast.error(error.message || "Failed to update package");
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: 'GBP'
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Credits in System</CardTitle>
            <CreditCard className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">
              {stats?.total_credits?.toLocaleString() || '0'}
            </div>
            <p className="text-xs text-muted-foreground">
              Used today: {stats?.credits_used_today || '0'}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-secondary/10 to-secondary/5 border-secondary/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Users</CardTitle>
            <Users className="h-4 w-4 text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-secondary">
              {stats?.active_users?.toLocaleString() || '0'}
            </div>
            <p className="text-xs text-muted-foreground">
              Last 7 days activity
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-accent/10 to-accent/5 border-accent/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Credits/User</CardTitle>
            <TrendingUp className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-accent">
              {stats?.avg_credits_per_user?.toFixed(1) || '0'}
            </div>
            <p className="text-xs text-muted-foreground">
              Purchased today: {stats?.credits_purchased_today || '0'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Bulk Credit Allocation */}
      <Card>
        <CardHeader>
          <CardTitle>Bulk Credit Allocation</CardTitle>
          <CardDescription>Allocate credits to multiple users at once</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="credits">Credits Amount</Label>
              <Input
                id="credits"
                type="number"
                placeholder="Enter credit amount"
                value={bulkCredits}
                onChange={(e) => setBulkCredits(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="emails">Email Addresses (comma-separated)</Label>
              <Input
                id="emails"
                placeholder="user1@example.com, user2@example.com"
                value={selectedEmails}
                onChange={(e) => setSelectedEmails(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="reason">Reason (optional)</Label>
            <Textarea
              id="reason"
              placeholder="Enter reason for allocation"
              value={bulkReason}
              onChange={(e) => setBulkReason(e.target.value)}
              rows={3}
            />
          </div>
          <Button 
            onClick={handleBulkCreditAllocation}
            disabled={isAllocating}
            className="w-full md:w-auto"
          >
            {isAllocating ? 'Allocating...' : 'Allocate Credits'}
          </Button>
        </CardContent>
      </Card>

      {/* Credit Packages */}
      <Card>
        <CardHeader>
          <CardTitle>Credit Packages</CardTitle>
          <CardDescription>Configure credit package pricing</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {packages.map((pkg) => (
              <Card key={pkg.id} className={`relative ${pkg.is_popular ? 'border-primary' : ''}`}>
                {pkg.is_popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground px-3 py-1 rounded-full text-xs font-semibold">
                    Most Popular
                  </div>
                )}
                <CardHeader>
                  <CardTitle className="text-lg">{pkg.name}</CardTitle>
                  <CardDescription>{pkg.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold mb-2">{formatCurrency(pkg.price)}</div>
                  <div className="text-sm text-muted-foreground mb-4">
                    {pkg.credits} Credits
                    {pkg.bonus_credits > 0 && ` + ${pkg.bonus_credits} Bonus`}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => handleEditPackage(pkg)}
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    Edit
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Edit Package Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Credit Package</DialogTitle>
          </DialogHeader>
          {editingPackage && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Package Name</Label>
                  <Input
                    value={editingPackage.name}
                    onChange={(e) => setEditingPackage({...editingPackage, name: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Price (GBP)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={editingPackage.price}
                    onChange={(e) => setEditingPackage({...editingPackage, price: e.target.value})}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Credits</Label>
                  <Input
                    type="number"
                    value={editingPackage.credits}
                    onChange={(e) => setEditingPackage({...editingPackage, credits: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Bonus Credits</Label>
                  <Input
                    type="number"
                    value={editingPackage.bonus_credits}
                    onChange={(e) => setEditingPackage({...editingPackage, bonus_credits: e.target.value})}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Input
                  value={editingPackage.description}
                  onChange={(e) => setEditingPackage({...editingPackage, description: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label>Features (one per line)</Label>
                <Textarea
                  rows={5}
                  value={editingPackage.features}
                  onChange={(e) => setEditingPackage({...editingPackage, features: e.target.value})}
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={editingPackage.is_popular}
                    onCheckedChange={(checked) => setEditingPackage({...editingPackage, is_popular: checked})}
                  />
                  <Label>Mark as Popular</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={editingPackage.active}
                    onCheckedChange={(checked) => setEditingPackage({...editingPackage, active: checked})}
                  />
                  <Label>Active</Label>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button onClick={handleSavePackage}>
              <Save className="h-4 w-4 mr-2" />
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}