import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Navigate, useNavigate } from "react-router-dom";
import { ArrowLeft, IndianRupee, Clock, CheckCircle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { format } from "date-fns";

interface Payment {
  id: string;
  user_id: string;
  amount: number;
  currency: string;
  status: string;
  razorpay_order_id: string;
  razorpay_payment_id: string | null;
  created_at: string;
  user_email?: string;
}

export default function PaymentHistory() {
  const { user, isAdmin, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAdmin || authLoading) return;

    const fetchPayments = async () => {
      // Fetch all payments (admin has service-level access via RLS or we query what's available)
      const { data, error } = await supabase
        .from("payments")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && data) {
        // Fetch user emails from profiles
        const userIds = [...new Set(data.map((p) => p.user_id))];
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, email")
          .in("id", userIds);

        const emailMap = new Map(profiles?.map((p) => [p.id, p.email]) ?? []);

        setPayments(
          data.map((p) => ({
            ...p,
            user_email: emailMap.get(p.user_id) ?? "Unknown",
          }))
        );
      }
      setLoading(false);
    };

    fetchPayments();
  }, [isAdmin, authLoading]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (!user || !isAdmin) {
    return <Navigate to="/" replace />;
  }

  const statusBadge = (status: string) => {
    switch (status) {
      case "paid":
        return (
          <Badge className="bg-emerald-500/15 text-emerald-600 border-emerald-500/30 gap-1">
            <CheckCircle className="w-3 h-3" /> Paid
          </Badge>
        );
      case "created":
        return (
          <Badge variant="secondary" className="gap-1">
            <Clock className="w-3 h-3" /> Pending
          </Badge>
        );
      default:
        return (
          <Badge variant="destructive" className="gap-1">
            <XCircle className="w-3 h-3" /> {status}
          </Badge>
        );
    }
  };

  const totalRevenue = payments
    .filter((p) => p.status === "paid")
    .reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/50 bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="container max-w-5xl mx-auto flex items-center gap-3 py-4 px-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-xl font-display font-bold text-foreground">
              Payment History
            </h1>
            <p className="text-xs text-muted-foreground">
              All transactions across users
            </p>
          </div>
        </div>
      </header>

      <main className="container max-w-5xl mx-auto px-4 py-8 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="p-4 border-border/50">
            <p className="text-xs text-muted-foreground mb-1">Total Transactions</p>
            <p className="text-2xl font-display font-bold text-foreground">{payments.length}</p>
          </Card>
          <Card className="p-4 border-border/50">
            <p className="text-xs text-muted-foreground mb-1">Successful</p>
            <p className="text-2xl font-display font-bold text-emerald-600">
              {payments.filter((p) => p.status === "paid").length}
            </p>
          </Card>
          <Card className="p-4 border-border/50 flex items-center gap-2">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Revenue</p>
              <p className="text-2xl font-display font-bold text-foreground flex items-center gap-1">
                <IndianRupee className="w-5 h-5" />
                {(totalRevenue / 100).toFixed(2)}
              </p>
            </div>
          </Card>
        </div>

        <Card className="border-border/50 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            </div>
          ) : payments.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              No payments found.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Order ID</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="text-xs">
                      {format(new Date(p.created_at), "dd MMM yyyy, hh:mm a")}
                    </TableCell>
                    <TableCell className="text-xs truncate max-w-[150px]">
                      {p.user_email}
                    </TableCell>
                    <TableCell className="text-xs font-mono truncate max-w-[120px]">
                      {p.razorpay_order_id}
                    </TableCell>
                    <TableCell className="text-xs font-medium">
                      ₹{(p.amount / 100).toFixed(2)}
                    </TableCell>
                    <TableCell>{statusBadge(p.status)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </main>
    </div>
  );
}
