export interface CreateCheckoutParams {
  courseId: string;
  courseName: string;
  amount: number;
  userId: string;
  teacherId?: string;
  redirectUrl?: string;
}

export async function createWhopCheckout(params: CreateCheckoutParams) {
  const rawApiKey = process.env.WHOP_API_KEY || ""; // never hard-code the key (the old literal must be revoked)
  const apiKey = rawApiKey.replace(/['"]/g, "").trim();

  const rawCompanyId = process.env.WHOP_COMPANY_ID || "biz_TtxhlwxC6B0RBZ";
  const companyId = rawCompanyId.replace(/['"]/g, "").trim();

  if (!apiKey) {
    throw new Error("WHOP_API_KEY is not configured in environment variables");
  }

  const envUrl = process.env.NEXT_PUBLIC_APP_URL;
  const appUrl = envUrl && envUrl.startsWith("https://") ? envUrl : "https://calligroacademy.com"; // Whop: https only
  const redirectUrl = params.redirectUrl || `${appUrl}/courses/${params.courseId}/success`;

  // Whop plan variant title has a hard 30-character limit
  const sanitizedTitle = (params.courseName || "Calligro Course")
    .trim()
    .slice(0, 28)
    .trim();

  // Api-Version-Date 2026-11-02: checkout configurations take `account_id` (renamed from
  // company_id in 2026-07-18) and an inline `variant`; Whop copies `metadata` onto the payment.
  const payload = {
    account_id: companyId,
    variant: {
      title: sanitizedTitle,
      billing_type: "one_time",
      initial_price: Number(params.amount.toFixed(2)),
      currency: "usd",
    },
    metadata: {
      courseId: params.courseId,
      courseName: params.courseName,
      userId: params.userId,
      teacherId: params.teacherId || "",
    },
    redirect_url: redirectUrl,
  };

  const response = await fetch("https://api.whop.com/api/v1/checkout_configurations", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Api-Version-Date": "2026-11-02",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();

  if (!response.ok || !data.purchase_url) {
    console.error("Whop API Error:", data);
    const errorMessage =
      data.error?.message ||
      data.message ||
      (typeof data.error === "string" ? data.error : JSON.stringify(data.error || data)) ||
      "Failed to create Whop checkout configuration";
    throw new Error(errorMessage);
  }

  return {
    id: data.id,
    purchaseUrl: data.purchase_url,
  };
}
