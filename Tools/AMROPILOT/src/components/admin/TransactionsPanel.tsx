import { useState, useEffect } from "react";
import { firebaseAPIClient } from "@/lib/firebase-client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export function TransactionsPanel() {
  const [transactions, setTransactions] = useState<any[]>([]);

  useEffect(() => {
    loadTransactions();
  }, []);

  const loadTransactions = async () => {
    try {
      console.log('🔥 Loading transactions from Firebase...');
      const response = await firebaseAPIClient.getTransactions(50, 0);
      setTransactions(response.transactions || []);
      console.log('✅ Firebase transactions loaded successfully:', response.transactions?.length || 0);
    } catch (error) {
      console.error("❌ Firebase error loading transactions:", error);
      setTransactions([]);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Transactions</CardTitle>
        <CardDescription>All payment transactions</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Package</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Credits</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.map((tx) => (
              <TableRow key={tx.id}>
                <TableCell>{tx.profiles?.email}</TableCell>
                <TableCell>{tx.package}</TableCell>
                <TableCell>£{tx.amount}</TableCell>
                <TableCell>{tx.credits_purchased}</TableCell>
                <TableCell>
                  <Badge variant={tx.status === "completed" ? "default" : "secondary"}>
                    {tx.status}
                  </Badge>
                </TableCell>
                <TableCell>{new Date(tx.created_at).toLocaleDateString()}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}