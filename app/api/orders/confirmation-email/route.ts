import { NextRequest, NextResponse } from "next/server"
import { Resend } from "resend"
import type { StoredOrderConfirmation } from "@/lib/checkout"

function formatMoney(amount: number | undefined, currency?: string) {
  const value = typeof amount === "number" ? amount : 0
  const code = (currency || "usd").toUpperCase()
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency: code }).format(value)
  } catch {
    return `${value.toFixed(2)} ${code}`
  }
}

export async function POST(request: NextRequest) {
  try {
    const order = (await request.json()) as StoredOrderConfirmation

    if (!order?.id || !order.email) {
      return NextResponse.json({ error: "Missing order data" }, { status: 400 })
    }

    const apiKey = process.env.RESEND_API_KEY
    if (!apiKey) {
      console.warn("[confirmation-email] RESEND_API_KEY not configured")
      return NextResponse.json({ skipped: true })
    }

    const resend = new Resend(apiKey)
    const from = process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev"
    const displayId = order.display_id != null ? `#${order.display_id}` : order.id.slice(-8)

    const itemsHtml = (order.items ?? [])
      .map(
        (item) =>
          `<tr>
            <td style="padding:8px 0;border-bottom:1px solid #eee;">${item.title} × ${item.quantity}</td>
            <td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right;">${formatMoney((item.unit_price ?? 0) * (item.quantity ?? 1), order.currency_code)}</td>
          </tr>`,
      )
      .join("")

    const addr = order.shipping_address
    const addressHtml = addr
      ? `<p style="margin:0;color:#444;">
          ${addr.first_name} ${addr.last_name}<br/>
          ${addr.address_1}${addr.address_2 ? `, ${addr.address_2}` : ""}<br/>
          ${[addr.postal_code, addr.city].filter(Boolean).join(" ")}<br/>
          ${addr.country_code?.toUpperCase()}
        </p>`
      : ""

    const { error } = await resend.emails.send({
      from,
      to: order.email,
      subject: `Qalaa — Order confirmation ${displayId}`,
      html: `
        <div style="font-family:Georgia,serif;max-width:560px;margin:0 auto;color:#1a1a1a;">
          <h1 style="color:#1a1a1a;font-size:24px;margin-bottom:8px;">Thank you for your order</h1>
          <p style="color:#555;margin-bottom:24px;">Your Qalaa olive oil order has been placed successfully.</p>
          <p style="font-size:14px;color:#888;">Order ${displayId}</p>
          <table style="width:100%;margin:24px 0;border-collapse:collapse;">
            ${itemsHtml}
            <tr>
              <td style="padding:12px 0;font-weight:bold;">Total</td>
              <td style="padding:12px 0;font-weight:bold;text-align:right;">${formatMoney(order.total, order.currency_code)}</td>
            </tr>
          </table>
          ${addressHtml ? `<h2 style="font-size:16px;margin-top:24px;">Shipping to</h2>${addressHtml}` : ""}
          <p style="margin-top:32px;font-size:13px;color:#888;">
            Questions? Reply to this email or visit <a href="https://www.qalaaoliveoil.com/contact">qalaaoliveoil.com/contact</a>
          </p>
          <p style="font-size:12px;color:#aaa;margin-top:24px;">Qalaa — Chetoui from Sousse</p>
        </div>
      `,
    })

    if (error) {
      console.error("[confirmation-email] Resend error:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error("[confirmation-email]", err)
    return NextResponse.json({ error: "Failed to send email" }, { status: 500 })
  }
}
