import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

declare global {
  interface Window {
    Razorpay: any;
  }
}

function loadRazorpayScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.getElementById("razorpay-script")) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.id = "razorpay-script";
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Razorpay SDK"));
    document.head.appendChild(script);
  });
}

export function useRazorpay() {
  const { user, isAdmin } = useAuth();
  const [isPaying, setIsPaying] = useState(false);

  useEffect(() => {
    if (!isAdmin) {
      loadRazorpayScript().catch(console.error);
    }
  }, [isAdmin]);

  const requiresPayment = !isAdmin;

  const initiatePayment = useCallback((amountInPaise: number = 2500, description: string = "Generate 1 QR Code"): Promise<boolean> => {
    if (isAdmin) return Promise.resolve(true);

    return new Promise(async (resolve) => {
      setIsPaying(true);
      try {
        const { data: orderData, error: orderError } = await supabase.functions.invoke(
          "create-razorpay-order",
          { body: { amount: amountInPaise, currency: "INR" } }
        );

        if (orderError || !orderData?.order_id) {
          toast.error("Failed to create payment order");
          setIsPaying(false);
          resolve(false);
          return;
        }

        await supabase.from("payments").insert({
          user_id: user!.id,
          razorpay_order_id: orderData.order_id,
          amount: amountInPaise,
          currency: "INR",
          status: "created",
        });

        const options = {
          key: orderData.key_id,
          amount: amountInPaise,
          currency: "INR",
          name: "QR Code Generator",
          description,
          order_id: orderData.order_id,
          handler: async (response: any) => {
            const { data: verifyData, error: verifyError } = await supabase.functions.invoke(
              "verify-razorpay-payment",
              {
                body: {
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                },
              }
            );

            if (verifyError || !verifyData?.verified) {
              toast.error("Payment verification failed");
              resolve(false);
            } else {
              toast.success(`Payment successful! ₹${(amountInPaise / 100).toFixed(0)}`);
              resolve(true);
            }
            setIsPaying(false);
          },
          modal: {
            ondismiss: () => {
              toast.info("Payment cancelled");
              setIsPaying(false);
              resolve(false);
            },
          },
          prefill: {
            email: user?.email || "",
          },
          theme: {
            color: "#0EA5E9",
          },
        };

        const rzp = new window.Razorpay(options);
        rzp.open();
      } catch (err) {
        console.error("Payment error:", err);
        toast.error("Payment failed");
        setIsPaying(false);
        resolve(false);
      }
    });
  }, [user, isAdmin]);

  return { requiresPayment, initiatePayment, isPaying };
}
